/**
 * A rigid tank that air enters from a line, or leaves to the room. Unsteady flow: the mass and the
 * energy inside change with time. SI units: Pa, K, kg, J, m³, s.
 *
 * The air inside is one temperature. The valve passes a steady mass flow until the pressure reaches the
 * line's, or `to` when air leaves, and then it shuts. That flow is a choice: it sets how long the job
 * takes, and nothing else unless heat is leaking. The wall is one number, UA in W/K.
 *
 *   d(m u) = h dm − UA (T − T_wall) dt
 *
 * `h` is the line's for air that comes in and the tank's own for air that goes out. With dm = ±flow dt the
 * balance runs in ln m, where an almost empty tank needs no small steps.
 */
const { abs, ceil, exp, log, max, min } = Math;
const STEP = 0.02;
const EMPTY = 1e-6; // the first mass followed in a tank that starts empty, as a share of a rough final mass

const rk4 = (f, x, y, d) => {
  const add = (k, w) => y.map((v, i) => v + w * k[i]);
  const a = f(x, y);
  const b = f(x + d / 2, add(a, d / 2));
  const c = f(x + d / 2, add(b, d / 2));
  const e = f(x + d, add(c, d));
  return y.map((v, i) => v + (d * (a[i] + 2 * b[i] + 2 * c[i] + e[i])) / 6);
};

/** Values between the points of a run, by the cubic that keeps the slopes at both ends. */
function reader(xs, ys, slope) {
  const up = xs.at(-1) >= xs[0];
  return (x) => {
    let [lo, hi] = [0, xs.length - 1];
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (xs[mid] <= x === up) lo = mid; else hi = mid; }
    const d = xs[hi] - xs[lo];
    if (!d) return ys[lo];
    const u = min(1, max(0, (x - xs[lo]) / d));
    const [a, b] = [slope(xs[lo], ys[lo]), slope(xs[hi], ys[hi])];
    const [p, q] = [u * (1 - u) ** 2 * d, -(u ** 2) * (1 - u) * d];
    const w = u * u * (3 - 2 * u);
    return ys[lo].map((v, i) => v + w * (ys[hi][i] - v) + p * a[i] + q * b[i]);
  };
}

/**
 * `line` is { p, T } for a tank that fills. Leave it null for one that empties until its pressure is `to`.
 * `after` is how long to watch once the valve is shut. Returns { at(t), shut, end, m0 }, and `at` gives
 * { m, T, p, lost, brought }: the heat that has left through the wall, and the enthalpy that has come in
 * with the air, which is negative when air leaves.
 */
export function tankRun({ g, V, p0, T0, line = null, to = 0, flow, UA = 0, Tw = T0, after = 0 }) {
  const { R } = g;
  const u = (T) => g.h(T) - R * T;
  const cv = (T) => g.cp(T) - R;
  const sign = line ? 1 : -1;
  const target = line ? line.p : to;
  const m0 = (p0 * V) / (R * T0);
  const comes = line ? g.h(line.T) : 0;
  const leak = UA / flow;
  const needed = sign * (target - p0) > 1e-9 * target;

  let xs = [];
  let ys = [];
  const slope = (x, [T]) => {
    const m = exp(x);
    const h = line ? comes : g.h(T);
    const q = sign * leak * (T - Tw);
    return [(h - u(T) - q) / cv(T), q * m, h * m];
  };
  if (needed) {
    let x;
    let y;
    if (m0 > 0) [x, y] = [log(m0), [T0, 0, 0]];
    else {
      // The first gram has nothing to mix with, so its own balance sets its temperature.
      let T = line.T;
      for (let i = 0; i < 60; i++) T -= (u(T) - comes + leak * (T - Tw)) / (cv(T) + leak);
      const m = (EMPTY * target * V) / (R * T);
      [x, y] = [log(m), [T, leak * (T - Tw) * m, comes * m]];
    }
    [xs, ys] = [[x], [y]];
    const over = (a, b) => sign * ((exp(a) * R * b[0]) / V - target);
    for (let i = 0; i < 20000; i++) {
      let next = rk4(slope, x, y, sign * STEP);
      let d = STEP;
      const done = over(x + sign * STEP, next) >= 0;
      if (done) {
        let lo = 0;
        for (let k = 0; k < 60; k++) {
          const mid = (lo + d) / 2;
          if (over(x + sign * mid, rk4(slope, x, y, sign * mid)) >= 0) d = mid;
          else lo = mid;
        }
        next = rk4(slope, x, y, sign * d);
      }
      x += sign * d;
      y = next;
      xs.push(x);
      ys.push(y);
      if (done) break;
    }
  }
  const m1 = needed ? exp(xs.at(-1)) : m0;
  const shut = needed ? abs(m1 - m0) / flow : 0;
  const [T1, lost1, brought1] = needed ? ys.at(-1) : [T0, 0, 0];

  const cools = (_, [T]) => { const q = m1 ? UA * (T - Tw) : 0; return [m1 ? -q / (m1 * cv(T)) : 0, q]; };
  const [late, then] = [[0], [[T1, lost1]]];
  if (after > 0) {
    const n = max(200, ceil((4 * UA * after) / (max(m1, 1e-9) * cv(T1))));
    for (let i = 0; i < min(n, 20000); i++) {
      late.push((after * (i + 1)) / min(n, 20000));
      then.push(rk4(cools, 0, then[i], after / min(n, 20000)));
    }
  }
  const filling = needed ? reader(xs, ys, slope) : null;
  const cooling = reader(late, then, cools);
  const state = (m, T, lost, brought) => ({ m, T, p: (m * R * T) / V, lost, brought });
  return {
    shut, end: shut + after, m0,
    at(t) {
      if (t >= shut) {
        const [T, lost] = after > 0 ? cooling(min(after, t - shut)) : then[0];
        return state(m1, T, lost, brought1);
      }
      const m = m0 + sign * flow * max(0, t);
      if (m <= exp(xs[0]) && line) return state(m, ys[0][0], 0, comes * (m - m0));
      const [T, lost] = filling(log(m));
      return state(m, T, lost, line ? comes * (m - m0) : filling(log(m))[2]);
    },
  };
}

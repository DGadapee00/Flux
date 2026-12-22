/**
 * Impulse and momentum of a rigid body, as runs in time (Hibbeler Ch 19).
 * Two weights pulled in on a turning body, stepped from the forces alone. A ball that meets a bar on a pin, a bar on
 * ice or a swung bat, and what the bar does next.
 * Pure functions, SI, angles in radians.
 */
import { G } from './constants.js';
import { step } from './energy-runs.js';
import { batHit, strikeBar } from './rigid-momentum.js';

const { PI, abs, acos, cos, floor, max, min, sin } = Math;

/**
 * A body I0 that turns freely at w1 with two weights m at r1. After `lead` seconds they are pulled to r2 in `pull`
 * seconds, starting and ending gently. Each weight gets its sideways push m(rω' + 2r'ω) from its arm and pushes the
 * body back, so I0 ω' = −2r m(rω' + 2r'ω). The pull inward is F = m(rω² − r''). Conservation is never used.
 */
export function pullRun({ I0, m, r1, r2, w1, lead = 0.9, pull = 1.5, tail = 4 }) {
  const N = 600;
  const h = pull / N;
  const b = PI / pull;
  const R = (u) => ({ r: r1 + (r2 - r1) * (0.5 - 0.5 * cos(b * u)), v: (r2 - r1) * 0.5 * b * sin(b * u), a: (r2 - r1) * 0.5 * b * b * cos(b * u) });
  const rate = (u, w) => { const { r, v } = R(u); return (-4 * m * r * v * w) / (I0 + 2 * m * r * r); };
  const force = (u, w) => { const { r, a } = R(u); return m * (r * w * w - a); };
  const power = (u, w) => -2 * force(u, w) * R(u).v;
  const list = [[w1, 0, 0]]; // ω, the turn and the work since the pull began
  for (let i = 0; i < N; i++) {
    const [w, turn, work] = list[i];
    const u = i * h;
    const k1 = rate(u, w);
    const w2 = w + (h / 2) * k1;
    const k2 = rate(u + h / 2, w2);
    const w3 = w + (h / 2) * k2;
    const k3 = rate(u + h / 2, w3);
    const w4 = w + h * k3;
    const k4 = rate(u + h, w4);
    list.push([
      w + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4),
      turn + (h / 6) * (w + 2 * w2 + 2 * w3 + w4),
      work + (h / 6) * (power(u, w) + 2 * power(u + h / 2, w2) + 2 * power(u + h / 2, w3) + power(u + h, w4)),
    ]);
  }
  const T = lead + pull + tail;
  const K = (r, v, w) => 0.5 * I0 * w * w + m * (v * v + (r * w) ** 2);
  return {
    T, lead, pull,
    at(time) {
      const t = min(max(time, 0), T);
      if (t < lead) return { r: r1, v: 0, w: w1, turn: w1 * t, F: m * w1 * w1 * r1, work: 0, K: K(r1, 0, w1) };
      const u = t - lead;
      if (u >= pull) { const [w, turn, work] = list[N]; return { r: r2, v: 0, w, turn: w1 * lead + turn + w * (u - pull), F: m * w * w * r2, work, K: K(r2, 0, w) }; }
      const i = min(N - 1, floor(u / h));
      const f = u / h - i;
      const [w, turn, work] = list[i].map((x, j) => x + f * (list[i + 1][j] - x));
      const { r, v } = R(u);
      return { r, v, w, turn: w1 * lead + turn, F: force(u, w), work, K: K(r, v, w) };
    },
  };
}

/**
 * The blow alone, with everything positive the way the ball comes in. `pin`: a bar at rest on a pin at its top. `ice`: a
 * bar lying free. `bat`: a bar on a pin that comes to meet the ball at w0. d is from the bar's top end. P is the ball's
 * impulse on the bar, and J the pin's.
 */
export function blow({ kind, M, L, m, u, d, e, w0 = 0 }) {
  if (kind === 'bat') {
    const I = (M * L * L) / 3;
    const q = batHit({ I, M, xbar: L / 2, m, u, w0, d, e });
    const [v, w] = [-q.v, -q.w1];
    const E = (a, b) => 0.5 * m * a * a + 0.5 * I * b * b;
    return { w0: -w0, w, v, vG0: (-w0 * L) / 2, vG: (w * L) / 2, J: -q.J, P: m * (u - v), I, E0: E(u, w0), E1: E(v, w) };
  }
  const pinned = kind === 'pin';
  const q = strikeBar({ M, L, m, u, d, e, pinned });
  return { w0: 0, w: q.w, v: q.v, vG0: 0, vG: q.vG, J: q.J, P: m * (u - q.v), I: pinned ? q.IO : q.IG, E0: q.T0, E1: q.T1 };
}

/**
 * The ball coming in, the blow at t = `lead`, and what follows. The pin stands at the origin, or the free bar's middle
 * does, with y up. θ is the bar's turn from straight, and grows the way the ball pushes the lower end.
 * On a pin the bar then swings up under its weight, with the ball in it when e = 0, until it stops or stands upright.
 */
export function blowRun(s) {
  const { kind, M, L, m, u, d, e } = s;
  const b = blow(s);
  const hung = kind === 'pin';
  const stuck = hung && e === 0;
  const I = b.I + (stuck ? m * d * d : 0);
  const lift = M * G * (L / 2) + (stuck ? m * G * d : 0);
  const from = 0.72 * L; // the ball starts this far away
  let swing = 0;
  let over = false;
  let leg = null;
  let after;
  if (hung) {
    const cross = (p, q) => (p === q ? 1 : p / (p - q));
    leg = step((a) => (-lift * sin(a)) / I, 0, b.w, ([a, w], [c, v]) => (a >= PI ? cross(PI - c, PI - a) : w <= 0 ? cross(v, w) : false), 14);
    [swing] = leg.at(leg.T);
    over = swing > PI - 1e-6;
    after = leg.T;
  } else if (kind === 'ice') after = min((0.75 * L) / max(1e-9, b.vG), 2.6 / max(1e-9, abs(b.w)));
  else after = min(from / max(1e-9, abs(b.v)), 0.9 / max(1e-9, abs(b.w)));
  // A bullet would be there at once, so it waits: the clock keeps one speed all through.
  const lead = max(from / u, 0.25 * after);
  const T = lead + after;
  const y = kind === 'ice' ? L / 2 - d : -d;
  return {
    T, lead, b, swing, over, stuck, I, lift,
    /** How high the energy left in the bar can take it, without the steps. */
    top: hung ? acos(max(-1, 1 - (0.5 * I * b.w * b.w) / lift)) : 0,
    at(time) {
      const t = min(max(time, 0), T) - lead;
      if (t < 0) return { t, theta: b.w0 * t, omega: b.w0, G: [0, 0], ball: [-min(from, -u * t), y] };
      if (hung) {
        const [theta, omega] = leg.at(t);
        return { t, theta, omega, G: [(L / 2) * sin(theta), (-L / 2) * cos(theta)], ball: stuck ? [d * sin(theta), -d * cos(theta)] : [b.v * t, y - 0.5 * G * t * t] };
      }
      return { t, theta: b.w * t, omega: b.w, G: [b.vG * t, 0], ball: [b.v * t, y] };
    },
  };
}

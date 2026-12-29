/**
 * Open systems in steady flow: a stream through a passage, a stream through a device, and two streams
 * that pass heat. SI units: K, Pa, J/kg, m³/kg, m/s, kg/s, W.
 *
 * A passage is reversible and adiabatic, so each state follows from the inlet's entropy and the pressure,
 * the speed from the energy balance, and the area from the mass balance. A device path has the same
 * efficiency in every small step, dh = e v dp. That is a choice: the balance fixes only its two ends.
 */
import { gas, isentropicT } from './idealgas.js';
import { satP, waterP, waterTP } from './water.js';
import { tFromH } from './flow.js';

const { abs, exp, log, max, min, sqrt } = Math;
const AIR = gas('air');

/**
 * The same gas carried below its fitted range with c_p held at the last value. Air at 200 K has
 * c_p = 7R/2 within half a percent, and a fast nozzle takes shop air below that.
 */
export function coldGas(g) {
  const low = g.T_low;
  const [cp, h, s0] = [g.cp(low), g.h(low), g.s0(low)];
  const cold = (inside, outside) => (T) => (T < low ? outside(T) : inside(T));
  return {
    ...g,
    T_low: 0.25 * low,
    cp: cold(g.cp, () => cp),
    cv: cold(g.cv, () => cp - g.R),
    gamma: cold(g.gamma, () => cp / (cp - g.R)),
    h: cold(g.h, (T) => h - cp * (low - T)),
    u: cold(g.u, (T) => h - cp * (low - T) - g.R * T),
    s0: cold(g.s0, (T) => s0 + cp * log(T / low)),
  };
}
const COLD = coldGas(AIR);

/** Pressure to speed of sound at constant entropy, for a mixture whose liquid and vapour stay in balance. */
function wetSound(p, s) {
  const d = 1e-4 * p;
  const [a, b] = [waterP(p - d, 's', s), waterP(p + d, 's', s)];
  return sqrt((2 * d) / (1 / b.v - 1 / a.v));
}

/**
 * The passage a stream needs: `at(p)` gives { p, T, h, v, x, V, a, M, area } at any pressure, with the
 * area as a share of the inlet's, or null past the pressure `rest` where the stream has stopped.
 * `throat` is the narrowest state, or null when the inlet is already past it or slower flow is asked for.
 */
export function passage({ fluid, T1, p1, V1 }) {
  const air = fluid === 'air';
  const inlet = air ? { h: AIR.h(T1), v: (AIR.R * T1) / p1 } : waterTP(T1, p1);
  const state = (p) => {
    if (air) {
      const T = isentropicT(COLD, T1, p1, p);
      return { T, h: COLD.h(T), v: (AIR.R * T) / p, x: null, a: sqrt(COLD.gamma(T) * AIR.R * T) };
    }
    const w = waterP(p, 's', inlet.s);
    const wet = w.x != null && w.x < 1;
    return { T: w.T, h: w.h, v: w.v, x: wet ? w.x : null, a: wet ? wetSound(p, inlet.s) : w.w };
  };
  const at = (p) => {
    const r = state(p);
    const E = V1 * V1 + 2 * (inlet.h - r.h);
    if (!(E > 0)) return null;
    const V = sqrt(E);
    return { p, ...r, V, M: V / r.a, area: (V1 * r.v) / (V * inlet.v) };
  };
  let [a, b] = [p1, p1 * 1.02];
  while (at(b)) [a, b] = [b, b * 1.3];
  for (let i = 0; i < 70; i++) { const m = (a + b) / 2; if (at(m)) a = m; else b = m; }
  // The most mass per area on the way down, by the golden section in ln p.
  const g = (sqrt(5) - 1) / 2;
  let [lo, hi] = [log(0.2 * p1), log(p1)];
  const need = (q) => at(exp(q)).area;
  let [c, d] = [hi - g * (hi - lo), lo + g * (hi - lo)];
  let [fc, fd] = [need(c), need(d)];
  for (let i = 0; i < 40; i++) {
    if (fc < fd) { [hi, d, fd] = [d, c, fc]; c = hi - g * (hi - lo); fc = need(c); }
    else { [lo, c, fc] = [c, d, fd]; d = lo + g * (hi - lo); fd = need(d); }
  }
  const throat = at(exp((lo + hi) / 2));
  return { at, inlet: { ...inlet, T: T1, p: p1, V: V1 }, rest: a, throat: throat.area < 0.9999 ? throat : null };
}

/**
 * Where along a passage each speed is reached, as a share of its length. The balance does not set this:
 * it is a shape chosen so that the walls stay gentle at both ends. A diffuser is drawn longer.
 */
export function places(V1) {
  const x = (V) => (V < V1 ? 3.5 : 1) * (0.2 * abs(log(V / V1)) + (0.25 * abs(V - V1)) / 300);
  return {
    x,
    V(u, slowing = false) {
      let [a, b] = slowing ? [V1 * 1e-3, V1] : [V1, V1 + 6000];
      for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if ((x(m) < u) !== slowing) a = m; else b = m; }
      return (a + b) / 2;
    },
  };
}

/** Air as a fluid with the one call a path needs, `ph(p, h)`. */
export const AIR_FLOW = {
  id: 'air', R: AIR.R,
  tp: (T, p) => ({ T, p, h: AIR.h(T), v: (AIR.R * T) / p, s: AIR.s(T, p) }),
  ph(p, h) { return AIR_FLOW.tp(tFromH(AIR, h), p); },
};

/**
 * The states a stream passes through between two ends { p, h }, evenly spaced in ln p. Each small step
 * turns the same share e of v dp into h, and e is found so that the path lands on the second state.
 */
export function devicePath(fl, one, two, n = 48) {
  const du = log(two.p / one.p) / n;
  const run = (e) => {
    let h = one.h;
    const list = [{ ...fl.ph(one.p, h), p: one.p }];
    for (let i = 0; i < n; i++) {
      const [p, q] = [one.p * exp(i * du), one.p * exp((i + 1) * du)];
      const k = e * du * p * list[i].v;
      h += (k + e * du * q * fl.ph(q, h + k).v) / 2;
      list.push({ ...fl.ph(q, h), p: q });
    }
    return list;
  };
  let [e0, e1] = [0.8, 0.9];
  let [f0, last] = [run(e0).at(-1).h - two.h, run(e1)];
  for (let i = 0; i < 20 && abs(last.at(-1).h - two.h) > 1e-10 * abs(two.h); i++) {
    const f1 = last.at(-1).h - two.h;
    if (f1 === f0) break;
    [e0, e1, f0] = [e1, e1 - (f1 * (e1 - e0)) / (f1 - f0), f1];
    last = run(e1);
  }
  return Object.assign(last, { share: e1 });
}

/** The states at one enthalpy from pressure p1 to p2, evenly spaced in ln p: the way through a throttle. */
export const isenthalp = (fl, h, p1, p2, n = 60) => Array.from({ length: n + 1 }, (_, i) => { const p = p1 * (p2 / p1) ** (i / n); return { ...fl.ph(p, h), p }; });

/** What a stream is made of: temperature from enthalpy and back, at the pressure it flows at. */
export const STREAM = {
  water(p) {
    const edge = satP(p);
    // Liquid: Newton's steps on h, whose slope is c_p. It is many times quicker than a search. Each step
    // stays a hair below boiling, because at the boiling point itself the state can round to vapour.
    const top = edge.T - 1e-6;
    const liquid = (h) => {
      let T = min(top, 273.15 + h / 4190);
      for (let i = 0; i < 8; i++) { const r = waterTP(T, p); const d = (h - r.h) / r.cp; T = min(top, T + d); if (abs(d) < 1e-10 * T) break; }
      return T;
    };
    return { h: (T) => waterTP(T, p).h, T: (h) => (h < edge.hf ? liquid(h) : h <= edge.hg ? edge.T : waterP(p, 'h', h).T), cp: (T) => waterTP(T, p).cp };
  },
  air: () => ({ h: AIR.h, T: (h) => tFromH(AIR, h), cp: AIR.cp }),
};

/**
 * Two streams { m, h1, of } that pass heat Q (W). `hot(q)` and `cold(q)` are the temperatures where the
 * hot stream has given up q. The cold one runs the other way, or beside it when `parallel`. `gap` is the
 * closest the two come. Below zero the lines have crossed, and no exchanger can do that.
 */
export function exchange({ hot, cold, Q, parallel = false }) {
  const h = (q) => hot.of.T(hot.h1 - q / hot.m);
  const c = (q) => cold.of.T(cold.h1 + (parallel ? q : Q - q) / cold.m);
  let gap = { dT: Infinity, q: 0 };
  for (let i = 0; i <= 60; i++) { const q = (Q * i) / 60; const dT = h(q) - c(q); if (dT < gap.dT) gap = { dT, q }; }
  return { hot: h, cold: c, gap };
}

/** The heat at which the two lines first touch, W: the most that an exchanger of any size can pass. */
export function mostHeat({ hot, cold, parallel = false }) {
  const apart = (Q) => exchange({ hot, cold, Q, parallel }).gap.dT > 0;
  // Every line stays between the two inlet temperatures, so this much is always too much.
  let [a, b] = [0, min(hot.m * (hot.h1 - hot.of.h(cold.of.T(cold.h1))), cold.m * (cold.of.h(hot.of.T(hot.h1)) - cold.h1))];
  if (apart(b)) return b;
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (apart(m)) a = m; else b = m; }
  return a;
}

/** The share of a stream's journey behind it after time t, when it moves at speed `V(u)` along 0 ≤ u ≤ 1. */
export function transit(V, n = 160) {
  const t = [0];
  for (let i = 0; i < n; i++) t.push(t[i] + 1 / (n * V((i + 0.5) / n)));
  return {
    time: t[n],
    at(time) {
      const w = min(t[n], max(0, time));
      let [a, b] = [0, n];
      while (b - a > 1) { const m = (a + b) >> 1; if (t[m] <= w) a = m; else b = m; }
      return (a + (w - t[a]) / (t[b] - t[a])) / n;
    },
  };
}

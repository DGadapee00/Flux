/**
 * Closed systems that take time: a gas under a moving piston with heat leaking through the wall, a
 * heated tank with a thermostat, and two bodies in contact. SI units. Work done by the system and heat
 * added to it are positive.
 *
 * The gas is uniform at every moment. The wall is one number, UA in W/K. A tank's water is one
 * temperature. Two bodies are one temperature each.
 */
import { integrate } from '../math/ode.js';

const { PI, abs, cos, exp, log, max, min, sin } = Math;

/** The part of an ideal gas's entropy that a change of volume leaves: s°(T) − R ln T. */
const free = (g, T) => g.s0(T) - g.R * log(T);

/** T where s°(T) − R ln T reaches `want`. It rises with T, since its slope is c_v/T. */
function fromFree(g, want, T = 0) {
  if (T) {
    for (let i = 0; i < 40; i++) {
      const d = ((free(g, T) - want) * T) / g.cv(T);
      T -= d;
      if (abs(d) < 1e-12 * T) return T;
    }
  }
  let [lo, hi] = [g.T_low, g.T_high];
  if (want < free(g, lo) || want > free(g, hi)) throw new RangeError(`ideal gas: the end state falls outside ${lo} K to ${hi} K`);
  for (let i = 0; i < 200 && hi - lo > 1e-13 * hi; i++) {
    const mid = (lo + hi) / 2;
    if (free(g, mid) < want) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The temperature after a reversible adiabatic change of volume, with c_v varying. `ratio` is V₁/V₂. */
export const isentropicTv = (g, T1, ratio) => fromFree(g, free(g, T1) + g.R * log(ratio));
/** The volume ratio V₁/V₂ that takes the gas from T₁ to T₂ the same way. */
export const isentropicRatio = (g, T1, T2) => exp((free(g, T2) - free(g, T1)) / g.R);

/**
 * The same gas with c_v held at its value at the bottom of the fitted range when it gets colder. A
 * rebound can dip there for a moment. For air near 200 K, c_v is flat at 5R/2 within half a percent.
 */
export function belowRange(g) {
  const low = g.T_low;
  const [cv, u] = [g.cv(low), g.u(low)];
  return { ...g, cv: (T) => (T < low ? cv : g.cv(T)), u: (T) => (T < low ? u + cv * (T - low) : g.u(T)) };
}

/** How far through a stroke of `tau` seconds the piston is, starting and stopping gently. */
const eased = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : (1 - cos(PI * x)) / 2);
const easedRate = (x) => (x <= 0 || x >= 1 ? 0 : (PI / 2) * sin(PI * x));

/**
 * One stroke from V₁ to V₂ in `tau` seconds, then the piston held for `hold` seconds.
 * m c_v dT = −P dV − UA (T − T_wall) dt. `at(t)` gives { V, T, p, W, Q }.
 */
export function stroke({ g, m, T1, V1, V2, tau, UA, Tw, hold = 0 }, n = 600) {
  const V = (t) => V1 + (V2 - V1) * eased(t / tau);
  const dV = (t) => ((V2 - V1) * easedRate(t / tau)) / tau;
  const rates = (t, [T]) => {
    const work = ((m * g.R * T) / V(t)) * dV(t);
    const heat = UA * (Tw - T);
    return [(heat - work) / (m * g.cv(T)), work, heat];
  };
  const move = integrate(rates, 0, [T1, 0, 0], tau, n);
  const rest = hold > 0 ? integrate(rates, tau, move.end, tau + hold, n) : null;
  const read = ({ ts, ys }, t) => {
    const x = ((t - ts[0]) / (ts.at(-1) - ts[0])) * (ts.length - 1);
    const i = min(ts.length - 2, max(0, Math.floor(x)));
    const h = ts[i + 1] - ts[i];
    const f = min(1, max(0, x - i));
    // Cubic between the steps, with the slopes the equation gives.
    const [a, b] = [rates(ts[i], ys[i]), rates(ts[i + 1], ys[i + 1])];
    const [T, W, Q] = ys[i].map((y, k) => y * (1 + 2 * f) * (1 - f) ** 2 + h * a[k] * f * (1 - f) ** 2 + ys[i + 1][k] * f * f * (3 - 2 * f) + h * b[k] * f * f * (f - 1));
    return { t, V: V(t), T, p: (m * g.R * T) / V(t), W, Q };
  };
  return { end: tau + hold, at: (t) => (t <= tau || !rest ? read(move, min(t, tau)) : read(rest, min(t, tau + hold))) };
}

/** The temperature `stroke` reaches at time t by another route: the entropy changes only by the heat that crosses the wall. */
export function strokeByEntropy({ g, m, T1, V1, V2, tau, UA, Tw }, t, n = 900) {
  let T = T1;
  const V = (x) => V1 + (V2 - V1) * eased(x / tau);
  const temperature = (x, s) => (T = fromFree(g, s - g.R * log(V(x)), T));
  const rate = (x, s) => { const now = temperature(x, s); return (UA * (Tw - now)) / (m * now); };
  const start = free(g, T1) + g.R * log(V1);
  const first = integrate(rate, 0, start, min(t, tau), n).end;
  const last = t > tau ? integrate(rate, tau, first, t, n).end : first;
  return temperature(t, last);
}

/**
 * A free piston, moved on by dt. The gas pushes out, the air outside pushes in, and the seal drags.
 * `y` is { V, w, T, W, Q } with w = dV/dt. `most` is the stop at the open end.
 */
export function stepPiston({ g, m, UA, Tw, area, mass, drag, outside, most }, y, dt) {
  const cold = belowRange(g);
  const n = max(1, Math.ceil(dt / 5e-4));
  const rates = (_, [V, w, T]) => {
    const p = (m * g.R * T) / V;
    const heat = UA * (Tw - T);
    return [w, ((p - outside) * area * area - drag * w) / mass, (heat - p * w) / (m * cold.cv(T)), p * w, heat];
  };
  let [V, w, T, W, Q] = integrate(rates, 0, [y.V, y.w, y.T, y.W, y.Q], dt, n).end;
  if (V > most) {
    // The stop takes the blow. The last sliver of travel does no work worth counting.
    V = most;
    w = min(0, -0.2 * w);
  }
  return { V, w, T, W, Q };
}

/**
 * A tank of heat capacity C in a room at Ta, losing UA (T − Ta). The element runs at `power` until the
 * water reaches `set`, and starts again `band` below it. It is held off for the first `off` seconds.
 * Every stretch is an exact exponential. `at(t)` gives { T, put, lost, on }.
 */
export function tankHistory({ C, UA, Ta, T0, set, band, power, off = 0 }, end) {
  const list = [];
  const run = (a, x) => {
    if (!UA) return { T: a.T + (a.P * x) / C, lost: 0 };
    const Tinf = Ta + a.P / UA;
    const e = exp((-UA * x) / C);
    return { T: Tinf + (a.T - Tinf) * e, lost: UA * (Tinf - Ta) * x + (a.T - Tinf) * C * (1 - e) };
  };
  /** Seconds until a stretch reaches T, or Infinity. */
  const until = (a, T) => {
    if (!UA) { const x = ((T - a.T) * C) / a.P; return a.P && x > 0 ? x : Infinity; }
    const Tinf = Ta + a.P / UA;
    const f = (T - Tinf) / (a.T - Tinf);
    return f > 0 && f < 1 ? (-C / UA) * log(f) : Infinity;
  };
  let a = { t: 0, T: T0, put: 0, lost: 0, P: !off && T0 < set ? power : 0 };
  while (a.t < end && list.length < 4000) {
    list.push(a);
    const wait = a.t < off;
    const x = wait ? off - a.t : until(a, a.P ? set : set - band);
    if (!(a.t + x < end)) break;
    const r = run(a, x);
    const T = wait ? r.T : a.P ? set : set - band;
    a = { t: a.t + x, T, put: a.put + a.P * x, lost: a.lost + r.lost, P: wait ? (T <= set - band ? power : 0) : a.P ? 0 : power };
  }
  return {
    list,
    at(t) {
      const s = list.findLast((q) => q.t <= t) || list[0];
      const r = run(s, t - s.t);
      return { t, T: r.T, put: s.put + s.P * (t - s.t), lost: s.lost + r.lost, on: s.P > 0 };
    },
  };
}

/** Two bodies of heat capacity C₁ and C₂ joined by a conductance G, t seconds after they touch. Q is what has crossed from the first. */
export function equilibrate({ C1, T1, C2, T2, G }, t) {
  const Tf = (C1 * T1 + C2 * T2) / (C1 + C2);
  const e = exp(-G * (1 / C1 + 1 / C2) * t);
  const a = Tf + (T1 - Tf) * e;
  return { Tf, T1: a, T2: Tf + (T2 - Tf) * e, Q: C1 * (T1 - a), time: (C1 * C2) / (G * (C1 + C2)) };
}

/**
 * `equilibrate` for a hot part in water that may boil: at Tb the water stops warming and the heat makes
 * steam instead, `latent` joules to the kilogram. The steam stays part of the system. `startsAt` is when
 * boiling starts.
 */
export function quench(p, t) {
  const { C1, T1, C2, T2, G, Tb, latent } = p;
  const plain = equilibrate(p, t);
  if (plain.Tf <= Tb) return { ...plain, boiled: 0, startsAt: Infinity };
  const startsAt = -plain.time * log((plain.Tf - Tb) / (plain.Tf - T2));
  if (t <= startsAt) return { ...plain, Tf: Tb, boiled: 0, startsAt };
  const hot = equilibrate(p, startsAt).T1;
  const now = Tb + (hot - Tb) * exp((-G * (t - startsAt)) / C1);
  const Q = C1 * (T1 - now);
  return { ...plain, Tf: Tb, T1: now, T2: Tb, Q, boiled: (Q - C2 * (Tb - T2)) / latent, startsAt };
}

/**
 * Any force as a row of short pushes. A push f Δτ at time τ gives the mass a speed f Δτ / m, and
 * what follows is the free motion h(t − τ). Adding them up is variation of parameters. No drawing.
 */
import { exponentialOscillator, freeOscillator, quadraticParticular } from '@flux/subjects/math/oscillator.js';
import { repeatedForced, secantForced } from '@flux/subjects/math/ode-methods.js';
import { integrate } from '@flux/subjects/math/ode.js';

export const PUSHES = 12;
/** The free motion left by a unit push. */
export const kernel = (s, t) => (t < 0 ? 0 : freeOscillator(s.m, s.c, s.k, 0, 1 / s.m, t).x);

/** Each kind of force: its value, how long it is followed, and its closed response where one exists. */
const FORCES = {
  record: { f: recorded, lasts: (s) => s.D, follow: (s) => 2 * s.D },
  exponential: { f: (s, t) => s.F * Math.exp(s.w * t), lasts: (s) => 3 / Math.sqrt(s.k / s.m), closed: (s, t) => exponentialOscillator(s.m, s.c, s.k, s.F, s.w, s.x0, s.v0, t) },
  polynomial: { f: (s, t) => s.F * t * t + s.F1 * t + s.F0, lasts: () => 2, closed: (s, t) => quadraticParticular(s.m, s.c, s.k, s.F, s.F1, s.F0, t) },
  secant: { f: (s, t) => 1 / Math.cos(t), lasts: () => 1.5, closed: (s, t) => named(secantForced(s.x0, s.v0, t)) },
  repeated: { f: (s, t) => Math.exp(t) / t, lasts: () => 2, closed: (s, t) => named(repeatedForced(s.t0, s.x0, s.v0, t)) },
};
const kind = (s) => FORCES[s.mode];
const named = (r) => ({ ...r, x: r.y });
export const force = (s, t) => kind(s).f(s, t);
export const lasts = (s) => kind(s).lasts(s);
export const ends = (s) => (s.t0 || 0) + (kind(s).follow || kind(s).lasts)(s);
export const isPushes = (s) => !!kind(s);

/** A measured force: straight lines between samples taken in the middle of equal steps. */
function recorded(s, t) {
  const n = s.samples.length;
  const u = (t / s.D) * n - 0.5;
  if (t <= 0 || t >= s.D) return 0;
  const i = Math.floor(u);
  const a = i < 0 ? 0 : s.samples[i];
  const b = i + 1 > n - 1 ? 0 : s.samples[i + 1];
  if (i < 0) return b * (t / (s.D / n / 2));
  if (i === n - 1) return a * ((s.D - t) / (s.D / n / 2));
  return a + (u - i) * (b - a);
}
export const moments = (s) => Array.from({ length: PUSHES }, (_, i) => (s.t0 || 0) + ((i + 0.5) * lasts(s)) / PUSHES);

/** x(t) = free motion + ∫ h(t − τ) f(τ) dτ, by Simpson's rule between the kinks of the force. */
export function convolve(s, t) {
  const t0 = s.t0 || 0;
  const free = freeOscillator(s.m, s.c, s.k, s.x0, s.v0, t - t0);
  const D = lasts(s);
  const cuts = [t0, ...moments(s), t0 + D].filter((q) => q < t);
  cuts.push(Math.min(t, t0 + D));
  let x = 0;
  let v = 0;
  for (let i = 1; i < cuts.length; i++) {
    const h = (cuts[i] - cuts[i - 1]) / 24;
    for (let j = 0; j <= 24; j++) {
      const q = cuts[i - 1] + j * h;
      const w = ((j === 0 || j === 24 ? 1 : j % 2 ? 4 : 2) * h) / 3;
      const r = freeOscillator(s.m, s.c, s.k, 0, 1 / s.m, t - q);
      const f = force(s, q);
      x += w * r.x * f;
      v += w * r.v * f;
    }
  }
  return { ...free, x: free.x + x, v: free.v + v, free: free.x };
}
export const respond = (s, t) => (kind(s).closed ? { ...kind(s).closed(s, t), free: convolve(s, t).free } : convolve(s, t));

/** The whole motion as a table, for drawing. */
export function table(s, n = 480) {
  const t0 = s.t0 || 0;
  const T = ends(s);
  const { ys } = integrate((t, [x, v]) => [v, (force(s, t) - s.c * v - s.k * x) / s.m], t0, [s.x0, s.v0], T, n);
  return (t) => {
    const u = ((t - t0) / (T - t0)) * n;
    const i = Math.max(0, Math.min(n - 1, Math.floor(u)));
    const f = Math.max(0, Math.min(1, u - i));
    return { x: ys[i][0] + f * (ys[i + 1][0] - ys[i][0]), v: ys[i][1] + f * (ys[i + 1][1] - ys[i][1]) };
  };
}
/** What each push leaves at time t. */
export const parts = (s, t) => moments(s).map((q) => force(s, q) * (lasts(s) / PUSHES) * kernel(s, t - q));

/**
 * What gravity does to a body of some size (AST 3113 unit 2).
 *
 * Tide. The pull of a planet falls with distance, so the near side of a moon is pulled harder than its middle. Over
 * the moon's own surface gravity the difference is 2(ρ_planet/ρ_moon)(R/d)³.
 *
 * Roche limit. A liquid moon that keeps one face to its planet settles into an ellipsoid with axes a > b > c. Its own
 * potential inside is −πGρ(A₁x² + A₂y² + A₃z²). On the surface that, the tide and the spin must add to a constant:
 *   (A₁ − 3μ/2)a² = A₂b² = (A₃ + μ/2)c²,   μ = Ω²/(πGρ) = (4/3)(ρ_planet/ρ_moon)(R/d)³.
 * No shape exists past μ = 0.0901. That is d = 2.455 R(ρ_planet/ρ_moon)^(1/3).
 *
 * Hill sphere. Close to a small planet the moon obeys Hill's equations. In units of the Hill radius, with one year
 * equal to 2π:  ẍ = 2ẏ + 3x − 3x/r³,  ÿ = −2ẋ − 3y/r³. The quantity 3x² + 6/r − v² is kept.
 *
 * Meetings. Jupiter and an asteroid line up every S = 1/(1/P − 1/P_J). The place moves on by 360° S/P_J each time.
 */
import { TAU, off } from './orbits.js';

const { PI, abs, max, min, sqrt, cbrt, hypot } = Math;

/** A₁, A₂, A₃ for semi-axes a, b, c, by a substitution that makes the range finite. They add to 2. */
function pulls(a, b, c, n = 80) {
  const s = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const u = (t / (1 - t)) ** 2;
    const du = (2 * t) / (1 - t) ** 3 / n;
    const d = sqrt((a * a + u) * (b * b + u) * (c * c + u));
    [a, b, c].forEach((q, k) => { s[k] += ((a * b * c) / ((q * q + u) * d)) * du; });
  }
  return s;
}
/** The ellipsoid whose middle axis is b (a = 1): its c and its μ. */
function shapeAt(b) {
  let [lo, hi] = [0.3, 1];
  let mu = 0;
  let A;
  for (let i = 0; i < 40; i++) {
    const c = (lo + hi) / 2;
    A = pulls(1, b, c);
    mu = (A[0] - A[1] * b * b) / 1.5;
    if ((A[2] + mu / 2) * c * c > A[1] * b * b) hi = c; else lo = c;
  }
  return { b, c: (lo + hi) / 2, mu, sum: A[0] + A[1] + A[2] };
}
const SHAPES = [];
for (let b = 1; b > 0.48; b -= 0.01) { const s = shapeAt(b); if (SHAPES.length && s.mu < SHAPES.at(-1).mu) break; SHAPES.push(s); }
/** The largest μ, from a parabola through the top three, and the distance it stands for. */
export const MU_MOST = (() => { const b = SHAPES.at(-1).b; const [p, q, r] = [b + 0.01, b, b - 0.01].map((x) => shapeAt(x).mu); return q - (r - p) ** 2 / (8 * (r - 2 * q + p)); })();
export const LIQUID = cbrt(4 / 3 / MU_MOST);
/** A loose stone on the near side of a stiff moon that does not spin lifts off here. */
export const STIFF = cbrt(2);

/** Axes of the liquid moon at the strain μ, for a ball of radius 1. Null when nothing holds. */
export function axes(mu) {
  if (mu >= SHAPES.at(-1).mu) return mu < MU_MOST ? scaled(SHAPES.at(-1)) : null;
  const i = SHAPES.findIndex((s) => s.mu > mu);
  const [p, q] = [SHAPES[max(0, i - 1)], SHAPES[i]];
  const t = i ? (mu - p.mu) / (q.mu - p.mu) : 0;
  return scaled({ b: p.b + t * (q.b - p.b), c: p.c + t * (q.c - p.c) });
}
const scaled = ({ b, c }) => { const k = 1 / cbrt(b * c); return [k, b * k, c * k]; };

/** `d` is in planet radii and `dense` is planet density over moon density. */
export function tide({ d, dense }) {
  const ratio = (2 * dense) / d ** 3;
  const mu = ((4 / 3) * dense) / d ** 3;
  // The same from two pulls, near side less middle, for a moon a millionth of the distance across.
  const e = 1e-5;
  const pull = (x) => dense / x ** 2;
  const two = (pull(d * (1 - e)) - pull(d * (1 + e))) / (2 * e * d);
  return { d, dense, ratio, mu, liquid: LIQUID * cbrt(dense), stiff: STIFF * cbrt(dense), axes: axes(mu), holds: mu < MU_MOST, gap: max(off(ratio, two), off(SHAPES[20].sum, 2)) };
}

export const hillRadius = (a, m, M) => a * cbrt(m / (3 * M));
/** Distance of the balance point between planet and star, by halving, for a planet of mass ratio q. In units of a. */
export function balancePoint(q) {
  const f = (x) => 1 / (1 - x) ** 2 - q / x ** 2 - (1 - x * (1 + q)) ;
  let [lo, hi] = [1e-6, 0.5];
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; }
  return (lo + hi) / 2;
}
const YEARS = 12;
/** Runs a moon let go at `f` Hill radii on a circle, for 12 of the planet's years. `way` is 1 with the planet, −1 against. */
export function leash(f, way, keep = false) {
  const v0 = sqrt(3 / f) * way;
  let s = [0, f, -v0 + f, 0];
  const go = ([x, y, u, w]) => { const k = 3 / hypot(x, y) ** 3; return [u, w, 2 * w + 3 * x - k * x, -2 * u - k * y]; };
  const C = ([x, y, u, w]) => 3 * x * x + 6 / hypot(x, y) - u * u - w * w;
  const c0 = C(s);
  const path = [[s[0], s[1]]];
  let t = 0;
  let out = null;
  let fell = false;
  let drift = 0;
  let n = 0;
  while (t < YEARS * TAU) {
    const r = hypot(s[0], s[1]);
    if (r > 3) { out = t / TAU; break; }
    if (r < 0.03) { out = t / TAU; fell = true; break; }
    const h = min(0.02, 0.022 * r ** 1.5);
    const k1 = go(s);
    const k2 = go(s.map((q, i) => q + (h / 2) * k1[i]));
    const k3 = go(s.map((q, i) => q + (h / 2) * k2[i]));
    const k4 = go(s.map((q, i) => q + h * k3[i]));
    s = s.map((q, i) => q + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    t += h;
    if (keep && ++n % 3 === 0 && path.length < 2600) path.push([s[0], s[1]]);
    drift = max(drift, abs(C(s) - c0) / abs(c0));
  }
  return { out, fell, path, drift };
}
const memo = new Map();
export function moonRun({ f, way }) {
  const key = `${f.toFixed(4)}|${way}`;
  if (!memo.has(key)) { if (memo.size > 200) memo.clear(); memo.set(key, leash(f, way, true)); }
  const r = memo.get(key);
  // The month on a circle, in planet years: (f³/3)^½.
  return { f, way, ...r, stays: r.out === null, month: sqrt(f ** 3 / 3), years: YEARS, gap: r.drift };
}

export const JUPITER = { a: 5.2038, P: 5.2038 ** 1.5 };
const MEET = 24;
export function meetings({ a }) {
  const P = a ** 1.5;
  const S = 1 / (1 / P - 1 / JUPITER.P);
  const step = (360 * S) / JUPITER.P;
  const places = Array.from({ length: MEET }, (_, i) => (i * step) % 360);
  const sorted = [...places].sort((p, q) => p - q);
  let widest = 360 - sorted.at(-1) + sorted[0];
  for (let i = 1; i < MEET; i++) widest = max(widest, sorted[i] - sorted[i - 1]);
  // Second route: step both round and wait for the asteroid to gain a full turn.
  let [lo, hi] = [0, 200];
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (TAU * m * (1 / P - 1 / JUPITER.P) > TAU) hi = m; else lo = m; }
  return { a, P, S, ratio: JUPITER.P / P, step, turn: step % 360, places, widest, gap: off(S, lo) };
}
export const resonance = (p, q) => JUPITER.a * (q / p) ** (2 / 3);

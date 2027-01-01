/**
 * The center (AST 3303, unit 4): a star's orbit round a dark mass, light round a black hole that does not turn, and
 * the distance at which a star is pulled apart. Each result carries `gap`, its distance from a second route.
 */
import { AU_KM, C_KMS, G_SI, M_SUN, PC_KM, R_SUN_KM, YEAR_S, apart, bisect, simpson } from './galaxy-units.js';

const { PI, sqrt, sin, cos, hypot, max, abs, cbrt } = Math;
/** km/s for one AU a year. */
export const AU_YEAR = AU_KM / YEAR_S;
/** Radius of a black hole that does not turn, km, for M Suns. */
export const horizon = (M) => (2 * G_SI * M * M_SUN) / (C_KMS * 1e3) ** 2 / 1e3;
/** Microarcseconds in a radian. */
export const UAS = (180 / PI) * 3600 * 1e6;

/** Angle from the mean place, for a fraction f of the period: Kepler's equation. */
export function anomaly(f, e) {
  const m = 2 * PI * (f - Math.round(f));
  let E = e < 0.8 ? m : PI * Math.sign(m || 1);
  for (let i = 0; i < 60; i++) { const d = (E - e * sin(E) - m) / (1 - e * cos(E)); E -= d; if (abs(d) < 1e-14) break; }
  return E;
}
/** Place on the orbit, AU, with the dark mass at the origin and the closest point at positive x. */
export function place({ a, e, P }, t) { const E = anomaly(t / P, e); return [a * (cos(E) - e), a * sqrt(1 - e * e) * sin(E)]; }
/** a in AU, P in years, t in years since the closest pass. */
export function orbit({ a, e, P, t }) {
  const M = a ** 3 / P ** 2;
  const [x, y] = place({ a, e, P }, t);
  const r = hypot(x, y);
  const GM = 4 * PI * PI * M;
  const v = sqrt(GM * (2 / r - 1 / a)) * AU_YEAR;
  const near = a * (1 - e);
  const top = sqrt(GM * (2 / near - 1 / a)) * AU_YEAR;
  // Again: watch the star three times, a moment apart, and weigh the mass from the bend in its path.
  const h = (P * (r / a) ** 1.5) / 4000;
  const [p, q] = [place({ a, e, P }, t - h), place({ a, e, P }, t + h)];
  const pull = hypot(p[0] + q[0] - 2 * x, p[1] + q[1] - 2 * y) / h ** 2;
  const seen = (hypot(q[0] - p[0], q[1] - p[1]) / (2 * h)) * AU_YEAR;
  return { a, e, P, t, M, x, y, r, v, near, far: a * (1 + e), top, rs: horizon(M) / AU_KM, gap: max(apart(M, (pull * r * r) / (4 * PI * PI)), apart(v, seen)) };
}

/** Aim, in horizon radii, at which light is caught: the largest value of u²(1 − u) is 4/27. */
export const EDGE = sqrt(27 / 4);
/** Light aimed b horizon radii to one side of the hole. Returns its path, whether it falls in, and how far it turns. */
export function ray(b, step = 0.01, keep = 4) {
  let [u, w, a] = [0, 1 / b, 0];
  const pts = [];
  const f = (x) => 1.5 * x * x - x;
  for (let i = 0; i < 6000; i++) {
    const [k1, l1] = [w, f(u)];
    const [k2, l2] = [w + (step / 2) * l1, f(u + (step / 2) * k1)];
    const [k3, l3] = [w + (step / 2) * l2, f(u + (step / 2) * k2)];
    const [k4, l4] = [w + step * l3, f(u + step * k3)];
    const un = u + (step / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    const wn = w + (step / 6) * (l1 + 2 * l2 + 2 * l3 + l4);
    if (un <= 0) return { pts, falls: false, turn: a + (step * u) / (u - un) - PI };
    [u, w, a] = [un, wn, a + step];
    if (keep && i % keep === 0) pts.push([-cos(a) / u, sin(a) / u]);
    if (u >= 1) return { pts, falls: true, turn: a };
  }
  return { pts, falls: true, turn: a };
}
/** The same turn from an integral over the distance, for light that gets away. */
export function turnBySum(b) {
  const u1 = bisect((u) => u * u * (1 - u) - 1 / (b * b), 0, 2 / 3, 100);
  // 1/b² − u² + u³ with (u1 − u) taken out, and u = u1(1 − s²).
  const g = (s) => { const u = u1 * (1 - s * s); return (2 * u1) / sqrt(u1 * (u1 + u - (u1 * u1 + u1 * u + u * u))); };
  return { turn: 2 * simpson(g, 0, 1, 600) - PI, closest: 1 / u1 };
}
export function shadow({ logM, logD, b }) {
  const [M, D] = [10 ** logM, 10 ** logD];
  const rs = horizon(M);
  const km = D * 1e3 * PC_KM;
  const size = ((2 * EDGE * rs) / km) * UAS;
  const light = ray(b);
  const sum = b > EDGE * 1.01 ? turnBySum(b) : null;
  return { M, D, b, rs, au: rs / AU_KM, size, edge: EDGE, falls: b < EDGE, turn: (light.turn * 180) / PI, closest: sum?.closest ?? null, gap: sum ? abs(light.turn - sum.turn) / max(1, sum.turn) : light.falls ? 0 : 1, minute: (rs / C_KMS) / 60 };
}

/** Radius of a star of m Suns on the main sequence, in Suns: a round rule. */
export const starRadius = (m) => m ** 0.8;
/** Distance, km, at which the pull apart matches the star's own gravity: 2GMR/r³ = Gm/R². */
export const tornAt = (M, m) => starRadius(m) * R_SUN_KM * cbrt((2 * M) / m);
export function torn({ logM, logm, x }) {
  const [M, m] = [10 ** logM, 10 ** logm];
  const rt = tornAt(M, m);
  const rs = horizon(M);
  const R = starRadius(m) * R_SUN_KM;
  // Again: pull on the near side less pull on the far side, halved, against the star's own pull.
  const again = bisect((lr) => { const r = 10 ** lr; return (1 / (r - R) ** 2 - 1 / (r + R) ** 2) * M / 2 - m / R ** 2; }, Math.log10(R * 1.5), 14, 100);
  const limit = bisect((lm) => tornAt(10 ** lm, m) - horizon(10 ** lm), 4, 12, 80);
  return { M, m, R, rt, rs, au: rt / AU_KM, rsau: rs / AU_KM, ratio: rt / rs, d: x * rt, x, limit: 10 ** limit, torn: x <= 1 && x * rt > rs, gone: x * rt <= rs, seen: rt > rs, gap: apart(rt, 10 ** again) };
}
/** Largest hole that tears a star before swallowing it, by algebra: the check on `limit`. */
export const largest = (m) => sqrt(2 / m) * ((starRadius(m) * R_SUN_KM) / horizon(1)) ** 1.5;

/**
 * Star birth: when a cloud falls in, how dust hides it, and how a young star shrinks to the main sequence.
 * Units: particles per cm³, kelvins, Suns, years. Each number has a second route, used by the tests.
 */
import { radius } from './starlight.js';
import { leak, surfaceOf } from './stellar.js';

const { PI, sqrt, cbrt, log } = Math;
const G = 6.6743e-11;
const K = 1.380649e-23;
const MH = 1.6735575e-27;
const M_SUN = 1.98841e30;
const R_SUN = 6.957e8;
const L_SUN = 3.828e26;
const SIGMA = 5.670374e-8;
const YEAR = 3.15576e7;
export const LIGHT_YEAR = 9.4607e15;
/** Average mass of a particle in cold gas of hydrogen molecules and helium, in hydrogen masses. */
export const COLD = 2.33;

/** kg/m³ from particles per cm³. */
export const densityOf = (n, mu = COLD) => n * 1e6 * mu * MH;
/** The least mass that falls in, in Suns: twice the heat energy equals the energy of its own pull. */
export const jeans = (n, T, mu = COLD) => ((5 * K * T) / (G * mu * MH)) ** 1.5 * sqrt(3 / (4 * PI * densityOf(n, mu))) / M_SUN;
/** The same by weighing the two energies for one ball after another. */
export function jeansByEnergy(n, T, mu = COLD) {
  const rho = densityOf(n, mu);
  const over = (M) => { const R = cbrt((3 * M) / (4 * PI * rho)); return (0.6 * G * M * M) / R - (3 * M * K * T) / (mu * MH); };
  let [lo, hi] = [1e24, 1e42];
  for (let i = 0; i < 90; i++) { const M = sqrt(lo * hi); if (over(M) < 0) lo = M; else hi = M; }
  return lo / M_SUN;
}
/** Time to fall to the middle with no push back, in years. */
export const fallTime = (n, mu = COLD) => sqrt((3 * PI) / (32 * G * densityOf(n, mu))) / YEAR;
export function fallBySteps(n, mu = COLD, steps = 4000) {
  const rho = densityOf(n, mu); const gm = (4 / 3) * PI * G * rho; let t = 0; // start radius 1
  for (let i = 0; i < steps; i++) { const a = ((i + 0.5) / steps) * (PI / 2); const r = Math.cos(a) ** 2; t += (2 * Math.cos(a) * Math.sin(a) * (PI / 2 / steps)) / sqrt(2 * gm * (1 / r - 1)); }
  return t / YEAR;
}
export function cloud({ logN, T, logM }) {
  const n = 10 ** logN; const M = 10 ** logM; const need = jeans(n, T);
  const R = cbrt((3 * M * M_SUN) / (4 * PI * densityOf(n))) / LIGHT_YEAR;
  return { n, M, need, falls: M > need, R, time: fallTime(n), parts: M / need, gap: Math.abs(jeansByEnergy(n, T) / need - 1) };
}

/** Magnitudes of dimming at a wavelength in nm, from the dimming in green light. */
export const dimming = (nm, AV) => AV * (550 / nm) ** 1.25;
export const passes = (mag) => 10 ** (-0.4 * mag);
/** The share that gets through, a thin slab at a time. */
export function passesBySlabs(mag, n = 20000) { let left = 1; const tau = (mag * log(10)) / 2.5 / n; for (let i = 0; i < n; i++) left -= left * tau; return left; }
export function dust({ nm, AV }) {
  const mag = dimming(nm, AV); const through = passes(mag); const green = passes(AV);
  return { mag, through, green, gain: through / green, gap: Math.abs(log(passesBySlabs(mag)) - log(through)) / Math.max(1, mag) };
}

/** Surface of a young star that is stirred all through: nearly the same whatever its size. */
export const youngHeat = (M) => 4000 * M ** 0.1;
const SHARE = 3 / 7; // of GM²/R, for a star stirred all through: half of 6/7
/** The road of a young star: down at steady heat, then across at steady light. */
export function road(M) {
  const T = youngHeat(M); const L = leak(M); const end = { T: surfaceOf(M), L, R: radius(surfaceOf(M), L) };
  const corner = Math.max(end.R, radius(T, L));
  const A = (M * M * G * M_SUN ** 2) / (28 * PI * SIGMA * T ** 4 * R_SUN ** 3) / YEAR; // years at 1 Sun of radius
  const down = A / corner ** 3;
  const across = end.T > T && corner > end.R ? (0.75 * G * (M * M_SUN) ** 2 * (1 / end.R - 1 / corner)) / (R_SUN * L * L_SUN) / YEAR : 0;
  return { T, A, corner, down, across, end, total: down + across };
}
export function young({ logM, logT }) {
  const M = 10 ** logM; const w = road(M); const t = 10 ** logT;
  let R; let T; let L; let stage;
  if (t < w.down) { R = cbrt(w.A / t); T = w.T; L = R * R * (T / 5772) ** 4; stage = 'down'; }
  else if (t < w.total) { const u = (t - w.down) / w.across; R = 1 / (1 / w.corner + u * (1 / w.end.R - 1 / w.corner)); L = leak(M); T = 5772 * (L / (R * R)) ** 0.25; stage = 'across'; }
  else { ({ R, T, L } = w.end); stage = 'done'; }
  return { M, t, R, T, L, stage, ...{ total: w.total, down: w.down, end: w.end }, gap: Math.abs(log(downBySteps(M, w.corner) / w.down)) };
}
/** Years to shrink to a radius, by paying for the light a little at a time. */
export function downBySteps(M, to, from = 400, n = 3000) {
  const T = youngHeat(M); let t = 0; const q = (to / from) ** (1 / n);
  for (let i = 0; i < n; i++) { const a = from * q ** i; const b = a * q; const mid = sqrt(a * b) * R_SUN; const paid = (SHARE * G * (M * M_SUN) ** 2 * (1 / b - 1 / a)) / R_SUN; t += paid / (4 * PI * mid * mid * SIGMA * T ** 4); }
  return t / YEAR;
}
/** How many stars lie above m for each star above 1 Sun, and the same by adding up. The count goes as m^(−2.35). */
export const above = (m) => m ** -1.35;
export function aboveBySum(m, n = 20000) {
  const sum = (lo) => { const r = (1e5 / lo) ** (1 / n); let s = 0; for (let i = 0; i < n; i++) { const a = lo * r ** i; s += (a * sqrt(r)) ** -2.35 * a * (r - 1); } return s; };
  return sum(m) / sum(1);
}

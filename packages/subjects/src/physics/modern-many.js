/**
 * Many particles, for the Modern Physics course: gas speeds, filled levels, lasers and semiconductors.
 * Each model finds its answer twice, and `gap` is the disagreement.
 */
import { gapOf } from './modern-relativity.js';
import { HC } from './modern-light.js';
import { HBARC } from './modern-waves.js';

const { sqrt, abs, max, exp, log, PI } = Math;
/** Boltzmann's constant in eV/K, and in J/K. */
export const KEV = 8.617333262e-5;
export const KJ = 1.380649e-23;
const AMU = 1.66053906892e-27;
export const GASES = { hydrogen: 2.016, helium: 4.0026, nitrogen: 28.014, carbon: 44.009, rubidium: 86.909 };
export const massOf = (gas) => GASES[gas] * AMU;

/** The share of a three-dimensional gas that is faster than x times its most likely speed, by adding up the curve. */
const bell = (x) => (4 / sqrt(PI)) * x * x * exp(-x * x);
export function erfc(x) {
  // A continued fraction for large x and a power series for small x.
  if (x < 2) { let [term, sum] = [x, x]; for (let n = 1; n < 80; n++) { term *= (-x * x) / n; sum += term / (2 * n + 1); } return 1 - (2 / sqrt(PI)) * sum; }
  let f = 0;
  for (let n = 60; n > 0; n--) f = n / 2 / (x + f);
  return exp(-x * x) / sqrt(PI) / (x + f);
}
/** Gas molecules at `T` kelvin. `v` is a speed we ask about, in m/s. */
export function gas({ gas: kind = 'nitrogen', T = 300, v = 800 }) {
  const m = massOf(kind);
  const likely = sqrt((2 * KJ * T) / m);
  const x = v / likely;
  const faster = erfc(x) + (2 / sqrt(PI)) * x * exp(-x * x);
  const N = 4000; const end = x + 8; let [sum, all, mean, square] = [0, 0, 0, 0];
  for (let i = 0; i < N; i++) { const a = x + ((end - x) * (i + 0.5)) / N; sum += (bell(a) * (end - x)) / N; const b = (9 * (i + 0.5)) / N; all += (bell(b) * 9) / N; mean += (b * bell(b) * 9) / N; square += (b * b * bell(b) * 9) / N; }
  const ave = sqrt((8 * KJ * T) / (PI * m));
  const rms = sqrt((3 * KJ * T) / m);
  return { m, likely, ave, rms, x, faster, density: bell(x) / likely, peak: bell(1) / likely, K: 1.5 * KEV * T, gap: max(gapOf(faster, sum), gapOf(ave, mean * likely), gapOf(rms, sqrt(square) * likely), abs(all - 1)) };
}

/** Mean number in one state at `E` eV from the chemical potential, for the three kinds of particle. */
export function mean(kind, E, T) {
  const x = E / (KEV * T);
  return kind === 'fermi' ? 1 / (exp(x) + 1) : kind === 'bose' ? 1 / (exp(x) - 1) : exp(-x);
}
export function occupancy({ kind = 'fermi', E = 0.05, T = 300 }) {
  const e = kind === 'bose' ? max(1e-3, E) : E;
  const x = e / (KEV * T);
  const n = mean(kind, e, T);
  // Second way: weigh each possible number of particles in the state and take the average.
  let [top, below] = [0, 0]; let weight = 1;
  const most = kind === 'fermi' ? 1 : kind === 'bose' ? 40 / x + 5 : 60 + 4 * exp(-x);
  for (let k = 0; k <= most; k++) { top += k * weight; below += weight; weight *= kind === 'classic' ? exp(-x) / (k + 1) : exp(-x); }
  return { x, n, kT: KEV * T, classic: exp(-x), gap: kind === 'classic' && x < -5 ? 0 : gapOf(n, top / below) };
}
/** Fermi energy in eV of a metal with `n` free electrons in a cubic centimetre. */
export const fermiOf = (n) => (HBARC ** 2 * (3 * PI * PI * n * 1e-21) ** (2 / 3)) / (2 * 510998.95);

/** A rod between two mirrors. `up` percent of the atoms are in the upper level. A full rod adds `most` per cm. */
export function laser({ up = 60, L = 8, R = 50, most = 0.4, nm = 694.3, T = 300 }) {
  const g = most * (2 * (up / 100) - 1);
  const pass = exp(g * L);
  const round = pass * pass * (R / 100);
  // Second way: carry the light along the rod in short steps, out and back.
  let I = 1; const N = 4000;
  for (let i = 0; i < 2 * N; i++) { const h = L / N; I += h * g * (I + (h / 2) * g * I); if (i === N - 1) I *= R / 100; }
  const need = 50 * (1 + log(100 / R) / (2 * L) / most);
  return { g, pass, round, need, works: round > 1, warm: exp(-HC / nm / (KEV * T)), gap: gapOf(round, I) };
}

/** Semiconductors: gap in eV and the two effective masses that count the states. */
export const SEMI = { germanium: { gap: 0.67, e: 0.55, h: 0.37 }, silicon: { gap: 1.14, e: 1.09, h: 1.15 }, gallium: { gap: 1.43, e: 0.067, h: 0.45 } };
const states = (m, T) => 2.5094e19 * (m * (T / 300)) ** 1.5;
/** Free electrons in a cubic centimetre of the pure crystal. There are as many holes. */
export const pairs = (what, T) => sqrt(states(SEMI[what].e, T) * states(SEMI[what].h, T)) * exp(-SEMI[what].gap / (2 * KEV * T));
/** Carriers in a cubic centimetre. `logN` is the log of the number of donor atoms in the same volume, or 0 for none. */
export function semi({ what = 'silicon', T = 300, hf = 1.5, logN = 0 }) {
  const { gap: Eg, e, h } = SEMI[what];
  const kT = KEV * T;
  const [Nc, Nv] = [states(e, T), states(h, T)];
  const Nd = logN > 0 ? 10 ** logN : 0;
  const ni = pairs(what, T);
  const n = Nd / 2 + sqrt((Nd / 2) ** 2 + ni * ni);
  const p = (ni * ni) / n;
  // Second way: fill the states by Fermi's rule, and move the chemical potential until the charges balance.
  const fill = (N, d) => { let s = 0; const M = 400; for (let i = 0; i < M; i++) { const u = (12 * (i + 0.5)) / M; s += (2 * u * u / (1 + exp(u * u + d / kT)) * 12) / M; } return (N * 2 * s) / sqrt(PI); };
  let [a, b] = [0, Eg];
  for (let i = 0; i < 60; i++) { const mu = (a + b) / 2; if (fill(Nc, Eg - mu) - fill(Nv, mu) - Nd < 0) a = mu; else b = mu; }
  return { Eg, kT, ni, n, p, mu: a, nm: HC / Eg, light: HC / hf, takes: hf > Eg, left: hf - Eg, gap: max(gapOf(n, fill(Nc, Eg - a)), gapOf(p, fill(Nv, a))) };
}

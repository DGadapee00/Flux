/** Radioactive decay: the law, chains of two, tunneling alphas and the shape of a beta spectrum. */
import { rkDecay, simpson } from './foundations.js';
import { E2, HBARC } from './nuclear-nucleus.js';
import { qValue } from './nuclear-masses.js';

export const MIN = 60;
export const HOUR = 3600;
export const DAY = 86400;
export const YEAR = 3.15576e7;
/** Half-lives in seconds, from Wikipedia's "Isotopes of ..." tables (NUBASE 2020). */
export const HALF = {
  'H-3': 12.32 * YEAR, 'C-11': 20.34 * MIN, 'C-14': 5700 * YEAR, 'N-13': 9.965 * MIN, 'O-15': 122.27, 'F-18': 109.73 * MIN, 'Na-22': 2.602 * YEAR, 'Na-24': 14.956 * HOUR, 'Al-28': 2.245 * MIN, 'P-32': 14.269 * DAY, 'K-40': 1.248e9 * YEAR,
  'Co-60': 5.271 * YEAR, 'Sr-90': 28.91 * YEAR, 'Y-90': 64.05 * HOUR, 'Mo-99': 65.93 * HOUR, 'Tc-99m': 6.007 * HOUR, 'I-131': 8.025 * DAY, 'Cs-137': 30.04 * YEAR, 'Ba-137m': 2.552 * MIN, 'Au-198': 2.6946 * DAY,
  'Po-210': 138.38 * DAY, 'Po-212': 2.94e-7, 'Po-214': 1.635e-4, 'Po-218': 3.097 * MIN, 'Rn-222': 3.8215 * DAY, 'Ra-226': 1600 * YEAR, 'Th-230': 7.54e4 * YEAR, 'Th-232': 1.4e10 * YEAR, 'U-234': 2.455e5 * YEAR, 'U-235': 7.04e8 * YEAR, 'U-238': 4.463e9 * YEAR, 'Pu-238': 87.7 * YEAR, 'Pu-239': 24110 * YEAR, 'Am-241': 432.6 * YEAR,
};
const relGap = (a, b) => Math.abs(a - b) / Math.max(1e-30, Math.abs(a), Math.abs(b));

/** One nuclide. `x` is the time in half-lives. The second route steps dN/dt = −λN. */
export function decayOf({ half, x, N0 }) {
  const lambda = Math.LN2 / half;
  const left = Math.exp(-Math.LN2 * x);
  return { half, lambda, t: x * half, left, N: N0 * left, A: lambda * N0 * left, A0: lambda * N0, mean: 1 / lambda, gap: relGap(left, rkDecay(Math.LN2, x, 400)) };
}
/** A repeatable string of numbers between 0 and 1. */
export function chances(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** When each of n nuclei decays, in half-lives. Every one has the same chance in each moment, whatever its age. */
export function ages(n, seed) { const r = chances(seed); return Array.from({ length: n }, () => -Math.log2(1 - r())); }

/** Parent and daughter, starting with N0 parents and no daughters. Times in any one unit. */
export function twoStep({ T1, T2, N0 = 1, t, since = 0 }) {
  const [a, b] = [Math.LN2 / T1, Math.LN2 / T2];
  const parent = (s) => N0 * Math.exp(-a * s);
  /** Daughters at s, if the last were taken away at `since`. */
  const daughter = (s) => (s <= since ? 0 : (parent(since) * a * (Math.exp(-a * (s - since)) - Math.exp(-b * (s - since)))) / (b - a));
  return { a, b, parent, daughter, N1: parent(t), N2: daughter(t), A1: a * parent(t), A2: b * daughter(t), peak: since + Math.log(b / a) / (b - a) };
}
/** The same by small steps of dN₂/dt = aN₁ − bN₂, fourth order. */
export function twoStepNumeric({ T1, T2, N0 = 1, t, since = 0 }, n = 2000) {
  const [a, b] = [Math.LN2 / T1, Math.LN2 / T2];
  const span = Math.max(0, t - since);
  const h = span / n;
  let [x, y] = [N0 * Math.exp(-a * since), 0];
  const f = (p, q) => [-a * p, a * p - b * q];
  for (let i = 0; i < n; i++) {
    const k1 = f(x, y); const k2 = f(x + (h * k1[0]) / 2, y + (h * k1[1]) / 2); const k3 = f(x + (h * k2[0]) / 2, y + (h * k2[1]) / 2); const k4 = f(x + h * k3[0], y + h * k3[1]);
    x += (h * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0])) / 6; y += (h * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])) / 6;
  }
  return { N1: x, N2: y };
}

const M_ALPHA = 3727.379;
/** Depth of the well that holds the alpha, MeV. A usual round value. */
const WELL = 35;
/**
 * An alpha behind the Coulomb wall. `Z` and `A` are the daughter's, `Q` is the energy released in MeV.
 * The exponent is the WKB integral, in closed form and by adding up the wall in slices.
 */
export function alphaDecay({ Z, A, Q }) {
  const R = 1.2 * (Math.cbrt(A) + Math.cbrt(4));
  const mu = (M_ALPHA * A) / (A + 4);
  const height = (2 * Z * E2) / R;
  const out = (2 * Z * E2) / Q;
  const x = R / out;
  const scale = (2 * Math.sqrt(2 * mu * Q) * out) / HBARC;
  const G = scale * (Math.acos(Math.sqrt(x)) - Math.sqrt(x * (1 - x)));
  // r = out·cos²u takes the sharp end of the wall out of the integral.
  const G2 = simpson((u) => 2 * scale * Math.sin(u) ** 2, 0, Math.acos(Math.sqrt(x)), 400);
  const speed = Math.sqrt((2 * (Q + WELL)) / mu) * 2.99792458e23;
  const hits = speed / (2 * R);
  const pass = Math.exp(-G);
  return { R, out, height, G, pass, hits, half: Math.LN2 / (hits * pass), speed: Math.sqrt((2 * Q * (A / (A + 4))) / M_ALPHA) * 299792.458, kinetic: (Q * A) / (A + 4), gap: relGap(G, G2) };
}
/** Alpha emitters with their daughters, Q in MeV and the measured half-life in seconds. */
export const ALPHAS = [['Po-212', 'Pb-208', 82, 208], ['Po-214', 'Pb-210', 82, 210], ['Po-218', 'Pb-214', 82, 214], ['Rn-222', 'Po-218', 84, 218], ['Po-210', 'Pb-206', 82, 206], ['Pu-238', 'U-234', 92, 234], ['Ra-226', 'Rn-222', 86, 222], ['Th-230', 'Ra-226', 88, 226], ['U-234', 'Th-230', 90, 230], ['U-238', 'Th-234', 90, 234], ['Th-232', 'Ra-228', 88, 228]]
  .map(([key, left, Z, A]) => ({ key, left, Z, A, Q: qValue([key], [left, 'He-4']), measured: HALF[key] }));

const ME = 0.51099895;
/** End points of some beta emitters, MeV. */
export const BETAS = { 'H-3': 0.0186, 'C-14': 0.1565, 'Sr-90': 0.546, 'P-32': 1.711, 'Y-90': 2.279 };
/**
 * The electron's share of a beta decay's energy. The shape counts the ways two light particles can share Q:
 * p E (Q − T)². It leaves out the pull of the nucleus on the electron.
 */
export function betaDecay({ Q, T }) {
  const ways = (t) => Math.sqrt(t * (t + 2 * ME)) * (t + ME) * (Q - t) ** 2;
  // t = Q·sin²u smooths the square root at zero.
  const over = (f, top) => simpson((u) => { const t = Q * Math.sin(u) ** 2; return f(t) * 2 * Q * Math.sin(u) * Math.cos(u); }, 0, Math.asin(Math.sqrt(Math.min(1, top / Q))), 400);
  const total = over(ways, Q);
  const w = (Q + ME) / ME;
  const root = Math.sqrt(w * w - 1);
  const closed = ME ** 5 * ((root * (2 * w ** 4 - 9 * w * w - 8)) / 60 + (w * Math.log(w + root)) / 4);
  const p = Math.sqrt(T * (T + 2 * ME));
  return { Q, T, rest: Q - T, p, density: (t) => ways(t) / total, mean: over((t) => t * ways(t), Q) / total, below: over(ways, T) / total, speed: p / (T + ME), peak: peakOf(ways, Q), gap: relGap(total, closed) };
}
function peakOf(f, Q) {
  let [a, b] = [0, Q];
  for (let i = 0; i < 80; i++) { const [m, n] = [a + (b - a) / 3, b - (b - a) / 3]; if (f(m) < f(n)) a = m; else b = n; }
  return (a + b) / 2;
}
/** Age from a ratio of daughter to parent atoms, with no daughter at the start. */
export const ageFrom = (ratio, half) => (half / Math.LN2) * Math.log(1 + ratio);

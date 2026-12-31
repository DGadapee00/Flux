/**
 * Why a star shines, and for how long (AST 3204 unit 3).
 *
 * Balance. A ball of gas held up by its own heat has a core temperature that goes as M/R and a core
 * density that goes as M/R³. The scales are the Sun's: 15 million K. Fusion power for a mass M goes as M × density ×
 * T⁴ for the chain of protons that runs the Sun, with a hotter cycle that goes as T¹⁸ and gives 1% in
 * the Sun. The leak, the light a star's gas lets out, goes as M³·⁵ and does not depend on the radius. The star rests where the two are equal.
 * The powers are round figures. The model is a teaching model, fixed to the Sun.
 *
 * Fuel. A star burns the tenth of its hydrogen that is in the core, and 0.71% of that mass leaves as light.
 *
 * Second routes: the resting radius by letting the star settle step by step, the core temperature by
 * integrating the structure of a ball of gas (test), and the lifetime by counting helium nuclei as they are made.
 */
import { L_SUN, T_SUN } from './starlight.js';
import { G_SI, M_SUN } from './spectra.js';

const C = 2.99792458e8;
const U = 1.66053907e-27;
export const YEAR = 3.15576e7;
const HOT = 0.01;
export const CORE_SUN = 15;
/** Masses in u, from OpenStax Astronomy 2e, 16.2. */
const HYDROGEN = 1.007825;
const HELIUM = 4.00268;
export const YIELD = (4 * HYDROGEN - HELIUM) / (4 * HYDROGEN);
export const LEAK_POWER = 3.5;
const off = (a, b) => Math.abs(a - b) / Math.max(Math.abs(a), Math.abs(b));

export const leak = (M) => M ** LEAK_POWER;
/** Fusion power in Suns. */
export function fusion(M, R) {
  const t = M / R;
  const density = M / R ** 3;
  return M * density * ((1 - HOT) * t ** 4 + HOT * t ** 18);
}
/** Where fusion makes what the star leaks, by bisection. */
export function restRadius(M) {
  let [lo, hi] = [0.01, 1000];
  for (let i = 0; i < 70; i++) {
    const mid = Math.sqrt(lo * hi);
    if (fusion(M, mid) > leak(M)) lo = mid;
    else hi = mid;
  }
  return Math.sqrt(lo * hi);
}
/** One step of settling. Too much fusion swells the star and too little lets it shrink. */
export const settleStep = (M, R, rate = 0.04) => R * Math.exp(rate * Math.max(-1, Math.min(1, Math.log(fusion(M, R) / leak(M)))));
export function settle(M, from) {
  let R = from;
  for (let i = 0; i < 1500; i++) R = settleStep(M, R);
  return R;
}

export function balance({ logM, logR }) {
  const [M, R] = [10 ** logM, 10 ** logR];
  const rest = restRadius(M);
  const made = fusion(M, R);
  const lost = leak(M);
  return {
    M, R, rest, made, lost, ratio: made / lost, core: (CORE_SUN * M) / R,
    surface: T_SUN * (lost / rest ** 2) ** 0.25,
    gap: Math.max(off(rest, settle(M, 1.5 * rest)), off(rest, settle(M, 0.7 * rest))),
  };
}

/** Core temperature in kelvins of a ball of gas of index 3 with 0.6 u for each particle, by integrating its structure outward. */
export function coreByStructure(M, R, h = 1e-3) {
  let [x, y, slope] = [1e-6, 1, 0];
  while (y > 0) {
    const f = (yy, s, xx) => [s, -(Math.max(yy, 0) ** 3) - (2 * s) / xx];
    const [a1, b1] = f(y, slope, x);
    const [a2, b2] = f(y + (h * a1) / 2, slope + (h * b1) / 2, x + h / 2);
    y += h * a2; slope += h * b2; x += h;
  }
  const mu = 0.6;
  return (G_SI * M * M_SUN * mu * U) / (4 * 1.380649e-23 * R * 6.957e8 * x * -slope);
}

/** Years on the main sequence: fuel over spending. */
export const lifetime = (M) => (0.1 * M * M_SUN * YIELD * C ** 2) / (leak(M) * L_SUN) / YEAR;
/** The same by burning the core a thousandth at a time and counting helium nuclei. */
export function lifetimeByCount(M) {
  let nuclei = (0.1 * M * M_SUN) / (4 * HYDROGEN * U);
  const each = (4 * HYDROGEN - HELIUM) * U * C ** 2;
  const batch = nuclei / 1000;
  let t = 0;
  while (nuclei > batch / 2) { t += (batch * each) / (leak(M) * L_SUN); nuclei -= batch; }
  return t / YEAR;
}
/** The mass whose life is this long. */
export const turnoff = (years) => (lifetime(1) / years) ** (1 / (LEAK_POWER - 1));

/** Main-sequence surface temperatures by mass, from OpenStax Astronomy 2e, table 22.1. */
export const MAIN = [[0.4, 3750], [0.8, 5240], [1.1, 6050], [1.7, 7350], [3.3, 9600], [16, 29200], [40, 54000]];
export function surfaceOf(M) {
  let i = 0;
  while (i < MAIN.length - 2 && M > MAIN[i + 1][0]) i++;
  const [[m0, t0], [m1, t1]] = [MAIN[i], MAIN[i + 1]];
  return t0 * (t1 / t0) ** (Math.log(M / m0) / Math.log(m1 / m0));
}

/** `logAge` is the age in millions of years, as a power of ten. */
export function cluster({ logAge }) {
  const age = 10 ** (logAge + 6);
  const M = turnoff(age);
  return { age, M, L: leak(M), T: surfaceOf(M), gap: off(age, lifetimeByCount(M)) };
}

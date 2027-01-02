/** Counting and dose: signal over background, a detector that goes blind, and the dose from a small source. */
import { rkDecay, simpson } from './foundations.js';
import { chances } from './nuclear-decay.js';
import { beam } from './nuclear-matter.js';

const relGap = (a, b) => Math.abs(a - b) / Math.max(1e-30, Math.abs(a), Math.abs(b));

/** Mean and variance of a Poisson count, added up over the chances themselves. */
export function poissonMoments(mean) {
  const lo = Math.max(0, Math.floor(mean - 12 * Math.sqrt(mean) - 12));
  const hi = Math.ceil(mean + 12 * Math.sqrt(mean) + 30);
  // Start from the largest term, and scale by the sum at the end.
  const top = Math.floor(mean);
  let [s0, s1, s2] = [0, 0, 0];
  const add = (k, p) => { const d = k - mean; s0 += p; s1 += p * d; s2 += p * d * d; };
  let p = 1;
  for (let k = top; k <= hi && p > 1e-18; k++) { add(k, p); p *= mean / (k + 1); }
  p = 1;
  for (let k = top; k > lo && p > 1e-18; k--) { p *= k / mean; add(k - 1, p); }
  const m = s1 / s0;
  return { mean: mean + m, variance: s2 / s0 - m * m };
}
/** One number with a Poisson scatter about `mean`. `r` gives chances between 0 and 1. */
export function draw(mean, r) {
  if (mean > 60) { const g = Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); return Math.max(0, Math.round(mean + Math.sqrt(mean) * g)); }
  let [k, p] = [0, r()];
  const stop = Math.exp(-mean);
  while (p > stop) { k++; p *= r(); }
  return k;
}
/**
 * A source of S counts a second on a background of B. A share f of the time T goes to the source with its background,
 * and the rest to the background alone.
 */
export function netCount({ S, B, T, f }) {
  const [tg, tb] = [f * T, (1 - f) * T];
  const [G, K] = [(S + B) * tg, B * tb];
  const sigma = Math.sqrt(G / tg ** 2 + K / tb ** 2);
  const best = 1 / (1 + Math.sqrt(B / (S + B)));
  const other = Math.sqrt(poissonMoments(G).variance / tg ** 2 + poissonMoments(K).variance / tb ** 2);
  return { S, B, T, f, tg, tb, G, K, rate: G / tg - K / tb, sigma, sure: S / sigma, share: sigma / S, best, sigmaAt: (x) => Math.sqrt((S + B) / (x * T) + B / ((1 - x) * T)), gap: relGap(sigma, other) };
}
/** The same measurement made n times over. */
export function repeats({ S, B, T, f }, n, seed) {
  const r = chances(seed);
  return Array.from({ length: n }, () => draw((S + B) * f * T, r) / (f * T) - draw(B * (1 - f) * T, r) / ((1 - f) * T));
}

/**
 * True rate n, and a detector that is blind for tau seconds after each count. 'hold' ignores what comes then.
 * 'extend' starts the blind time again each time. The second route finds the mean wait between two counts.
 */
export function deadTime({ n, tau, kind = 'hold' }) {
  const x = n * tau;
  const m = kind === 'hold' ? n / (1 + x) : n * Math.exp(-x);
  // After a count: wait out the blind time, then wait for the next arrival.
  const wait = kind === 'hold' ? tau + simpson((u) => u * Math.exp(-u), 0, 40, 4000) / n : 1 / (n * rkDecay(1, x, 800));
  return { n, tau, x, m, lost: 1 - m / n, blind: kind === 'hold' ? m * tau : 1 - Math.exp(-x), most: kind === 'hold' ? 1 / tau : 1 / (Math.E * tau), naive: m / (1 - m * tau), gap: relGap(m, 1 / wait) };
}

/** Gamma sources: photon energy in keV, photons for each decay, and the energy-absorption coefficient of water, cm²/g. */
export const SOURCES = {
  'Cs-137': { name: 'cesium-137', E: 662, yield: 0.85, en: 0.0327 },
  'Co-60': { name: 'cobalt-60', E: 1250, yield: 2, en: 0.02965 },
  'I-131': { name: 'iodine-131', E: 364, yield: 0.81, en: 0.0325 },
  'Tc-99m': { name: 'technetium-99m', E: 140.5, yield: 0.89, en: 0.0272 },
};
const KEV = 1.602176634e-16;
/** Dose rate in tissue from a small source of A megabecquerels, r meters away, behind x cm of lead. In µGy an hour. */
export function doseRate({ key, A, r, x }) {
  const { E, yield: y, en } = SOURCES[key];
  const b = beam({ mat: 'lead', E, x });
  const perArea = (A * 1e6 * y * b.through) / (4 * Math.PI * r * r);
  const rate = perArea * E * KEV * (en / 10) * 3600 * 1e6;
  // Second route: the share of photons that go through a patch of 1 cm² on a sphere, and lead taken off in layers.
  const a = 0.01 / Math.sqrt(Math.PI);
  const share = Math.sin(Math.asin(a / r) / 2) ** 2;
  const grams = 1;
  const other = (A * 1e6 * y * share * rkDecay(b.mu, x, 2000) * E * KEV * en * grams * 3600 * 1e6) / 1e-3;
  return { rate, open: rate / b.through, through: b.through, half: b.half, perArea, constant: (1e6 * y * E * KEV * (en / 10) * 3600 * 1e6) / (4 * Math.PI), gap: relGap(rate, other) };
}

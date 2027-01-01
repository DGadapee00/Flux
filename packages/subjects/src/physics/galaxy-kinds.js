/**
 * Kinds of galaxies (AST 3303, unit 5): how the light of a galaxy is spread, how a radio line's width tells its
 * power, and how a pulsing star tells its distance. Round fits, named where they are used.
 */
import { apart, bisect, simpson } from './galaxy-units.js';

const { PI, sqrt, log10, log, exp, sin, cos, max, abs } = Math;
/** Magnitude of the Sun at 10 pc. */
export const SUN_MAG = 4.8;
export const power = (M) => 10 ** ((SUN_MAG - M) / 2.5);
export const magnitude = (L) => SUN_MAG - 2.5 * log10(L);
/** Parsecs from apparent and absolute magnitude, with A magnitudes of dust in the way. */
export const reach = (m, M, A = 0) => 10 ** ((m - M - A + 5) / 5);

/** ln Γ, by Stirling's series. */
function lnGamma(x) { let s = 0; while (x < 12) { s -= log(x); x += 1; } return s + (x - 0.5) * log(x) - x + 0.5 * log(2 * PI) + 1 / (12 * x) - 1 / (360 * x ** 3); }
/** Share of the integral of tᵃ⁻¹e⁻ᵗ that lies below x. */
export function below(a, x) { if (x <= 0) return 0; if (x > 100 + 3 * a) return 1; let t = exp(a * log(x) - x - lnGamma(a + 1)); let s = t; for (let i = 1; i < 900 && t > 1e-16 * s; i++) { t *= x / (a + i); s += t; } return Math.min(1, s); }
const memo = new Map();
/** The number that puts half the light inside the half-light radius. */
export function bOf(n) { if (!memo.has(n)) memo.set(n, bisect((b) => below(2 * n, b) - 0.5, 0.01, 40, 90)); return memo.get(n); }
/** Share of the light inside x half-light radii, and brightness there against the brightness at x = 1. */
export const shareIn = (n, x) => below(2 * n, bOf(n) * x ** (1 / n));
export const glow = (n, x) => exp(-bOf(n) * (x ** (1 / n) - 1));
/** Radius, in half-light radii, that holds a share f of the light. */
export const holding = (n, f) => 10 ** bisect((lx) => shareIn(n, 10 ** lx) - f, -6, 4, 90);
export function light({ n, Re, r }) {
  const x = r / Re;
  const share = shareIn(n, x);
  // Again: add up rings, in steps that are even in x^(1/2n).
  const p = 2 * n;
  const ring = (u) => glow(n, u ** p) * u ** p * p * u ** (p - 1);
  const top = 6 + 2.2 * n ** 0.4;
  const [a, b] = [simpson(ring, 1e-9, x ** (1 / p), 800), simpson(ring, x ** (1 / p), max(top, x ** (1 / p) * 1.01), 1600)];
  return { n, Re, r, x, share, missed: 1 - share, dim: -2.5 * log10(share), r20: holding(n, 0.2) * Re, r80: holding(n, 0.8) * Re, C: 5 * log10(holding(n, 0.8) / holding(n, 0.2)), glow: glow(n, x), gap: abs(share - a / (a + b)) };
}

/** Tully and Fisher's rule in round numbers: a disc that turns at 200 km/s gives the light of 2 × 10¹⁰ Suns. */
export const fromSpin = (V) => 2e10 * (V / 200) ** 4;
export const spinFrom = (L) => 200 * (L / 2e10) ** 0.25;
export function width({ V, i, logD }) {
  const D = 10 ** logD;
  const a = (i * PI) / 180;
  const W = 2 * V * sin(a);
  const L = fromSpin(V);
  const M = magnitude(L);
  const m = M + 5 * log10(D * 1e5);
  const ratio = cos(a);
  // Again: start from what a telescope gives. The width, the shape and the brightness lead back to the distance.
  let [lo, hi] = [0, 0];
  for (let k = 0; k < 720; k++) { const v = V * sin(a) * cos((k * PI) / 360); lo = Math.min(lo, v); hi = max(hi, v); }
  const seen = (hi - lo) / 2 / sqrt(1 - ratio * ratio);
  return { V, i, D, W, L, M, m, ratio, wrong: reach(m, magnitude(fromSpin(W / 2))) / 1e6, gap: apart(D, sqrt(fromSpin(seen) * 10 ** ((m - SUN_MAG) / 2.5)) * 1e-5) };
}
/** Gas in the line at speed v, smoothed by the gas's own jitter. */
export function horns(half, v, blur = 11) { let s = 0; for (let k = 0; k < 60; k++) { const u = half * cos(((k + 0.5) * PI) / 60); s += exp(-((v - u) ** 2) / (2 * blur * blur)); } return s / 60; }

/** Cepheids in round numbers: −4.0 at ten days, 2.4 magnitudes brighter for each ten times the period. */
export const cepheidMag = (P) => -4 - 2.4 * (log10(P) - 1);
export function cepheid({ logP, m, A }) {
  const P = 10 ** logP;
  const M = cepheidMag(P);
  const d = reach(m, M, A);
  const L = power(M);
  // Again: light spreads out as the square of the distance.
  const d2 = 10 * sqrt(L * 10 ** ((m - A - SUN_MAG) / 2.5));
  return { P, M, m, A, L, d, mpc: d / 1e6, mly: (d * 3.2616) / 1e6, clear: reach(m, M) / 1e6, gap: apart(d, d2) };
}
/** Light curve about its middle, in magnitudes: up fast, down slowly. f is the share of the period gone by. */
export const beat = (f) => { const a = 2 * PI * f; return -0.42 * (sin(a) + 0.36 * sin(2 * a) + 0.12 * sin(3 * a)) / 1.1; };

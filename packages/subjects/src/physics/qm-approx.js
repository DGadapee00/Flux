/**
 * Ways to get close: the variational method, perturbation theory, and thin slices (WKB). Lengths in nm
 * and energies in eV, except for nuclei, where they are fm and MeV. Every formula has a second route
 * here: an integral, a shooting condition or a sum over slices.
 */
import { BOHR, KE, RYDBERG, simpson } from './qm-core.js';
import { boxEnergy, boxState } from './qm-wells.js';
import { radial } from './qm-three.js';

const { PI, sqrt, sin, cos, sinh, cosh, abs, acos, log10 } = Math;

/** Two electrons, each in a 1s cloud of charge z, round a nucleus of charge Z. Energies in eV. */
export function pairTrial(Z, z) {
  const motion = 2 * RYDBERG * z * z;
  const pull = -4 * RYDBERG * Z * z;
  const push = 1.25 * RYDBERG * z;
  return { motion, pull, push, E: motion + pull + push };
}
export const bestCharge = (Z) => Z - 5 / 16;
/** The same three parts from integrals over the clouds. The push is charge times the potential of a shell. */
export function pairByIntegral(Z, z) {
  const R = radial(1, 0, z);
  const end = (14 * BOHR) / z;
  const e2 = 2 * RYDBERG * BOHR;
  const h = BOHR * 1e-4;
  const N = 2400;
  const d = end / N;
  const u = (r) => r * R(r);
  const motion = 2 * KE * simpson((r) => ((u(r + h) - u(r - h)) / (2 * h)) ** 2, 1e-9, end, 3000);
  const pull = -2 * Z * e2 * simpson((r) => u(r) ** 2 / Math.max(r, 1e-12), 0, end, 3000);
  let [held, push] = [0, 0];
  for (let i = 0; i < N; i++) { const r = (i + 0.5) * d; const p = u(r) ** 2 * d; push += 2 * p * (held + p / 2) * (e2 / r); held += p; }
  return { motion, pull, push, E: motion + pull + push };
}
/** A Gaussian guess exp(−x²/2s²) for a spring of step hw: energy in eV. s in nm. */
export const gaussTrial = (s, hw, mass = 1) => KE / mass / (2 * s * s) + (hw * hw * s * s * mass) / (16 * KE) * 2;

/** A flat bump of height h and width w, centered at c, in a box of length L. */
const part = (n, L) => (x) => x / L - sin((2 * n * PI * x) / L) / (2 * n * PI);
export const firstOrder = (n, { h, c, w, L }) => h * (part(n, L)(Math.min(L, c + w / 2)) - part(n, L)(Math.max(0, c - w / 2)));
export const firstByIntegral = (n, { h, c, w, L }) => h * simpson((x) => boxState(n, L)(x) ** 2, Math.max(0, c - w / 2), Math.min(L, c + w / 2), 400);
/** The link between two levels through the bump. */
export function link(m, n, { h, c, w, L }) {
  if (m === n) return firstOrder(n, { h, c, w, L });
  const F = (x) => (sin(((m - n) * PI * x) / L) / (m - n) - sin(((m + n) * PI * x) / L) / (m + n)) / PI;
  return h * (F(Math.min(L, c + w / 2)) - F(Math.max(0, c - w / 2)));
}
export function secondOrder(n, p, top = 60) {
  let s = 0;
  for (let m = 1; m <= top; m++) if (m !== n) s += link(m, n, p) ** 2 / (boxEnergy(n, p.L) - boxEnergy(m, p.L));
  return s;
}
/** ψ at the far wall when a wave starts from zero at the near one. Zero marks a level. Also counts zeros. */
function farWall(E, { h, c, w, L }) {
  let [y, s] = [0, 1];
  let zeros = 0;
  const [a, b] = [Math.max(0, c - w / 2), Math.min(L, c + w / 2)];
  for (const [len, V] of [[a, 0], [b - a, h], [L - b, 0]]) {
    if (len <= 0) continue;
    const k2 = (E - V) / KE;
    const k = sqrt(abs(k2));
    const y0 = y;
    let end;
    if (k2 > 1e-12) { const t = Math.atan2(y * k, s); zeros += Math.max(0, Math.floor((t + k * len) / PI + 1e-12) - Math.floor(t / PI + 1e-12)); end = [y * cos(k * len) + (s / k) * sin(k * len), s * cos(k * len) - y * k * sin(k * len)]; }
    else if (k2 < -1e-12) end = [y * cosh(k * len) + (s / k) * sinh(k * len), s * cosh(k * len) + y * k * sinh(k * len)];
    else end = [y + s * len, s];
    if (k2 <= 1e-12 && y0 * end[0] < 0) zeros++;
    const m = Math.hypot(...end);
    [y, s] = end.map((v) => v / m);
  }
  return { y, zeros };
}
/** The exact level n with the bump in place. */
export function exactLevel(n, p) {
  let [lo, hi] = [Math.min(0, p.h) - 1e-6, boxEnergy(n, p.L) + Math.max(0, p.h) + 1e-6];
  for (let i = 0; i < 70; i++) { const m = (lo + hi) / 2; if (farWall(m, p).zeros >= n) hi = m; else lo = m; }
  return (lo + hi) / 2;
}

/** Two levels d apart with a link v: what becomes of them. */
export const mixTwo = (a, b, v) => { const [m, r] = [(a + b) / 2, Math.hypot((a - b) / 2, v)]; return { lo: m - r, hi: m + r }; };

const U_MEV = 931.49410372;
const HC_FM = 197.3269804;
const E2 = 1.43996448;
/** An alpha particle behind the electric wall of a daughter nucleus (charge Zd, mass number A). Q in MeV, R in fm. */
export function alphaDecay({ Q, Zd, A, R }) {
  const mu = (U_MEV * 4.0015 * A) / (A + 4.0015);
  const far = (2 * Zd * E2) / Q;
  const top = (2 * Zd * E2) / R;
  const x = R / far;
  const k = sqrt(2 * mu * Q) / HC_FM;
  const G = x >= 1 ? 0 : 2 * k * far * (acos(sqrt(x)) - sqrt(x * (1 - x)));
  const v = 299792458 * sqrt((2 * Q) / mu);
  const tries = v / (2 * R * 1e-15);
  const logT = log10(Math.LN2 / tries) + G * Math.LOG10E;
  return { mu, far, top, G, k, tries, logT, half: 10 ** logT, logP: -G * Math.LOG10E };
}
/** The exponent again, slice by slice. */
export function slices({ Q, Zd, A, R }, n = 4000) {
  const { mu, far } = alphaDecay({ Q, Zd, A, R });
  if (far <= R) return 0;
  // Slices of equal angle, r = far·cos²a, so that the far end is handled well.
  const a0 = acos(sqrt(R / far));
  let G = 0;
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * a0; const r = far * cos(a) ** 2; const dr = far * 2 * cos(a) * sin(a) * (a0 / n); G += 2 * (sqrt(2 * mu * Math.max(0, (2 * Zd * E2) / r - Q)) / HC_FM) * dr; }
  return G;
}
export const touching = (A) => 1.2 * (A ** (1 / 3) + 4 ** (1 / 3));
/** Exponent 2∫κdx for any barrier V(x) in eV, x in nm, between two points where V = E. */
export const thin = (V, E, a, b, mass = 1, n = 2000) => { let s = 0; const d = (b - a) / n; for (let i = 0; i < n; i++) s += sqrt(Math.max(0, V(a + (i + 0.5) * d) - E)) * d; return 2 * sqrt(mass / KE) * s; };
/** A wall of height phi above the level, pulled down by a field F in V/nm: the exponent. */
export const fieldExponent = (phi, F) => (4 / 3) * sqrt(1 / KE) * (phi ** 1.5 / F);

export const ALPHA = 1 / 137.035999;
/** Shift of a hydrogen level from speed and spin, in eV, for total angular momentum j. */
export const fine = (n, j, Z = 1) => ((-RYDBERG * Z * Z) / (n * n)) * (((ALPHA * Z) ** 2) / (n * n)) * (n / (j + 0.5) - 0.75);
/** The same from the exact energy of Dirac's equation. */
export function fineByDirac(n, j, Z = 1) {
  const mc2 = 510998.95;
  const g = sqrt((j + 0.5) ** 2 - (ALPHA * Z) ** 2);
  const x = (ALPHA * Z) / (n - j - 0.5 + g);
  // mc²[1/√(1+x²) − 1], written to keep its digits.
  const r = sqrt(1 + x * x);
  const E = (-mc2 * x * x) / (r * (1 + r));
  return E + (mc2 * (ALPHA * Z) ** 2) / (2 * n * n);
}

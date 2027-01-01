/**
 * Light through a star's gas (AST 3204, unit u5).
 *
 * Gas of density ρ and opacity κ takes out light at a rate κρ per metre. The mean free path is ℓ = 1/κρ, the
 * optical depth of a path is τ = κρL, and the share that gets through is e^{−τ}.
 * Absorbed and sent off again in a new direction, light walks at random. N steps carry it √N ℓ, so getting out
 * of a ball of radius R takes about (R/ℓ)² steps.
 * A spectral line has an optical depth τ₀H(a, u) at u Doppler widths from its middle. H is the Voigt shape. Its
 * equivalent width is W = ∫(1 − e^{−τ}) du.
 *
 * Second routes: the fading beam by thin slices, the walk by walking, and the Voigt shape by its
 * integral against Weideman's rational series for the complex error function.
 */
const off = (a, b) => Math.abs(a - b) / Math.max(Math.abs(a), Math.abs(b), 1e-300);
export const C_LIGHT = 2.99792458e8;

export const depth = (kappa, rho, L) => kappa * rho * L;
export const through = (tau) => Math.exp(-tau);
/** The beam cut slice by slice. Each thin slice takes its share of what is left. */
export function throughBySlices(tau, n = 4000) {
  const d = tau / n;
  let left = 0;
  for (let i = 0; i < n; i++) left += Math.log1p(-d / 2) - Math.log1p(d / 2);
  return Math.exp(left);
}
export function fog({ rho, kappa, L }) {
  const free = 1 / (kappa * rho);
  const tau = L / free;
  const slices = throughBySlices(tau);
  return { rho, kappa, L, free, tau, left: through(tau), gap: tau > 1e-9 ? off(tau, -Math.log(Math.max(slices, 1e-300))) : 0 };
}

/** A repeatable stream of numbers from 0 to 1. */
function stream(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** One walk of unit steps in space, from the middle until it leaves a ball of radius n. Returns x, y and z for each corner. */
export function walk(n, seed, keep = true) {
  const r = stream(seed * 7919 + Math.round(n * 1000));
  const path = [[0, 0, 0]];
  let [x, y, z, steps] = [0, 0, 0, 0];
  while (x * x + y * y + z * z < n * n && steps < 40000) {
    const c = 2 * r() - 1;
    const p = 2 * Math.PI * r();
    const q = Math.sqrt(1 - c * c);
    x += q * Math.cos(p); y += q * Math.sin(p); z += c; steps++;
    if (keep) path.push([x, y, z]);
  }
  return keep ? path : steps;
}
const means = new Map();
export function meanSteps(n, walks = 500) {
  const key = n.toFixed(2);
  if (!means.has(key)) { let s = 0; for (let i = 1; i <= walks; i++) s += walk(n, i + 1000, false); means.set(key, s / walks); }
  return means.get(key);
}
/** The walk crosses the edge part of the way through its last step, so on average it ends about half a step outside. */
export function escapeWalk({ n }) {
  const mean = meanSteps(n);
  return { n, rule: n * n, mean, gap: off(mean, (n + 0.5) ** 2) };
}
/** Seconds to walk out of a ball of radius R with steps of ℓ. */
export const walkTime = (R, l) => (R * R) / (l * C_LIGHT);

/** Weideman's series for the complex error function, 32 terms. */
const N = 32;
const ELL = Math.sqrt(N / Math.SQRT2);
const COEF = (() => {
  const M = 2 * N;
  const f = Array.from({ length: 2 * M - 1 }, (_, i) => { const k = i - M + 1; const t = ELL * Math.tan((k * Math.PI) / (2 * M)); return [k, Math.exp(-t * t) * (ELL * ELL + t * t)]; });
  return Array.from({ length: N }, (_, j) => f.reduce((s, [k, v]) => s + v * Math.cos((Math.PI * (j + 1) * k) / M), 0) / (2 * M));
})();
/** The Voigt shape, 1 at the middle when a is small. */
export function voigt(a, u) {
  // z = u + ia, Z = (L + iz)/(L − iz)
  const [nr, ni, dr, di] = [ELL - a, u, ELL + a, -u];
  const d2 = dr * dr + di * di;
  const [zr, zi] = [(nr * dr + ni * di) / d2, (ni * dr - nr * di) / d2];
  let [pr, pi] = [0, 0];
  for (let j = N - 1; j >= 0; j--) [pr, pi] = [pr * zr - pi * zi + COEF[j], pr * zi + pi * zr];
  // w = 2p/(L − iz)² + (1/√π)/(L − iz)
  const [er, ei] = [dr * dr - di * di, 2 * dr * di];
  const e2 = er * er + ei * ei;
  return (2 * (pr * er + pi * ei)) / e2 + dr / d2 / Math.sqrt(Math.PI);
}
/** The same shape by adding up moving atoms, each with its own natural width. */
export function voigtBySum(a, u, n = 600) {
  // Far from the peak the integrand is a smooth bump at 0, and a plain sum of it is enough.
  if (Math.abs(u) > 12) { let s = 0; const h = 0.1; for (let i = -70; i <= 70; i++) s += Math.exp(-((i * h) ** 2)) / ((u - i * h) ** 2 + a * a); return (a * s * h) / Math.PI; }
  // y = u + a·sinh(s) spreads out both the sharp peak at u and the broad one at 0.
  const end = Math.asinh((Math.abs(u) + 7) / a);
  const h = (2 * end) / n;
  let s = 0;
  for (let i = 0; i < n; i++) { const t = -end + (i + 0.5) * h; s += Math.exp(-((u + a * Math.sinh(t)) ** 2)) / Math.cosh(t); }
  return (s * h) / Math.PI;
}
/** Width of the gap in the light, in Doppler widths. */
export function equivalentWidth(tau0, a, shape = voigt, n = 300) {
  const end = 6 + 6 * Math.sqrt(tau0 * a);
  const g = (v) => { const u = end * v ** 2; return -Math.expm1(-tau0 * shape(a, u)) * 2 * end * v; };
  const h = 1 / n;
  let s = g(0) + g(1);
  for (let i = 1; i < n; i++) s += g(i * h) * (i % 2 ? 4 : 2);
  // Past the end the line is thin and falls as 1/u².
  const tail = (tau0 * a) / Math.sqrt(Math.PI) / end;
  return 2 * ((s * h) / 3 + tail);
}
export function growth({ logTau, logA }) {
  const [tau, a] = [10 ** logTau, 10 ** logA];
  const W = equivalentWidth(tau, a);
  const slope = Math.log(equivalentWidth(tau * 1.05, a) / equivalentWidth(tau / 1.05, a)) / Math.log(1.05 ** 2);
  return { tau, a, W, slope, centre: Math.exp(-tau * voigt(a, 0)), gap: off(W, equivalentWidth(tau, a, (x, y) => voigtBySum(x, y, 300), 200)) };
}

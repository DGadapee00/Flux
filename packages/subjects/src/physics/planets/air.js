/**
 * Air (AST 3113 unit 5): how warm, how long it lasts, and how it thins with height.
 *
 * Blanket. Sunlight S(1 − A)/4 must leave as infrared, so a bare planet sits at T₀ = [S(1 − A)/4σ]^¼. Gas that lets
 * sunlight in and stops infrared acts as n blankets, each as good as one full layer, and T = T₀(1 + n)^¼.
 *
 * Keeping. Speeds in a gas follow Maxwell. The share above the escape speed is erfc(s) + (2s/√π)e^{−s²}, s² = mv²/2kT.
 *
 * Column. dP/dz = −ρg with P = ρR T/M, and T falling by Γ for each km up to a height where it stops.
 */
import { off } from './orbits.js';

const { PI, exp, log, max, min, sqrt } = Math;
export const SIGMA = 5.670e-8;
export const SUNLIGHT = 1361;
export const K = 1.381e-23;
export const AMU = 1.661e-27;
export const GAS = 8.314;

export const bare = (d, A) => (SUNLIGHT * (1 - A) / (4 * SIGMA * d * d)) ** 0.25;
export function blanket({ d, A, n }) {
  const light = SUNLIGHT / (d * d);
  const taken = (light * (1 - A)) / 4;
  const cold = bare(d, A);
  const T = cold * (1 + n) ** 0.25;
  // Second route: follow the infrared down from the top in thin sheets. Each gives out as much as it takes in.
  let up = taken;
  let down = 0;
  const steps = 2000;
  const h = (2 * n) / steps;
  for (let i = 0; i < steps; i++) { const b = (up + down) / 2; const u = up + h * (up - b); down += h * (b - down); up = u; }
  return { d, A, n, light, taken, cold, T, lift: T - cold, up: SIGMA * T ** 4, back: taken * n, gap: max(off((up / SIGMA) ** 0.25, T), off(up - down, taken)) };
}

/** Error function of what is left above x, by a fraction that is good for x > 0 (Numerical-analysis fit to 1e-7). */
export function erfc(x) {
  const t = 1 / (1 + 0.5 * x);
  return t * exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
}
/** Chance density of speed v (km/s) for a molecule of `m` mass units at T. */
export function speeds(v, m, T) { const a = (m * AMU) / (2 * K * T); const u = v * 1000; return 1000 * 4 * PI * (a / PI) ** 1.5 * u * u * exp(-a * u * u); }
export function keeping({ m, T, vesc }) {
  const top = sqrt((2 * K * T) / (m * AMU)) / 1000;
  const rms = sqrt((3 * K * T) / (m * AMU)) / 1000;
  const s = vesc / top;
  const fast = min(1, erfc(s) + (2 * s * exp(-s * s)) / sqrt(PI));
  // Second route: add up the tail itself.
  const end = vesc + 9 * top;
  const n = 3000;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += speeds(vesc + ((i + 0.5) * (end - vesc)) / n, m, T) * ((end - vesc) / n);
  return { m, T, vesc, top, rms, s, ratio: vesc / rms, fast, keeps: vesc / rms > 6, gap: fast > 1e-250 ? off(sum, fast) : 0 };
}

/** Ground pressure (bar) and temperature, gravity, mass of a mole (g), fall per km, and where it stops (km). */
export const SKIES = {
  earth: { P0: 1.013, T0: 288, g: 9.81, M: 28.97, fall: 6.5, stop: 11, top: 20 },
  mars: { P0: 0.0061, T0: 210, g: 3.71, M: 43.3, fall: 2.5, stop: 30, top: 40 },
  venus: { P0: 92, T0: 737, g: 8.87, M: 43.45, fall: 7.7, stop: 58, top: 70 },
  titan: { P0: 1.467, T0: 93.7, g: 1.352, M: 27.6, fall: 0.6, stop: 35, top: 60 },
};
export const scaleHeight = (T, g, M) => (GAS * T) / ((M / 1000) * g) / 1000;
export function airAt(w, z) {
  const T = w.T0 - w.fall * min(z, w.stop);
  const k = ((w.M / 1000) * w.g * 1000) / (GAS * w.fall);
  const low = w.P0 * (T / w.T0) ** k;
  return { T, P: z > w.stop ? low * exp(-(z - w.stop) / scaleHeight(T, w.g, w.M)) : low };
}
export function column(w, z) {
  const { T, P } = airAt(w, z);
  // Second route: climb in small steps.
  const n = 1200;
  let L = log(w.P0);
  for (let i = 0; i < n; i++) { const h = ((i + 0.5) * z) / n; L -= z / n / scaleHeight(w.T0 - w.fall * min(h, w.stop), w.g, w.M); }
  return { z, T, P, share: P / w.P0, swell: (w.P0 / P) * (T / w.T0), H: scaleHeight(w.T0, w.g, w.M), dense: (P * 1e5 * (w.M / 1000)) / (GAS * T), gap: off(exp(L), P) };
}

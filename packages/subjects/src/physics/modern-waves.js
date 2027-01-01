/**
 * Matter as waves, for the Modern Physics course. Energies in eV, lengths in nm unless a name says otherwise.
 * Each model finds its answer twice, and `gap` is the disagreement.
 */
import { gapOf } from './modern-relativity.js';
import { CL, H, HC, MEC2, QE } from './modern-light.js';

const { sqrt, abs, max, exp, sin, cos, tan, PI } = Math;
/** Rest energies in eV. */
export const MASS = { electron: MEC2, neutron: 939565420, proton: 938272089, c60: 720.66 * 931494103 };
export const HBARC = HC / (2 * PI);
/** λ in nm of a particle with rest energy `mc2` and kinetic energy `K`, by the full rule. */
export const waveOf = (K, mc2 = MEC2) => HC / sqrt(K * (K + 2 * mc2));
/** Spacings in nm of the two sets of rows in graphite that give its brightest rings: 0.142 nm bonds in a honeycomb. */
export const ROWS = [0.213, 0.123];

/** Electrons of `kV` go through a graphite foil and hit a screen `L` mm away. */
export function rings({ kV = 5, L = 140 }) {
  const lam = waveOf(kV * 1000);
  // Second way: in SI, from the speed.
  const g = 1 + (kV * 1000) / MEC2;
  const v = CL * sqrt(1 - 1 / g ** 2);
  const m = (MEC2 * QE) / CL ** 2;
  const lam2 = (H / (g * m * v)) * 1e9;
  const k = 1 / lam;
  const radii = ROWS.map((d) => L * tan(2 * Math.asin(lam / (2 * d))));
  // Second way for a ring: the wave vector keeps its length and turns until it has changed by 1/d.
  const turned = ROWS.map((d) => { let [a, b] = [0, 1]; for (let i = 0; i < 60; i++) { const t = (a + b) / 2; if (Math.hypot(k * cos(t) - k, k * sin(t)) < 1 / d) a = t; else b = t; } return L * tan(a); });
  return { lam, pm: lam * 1000, v, beta: v / CL, radii, gap: max(gapOf(lam, lam2), gapOf(radii[0], turned[0]), gapOf(radii[1], turned[1])) };
}

/** The chance along a screen for two slits `d` nm apart and `a` nm wide, with waves of `pm` picometres, `L` metres on. x in µm. */
export function slitChance(x, { pm, d, a, L, watched }) {
  const s = (x * 1e-6) / L / (pm * 1e-12);
  const b = PI * a * 1e-9 * s;
  const one = abs(b) < 1e-9 ? 1 : (sin(b) / b) ** 2;
  return watched ? one : 2 * one * cos(PI * d * 1e-9 * s) ** 2;
}
export function twoSlits({ pm = 5, d = 400, a = 100, L = 1, watched = false }) {
  const fringe = (pm * 1e-12 * L) / (d * 1e-9) * 1e6;
  const half = (pm * 1e-12 * L) / (a * 1e-9) * 1e6;
  // Second way: add little waves from many points across both slits, and compare the chance at several places.
  let worst = 0;
  const N = 60;
  const sum = (x) => {
    const out = [-d / 2, d / 2].map((c) => { let [re, im] = [0, 0]; for (let i = 0; i < N; i++) { const y = c + a * ((i + 0.5) / N - 0.5); const ph = (2 * PI * y * 1e-9 * (x * 1e-6)) / L / (pm * 1e-12); re += cos(ph) / N; im += sin(ph) / N; } return [re, im]; });
    return watched ? (out[0][0] ** 2 + out[0][1] ** 2 + out[1][0] ** 2 + out[1][1] ** 2) / 2 : ((out[0][0] + out[1][0]) ** 2 + (out[0][1] + out[1][1]) ** 2) / 2;
  };
  for (const q of [0, 0.21, 0.5, 0.83, 1.4, 2.2]) worst = max(worst, abs(sum(q * fringe) - slitChance(q * fringe, { pm, d, a, L, watched })));
  return { fringe, half, across: (2 * half) / fringe, mid: slitChance(fringe / 2, { pm, d, a, L, watched }), top: slitChance(0, { pm, d, a, L, watched }), gap: worst };
}

/** A packet `sx` nm wide (standard deviation), watched after `n` spreading times. */
export function packet({ mc2 = MEC2, sx = 0.1, n = 0 }) {
  const dpc = HBARC / (2 * sx);
  // Width of the speeds, in units of c, and the time for the spread of speeds to add as much as the first width.
  const sv = dpc / mc2;
  const tau = (sx * 1e-9) / (sv * CL);
  const wide = sx * sqrt(1 + n * n);
  // The same as E - mc², written so that a heavy particle does not round to zero.
  const Kmin = dpc * dpc / (sqrt(mc2 * mc2 + dpc * dpc) + mc2);
  // Second way: build it from plain waves, let each turn at its own rate, and measure the width of the result.
  const [K, X] = [60, 70];
  const span = 6 * sqrt(1 + n * n);
  let [s0, s2] = [0, 0];
  for (let i = -X; i <= X; i++) {
    const x = (span * i) / X;
    let [re, im] = [0, 0];
    for (let j = -K; j <= K; j++) { const u = (5 * j) / K; const w = exp(-u * u / 4); const ph = (u * x) / 2 - (n * u * u) / 4; re += w * cos(ph); im += w * sin(ph); }
    const p = re * re + im * im;
    s0 += p; s2 += p * x * x;
  }
  return { dpc, sv, tau, wide, t: n * tau, Kmin, product: sx * dpc / HBARC, gap: gapOf(wide, sx * sqrt(s2 / s0)) };
}

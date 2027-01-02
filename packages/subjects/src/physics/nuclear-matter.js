/** Radiation in matter: charged particles that stop, photons that bounce, and beams that thin out. */
import { simpson } from './foundations.js';

export const ME_KEV = 510.99895;
const ME = ME_KEV / 1000;
const NA = 6.02214076e23;
/** Classical electron radius, cm. */
const RE = 2.8179403e-13;
const relGap = (a, b) => Math.abs(a - b) / Math.max(1e-30, Math.abs(a), Math.abs(b));

/** What the slowing-down formula needs: protons per nucleon, mean excitation energy in eV, density in g/cm³. */
export const MATTER = {
  water: { name: 'water', za: 0.5551, I: 75, rho: 1 },
  bone: { name: 'bone', za: 0.5148, I: 106.4, rho: 1.92 },
  aluminum: { name: 'aluminum', za: 0.4818, I: 166, rho: 2.7 },
  silicon: { name: 'silicon', za: 0.4985, I: 173, rho: 2.33 },
  air: { name: 'air', za: 0.4992, I: 85.7, rho: 0.001205 },
};
export const PARTICLES = { proton: { name: 'proton', M: 938.272, z: 1 }, alpha: { name: 'alpha', M: 3727.379, z: 2 } };
/** Below this energy for each MeV of rest mass the formula fails. What is left of the track is microns. */
const FLOOR = 1.6e-4;

/** Energy lost for each cm, in MeV, by the Bethe formula. */
export function stopping({ what = 'proton', mat = 'water', E }) {
  const { M, z } = PARTICLES[what];
  const { za, I, rho } = MATTER[mat];
  const g = 1 + E / M;
  const b2 = 1 - 1 / (g * g);
  const most = (2 * ME * b2 * g * g) / (1 + (2 * g * ME) / M + (ME / M) ** 2);
  const L = 0.5 * Math.log((2 * ME * b2 * g * g * most) / (I * 1e-6) ** 2) - b2;
  return ((0.307075 * z * z * za * rho) / b2) * Math.max(0.02, L);
}
const tables = new Map();
/** Range against energy, from the floor up to 260 MeV. */
function tableFor(what, mat) {
  const key = `${what} ${mat}`;
  if (!tables.has(key)) {
    const lo = Math.log(FLOOR * PARTICLES[what].M);
    const n = 1200;
    const h = (Math.log(260) - lo) / n;
    const f = (u) => Math.exp(u) / stopping({ what, mat, E: Math.exp(u) });
    const R = [0];
    for (let i = 0; i < n; i++) R.push(R[i] + (h / 6) * (f(lo + i * h) + 4 * f(lo + (i + 0.5) * h) + f(lo + (i + 1) * h)));
    tables.set(key, { lo, h, R });
  }
  return tables.get(key);
}
/** How far it goes before it stops, cm. */
export function rangeOf({ what = 'proton', mat = 'water', E }) {
  const { lo, h, R } = tableFor(what, mat);
  const at = Math.max(0, (Math.log(E) - lo) / h);
  const i = Math.min(R.length - 2, Math.floor(at));
  const [u0, u1] = [lo + i * h, lo + (i + 1) * h];
  const m = [u0, u1].map((u) => (Math.exp(u) / stopping({ what, mat, E: Math.exp(u) })) * h);
  const t = at - i;
  return R[i] * (1 + 2 * t) * (1 - t) ** 2 + R[i + 1] * t * t * (3 - 2 * t) + m[0] * t * (1 - t) ** 2 + m[1] * t * t * (t - 1);
}
/** The energy that has a given range. */
export function energyFor({ what = 'proton', mat = 'water', R }) {
  let [a, b] = [FLOOR * PARTICLES[what].M, 260];
  for (let i = 0; i < 60; i++) { const m = Math.sqrt(a * b); if (rangeOf({ what, mat, E: m }) < R) a = m; else b = m; }
  return Math.sqrt(a * b);
}
/** The same from the table, for drawing many points. */
function quickEnergy(what, mat, r) {
  const { lo, h, R } = tableFor(what, mat);
  let [a, b] = [0, R.length - 1];
  while (b - a > 1) { const m = (a + b) >> 1; if (R[m] < r) a = m; else b = m; }
  return Math.exp(lo + h * (a + clampUnit((r - R[a]) / (R[b] - R[a]))));
}
const clampUnit = (t) => Math.min(1, Math.max(0, t));
/** A particle going in with E. The second route adds up the track in speed, not in energy. */
export function track({ what = 'proton', mat = 'water', E }) {
  const M = PARTICLES[what].M;
  const R = rangeOf({ what, mat, E });
  const top = Math.sqrt(1 - 1 / (1 + E / M) ** 2);
  const low = Math.sqrt(1 - 1 / (1 + FLOOR) ** 2);
  const R2 = simpson((w) => { const b = Math.exp(w); const g = 1 / Math.sqrt(1 - b * b); return (M * g ** 3 * b * b) / stopping({ what, mat, E: M * (g - 1) }); }, Math.log(low), Math.log(top), 600);
  /** Energy left at depth x. */
  const left = (x) => (x >= R ? 0 : energyFor({ what, mat, R: R - x }));
  return { E, R, left, speed: top, loss: stopping({ what, mat, E }), gap: relGap(R, R2) };
}
/** Dose against depth for a beam whose ranges are spread by `blur`, as n points. Each is MeV per cm for one particle. */
export function depthDose({ what, mat, E, deep, blur = 0.012, n = 160 }) {
  const R = rangeOf({ what, mat, E });
  const wide = deep / n;
  const shifts = Array.from({ length: 31 }, (_, i) => (i - 15) / 5);
  const weight = shifts.map((u) => Math.exp((-u * u) / 2));
  const sum = weight.reduce((a, b) => a + b, 0);
  const energy = (r) => (r <= 0 ? 0 : quickEnergy(what, mat, r));
  const pts = [];
  const cache = shifts.map((u) => energy(R * (1 + u * blur)));
  for (let i = 0; i < n; i++) {
    let d = 0;
    shifts.forEach((u, k) => { const next = energy(R * (1 + u * blur) - (i + 1) * wide); d += weight[k] * (cache[k] - next); cache[k] = next; });
    pts.push([(i + 0.5) * wide, d / sum / wide]);
  }
  return pts;
}

/** A photon that bounces off an electron at rest. Energies in keV, angle in degrees. */
export function compton({ E, angle }) {
  const cos = Math.cos((angle * Math.PI) / 180);
  const Eout = E / (1 + (E / ME_KEV) * (1 - cos));
  const T = E - Eout;
  // Second route: try an outgoing energy, give the electron the momentum that is left, and see if its mass is right.
  const wrong = (e) => { const p2 = E * E + e * e - 2 * E * e * cos; return (E + ME_KEV - e) ** 2 - p2 - ME_KEV ** 2; };
  let [a, b] = [0, E];
  for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (wrong(m) > 0) a = m; else b = m; }
  const px = E - Eout * cos;
  const py = Eout * Math.sqrt(Math.max(0, 1 - cos * cos));
  return { E, angle, Eout, T, other: (a + b) / 2, electron: px > 0 || py > 0 ? (Math.atan2(py, px) * 180) / Math.PI : 90, share: T / E, back: E / (1 + (2 * E) / ME_KEV), wave: 1239.84198 / E, waveOut: 1239.84198 / Eout, rate: (d) => kleinNishina(E, d), gap: relGap(Eout, (a + b) / 2) };
}
/** Chance per electron per steradian, cm². */
export function kleinNishina(E, angle) {
  const cos = Math.cos((angle * Math.PI) / 180);
  const k = 1 / (1 + (E / ME_KEV) * (1 - cos));
  return 0.5 * RE * RE * k * k * (k + 1 / k - (1 - cos * cos));
}
/** The whole chance per electron, cm². */
export const comptonArea = (E) => simpson((t) => 2 * Math.PI * Math.sin(t) * kleinNishina(E, (t * 180) / Math.PI), 0, Math.PI, 400);

const GRID = [30, 40, 50, 60, 80, 100, 150, 200, 300, 400, 500, 600, 800, 1000, 1250, 1500, 2000, 3000];
/**
 * Mass attenuation coefficients, cm²/g, with coherent scattering. Values of the kind NIST tabulates. The concrete
 * ones below 100 keV are built from its parts. Lead has a step at 88 keV, where its innermost electrons join in.
 */
export const SHIELDS = {
  water: { name: 'water', rho: 1, za: 0.5551, mu: [0.3756, 0.2683, 0.2269, 0.2059, 0.1837, 0.1707, 0.1505, 0.137, 0.1186, 0.1061, 0.09687, 0.08956, 0.07865, 0.07072, 0.06323, 0.05754, 0.04942, 0.03969] },
  concrete: { name: 'concrete', rho: 2.3, za: 0.5027, mu: [1.045, 0.54, 0.358, 0.275, 0.204, 0.1738, 0.1436, 0.1282, 0.1097, 0.09783, 0.08915, 0.08236, 0.07227, 0.06495, 0.05807, 0.05288, 0.04557, 0.03701] },
  aluminum: { name: 'aluminum', rho: 2.7, za: 0.4818, mu: [1.128, 0.5685, 0.3681, 0.2778, 0.2018, 0.1704, 0.1378, 0.1223, 0.1042, 0.09276, 0.08445, 0.07802, 0.06841, 0.06146, 0.05496, 0.05006, 0.04324, 0.03541] },
  iron: { name: 'iron', rho: 7.87, za: 0.4655, mu: [8.176, 3.629, 1.958, 1.205, 0.5952, 0.3717, 0.1964, 0.146, 0.1099, 0.094, 0.08414, 0.07704, 0.06699, 0.05995, 0.0535, 0.04883, 0.04265, 0.03621] },
  lead: { name: 'lead', rho: 11.34, za: 0.3958, edge: [88, 1.91, 7.683], mu: [30.32, 14.36, 8.041, 5.021, 2.419, 5.549, 2.014, 0.9985, 0.4031, 0.2323, 0.1614, 0.1248, 0.0887, 0.07102, 0.05876, 0.05222, 0.04606, 0.04234] },
};
/** cm²/g at any energy from 30 to 3,000 keV: straight lines on a log-log graph. */
export function massMu(mat, E) {
  const { mu, edge } = SHIELDS[mat];
  const pts = GRID.map((e, i) => [e, mu[i]]);
  const use = !edge ? pts : E < edge[0] ? [...pts.filter(([e]) => e < edge[0]), [edge[0], edge[1]]] : [[edge[0], edge[2]], ...pts.filter(([e]) => e > edge[0])];
  let i = use.findIndex(([e]) => e >= E);
  i = Math.max(1, i < 0 ? use.length - 1 : i);
  const [[a, p], [b, q]] = [use[i - 1], use[i]];
  return p * (q / p) ** (Math.log(E / a) / Math.log(b / a));
}
/** A narrow beam through a slab x cm thick. The second route takes it away layer by layer. */
export function beam({ mat, E, x }) {
  const { rho } = SHIELDS[mat];
  const mu = massMu(mat, E) * rho;
  const through = Math.exp(-mu * x);
  const n = 4000;
  const layer = (1 - (mu * x) / n / 2) / (1 + (mu * x) / n / 2);
  return { mu, mass: mu / rho, through, half: Math.LN2 / mu, tenth: Math.LN10 / mu, free: 1 / mu, layers: (mu * x) / Math.LN2, gap: relGap(through, layer ** n) };
}
/** The share of photons taken by scattering from electrons, in cm²/g. */
export const comptonMu = (mat, E) => SHIELDS[mat].za * NA * comptonArea(E);

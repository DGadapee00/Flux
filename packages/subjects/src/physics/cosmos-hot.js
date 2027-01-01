/**
 * The hot early universe: light and its temperature, the fog that cleared, the patches on the microwave sky,
 * and the first minutes. Temperatures are in kelvin or in MeV, as named. Written for the cosmology course.
 */
import { ARCSEC, C_KMS, G_SI, GYR, M_PROTON, MPC, STANDARD, ageAt, across, bisect, comoving, comovingCheck, criticalDensity, off, rate, simpson } from './cosmos.js';

const { sqrt, exp, log, log10, PI, max, min, abs } = Math;
export const K_EV = 8.617333262e-5;
export const T_NOW = 2.7255;
const H_J = 6.62607015e-34;
const K_J = 1.380649e-23;
const C = C_KMS * 1000;
const M_E = 9.1093837e-31;
const SIGMA_T = 6.6524587e-29;
const ZETA3 = 1.2020569031595942;

/* ---- Light ---- */
/** Photons in each cubic metre at temperature T, in closed form. */
export const photons = (T) => 16 * PI * ZETA3 * ((K_J * T) / (H_J * C)) ** 3;
/** The same by adding up the black-body spectrum. */
export const photonsCheck = (T) => 8 * PI * ((K_J * T) / (H_J * C)) ** 3 * simpson((x) => (x < 1e-9 ? 0 : (x * x) / Math.expm1(x)), 0, 60, 3000);
export const RAD = (8 * PI ** 5 * K_J ** 4) / (15 * (H_J * C) ** 3);
/** Energy of light in each cubic metre, J/m³. */
export const lightEnergy = (T) => RAD * T ** 4;
/** Peak wavelength, in millimetres. */
export const peakMm = (T) => 2.897771955 / T;
/** Atoms (protons and neutrons) in each cubic metre now, from their share of the critical density. */
export const baryons = (share = 0.049, H = STANDARD.H) => (share * criticalDensity(H)) / M_PROTON;
/** Photons are this many times more common. */
export const ETA = baryons() / photons(T_NOW);
/** The sky's temperature ahead of us or to the side, for a speed v in km/s and an angle from our motion. */
export const skyAhead = (v, cosine) => T_NOW * (sqrt(1 - (v / C_KMS) ** 2) / (1 - (v / C_KMS) * cosine) - 1);

/* ---- The fog clears ---- */
/** Saha's balance for hydrogen: x²/(1−x) at temperature T, with helium's quarter of the mass set aside. */
export function sahaRight(T, eta = ETA) {
  const n = 0.75 * eta * photons(T);
  return ((2 * PI * M_E * K_J * T) / H_J ** 2) ** 1.5 * exp(-13.605693 / (K_EV * T)) / n;
}
export function freeShare(T, eta = ETA) {
  const S = sahaRight(T, eta);
  return S > 1e6 ? 1 - 1 / S : (2 * S) / (S + sqrt(S * S + 4 * S));
}
export const freeShareCheck = (T, eta = ETA) => {
  const S = sahaRight(T, eta);
  // Solved for the bound share y, which is small when the gas is hot.
  const y = S > 1 ? 10 ** bisect((u) => (1 - 10 ** u) ** 2 - S * 10 ** u, -30, 0, 120) : null;
  return y == null ? 10 ** bisect((u) => 10 ** (2 * u) - S * (1 - 10 ** u), -60, 0, 160) : 1 - y;
};
/** The temperature at which a given share of the electrons is free. */
export const freezeT = (x, eta = ETA) => bisect((T) => freeShare(T, eta) - x, 1500, 9000);
/** How far light goes before it meets a free electron, as a share of c/H then. */
export function clearness(T, eta = ETA) {
  const x = freeShare(T, eta);
  const path = 1 / (0.75 * eta * photons(T) * x * SIGMA_T);
  const H = rate(T_NOW / T, STANDARD);
  return { x, path: path / (9.4607e15), ratio: path / ((C_KMS / H) * MPC) };
}

/* ---- Patches ---- */
export const Z_CLEAR = 1089;
/** How far sound had gone when the fog cleared, stretched to today, in Mpc. Sound in hot light and gas: c/√(3(1+R)). */
export function soundReach(M = STANDARD, share = 0.049, z = Z_CLEAR, n = 2000) {
  const Rnow = (3 * share) / (4 * 5.4e-5);
  const f = (s) => { const a = s * s; return 2 / (s ** 3 * sqrt((M.r / a ** 4 + M.m / a ** 3)) * sqrt(3 * (1 + Rnow * a))); };
  return (C_KMS / M.H) * simpson(f, 1e-6, sqrt(1 / (1 + z)), n);
}
/** The closed form of the same integral. */
export function soundReachCheck(M = STANDARD, share = 0.049, z = Z_CLEAR) {
  const a = 1 / (1 + z);
  const b = (3 * share) / (4 * 5.4e-5);
  const ae = M.r / M.m;
  const top = sqrt(1 + b * a) + sqrt(b * (a + ae));
  return ((C_KMS / M.H) * 2 * log(top / (1 + sqrt(b * ae)))) / sqrt(3 * M.m * b);
}
/** The angle of that reach on the sky, in degrees, in space with a curvature share k. Matter stays fixed and dark energy makes up the rest. */
export function patch(k, from = comoving) {
  const M = { ...STANDARD, L: STANDARD.L - k };
  const reach = soundReach();
  const D = across(Z_CLEAR, M, from);
  return { reach, D, straight: from(Z_CLEAR, M), degrees: (reach / D) * (180 / PI), M };
}
export const patchCheck = (k) => patch(k, comovingCheck);

/* ---- The first minutes. Temperatures in MeV. ---- */
export const Q = 1.29333;
export const ME = 0.51099895;
export const B_D = 2.224566;
export const MEV_K = 1e6 / K_EV;
/** Neutrons among neutrons and protons, while the two keep swapping. */
export const equalShare = (T) => 1 / (1 + exp(Q / T));

const fermi = (x) => 1 / (1 + exp(min(700, x)));
/** Entropy and energy of light with electron pairs, in units of light alone. */
function pairs(x) {
  const g = (y) => { const e = sqrt(y * y + x * x); return [y * y * (e + (y * y) / (3 * e || 1)) * fermi(e), y * y * e * fermi(e)]; };
  return { s: 1 + (45 / (2 * PI ** 4)) * simpson((y) => g(y)[0], 1e-9, 30, 120), e: 1 + (30 / PI ** 4) * simpson((y) => g(y)[1], 1e-9, 30, 120) };
}
/** Weak rates per second for n → p and p → n, at light temperature T and neutrino temperature Tv. The free decay sets the size. */
const FREE = simpson((q) => { const e = Q + q; return sqrt(max(0, 1 - (ME / e) ** 2)) * e * e * q * q; }, -Q + ME, 0, 400);
function weak(T, Tv, tau) {
  const f = (q) => { const e = Q + q; return sqrt(max(0, 1 - (ME / e) ** 2)) * e * e * q * q; };
  const out = (q) => f(q) * fermi(q / Tv) * fermi(-(Q + q) / T);
  const back = (q) => f(q) * fermi(-q / Tv) * fermi((Q + q) / T);
  const far = 30 * T + 3;
  const sum = (h) => simpson(h, -far - Q - ME, -Q - ME, 90) + simpson(h, -Q + ME, 0, 60) + simpson(h, 0, far, 90);
  return { down: sum(out) / FREE / tau, up: sum(back) / FREE / tau };
}
const J_PER_MEV = 1.602176634e-13;
const store = new Map();
/** Follow the neutrons from 10 MeV down to 0.02 MeV. `tau` is the life of a free neutron in seconds, `kinds` the kinds of neutrino. */
export function firstMinutes({ tau = 878.4, kinds = 3, steps = 220 } = {}) {
  const key = `${tau.toFixed(2)}|${kinds.toFixed(2)}|${steps}`;
  if (store.has(key)) return store.get(key);
  const top = log(10);
  const end = log(0.02);
  const h = (end - top) / steps;
  const rows = [];
  for (let i = 0; i <= steps; i++) {
    const T = exp(top + i * h);
    const P = pairs(ME / T);
    const Tv = T * ((4 / 11) * P.s) ** (1 / 3);
    const energy = P.e + (7 / 8) * kinds * (Tv / T) ** 4;
    const rho = (RAD * ((T * J_PER_MEV) / K_J) ** 4 * energy) / C ** 2;
    rows.push({ T, Tv, H: sqrt((8 * PI * G_SI * rho) / 3), ...weak(T, Tv, tau) });
  }
  rows[0].t = 1 / (2 * rows[0].H);
  rows[0].X = rows[0].Y = equalShare(10);
  for (let i = 1; i <= steps; i++) {
    const [p, q] = [rows[i - 1], rows[i]];
    const grow = log(p.Tv / q.Tv);
    const dt = grow / sqrt(p.H * q.H);
    q.t = p.t + dt;
    // First road: over a short step the rates hold still and the share relaxes to its own level.
    const R = sqrt((p.down + p.up) * (q.down + q.up));
    const level = (q.up + p.up) / (p.down + p.up + q.down + q.up);
    q.X = level + (p.X - level) * exp(-R * dt);
    // Second road: a balance of gains and losses, split over four smaller steps, each solved backward.
    let y = p.Y;
    for (let j = 1; j <= 8; j++) {
      const w = j / 8;
      const down = p.down ** (1 - w) * q.down ** w;
      const up = (p.up || 1e-300) ** (1 - w) * (q.up || 1e-300) ** w;
      const d = dt / 8;
      y = (y + d * up) / (1 + d * (down + up));
    }
    q.Y = y;
  }
  store.set(key, rows);
  if (store.size > 60) store.delete(store.keys().next().value);
  return rows;
}
/** One row, read between the steps. */
export function atHeat(rows, T) {
  const top = log(rows[0].T);
  const h = log(rows[1].T) - top;
  const u = max(0, min(rows.length - 1.0001, (log(T) - top) / h));
  const i = Math.floor(u);
  const w = u - i;
  const mix = (k) => exp(log(rows[i][k]) * (1 - w) + log(rows[i + 1][k]) * w);
  return { T, t: mix('t'), X: mix('X'), Y: mix('Y'), H: mix('H'), down: mix('down'), up: mix('up') };
}
/** The balance of deuterium: nuclei of it for each neutron × proton share, at baryon-to-photon ratio eta. */
export const pairing = (T, eta) => 16.28 * eta * (T / 938.92) ** 1.5 * exp(B_D / T);
/** Photons with enough energy to split a deuteron, for each proton or neutron. */
export const splitters = (T, eta) => { const x = B_D / T; return (exp(-x) * (x * x + 2 * x + 2)) / (2 * ZETA3) / eta; };
export const splittersCheck = (T, eta) => simpson((x) => (x * x) / Math.expm1(x), B_D / T, B_D / T + 50, 2000) / (2 * ZETA3) / eta;
/**
 * Deuterium piles up enough to burn on once its balance reaches this. About 1 nucleus in 250 is deuterium then. This one
 * number is set by hand, so that the measured mix gives the quarter of helium that full calculations find.
 */
export const READY = 0.04;
export const startHeat = (eta) => bisect((T) => pairing(T, eta) - READY, 0.03, 0.3);
/** The helium share by mass: every neutron left at that moment ends in helium. */
export function helium({ tau, kinds, eta = ETA } = {}) {
  const rows = firstMinutes({ tau, kinds });
  const T = startHeat(eta);
  const at = atHeat(rows, T);
  return { T, t: at.t, X: at.X, Y: 2 * at.X, check: 2 * at.Y };
}
export { ARCSEC, GYR, ageAt, log10, abs, off };

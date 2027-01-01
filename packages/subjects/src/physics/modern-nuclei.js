/**
 * Nuclei and particles, for the Modern Physics course. Energies in MeV, lengths in fm.
 * Each model finds its answer twice, and `gap` is the disagreement.
 */
import { gapOf } from './modern-relativity.js';
import { KE2 } from './modern-atoms.js';

const { abs, max, sqrt, LN2 } = Math;
/** MeV for one atomic mass unit. */
export const AMU = 931.494102;
/** Atomic masses in u. */
export const MU = { n: 1.008665, H1: 1.007825, H2: 2.014102, H3: 3.016049, He4: 4.002603, C12: 12, Fe56: 55.934936, Rn222: 222.017576, Ra226: 226.025408, U235: 235.043928 };
/** The five numbers of the binding formula, in MeV. */
export const BIND = { volume: 15.8, surface: 18.3, charge: 0.714, match: 23.2, pair: 12 };

const terms = (A, Z) => {
  const even = Number.isInteger(A) && Number.isInteger(Z);
  const pair = !even || A % 2 ? 0 : Z % 2 ? -1 : 1;
  return { volume: BIND.volume * A, surface: -BIND.surface * A ** (2 / 3), charge: (-BIND.charge * Z * Z) / A ** (1 / 3), match: (-BIND.match * (A - 2 * Z) ** 2) / A, pair: (pair * BIND.pair) / sqrt(A) };
};
export const bindingOf = (A, Z) => Object.values(terms(A, Z)).reduce((a, b) => a + b, 0);
/** The number of protons that holds `A` nucleons best, without the small pair term. */
export const bestZ = (A) => A / (2 + (BIND.charge * A ** (2 / 3)) / (2 * BIND.match));

/** A nucleus of `A` nucleons with `Z` protons. */
export function nucleus({ A = 56, Z = 26 }) {
  const t = terms(A, Z);
  const B = bindingOf(A, Z);
  const mass = Z * MU.H1 + (A - Z) * MU.n - B / AMU;
  // Second way: the charge term, by bringing the charge in from far away in thin shells; the rest, through the mass and back.
  const R = (0.6 * KE2 * A ** (1 / 3)) / BIND.charge;
  let charge = 0; const N = 2000;
  for (let i = 0; i < N; i++) { const r = ((i + 0.5) / N) * R; const q = Z * (r / R) ** 3; const dq = (3 * Z * r * r * (R / N)) / R ** 3; charge += (KE2 * q * dq) / r; }
  const back = (Z * MU.H1 + (A - Z) * MU.n - mass) * AMU;
  const split = 2 * bindingOf(A / 2 + 1e-9, Z / 2) - B;
  return { ...t, B, each: B / A, mass, missing: B / AMU, R: 1.2 * A ** (1 / 3), best: bestZ(A), split, gap: max(gapOf(charge, -t.charge), gapOf(back, B)) };
}

/** Isotopes: half-life in seconds, nucleons, and how they decay. */
const YEAR = 3.15576e7;
export const ISO = {
  tc99: { name: 'technetium-99m', half: 6.0066 * 3600, A: 99, by: 'gamma' },
  rn222: { name: 'radon-222', half: 3.8215 * 86400, A: 222, by: 'alpha' },
  h3: { name: 'tritium', half: 12.32 * YEAR, A: 3, by: 'beta' },
  c14: { name: 'carbon-14', half: 5700 * YEAR, A: 14, by: 'beta' },
  k40: { name: 'potassium-40', half: 1.248e9 * YEAR, A: 40, by: 'beta' },
};
export const YEARS = YEAR;
/** One gram of an isotope after `n` half-lives. */
export function decay({ iso = 'c14', n = 1 }) {
  const { half, A } = ISO[iso];
  const N0 = 6.02214076e23 / A;
  const left = 0.5 ** n;
  const t = n * half;
  const rate = LN2 / half;
  // Second way: let a share of what is there go in each small step.
  let y = 1; const N = 4000; const h = t / N;
  for (let i = 0; i < N; i++) { const a = -rate * y; y += h * -rate * (y + (h / 2) * a); }
  return { half, t, left, rate, mean: 1 / rate, N0, N: N0 * left, A0: rate * N0, A: rate * N0 * left, gap: gapOf(left, y) };
}

/** Quarks by flavor: charge, strangeness, and the sideways number I₃. */
export const QUARK = { u: { q: 2 / 3, s: 0, i: 1 / 2 }, d: { q: -1 / 3, s: 0, i: -1 / 2 }, s: { q: -1 / 3, s: -1, i: 0 } };
export const BARYON = { uuu: ['Δ⁺⁺', 1232], duu: ['proton', 938.27], ddu: ['neutron', 939.57], ddd: ['Δ⁻', 1232], suu: ['Σ⁺', 1189.4], dsu: ['Λ⁰', 1115.7], dds: ['Σ⁻', 1197.4], ssu: ['Ξ⁰', 1314.9], dss: ['Ξ⁻', 1321.7], sss: ['Ω⁻', 1672.5] };
export const MESON = { ud: ['π⁺', 139.57], du: ['π⁻', 139.57], uu: ['π⁰', 134.98], dd: ['π⁰', 134.98], us: ['K⁺', 493.68], su: ['K⁻', 493.68], ds: ['K⁰', 497.61], sd: ['anti-K⁰', 497.61], ss: ['φ', 1019.46] };
/** Three quarks, or a quark and the antiquark of `b`. */
export function hadron({ kind = 'baryon', a = 'u', b = 'u', c = 'd' }) {
  const parts = kind === 'baryon' ? [[a, 1], [b, 1], [c, 1]] : [[a, 1], [b, -1]];
  const add = (k) => parts.reduce((t, [f, sign]) => t + sign * QUARK[f][k], 0);
  const Q = Math.round(add('q')); const S = add('s') + 0; const B = kind === 'baryon' ? 1 : 0;
  const key = kind === 'baryon' ? [a, b, c].sort().join('') : a + b;
  const [name, mass] = (kind === 'baryon' ? BARYON : MESON)[key];
  return { Q, S, B, name, mass, parts, gap: abs(add('q') - (add('i') + (B + S) / 2)) + abs(Q - add('q')) };
}

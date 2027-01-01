/**
 * The atom, for the Modern Physics course. Each model finds its answer twice, and `gap` is the disagreement.
 */
import { gapOf } from './modern-relativity.js';
import { HC, MEC2 } from './modern-light.js';

const { sqrt, abs, max, min, cos, sin, atan, PI, floor, exp } = Math;
/** e²/4πε₀, in MeV fm or eV nm. */
export const KE2 = 1.43996455;
export const A0 = 0.0529177211;
export const RYD = 13.605693123;
/** Targets: charge, nucleons, atoms in a cubic metre. */
export const FOILS = { gold: { Z: 79, A: 197, n: 5.9e28 }, silver: { Z: 47, A: 108, n: 5.86e28 }, aluminum: { Z: 13, A: 27, n: 6.03e28 } };
export const sizeOf = (A) => 1.2 * A ** (1 / 3);

/** An alpha particle of `K` MeV aimed `b` fm off the center of a heavy nucleus. `um` is the thickness of the foil. */
export function rutherford({ K = 5.5, b = 20, foil = 'gold', um = 0.5 }) {
  const { Z, A, n } = FOILS[foil];
  const D = (2 * Z * KE2) / K;
  const th = b === 0 ? PI : 2 * atan(D / (2 * b));
  const near = D / 2 + sqrt((D * D) / 4 + b * b);
  // Second way: add up the turn along the path, from energy and angular momentum. u = 1/r, and u = top(1 - s²) tames the end.
  let turn = PI;
  if (b > 0) {
    const top = 1 / near;
    const f = (s) => { const u = top * (1 - s * s); return (b * 2 * s * top) / sqrt(max(1e-300, 1 - D * u - b * b * u * u)); };
    const N = 400; let sum = 0;
    for (let i = 0; i < N; i++) sum += f((i + 0.5) / N) / N;
    turn = PI - 2 * sum;
  }
  const share = n * um * 1e-6 * PI * (b * 1e-15) ** 2;
  const halfB = D / 2;
  return { D, deg: (th * 180) / PI, near, share, back: n * um * 1e-6 * PI * (halfB * 1e-15) ** 2, R: sizeOf(A), touch: near < sizeOf(A) + sizeOf(4), gap: b > 0 ? abs(th - turn) / (abs(th) + 0.01) : 0 };
}
/** The path as points in fm, symmetric about the x axis, with the nucleus at the origin and the beam coming from one side. */
export function pathOf({ D, b, far }) {
  if (b === 0) return [[-far, 0], [-D, 0], [-far, 0]];
  const e = sqrt(1 + (4 * b * b) / (D * D));
  const end = Math.acos(min(1, (1 + (2 * b * b) / (D * far)) / e));
  const half = Math.acos(1 / e);
  const out = [];
  for (let i = -90; i <= 90; i++) { const q = (end * i) / 90; const r = (2 * b * b) / D / (e * cos(q) - 1); const a = PI - half - q; out.push([r * cos(a), r * sin(a)]); }
  return out;
}

/** Nuclear masses in units of the electron's, for the small correction that the nucleus moves too. */
const HEAVY = { 1: 1836.15, 2: 7294.3, 3: 12786.4 };
/** One electron round a nucleus of charge Z, going from level `a` to level `b`. */
export function jump({ Z = 1, a = 3, b = 2 }) {
  const mu = HEAVY[Z] / (HEAVY[Z] + 1);
  const level = (n) => (-RYD * mu * Z * Z) / (n * n);
  const E = level(a) - level(b);
  const r = (n) => (A0 * n * n) / Z / mu;
  // Second way: take the circular orbit itself, and add its kinetic and electric energy.
  const orbit = (n) => { const hb = HC / (2 * PI); const m = MEC2 * mu; const rr = (n * n * hb * hb) / (m * Z * KE2); const pc = (n * hb) / rr; return (pc * pc) / (2 * m) - (Z * KE2) / rr; };
  return { E: abs(E), out: E > 0, same: a === b, nm: a === b ? Infinity : HC / abs(E), Ea: level(a), Eb: level(b), ra: r(a), rb: r(b), beta: (Z * KE2) / (HC / (2 * PI)) / a, gap: max(gapOf(level(a), orbit(a)), gapOf(level(b), orbit(b))) };
}

/** Electrons cross `V` volts through a gas whose atoms take `dE` eV or nothing. `Vr` volts hold back the slow ones at the end. */
export function franckHertz({ V = 12, dE = 4.9, Vr = 1.5 }) {
  const hits = floor(V / dE + 1e-9);
  const left = V - hits * dE;
  // Second way: walk through the tube in small steps and lose dE whenever there is enough.
  let [E, count] = [0, 0];
  const N = 4000;
  for (let i = 1; i <= N; i++) { E += V / N; if (E >= dE - 1e-9) { E -= dE; count++; } }
  const s = 0.45;
  const pass = 1 / (1 + exp(-(left - Vr) / (s / 1.7)));
  // Near a multiple of dE the walk may be one step late.
  const late = abs(count - hits) === 1 && min(left, dE - left) < (2 * V) / N + 1e-6;
  return { hits, left, pass, I: V ** 1.5 * (0.15 + 0.85 * pass), spots: Array.from({ length: hits }, (_, i) => ((i + 1) * dE) / V), nm: HC / dE, gap: late ? 0 : max(abs(count - hits), abs(E - left)) };
}
/** The strongest X-ray line of an element, by Moseley's rule, in keV. */
export const moseley = (Z) => 0.75 * RYD * (Z - 1) ** 2 / 1000;

/**
 * Two and more particles: exchange, the filling of levels, and entangled spins. Lengths in nm,
 * energies in eV. Each closed form has a second route beside it for the tests and the labs.
 */
import { KE, simpson } from './qm-core.js';
import { boxEnergy, boxState } from './qm-wells.js';
import { overlap, size2, spinor } from './qm-spin.js';

const { PI, sqrt, sin, cos, abs, acos, min, max } = Math;

/** Two particles in levels a and b of one box. sign: +1 bosons, −1 fermions of one spin, 0 told apart. */
export function pairDensity({ a, b, L, sign }) {
  const [f, g] = [boxState(a, L), boxState(b, L)];
  if (a === b) return sign < 0 ? () => 0 : (x, y) => (f(x) * f(y)) ** 2;
  if (!sign) return (x, y) => ((f(x) * g(y)) ** 2 + (g(x) * f(y)) ** 2) / 2;
  return (x, y) => (f(x) * g(y) + sign * g(x) * f(y)) ** 2 / 2;
}
const areaOf = (m, n, L) => (x) => { const k = PI / L; return (m === n ? x - sin(2 * m * k * x) / (2 * m * k) : sin((m - n) * k * x) / ((m - n) * k) - sin((m + n) * k * x) / ((m + n) * k)) / L; };
/** Chance that the two are closer than d. The inner sum is exact. */
export function closer({ a, b, L, sign }, d) {
  const [A, M, N] = [areaOf(a, a, L), areaOf(b, b, L), areaOf(a, b, L)];
  const [f, g] = [boxState(a, L), boxState(b, L)];
  const s = a === b ? 0 : sign;
  const inner = (x) => { const [u, v] = [max(0, x - d), min(L, x + d)]; const t = (F) => F(v) - F(u); return (f(x) ** 2 * t(M) + g(x) ** 2 * t(A)) / 2 + s * f(x) * g(x) * t(N); };
  const e = min(d, L / 2);
  return simpson(inner, 0, e, 200) + simpson(inner, e, L - e, 200) + simpson(inner, L - e, L, 200);
}
/** Chance per nm of a separation s between the two. */
export const apart = (p, s) => { const f = pairDensity(p); return 2 * simpson((x) => f(x, x + s), 0, max(0, p.L - s), 160); };
export const closerByApart = (p, d) => simpson((s) => apart(p, s), 0, min(d, p.L), 160);
/** Root of the mean square separation, from ⟨x⟩, ⟨x²⟩ and the cross term. */
export function typicalGap({ a, b, L, sign }) {
  const sq = (n) => L * L * (1 / 3 - 1 / (2 * n * n * PI * PI));
  const cross = a === b || (a - b) % 2 === 0 ? 0 : (-8 * L * a * b) / (PI * PI * (a * a - b * b) ** 2);
  return sqrt(sq(a) + sq(b) - L * L / 2 - 2 * (a === b ? 0 : sign) * cross * cross);
}

/** N electrons, two to a level, in a box. `share` puts them all in the lowest level, as bosons could be. */
export function fill(N, L, share = false) {
  const top = share ? 1 : Math.ceil(N / 2);
  const e = boxEnergy(1, L);
  const pairs = Math.floor(N / 2);
  const total = share ? N * e : e * ((pairs * (pairs + 1) * (2 * pairs + 1)) / 3 + (N % 2 ? top * top : 0));
  return { top, total, highest: top * top * e, gap: (2 * top + 1) * e, each: total / N };
}
export const fillByList = (N, L) => { const e = Array.from({ length: N }, (_, i) => boxEnergy(Math.floor(i / 2) + 1, L)); return e.reduce((u, v) => u + v, 0); };
/** Highest filled energy of a metal with n free electrons per nm³. */
export const fermi = (n) => KE * (3 * PI * PI * n) ** (2 / 3);
/** The same from a count of states in a large cube of N electrons. */
export function fermiByCount(n, N = 200000) {
  const L = (N / n) ** (1 / 3);
  const shells = new Map();
  const top = Math.ceil(1.35 * (N * 3 / PI) ** (1 / 3));
  for (let x = 1; x <= top; x++) for (let y = 1; y <= top; y++) for (let z = 1; z <= top; z++) { const q = x * x + y * y + z * z; if (q <= top * top) shells.set(q, (shells.get(q) || 0) + 2); }
  let c = 0;
  for (const q of [...shells.keys()].sort((u, v) => u - v)) { c += shells.get(q); if (c >= N) return KE * (PI / L) ** 2 * q; }
  return NaN;
}

/** Average product of the two results, ±1 each, for a singlet and magnets at angles a and b in radians. */
export const match = (a, b) => -cos(a - b);
/** The same from the four amplitudes of the singlet. */
export function matchByAmplitudes(a, b) {
  const up = (t) => [cos(t / 2), sin(t / 2)];
  const down = (t) => [-sin(t / 2), cos(t / 2)];
  let E = 0;
  for (const [s, u] of [[1, up(a)], [-1, down(a)]]) for (const [t, v] of [[1, up(b)], [-1, down(b)]]) E += s * t * ((u[0] * v[1] - u[1] * v[0]) / sqrt(2)) ** 2;
  return E;
}
/** One plan fixed in advance, with the same rule at 0° and 180°. It reaches S = 2. */
export function planned(a, b) { const d = acos(cos(a - b)); return -1 + (2 * d) / PI; }
/** Alice has a or a2, Bob b or b2. */
export const chsh = (E, { a, a2, b, b2 }) => abs(E(a, b) - E(a, b2) + E(a2, b) + E(a2, b2));
/** Largest |S| over every pair of answer sheets written in advance. */
export function bestPlan() { let top = 0; for (let k = 0; k < 16; k++) { const [A, A2, B, B2] = [1, 2, 4, 8].map((m) => (k & m ? 1 : -1)); top = max(top, abs(A * B - A * B2 + A2 * B + A2 * B2)); } return top; }
/** Chance of the same answer from one state of two spins, as a check of `match`. */
export const sameChance = (t) => size2(overlap(spinor(0), spinor(PI - t)));

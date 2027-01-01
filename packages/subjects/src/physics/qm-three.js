/**
 * Quantum mechanics in three dimensions: a box, angular momentum and the hydrogen atom. Lengths in nm,
 * energies in eV. Closed forms here. The tests and the labs check them with integrals and with the
 * grid solver of qm-core.
 */
import { BOHR, KE, RYDBERG, boundStates, simpson } from './qm-core.js';

const { PI, sqrt, sin, cos, abs, exp } = Math;
const fact = (n) => { let f = 1; for (let i = 2; i <= n; i++) f *= i; return f; };

/** Energy of a box a by a by c with half waves [nx, ny, nz]. */
export const box3 = ([nx, ny, nz], a, c, mass = 1) => (KE / mass) * PI ** 2 * ((nx * nx + ny * ny) / (a * a) + (nz * nz) / (c * c));
/** The same energy from three separate problems on a grid, sharpened by two grid sizes. */
export function box3BySum(n, a, c, mass = 1) {
  const one = (k, L) => { const f = (m) => boundStates(() => 0, 0, L, { n: m, count: k, mass }).levels[k - 1].E; return (4 * f(199) - f(99)) / 3; };
  return one(n[0], a) + one(n[1], a) + one(n[2], c);
}
/** Every state with half waves up to `top`, sorted and grouped into levels. */
export function box3Levels(a, c, mass = 1, top = 3) {
  const all = [];
  for (let x = 1; x <= top; x++) for (let y = 1; y <= top; y++) for (let z = 1; z <= top; z++) all.push({ n: [x, y, z], E: box3([x, y, z], a, c, mass) });
  all.sort((p, q) => p.E - q.E);
  const out = [];
  for (const s of all) { const last = out.at(-1); if (last && abs(s.E - last.E) < 1e-9 * s.E) last.states.push(s.n); else out.push({ E: s.E, states: [s.n] }); }
  return out;
}

/** Associated Legendre function for m ≥ 0, with no extra sign. */
export function legendre(l, m, x) {
  let p = 1;
  const s = sqrt(Math.max(0, 1 - x * x));
  for (let i = 1; i <= m; i++) p *= (2 * i - 1) * s;
  if (l === m) return p;
  let q = x * (2 * m + 1) * p;
  for (let k = m + 2; k <= l; k++) [p, q] = [q, ((2 * k - 1) * x * q - (k + m - 1) * p) / (k - m)];
  return q;
}
/** The part of Y that depends on θ. |Y|² is its square: a chance per steradian. */
export function theta(l, m) {
  const k = abs(m);
  const N = sqrt(((2 * l + 1) / (4 * PI)) * (fact(l - k) / fact(l + k)));
  return (t) => N * legendre(l, k, cos(t));
}
/** ⟨L²⟩/ħ² and the norm, from slopes and integrals alone. */
export function turnByIntegral(l, m) {
  const f = theta(l, m);
  const h = 1e-4;
  const w = (g) => 2 * PI * simpson(g, 0, PI, 800);
  const e = 1e-6;
  return {
    norm: w((t) => f(t) ** 2 * sin(t)),
    L2: w((t) => (((f(t + h) - f(t - h)) / (2 * h)) ** 2 + (m * f(t) / Math.max(e, sin(t))) ** 2) * sin(t)),
  };
}
/** Chance of a direction within `t` of the plus or minus z axis. */
export const nearAxis = (l, m, t) => 4 * PI * simpson((x) => theta(l, m)(x) ** 2 * sin(x), 0, t, 400);

/** R(r) for one electron and a nucleus of charge Z, with r in nm. */
export function radial(n, l, Z = 1) {
  const a = BOHR / Z;
  const N = sqrt((2 / (n * a)) ** 3 * (fact(n - l - 1) / (2 * n * fact(n + l))));
  const k = n - l - 1;
  const al = 2 * l + 1;
  return (r) => {
    const x = (2 * r) / (n * a);
    let [p, q] = [0, 1];
    for (let i = 0; i < k; i++) [p, q] = [q, ((2 * i + 1 + al - x) * q - (i + al) * p) / (i + 1)];
    return N * exp(-x / 2) * x ** l * q;
  };
}
export const bohrEnergy = (n, Z = 1) => (-RYDBERG * Z * Z) / (n * n);
/** Average distance from the nucleus. */
export const meanRadius = (n, l, Z = 1) => ((BOHR / Z) * (3 * n * n - l * (l + 1))) / 2;
/** Chance per nm of distance. */
export const shell = (n, l, Z = 1) => { const R = radial(n, l, Z); return (r) => (r * R(r)) ** 2; };
/** Chance of being found within r of the nucleus. */
export const inside = (n, l, Z, r) => (r <= 0 ? 0 : simpson(shell(n, l, Z), 0, r, 1200));
export const reach = (n, Z = 1) => (BOHR / Z) * (2.6 * n * n + 5 * n);
/** The most likely distance. */
export function peak(n, l, Z = 1) {
  const P = shell(n, l, Z);
  const top = reach(n, Z);
  let best = 0;
  for (let i = 1; i < 2000; i++) if (P((i * top) / 2000) > P((best * top) / 2000)) best = i;
  let [a, b] = [((best - 1) * top) / 2000, ((best + 1) * top) / 2000];
  for (let i = 0; i < 80; i++) { const [u, v] = [a + (b - a) / 3, b - (b - a) / 3]; if (P(u) < P(v)) a = u; else b = v; }
  return (a + b) / 2;
}
/** Norm, average distance and energy from integrals of R and its slope. */
export function radialByIntegral(n, l, Z = 1) {
  const R = radial(n, l, Z);
  const end = reach(n, Z) * 2;
  const h = BOHR * 1e-4;
  const u = (r) => r * R(r);
  const w = (g) => simpson(g, 1e-9, end, 6000);
  const slope = (r) => (u(r + h) - u(r - h)) / (2 * h);
  const e2 = 2 * RYDBERG * BOHR * Z;
  const V = w((r) => (-e2 / r) * u(r) ** 2);
  const T = w((r) => KE * (slope(r) ** 2 + (l * (l + 1) * u(r) ** 2) / (r * r)));
  return { norm: w((r) => u(r) ** 2), mean: w((r) => r * u(r) ** 2), E: T + V, V, T };
}
/** |ψ|² on a slice through the z axis, per nm³. x is the distance from the axis. */
export function orbital(n, l, m, Z = 1) {
  const [R, Y] = [radial(n, l, Z), theta(l, m)];
  return (x, z) => { const r = Math.hypot(x, z); return (R(r) * Y(r ? Math.acos(z / r) : 0)) ** 2; };
}

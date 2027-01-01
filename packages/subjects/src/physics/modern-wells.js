/**
 * Boxes, wells, barriers and shells, for the Modern Physics course. Energies in eV, lengths in nm.
 * Each model finds its answer twice, and `gap` is the disagreement.
 */
import { gapOf } from './modern-relativity.js';
import { HC, MEC2 } from './modern-light.js';
import { HBARC, MASS } from './modern-waves.js';

const { sqrt, abs, max, min, exp, sin, asin, sinh, hypot, PI, floor, ceil } = Math;

/** Solves psi'' = f(x) psi from x0 to x1 in N steps of the Runge-Kutta rule. Returns psi, its slope and the crossings of zero. */
function march(f, x0, x1, y, v, N, keep = null) {
  const h = (x1 - x0) / N;
  let nodes = 0;
  for (let i = 0; i < N; i++) {
    const x = x0 + i * h;
    const [a, b, c] = [f(x + 1e-9 * h), f(x + h / 2), f(x + h - 1e-9 * h)];
    const k1 = a * y; const v2 = v + (h / 2) * k1; const k2 = b * (y + (h / 2) * v);
    const v3 = v + (h / 2) * k2; const k3 = b * (y + (h / 2) * v2);
    const v4 = v + h * k3; const k4 = c * (y + h * v3);
    const y1 = y + (h / 6) * (v + 2 * v2 + 2 * v3 + v4);
    v += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    if (y1 * y < 0) nodes++;
    y = y1;
    keep?.push([x + h, y]);
  }
  return { y, v, nodes };
}

/** A particle shut in a box of `L` nm, in level `n`. `to` is the part of the box, from its left end, that we ask about. */
export function box({ L = 1, n = 1, who = 'electron', to = 0.25 }) {
  const m = MASS[who];
  const level = (k) => (k * k * HC * HC) / (8 * m * L * L);
  const E = level(n);
  // Second way: shoot a wave from the left wall, and turn the energy until it vanishes at the right one.
  const miss = (e) => march(() => (-2 * m * e) / (HBARC * HBARC), 0, L, 0, 1 / L, 400 + 100 * n).y;
  let [a, b] = [E * 0.9, E * 1.05];
  const fa = Math.sign(miss(a));
  for (let i = 0; i < 40; i++) { const e = (a + b) / 2; if (Math.sign(miss(e)) === fa) a = e; else b = e; }
  const share = to - sin(2 * PI * n * to) / (2 * PI * n);
  let sum = 0;
  for (let i = 0; i < 2000; i++) sum += (2 * sin(PI * n * to * ((i + 0.5) / 2000)) ** 2 * to) / 2000;
  return { E, E1: level(1), up: level(n + 1) - E, nm: HC / (level(n + 1) - E), lam: (2 * L) / n, share, gap: max(gapOf(E, a), abs(share - sum)) };
}

/** An electron in a well `U` eV deep and `L` nm wide, at energy `E` above the floor. */
export function well({ U = 5, L = 1, E = 1 }) {
  const k0 = sqrt(2 * MEC2 * U) / HBARC;
  const levels = [];
  // kL = nπ - 2 asin(k/k0): the wave turns a little at each soft wall.
  for (let n = 1; n <= ceil((k0 * L) / PI); n++) {
    let [a, b] = [0, k0];
    for (let i = 0; i < 60; i++) { const k = (a + b) / 2; if (k * L - n * PI + 2 * asin(min(1, k / k0)) < 0) a = k; else b = k; }
    levels.push((HBARC * a) ** 2 / (2 * MEC2));
  }
  const near = levels.reduce((p, e, i) => (abs(e - E) < abs(levels[p] - E) ? i : p), 0);
  // Second way: how many levels lie below an energy is the number of zeros of the wave that starts right on the left.
  const f = (e) => (x) => (2 * MEC2 * ((x < 0 || x > L ? U : 0) - e)) / (HBARC * HBARC);
  const grow = (e) => { const q = sqrt(max(0, 2 * MEC2 * (U - e))) / HBARC; const r = march(f(e), 0, L, 1, q, 600); return r.v + q * r.y; };
  const lv = levels[near];
  const w = min(0.02 * U, 0.01 * lv);
  let [a, b] = [lv - w, min(U, lv + w)];
  const s0 = Math.sign(grow(a));
  for (let i = 0; i < 40; i++) { const e = (a + b) / 2; if (Math.sign(grow(e)) === s0) a = e; else b = e; }
  const leak = (e) => HBARC / sqrt(2 * MEC2 * max(1e-9, U - e));
  // The share outside: the tails against the whole.
  const q = 1 / leak(lv); const k = sqrt(2 * MEC2 * lv) / HBARC;
  const out = (sin(asin(min(1, k / k0))) ** 2 / q);
  const inside = L / 2 + sin(2 * asin(min(1, k / k0))) / (2 * k);
  return { levels, n: levels.length, near, level: lv, off: E - lv, fits: abs(E - lv) < 0.004 * U, hard: ((near + 1) ** 2 * HC * HC) / (8 * MEC2 * L * L), leak: leak(lv), outside: out / (out + inside), grow: grow(E), gap: gapOf(lv, a) };
}
/** The wave at energy `E`, started as a fading tail on the left, from -far to L + far. */
export function wellWave({ U, L, E }, far, N = 500) {
  const q = sqrt(max(0, 2 * MEC2 * (U - E))) / HBARC;
  const f = (x) => (2 * MEC2 * ((x < 0 || x > L ? U : 0) - E)) / (HBARC * HBARC);
  const pts = [];
  for (let i = 0; i <= 60; i++) { const x = -far + (far * i) / 60; pts.push([x, exp(q * x)]); }
  const r = march(f, 0, L, 1, q, N, pts);
  march(f, L, L + far, r.y, r.v, 200, pts);
  return pts;
}

/** An electron of `E` eV meets a wall of `phi` eV above it and `d` nm thick. */
export function barrier({ phi = 4.5, d = 0.5, E = 5 }) {
  const U = E + phi;
  const q = sqrt(2 * MEC2 * phi) / HBARC;
  const T = 1 / (1 + (U * U * sinh(q * d) ** 2) / (4 * E * phi));
  // Second way: carry the wave back through the wall, from a plain wave on the far side.
  const k = sqrt(2 * MEC2 * E) / HBARC;
  const f = () => q * q;
  const re = march(f, 0, -d, 1, 0, 800);
  const im = march(f, 0, -d, 0, k, 800);
  const [ar, ai] = [(re.y + im.v / k) / 2, (im.y - re.v / k) / 2];
  return { T, q, fade: 1 / q, tenfold: Math.LN10 / (2 * q), rough: exp(-2 * q * d), gap: gapOf(T, 1 / hypot(ar, ai) ** 2) };
}
/** Height of a flat surface with one extra atom on it, in nm, under a real tip that is a little blunt. */
export const bump = (x) => 0.2 * exp(-((x / 0.28) ** 2));
/** A tip at height `z` above the surface and `x` from the extra atom. The current is measured against a gap of 0.5 nm. */
export function stm({ z = 0.7, x = 0, phi = 4.5 }) {
  const d = z - bump(x);
  const b = barrier({ phi, d });
  const ref = barrier({ phi, d: 0.5 });
  return { ...b, d, I: b.T / ref.T, gap: max(b.gap, ref.gap) };
}

/** First ionization energies in eV, for Z = 1 to 36. */
export const FREE = [13.59844, 24.58738, 5.39171, 9.32269, 8.29803, 11.2603, 14.53414, 13.61806, 17.42282, 21.5646, 5.13908, 7.64624, 5.98577, 8.15169, 10.48669, 10.36001, 12.96764, 15.75962, 4.34066, 6.11316, 6.5615, 6.8281, 6.7462, 6.7665, 7.43402, 7.9024, 7.881, 7.6398, 7.72638, 9.3942, 5.9993, 7.8994, 9.7886, 9.75238, 11.81381, 13.99961];
export const SYMBOL = 'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr'.split(' ');
export const NAME = 'hydrogen helium lithium beryllium boron carbon nitrogen oxygen fluorine neon sodium magnesium aluminum silicon phosphorus sulfur chlorine argon potassium calcium scandium titanium vanadium chromium manganese iron cobalt nickel copper zinc gallium germanium arsenic selenium bromine krypton'.split(' ');
const ORDER = [['1s', 1, 2], ['2s', 2, 2], ['2p', 2, 6], ['3s', 3, 2], ['3p', 3, 6], ['4s', 4, 2], ['3d', 3, 10], ['4p', 4, 6]];
/** How the electrons of a free atom fill the places, by the usual order. Chromium and copper move one 4s electron to 3d. */
export function atom({ Z = 11 }) {
  let left = Z;
  const sub = ORDER.map(([name, n, room]) => { const k = min(left, room); left -= k; return { name, n, room, k }; });
  if (Z === 24 || Z === 29) { sub[5].k -= 1; sub[6].k += 1; }
  const shell = [1, 2, 3, 4].map((n) => sub.filter((s) => s.n === n).reduce((a, s) => a + s.k, 0));
  const top = shell.reduce((p, k, i) => (k ? i + 1 : p), 0);
  const ion = FREE[Z - 1];
  const zeff = top * sqrt(ion / 13.5984);
  // Second way: count places by their four numbers, one electron in each, in the order of n + l and then n.
  const seats = [];
  for (let n = 1; n <= 4; n++) for (let l = 0; l < n; l++) for (let m = -l; m <= l; m++) for (const s of [1, -1]) seats.push([n + l, n, l, m, s]);
  seats.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const count = [0, 0, 0, 0];
  for (const s of seats.slice(0, Z)) count[s[1] - 1]++;
  if (Z === 24 || Z === 29) { count[3]--; count[2]++; }
  return { sub: sub.filter((s) => s.k), shell, top, outer: shell[top - 1], ion, zeff, sum: shell.reduce((a, b) => a + b, 0), full: [2, 10, 18, 36].includes(Z), gap: shell.reduce((a, k, i) => a + abs(k - count[i]), 0) + abs(floor(ion) - floor((zeff / top) ** 2 * 13.5984 + 1e-9)) };
}
/** Chance per nm of finding hydrogen's electron at a distance r, for 1s, 2s and 2p. `a` is the Bohr radius. */
export const radial = { '1s': (r, a) => (4 * r * r * exp((-2 * r) / a)) / a ** 3, '2s': (r, a) => (r * r * (2 - r / a) ** 2 * exp(-r / a)) / (8 * a ** 3), '2p': (r, a) => (r ** 4 * exp(-r / a)) / (24 * a ** 5) };

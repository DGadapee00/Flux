/**
 * How stars end (AST 3204 unit 4).
 *
 * White dwarfs. The pressure comes from electrons packed so tightly that they must move fast, at any
 * temperature. Pressure and density follow from x, the top electron momentum over mₑc:
 *   P = A [x(2x² − 3)√(1 + x²) + 3 asinh x],   ρ = B x³   (two nucleons for each electron)
 * and gravity balances the pressure at every depth. The radius falls as the mass grows, and reaches zero at 1.46 Suns. With
 * smaller effects included the limit is about 1.44, or 1.4 in round numbers.
 *
 * Collapse. The speed that escapes a mass M from radius R is √(2GM/R). It reaches light speed at 2GM/c².
 * Newton's sum and Einstein's give the same radius.
 *
 * Second routes: the dwarf by Chandrasekhar's single equation against stepping pressure and mass in SI
 * units, and the escape speed by adding up the work against gravity.
 */
import { G_SI, M_SUN } from './spectra.js';
import { R_SUN } from './starlight.js';

const C = 2.99792458e8;
const ME = 9.1093837e-31;
const H = 6.62607015e-34;
const U = 1.66053907e-27;
const A = (Math.PI * ME ** 4 * C ** 5) / (3 * H ** 3);
const B = (16 * Math.PI * U * ME ** 3 * C ** 3) / (3 * H ** 3);
export const R_EARTH = 6371;
const off = (a, b) => Math.abs(a - b) / Math.max(Math.abs(a), Math.abs(b));

/** Route one: one equation for φ, the electron energy, from the centre out. `x` is the momentum at the centre. */
function dwarfFrom(x, n = 1500) {
  const y0 = Math.hypot(1, x);
  const inv = 1 / y0 ** 2;
  const f = (r, q, s) => [s, -(Math.max(q * q - inv, 0) ** 1.5) - (2 * s) / r];
  const edge = 1 / y0;
  let [r, q, s] = [1e-5, 1, 0];
  const h = 7 / n;
  let last;
  while (q > edge) {
    last = [r, q, s];
    const [a, b] = f(r, q, s);
    const [c, d] = f(r + h / 2, q + (h * a) / 2, s + (h * b) / 2);
    const [e, g] = f(r + h / 2, q + (h * c) / 2, s + (h * d) / 2);
    const [i, j] = f(r + h, q + h * e, s + h * g);
    q += (h * (a + 2 * c + 2 * e + i)) / 6;
    s += (h * (b + 2 * d + 2 * g + j)) / 6;
    r += h;
  }
  const t = (last[1] - edge) / (last[1] - q);
  r = last[0] + t * h;
  s = last[2] + t * (s - last[2]);
  const unit = Math.sqrt((2 * A) / (Math.PI * G_SI)) / (B * y0);
  return { M: (4 * Math.PI * unit ** 3 * B * y0 ** 3 * r * r * -s) / M_SUN, km: (unit * r) / 1000 };
}
/** Route two: pressure and mass, shell by shell, in SI units. */
function dwarfByShells(x0, n = 6000) {
  const h = (4e7 / Math.cbrt(1 + x0 * x0 * x0)) / n;
  let [r, x, m] = [h, x0, (4 / 3) * Math.PI * h ** 3 * B * x0 ** 3];
  // dP/dx = 8A x⁴/√(1 + x²)
  const f = (rr, xx, mm) => [(-G_SI * mm * B * Math.sqrt(1 + xx * xx)) / (rr * rr * 8 * A * xx), 4 * Math.PI * rr * rr * B * xx ** 3];
  let edge = r;
  while (x > 0.004 * x0) {
    const [a, b] = f(r, x, m);
    const xm = x + (h * a) / 2;
    if (xm <= 0) break;
    const [c, d] = f(r + h / 2, xm, m + (h * b) / 2);
    if (x + h * c <= 0) { edge = r - x / c; break; }
    x += h * c; m += h * d; r += h; edge = r;
  }
  return { M: m / M_SUN, km: edge / 1000 };
}
/** Mass and radius along the whole family, for drawing. */
export const dwarfCurve = () => Array.from({ length: 60 }, (_, i) => dwarfFrom(0.25 * 400 ** (i / 59), 500));
const seen = new Map();
/** The dwarf of mass M, by a search on its centre. */
export function whiteDwarf(M) {
  const key = M.toFixed(5);
  if (!seen.has(key)) {
    let [lo, hi] = [0.05, 200];
    for (let i = 0; i < 34; i++) { const mid = Math.sqrt(lo * hi); if (dwarfFrom(mid, 500).M > M) hi = mid; else lo = mid; }
    const x = Math.sqrt(lo * hi);
    const [one, two] = [dwarfFrom(x), dwarfByShells(x)];
    if (seen.size > 600) seen.clear();
    seen.set(key, { km: one.km, center: B * x ** 3, gap: Math.max(off(one.km, two.km), off(one.M, two.M), off(one.M, M)) });
  }
  return seen.get(key);
}
export const limitMass = () => dwarfFrom(3000, 4000).M;
const mean = (M, km) => (M * M_SUN) / ((4 / 3) * Math.PI * (km * 1000) ** 3);

export function dwarf({ M }) {
  const { km, gap } = whiteDwarf(M);
  const density = mean(M, km);
  // A teaspoon holds 5 cm³.
  return { M, km, earths: km / R_EARTH, R: (km * 1000) / R_SUN, density, spoon: density * 5e-6, gravity: (G_SI * M * M_SUN) / (km * 1000) ** 2, gap };
}

/** Radius of no escape, in km. */
export const horizon = (M) => (2 * G_SI * M * M_SUN) / C ** 2 / 1000;
/** Escape speed as a share of light speed, Newton's sum. */
export const escape = (M, km) => Math.sqrt(horizon(M) / km);
export function escapeByWork(M, km) {
  // Work per kilogram from R out to forever, with r = R/u, u from 1 to 0, in 400 slices.
  let w = 0;
  const [R, n] = [km * 1000, 400];
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; w += (G_SI * M * M_SUN) / (R / u) ** 2 * (R / u ** 2) / n; }
  return Math.sqrt(2 * w) / C;
}
export function squeeze({ logM, logR }) {
  const [M, km] = [10 ** logM, 10 ** logR];
  const v = escape(M, km);
  const rs = horizon(M);
  return { M, km, v, kms: (v * C) / 1000, rs, trapped: km <= rs, clock: km > rs ? Math.sqrt(1 - rs / km) : 0, gap: off(v, escapeByWork(M, km)) };
}
/** A core that shrinks keeps its spin: the period goes as the radius squared. */
export const spun = (period, from, to) => period * (to / from) ** 2;

/**
 * Planets of other stars (AST 3113 unit 8).
 *
 * Transit. A dark disc of size k (in star radii) crosses an evenly bright one. The light lost is their shared area over
 * the star's. The check adds the shared area in thin strips.
 * Wobble. The star moves at K = (2πG/P)^(1/3) m sin i/(M + m)^(2/3)/√(1 − e²). The check moves star and planet round
 * their common center and takes the change of place.
 * Air. Gas whose haze falls off as e^(−z/H) blocks light as if it were solid up to H(γ + ln τ₀). The check adds the
 * blocked light in thin rings.
 */
import { off, place } from './orbits.js';

const { PI, sqrt, acos, cos, sin, exp, log, abs, min, max, cbrt } = Math;
const G = 6.674e-11;
export const SUN_R = 695700;
export const EARTH_R = 6371;
export const JUP_R = 69911;
const SUN_KG = 1.989e30;
export const JUP_KG = 1.898e27;
const AU_KM = 1.495979e8;
const DAY = 86400;
export const EULER = 0.5772157;

/** Share of the star's light that is hidden when the centers are d star radii apart. */
export function hidden(k, d) {
  if (d >= 1 + k) return 0;
  if (d <= abs(1 - k)) return min(1, k * k);
  const a = acos((d * d + k * k - 1) / (2 * d * k)); const b = acos((d * d + 1 - k * k) / (2 * d));
  return (k * k * a + b - 0.5 * sqrt(max(0, (k + 1 - d) * (d + k - 1) * (d - k + 1) * (d + k + 1)))) / PI;
}
const strips = (k, d, n = 4000) => { let s = 0; for (let i = 0; i < n; i++) { const x = d - k + (2 * k * (i + 0.5)) / n; const p = sqrt(max(0, k * k - (x - d) ** 2)); const q = sqrt(max(0, 1 - x * x)); s += 2 * min(p, q) * ((2 * k) / n); } return s / PI; };
export const period = (a, M) => (2 * PI * sqrt((a * AU_KM * 1000) ** 3 / (G * M * SUN_KG))) / DAY;
/** Star: radius Rs and mass M in Suns. Planet: radius Rp in Earths, a in AU, b the height of its path, x its place (star radii). */
export function transit({ Rs, M, Rp, a, b, x }) {
  const k = (Rp * EARTH_R) / (Rs * SUN_R); const P = period(a, M);
  const v = (2 * PI * a * AU_KM) / (P * DAY);
  const half = b < 1 + k ? sqrt((1 + k) ** 2 - b * b) : 0;
  const d = Math.hypot(x, b); const lost = hidden(k, d);
  return { k, P, v, d, lost, deep: hidden(k, b), half, hours: (2 * half * Rs * SUN_R) / v / 3600, chance: (Rs * SUN_R) / (a * AU_KM), light: 1 - lost, gap: abs(lost - strips(k, d)) / max(1e-9, k * k) };
}

/** m in Jupiters, M in Suns, P in days, tilt in degrees (90 is edge on), e the shape, w the turn of the orbit, f the part of a turn gone by. */
export function wobble({ m, M, P, tilt, e, w = 0, f = 0 }) {
  const all = M * SUN_KG + m * JUP_KG; const s = sin((tilt * PI) / 180); const t = P * DAY;
  const K = (cbrt((2 * PI * G) / t) * m * JUP_KG * s) / all ** (2 / 3) / sqrt(1 - e * e);
  const a = cbrt((G * all * t * t) / (4 * PI * PI)); // m
  const W = (w * PI) / 180;
  const star = (q) => { const [x, y] = place(1, e, 2 * PI * q); const r = (-a * m * JUP_KG) / all; return [r * (x * cos(W) - y * sin(W)), r * (x * sin(W) + y * cos(W))]; };
  const speed = (q) => { const [x, y] = place(1, e, 2 * PI * q); const nu = Math.atan2(y, x); return K * (cos(nu + W) + e * cos(W)); };
  const h = 1e-5; const by = (q) => (-(star(q + h)[1] - star(q - h)[1]) * s) / (2 * h * t);
  // Seen from far off along −y, so a star that goes away has a positive speed.
  return { K, a: a / 1000 / AU_KM, now: -speed(f), speed: (q) => -speed(q), star: star(f).map((v) => v / 1000), r: (a * m * JUP_KG) / all / 1000, least: m * s, gap: max(...[0.03, 0.21, 0.48, 0.77].map((q) => abs(speed(q) - by(q)) / max(K, 1e-9))) };
}

/** Bands of a made-up but fair spectrum: middle in µm, width, strength as ln τ₀, and the gas. */
export const BANDS = { water: [[1.15, 0.05, 2.5], [1.4, 0.08, 4.5], [1.9, 0.1, 5], [2.7, 0.18, 6]], carbon: [[2.0, 0.04, 2], [2.75, 0.07, 4], [4.3, 0.13, 7.5]], sodium: [[0.589, 0.012, 7]] };
export const thick = (lam, gases, floor = 1) => floor + gases.reduce((s, g) => s + BANDS[g].reduce((q, [c, w, h]) => q + h * exp(-0.5 * ((lam - c) / w) ** 2), 0), 0);
/** Scale heights an exponential air adds to a planet, when its thickness at the bottom is t: γ + ln t + E₁(t). */
export function swell(t) {
  if (t > 15) return EULER + log(t);
  let [sum, term] = [0, 1]; for (let k = 1; k < 80; k++) { term *= t / k; sum += (k % 2 ? term : -term) / k; }
  return sum;
}
export function sniff({ Rs, Rp, T, M, g, lam, gases, cloud = 0 }) {
  const H = (8.314 * T) / ((M / 1000) * g) / 1000;
  const t0 = exp(max(thick(lam, gases), cloud));
  const z = H * swell(t0);
  const R = Rp * EARTH_R; const S = Rs * SUN_R;
  const extra = (r) => (2 * R * r + r * r) / (S * S);
  // The same by rings.
  let ring = 0; const n = 6000; const top = 30 * H; for (let i = 0; i < n; i++) { const q = ((i + 0.5) * top) / n; ring += 2 * (1 - exp(-t0 * exp(-q / H))) * (top / n); }
  return { H, z, steps: z / H, base: (R / S) ** 2, extra: extra(z), one: (2 * R * H) / (S * S), depth: (R / S) ** 2 + extra(z), gap: off(ring / 2, z) };
}
/** Light a planet throws back, next to its star's: A(R/2a)². */
export const contrast = (A, Rp, a) => A * ((Rp * EARTH_R) / (2 * a * AU_KM)) ** 2;

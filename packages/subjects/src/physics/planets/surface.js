/**
 * How old and how high a surface can be (AST 3113 unit 3).
 *
 * Craters. On the Moon the number of craters at least 1 km wide on each km² of a surface of age T (billion years) is
 *   N(T) = 5.44×10⁻¹⁴ (e^{6.93T} − 1) + 8.38×10⁻⁴ T,
 * the published fit of Neukum and others to dated landing places. Here the number wider than D goes as 1/D².
 *
 * Isochron. Rubidium-87 turns into strontium-87. With both measured against strontium-86,
 *   y = y₀ + x (e^{λT} − 1), so minerals of one rock lie on a line whose slope gives T.
 *
 * Mountain. Rock gives way when the weight over each square metre, ρgh, passes its crushing strength.
 */
import { off } from './orbits.js';

const { exp, log, expm1, log1p, max, min, sqrt, PI } = Math;
const [FADE, A, FLAT] = [6.93, 5.44e-14, 8.38e-4];
const SIDE = 100;

export const craters = (T, D = 1) => (A * expm1(FADE * T) + FLAT * T) / (D * D);
/** New craters per km² per billion years, on a surface of age T. */
export const rain = (T) => A * FADE * exp(FADE * T) + FLAT;
export function ageFrom(n, D = 1) {
  let [lo, hi] = [0, 4.6];
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (craters(m, D) > n) hi = m; else lo = m; }
  return (lo + hi) / 2;
}
/** The fixed list of craters on a square 100 km wide, in order of birth: [x, y, width], all in km. */
export const FIELD = (() => {
  let s = 20270101;
  const roll = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  return Array.from({ length: 1300 }, (_, i) => [SIDE * roll(), SIDE * roll(), min(40, 1 / sqrt(((i + 1) * 0.6180339887) % 1))]);
})();

export function plain({ T, D }) {
  const born = Math.round(craters(T) * SIDE * SIDE);
  const seen = FIELD.slice(0, born).filter((c) => c[2] >= D).length;
  const n = craters(T, D);
  // Second route: add up the rain of rocks over the life of the surface.
  let sum = 0;
  const steps = 800;
  for (let i = 0; i < steps; i++) sum += rain(((i + 0.5) * T) / steps) * (T / steps);
  return { T, D, born, seen, n, count: n * SIDE * SIDE, rate: rain(T), now: rain(0), older: rain(T) / rain(0), age: ageFrom(n, D), gap: max(off(sum / (D * D), n), off(ageFrom(n, D), T)) };
}

/** Rubidium-87, per billion years. */
export const LAMBDA = Math.LN2 / 49.23;
export const GRAINS = [0.08, 0.34, 0.66, 1];
export function isochron({ T, start, rich }) {
  const xs = GRAINS.map((k) => k * rich);
  const grow = expm1(LAMBDA * T);
  const grains = xs.map((x) => [x, start + x * grow]);
  // Second route: let the atoms decay in small steps, then fit a line.
  const steps = 400;
  const run = xs.map((x) => { let p = x * exp(LAMBDA * T); let d = start; for (let i = 0; i < steps; i++) { const h = T / steps; const k = LAMBDA * h * (1 - (LAMBDA * h) / 2 + (LAMBDA * h) ** 2 / 6); d += p * k; p -= p * k; } return [p, d]; });
  const mx = run.reduce((n, p) => n + p[0], 0) / 4;
  const my = run.reduce((n, p) => n + p[1], 0) / 4;
  const slope = run.reduce((n, p) => n + (p[0] - mx) * (p[1] - my), 0) / run.reduce((n, p) => n + (p[0] - mx) ** 2, 0);
  return { T, start, rich, grains, slope: grow, age: log1p(slope) / LAMBDA, cut: my - slope * mx, left: exp(-LAMBDA * T), gap: max(off(log1p(slope) / LAMBDA, T), off(my - slope * mx, start)) };
}

/** `h` in km, `g` in m/s², `strength` in MPa, `rho` in kg/m³. */
export function mountain({ h, g, strength, rho }) {
  const load = (rho * g * h * 1000) / 1e6;
  const most = (strength * 1e6) / (rho * g) / 1000;
  // Second route: stack thin layers until the lowest one gives.
  const dz = most * 1e-3;
  let p = 0;
  let z = 0;
  while (p < strength) { p += (rho * g * dz * 1000) / 1e6; z += dz; }
  return { h, g, strength, rho, load, most, holds: h <= most, share: h / most, gap: off(z, most) };
}
/** Radius in km below which a body of this rock can stay lumpy: where the limit equals the radius. */
export const lumpy = (strength, rho) => sqrt((3 * strength * 1e6) / (4 * PI * 6.674e-11 * rho * rho)) / 1000;
/** Age in billion years from daughter per parent. */
export const clock = (ratio, half) => (half * log(1 + ratio)) / Math.LN2;

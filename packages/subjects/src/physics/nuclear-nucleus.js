/** Size and shape: radius, density and electron scattering from a uniform ball of charge. */
import { simpson } from './foundations.js';

export const HBARC = 197.3269804;
/** e²/4πε₀, MeV fm. */
export const E2 = 1.43996455;
export const R0 = 1.2;
export const radius = (A) => R0 * Math.cbrt(A);
/** First zero of sin x − x cos x, by bisection of tan x = x. */
export const FIRST_DARK = (() => {
  let [lo, hi] = [4, 4.7];
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (Math.sin(m) - m * Math.cos(m) > 0) lo = m; else hi = m; }
  return (lo + hi) / 2;
})();

/** Form factor of a uniform ball at x = qR, and the same by adding up its shells. */
export const ballFactor = (x) => (x < 1e-3 ? 1 - (x * x) / 10 : (3 * (Math.sin(x) - x * Math.cos(x))) / x ** 3);
export const shellFactor = (x) => (x < 1e-3 ? 1 - (x * x) / 10 : simpson((u) => (3 * u * Math.sin(x * u)) / x, 0, 1, 400));
const rad = Math.PI / 180;
export const momentumTransfer = (E, deg) => (2 * E * Math.sin((deg * rad) / 2)) / HBARC;

/** Electrons of E MeV on a nucleus of A nucleons, seen at an angle. `rate` is relative to a point charge at 10°. */
export function scatter({ A, E, angle }) {
  const R = radius(A);
  const rateAt = (deg) => {
    const h = (deg * rad) / 2;
    return (ballFactor(momentumTransfer(E, deg) * R) ** 2 * Math.cos(h) ** 2 * Math.sin(5 * rad) ** 4) / (Math.cos(5 * rad) ** 2 * Math.sin(h) ** 4);
  };
  const s = (FIRST_DARK * HBARC) / (2 * E * R);
  const dark = s < 1 ? (2 * Math.asin(s)) / rad : null;
  const q = momentumTransfer(E, angle);
  const [F, other] = [ballFactor(q * R), shellFactor(q * R)];
  return { A, E, angle, R, q, F, rate: rateAt(angle), rateAt, dark, wave: (2 * Math.PI * HBARC) / E, density: A / ((4 / 3) * Math.PI * R ** 3), gap: Math.abs(F - other) };
}

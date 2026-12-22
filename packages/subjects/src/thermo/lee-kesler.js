/**
 * The generalized compressibility chart: Z over reduced temperature and pressure, from the simple-fluid
 * equation of Lee and Kesler, AIChE J. 21, 510 (1975). It is the chart textbooks print for all gases.
 * test/fluids.test.js holds it against argon, the kind of fluid it was fitted to.
 */
const { exp, log } = Math;

/** p_r v_r/T_r as a function of y = 1/v_r, where v_r = v p_c/(R T_c). */
function zOf(t, y) {
  const B = 0.1181193 - 0.265728 / t - 0.15479 / t ** 2 - 0.030323 / t ** 3;
  const C = 0.0236744 - 0.0186984 / t;
  const D = 0.155488e-4 + 0.623689e-4 / t;
  const y2 = y * y;
  return 1 + B * y + C * y2 + D * y2 * y2 * y + (0.042724 / t ** 3) * y2 * (0.65392 + 0.060167 * y2) * exp(-0.060167 * y2);
}
/** Reduced boiling pressure of the simple fluid, for t < 1. */
export const boilingPr = (t) => (t >= 1 ? 1 : exp(5.92714 - 6.09648 / t - 1.28862 * log(t) + 0.169347 * t ** 6));

/** Z at reduced temperature t and pressure p. `side` 'f' or 'g' settles the boiling line itself. */
export function chartZ(t, p, side = null) {
  const liquid = t < 1 && (side ? side === 'f' : p > boilingPr(t));
  const P = (y) => y * t * zOf(t, y);
  let lo = 0;
  let hi = 12;
  if (t < 1) {
    // Walk in from the dilute or the dense end to the first crossing.
    const step = 0.02;
    if (liquid) { let y = 12; while (y > step && P(y) > p) y -= step; [lo, hi] = [y, y + step]; }
    else { let y = 0; while (y < 12 && P(y) < p && P(y + step) > P(y)) y += step; [lo, hi] = [Math.max(0, y - step), y]; }
  }
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if (P(m) < p) lo = m;
    else hi = m;
  }
  return p / ((lo + hi) / 2) / t;
}

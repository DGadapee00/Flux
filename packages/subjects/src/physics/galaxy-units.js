/**
 * Units for Galactic Astronomy (AST 3303). Lengths in parsecs or kiloparsecs, speeds in km/s, masses in Suns.
 * The constants are CODATA and IAU values. R0 and V0 are round values for the Sun's place in the Milky Way.
 */
export const G_SI = 6.6743e-11;
export const C_KMS = 299792.458;
export const K_B = 1.380649e-23;
export const M_H = 1.6735e-27;
export const M_P = 1.67262192e-27;
export const SIGMA_T = 6.6524587e-29;
export const M_SUN = 1.98841e30;
export const R_SUN_KM = 695700;
export const AU_KM = 1.495978707e8;
export const PC_KM = 3.0856775814913673e13;
export const YEAR_S = 3.15576e7;
export const L_SUN_W = 3.828e26;
/** Arcseconds in a radian. */
export const ARCSEC = (180 * 3600) / Math.PI;
/** Newton's constant in kpc (km/s)² per Sun. */
export const G_KPC = (G_SI * M_SUN) / 1e6 / (1000 * PC_KM * 1000);
/** Millions of years that 1 kpc takes at 1 km/s. */
export const MYR_PER = (1000 * PC_KM) / YEAR_S / 1e6;
/** The Sun's distance from the center, kpc, and the speed of the disc there, km/s. */
export const R0 = 8.2;
export const V0 = 230;

/** Relative difference between two routes to one number. */
export const apart = (a, b) => (a === b ? 0 : Math.abs(a - b) / Math.max(Math.abs(a), Math.abs(b)));
/** Simpson's rule on n steps. */
export function simpson(f, a, b, n = 400) {
  const h = (b - a) / n;
  let sum = f(a) + f(b);
  for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * f(a + i * h);
  return (sum * h) / 3;
}
/** The root of a rising or falling f between lo and hi. */
export function bisect(f, lo, hi, n = 80) {
  const up = f(hi) > f(lo);
  for (let i = 0; i < n; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) > 0 === up) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

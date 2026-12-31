/**
 * Starlight: a star taken as a black body (AST 3204 unit 1).
 *
 * Temperature sets the wavelength of the peak (Wien), the power each square metre gives
 * (Stefan–Boltzmann) and the color. With the total power L, the size follows:
 *   L = 4πR²σT⁴,  so  R/R☉ = √(L/L☉) (T☉/T)².
 *
 * The Sun is the IAU 2015 nominal Sun: L = 3.828 × 10²⁶ W, R = 6.957 × 10⁸ m. Its T follows, 5772 K.
 *
 * Second routes: a search for the peak, Simpson's rule on Planck's law for the total and for the visible
 * share, and for the size a bisection on the radius whose integrated light is L. The color's
 * chromaticity is checked in test/starlight.test.js against a published fit to the black-body locus.
 */
import { SIGMA, WIEN, bandFraction, peakBySearch, planck, planckIntegral } from '../heat/radiation.js';

export { planck };
export const L_SUN = 3.828e26;
export const R_SUN = 6.957e8;
export const AU_IN_SUNS = 1.495978707e11 / R_SUN;
export const T_SUN = (L_SUN / (4 * Math.PI * R_SUN ** 2 * SIGMA)) ** 0.25;
/** The visible band, in nm. */
export const VISIBLE = [380, 750];

const off = (a, b) => Math.abs(a - b) / Math.max(Math.abs(a), Math.abs(b));

/** Peak wavelength in nm. */
export const peakNm = (T) => (WIEN * 1000) / T;
export const fromPeak = (nm) => (WIEN * 1000) / nm;
/** Power from each square metre, W/m². */
export const flux = (T) => SIGMA * T ** 4;
export const radius = (T, L) => Math.sqrt(L) * (T_SUN / T) ** 2;
export const luminosity = (T, R) => R ** 2 * (T / T_SUN) ** 4;

/** A Gaussian with a different width on each side of its middle. */
const lobe = (x, mid, lo, hi) => Math.exp(-0.5 * ((x - mid) / (x < mid ? lo : hi)) ** 2);

/**
 * The CIE 1931 eye responses at a wavelength in nm, by the sums of lobes in Wyman, Sloan and Shirley,
 * "Simple Analytic Approximations to the CIE XYZ Color Matching Functions" (JCGT, 2013).
 */
export const eye = (nm) => [
  1.056 * lobe(nm, 599.8, 37.9, 31.0) + 0.362 * lobe(nm, 442.0, 16.0, 26.7) - 0.065 * lobe(nm, 501.1, 20.4, 26.2),
  0.821 * lobe(nm, 568.8, 46.9, 40.5) + 0.286 * lobe(nm, 530.9, 16.3, 31.1),
  1.217 * lobe(nm, 437.0, 11.8, 36.0) + 0.681 * lobe(nm, 459.0, 26.0, 13.8),
];

/** What the eye takes from a black body at T: X, Y and Z, up to a common factor. */
export function eyeSums(T) {
  const sum = [0, 0, 0];
  for (let nm = 360; nm <= 830; nm += 2) {
    const p = planck(nm / 1000, T);
    eye(nm).forEach((v, i) => { sum[i] += v * p; });
  }
  return sum;
}

export function chromaticity(T) {
  const [X, Y, Z] = eyeSums(T);
  return [X / (X + Y + Z), Y / (X + Y + Z)];
}

/** X, Y, Z to screen color (sRGB, 0 to 255), as bright as the screen allows. */
export function screenColor([X, Y, Z]) {
  const linear = [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z].map((v) => Math.max(0, v));
  const top = Math.max(...linear) || 1;
  return linear.map((v) => {
    const u = v / top;
    return Math.round(255 * (u <= 0.0031308 ? 12.92 * u : 1.055 * u ** (1 / 2.4) - 0.055));
  });
}

export const starColor = (T) => screenColor(eyeSums(T));

/** Everything the color lab shows. */
export function starlight({ T }) {
  const [lo, hi] = VISIBLE.map((nm) => nm / 1000);
  const peak = peakNm(T);
  const F = flux(T);
  const visible = bandFraction(hi, T) - bandFraction(lo, T);
  const total = planckIntegral(T);
  const gap = Math.max(off(peak, peakBySearch(T) * 1000), off(F, total), off(visible, planckIntegral(T, lo, hi) / total));
  return { T, peak, F, times: F / flux(T_SUN), visible, rgb: starColor(T), gap };
}

/** The radius, in Suns, whose surface gives off L Suns of light, by bisection on integrated spectra. */
export function radiusBySearch(T, L) {
  const each = planckIntegral(T);
  let [lo, hi] = [1e-5, 1e5];
  for (let i = 0; i < 80; i++) {
    const mid = Math.sqrt(lo * hi);
    if (4 * Math.PI * (mid * R_SUN) ** 2 * each > L * L_SUN) hi = mid;
    else lo = mid;
  }
  return Math.sqrt(lo * hi);
}

/** Everything the size lab shows. L in Suns, as its power of ten. */
export function starSize({ T, logL }) {
  const L = 10 ** logL;
  const R = radius(T, L);
  return { T, L, R, km: (R * R_SUN) / 1000, times: flux(T) / flux(T_SUN), area: R * R, rgb: starColor(T), gap: off(R, radiusBySearch(T, L)) };
}

/** The whole chain: peak wavelength (nm), brightness here (W/m²) and distance (m). */
export function measureStar({ nm, b, d }) {
  const T = fromPeak(nm);
  const L = (4 * Math.PI * d * d * b) / L_SUN;
  return { T, L, R: radius(T, L) };
}

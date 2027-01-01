/**
 * Light as particles, for the Modern Physics course. Energies in eV, wavelengths in nm unless a name says otherwise.
 * Each model finds its answer twice, and `gap` is the disagreement.
 */
import { gapOf } from './modern-relativity.js';

const { sqrt, abs, max, exp, expm1, sin, cos, atan2, PI } = Math;
/** CODATA 2022. The first three are exact. */
export const H = 6.62607015e-34;
export const KB = 1.380649e-23;
export const QE = 1.602176634e-19;
export const CL = 299792458;
/** hc in eV·nm. The notes round it to 1240. */
export const HC = (H * CL) / QE * 1e9;
export const SIGMA = (2 * PI ** 5 * KB ** 4) / (15 * H ** 3 * CL ** 2);
export const WIEN = 2897.771955;
export const MEC2 = 510998.95;
/** Compton wavelength of the electron, in pm. */
export const LC = (HC / MEC2) * 1000;

/** Power from a black surface per square metre and per µm of wavelength, at `um` µm. */
export const planck = (um, T) => { const l = um * 1e-6; return (2 * PI * H * CL ** 2) / l ** 5 / expm1((H * CL) / (l * KB * T)) * 1e-6; };
export const classical = (um, T) => { const l = um * 1e-6; return (2 * PI * CL * KB * T) / l ** 4 * 1e-6; };
/** Simpson's rule on equal steps of ln x. */
function overLog(f, a, b, n = 800) { const h = Math.log(b / a) / n; let s = f(a) * a + f(b) * b; for (let i = 1; i < n; i++) { const x = a * exp(i * h); s += (i % 2 ? 4 : 2) * f(x) * x; } return (s * h) / 3; }

/** A black body at `T` kelvin, looked at with a probe at `um` µm. */
export function blackbody({ T = 5772, um = 0.5 }) {
  const peak = WIEN / T;
  const total = SIGMA * T ** 4;
  const B = (x) => planck(x, T);
  const sum = overLog(B, peak / 30, peak * 400);
  // Second way for the peak: close in on the top of the curve.
  let [a, b] = [peak / 3, peak * 3];
  for (let i = 0; i < 90; i++) { const [p, q] = [a + 0.382 * (b - a), b - 0.382 * (b - a)]; if (B(p) > B(q)) b = q; else a = p; }
  const E = HC / (um * 1000);
  const kT = (KB * T) / QE;
  return { peak, total, visible: overLog(B, 0.38, 0.75, 200) / total, here: B(um), old: classical(um, T), E, kT, x: E / kT, share: B(um) / classical(um, T), gap: max(gapOf(total, sum), gapOf(peak, (a + b) / 2)) };
}

/** Light of `nm` and `mW` milliwatts on a metal of work function `phi` eV, with `V` volts on the collector. One photon in `per` frees an electron that gets away. */
export function photoelectric({ phi = 2.29, nm = 400, mW = 1, V = 0, per = 1000 }) {
  const E = HC / nm;
  const K = max(0, E - phi);
  const edge = HC / phi;
  const rate = (mW * 1e-3) / (E * QE);
  const out = E > phi ? rate / per : 0;
  // Electrons leave with every energy from 0 to K alike. A negative collector turns back the slow ones.
  const arrive = E > phi ? (V >= 0 ? 1 : max(0, 1 + V / K)) : 0;
  const uA = out * arrive * QE * 1e6;
  // Second way: in SI, from the frequency.
  const f = CL / (nm * 1e-9);
  const f0 = (phi * QE) / H;
  const K2 = max(0, (H * (f - f0)) / QE);
  const speed = sqrt((2 * K) / MEC2) * CL;
  return { E, K, stop: K, edge, rate, out, uA, full: out * QE * 1e6, f, f0, speed, on: E > phi, gap: max(abs(K - K2), gapOf(rate, (mW * 1e-3) / (H * f))) };
}

/** A photon of `keV` strikes an electron at rest and leaves at `deg` degrees. */
export function compton({ keV = 100, deg = 90 }) {
  const t = (deg * PI) / 180;
  const m = MEC2 / 1000;
  const E1 = keV / (1 + (keV / m) * (1 - cos(t)));
  const K = keV - E1;
  const pm = (HC / keV);
  const pm1 = pm + LC * (1 - cos(t));
  const px = keV - E1 * cos(t);
  const py = E1 * sin(t);
  // Second way: try energies until the electron that is left has the right mass.
  let [a, b] = [0, keV];
  for (let i = 0; i < 90; i++) { const e = (a + b) / 2; const p2 = (keV - e * cos(t)) ** 2 + (e * sin(t)) ** 2; if (e + sqrt(p2 + m * m) > keV + m) b = e; else a = e; }
  return { E1, K, pm, pm1, shift: pm1 - pm, phi: (atan2(py, px) * 180) / PI, pe: Math.hypot(px, py), share: K / keV, gap: max(gapOf(E1, (a + b) / 2), gapOf(HC / pm1, E1)) };
}

/** The shortest wave from an X-ray tube at `kV`, in pm, and the least photon energy that makes a pair, in MeV. */
export const tubeEdge = (kV) => HC / kV;
export const PAIR = (2 * MEC2) / 1e6;

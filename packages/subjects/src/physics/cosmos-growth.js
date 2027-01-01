/**
 * Dark matter, growing ripples, bent light, and inflation. Written for the cosmology course.
 */
import { ARCSEC, C_KMS, GYR, G_SI, MPC, M_PROTON, M_SUN, STANDARD, E2, comoving, comovingCheck, hubbleTime, off, rk4, simpson } from './cosmos.js';

const { sqrt, exp, log, log10, PI, abs, max, asinh } = Math;
const K_J = 1.380649e-23;
const C = C_KMS * 1000;

/* ---- Bent light ---- */
/** The ring's radius in arcseconds for a mass in Suns at angular distances Dl, Ds (Mpc), and Dls between them. */
export const ringOf = (M, Dl, Ds, Dls) => sqrt(((4 * G_SI * M * M_SUN) / C ** 2) * (Dls / (Dl * Ds * MPC))) * ARCSEC;
export const massOfRing = (arcsec, Dl, Ds, Dls) => ((arcsec / ARCSEC) ** 2 * C ** 2 * Dl * Ds * MPC) / (4 * G_SI * Dls) / M_SUN;
/** The bend in arcseconds for light that passes a mass in Suns at b metres. */
export const bend = (M, b) => ((4 * G_SI * M * M_SUN) / (C ** 2 * b)) * ARCSEC;
/** Two images of a source an angle `beta` off a point mass whose ring is `E`. Angles in arcseconds. */
export function images(beta, E) {
  const b = max(abs(beta), 1e-9);
  const root = sqrt(b * b + 4 * E * E);
  const [far, near] = [(b + root) / 2, (b - root) / 2];
  const u = b / E;
  const gain = (u * u + 2) / (u * sqrt(u * u + 4));
  // Second road: the same lens equation solved by halving, and the gain from how areas stretch.
  const miss = (t) => t - (E * E) / t - b;
  const solve = (lo, hi) => { for (let i = 0; i < 90; i++) { const m = (lo + hi) / 2; if (miss(m) > 0) hi = m; else lo = m; } return (lo + hi) / 2; };
  const far2 = solve(1e-12 * E, b + 2 * E);
  const near2 = -solve2(b, E);
  const area = (t) => { const d = 1e-5 * abs(t); return abs(((t + d) ** 2 - (t - d) ** 2) / ((t + d - (E * E) / (t + d)) ** 2 - (t - d - (E * E) / (t - d)) ** 2)); };
  const gain2 = area(far2) + area(near2);
  return { far, near, gain, gap: max(off(far, far2), off(near, near2), u > 0.01 ? off(gain, gain2) : 0) };
}
function solve2(b, E) {
  let [lo, hi] = [0, E * 1.000001];
  for (let i = 0; i < 90; i++) { const m = (lo + hi) / 2; if ((E * E) / (m || 1e-300) - m - b > 0) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

/* ---- Ripples ---- */
/** How much a ripple in matter has grown since matter began to win, in a flat universe with dark energy. 1 at the start. */
export const A_EVEN = STANDARD.r / STANDARD.m;
export const A_CLEAR = 1 / 1090;
/** Early on, light holds ripples still: 1 + 1.5 a/a_even. Late, dark energy slows them: the integral form. */
export function grow(a, M = STANDARD) {
  const late = (x) => { const E = sqrt(M.m / x ** 3 + M.L); return 2.5 * M.m * E * simpson((s) => (s <= 0 ? 0 : (2 * s) / (s * s * sqrt(M.m / s ** 6 + M.L)) ** 3), 0, sqrt(x), 400); };
  return 1 + (1.5 * late(a)) / A_EVEN;
}
/** The same by stepping the growth equation itself from well before the start. */
export function growCheck(a, M = STANDARD, n = 1600) {
  const a0 = A_EVEN / 1000;
  const h = log(a / a0) / n;
  const f = (x, [d, v]) => {
    const s = a0 * exp(x);
    const e = E2(s, M);
    const slope = (-4 * M.r / s ** 4 - 3 * M.m / s ** 3) / e / 2;
    return [v, -(2 + slope) * v + (1.5 * M.m * d) / s ** 3 / e];
  };
  let y = [1 + 1.5e-3, 1.5e-3];
  for (let i = 0; i < n; i++) y = rk4(f, i * h, y, h);
  return y[0];
}
/** A ripple counts as fallen together once this simple growth would have made it so strong. */
export const CRITICAL = 1.686;
/** A ripple in all matter with the strength 10^logD when the fog cleared, grown to size a. `done` is the size at which it falls together. */
export function ripple({ logD, a = 1 }) {
  const start = 10 ** logD;
  const since = grow(A_CLEAR);
  const at = (x) => (start * grow(x)) / since;
  const today = at(1);
  let done = null;
  if (today >= CRITICAL) { let [lo, hi] = [log(A_CLEAR), 0]; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (at(exp(m)) >= CRITICAL) hi = m; else lo = m; } done = exp(hi); }
  return { start, now: at(a), today, done, times: grow(a) / since, at };
}

/* ---- Pressure against gravity ---- */
/** Gas at T kelvin with n particles of hydrogen in each cubic metre. Lengths in light-years, times in millions of years. */
export const LY = 9.4607304725808e15;
export function jeans({ T, n, mu = 1.22, sound = null }) {
  const rho = n * M_PROTON;
  const cs = sound ?? sqrt((5 / 3) * ((K_J * T) / (mu * M_PROTON)));
  const length = cs * sqrt(PI / (G_SI * rho));
  const mass = ((4 / 3) * PI * (length / 2) ** 3 * rho) / M_SUN;
  const fall = 1 / sqrt(4 * PI * G_SI * rho);
  return { rho, cs, length: length / LY, mass, fall: fall / (GYR / 1000) };
}
/** A ripple of a given size in that gas: does it grow or ring, and how fast? */
export function rings({ T, n, size, mu, sound }) {
  const J = jeans({ T, n, mu, sound });
  const k = (2 * PI) / (size * LY);
  const w2 = (J.cs * k) ** 2 - 4 * PI * G_SI * J.rho;
  const time = 1 / sqrt(abs(w2)) / (GYR / 1000);
  // Second road: step the gas through a while and read off the change.
  const step = time / 400;
  let y = [1, 0];
  for (let i = 0; i < 400; i++) y = rk4((t, [d, v]) => [v, -Math.sign(w2) * d / time ** 2], i * step, y, step);
  const want = w2 < 0 ? Math.cosh(1) : Math.cos(1);
  return { ...J, grows: w2 < 0, time, w2, ratio: size / J.length, mass: ((4 / 3) * PI * ((size * LY) / 2) ** 3 * J.rho) / M_SUN, limit: J.mass, gap: off(y[0], want) };
}

/* ---- Who could have met ---- */
/** Comoving distance light had covered by the time the fog cleared, and from then until now, in Mpc. */
export function reaches(M = STANDARD) {
  const a = 1 / 1090;
  const early = (C_KMS / M.H) * simpson((s) => 2 / (s ** 3 * sqrt(E2(s * s, M))), 1e-6, sqrt(a), 2000);
  const since = comoving(1089, M);
  // Closed form for matter and light alone, good before the fog cleared.
  const ae = M.r / M.m;
  const closed = ((2 * C_KMS) / (M.H * sqrt(M.m))) * (sqrt(a + ae) - sqrt(ae));
  return { early, since, closed, sinceCheck: comovingCheck(1089, M) };
}
/** Two patches an angle apart (degrees) on the microwave sky. Inflation adds reach: e-folds N, ending at temperature 1e28 K or so. */
export const LAST = 60;
export function meeting({ angle, N }) {
  const R = reaches();
  const apart = 2 * R.since * Math.sin((angle * PI) / 360);
  const extra = added(N);
  const reach = R.early + extra;
  const need = needed(apart / 2);
  return { apart, reach, extra, early: R.early, since: R.since, met: 2 * reach >= apart, widest: 2 * R.early >= 2 * R.since ? 180 : (360 / PI) * Math.asin(Math.min(1, reach / R.since)), need, gap: max(off(R.early, R.closed), off(R.since, R.sinceCheck)) };
}
/** How big the scale factor was when inflation ended, for an end heat of 1e28 K, and the reach each e-fold adds. */
export const A_END = 2.7255 / 1e28 / (106.75 / 3.91) ** (1 / 3);
const H_END = sqrt(STANDARD.r) / A_END ** 2; // in units of H now
const STEP = C_KMS / STANDARD.H / (A_END * H_END);
export const added = (N) => STEP * Math.expm1(N);
export const needed = (reach) => log(1 + max(0, reach - reaches().early) / STEP);

/* ---- Flatness ---- */
/** Distance of the density from critical after N e-folds of inflation and then until now. `start` is Ω before. */
export function flatten({ start, N }) {
  const before = 1 / start - 1;
  const end = before * exp(-2 * N);
  // After inflation |1/Ω − 1| grows as 1/(a²·(ρ/ρ now)): by ρa² at the end over ρa² now.
  const later = STANDARD.r / A_END ** 2;
  const now = end * later;
  const omegaNow = abs(now) < 1e-9 ? 1 : 1 / (1 + now);
  // Second road, in logs.
  const logNow = log10(abs(before)) - (2 * N) / Math.LN10 - 2 * log10(A_END) + log10(STANDARD.r);
  return { before, end, now, omegaNow, logNow, gap: Math.abs(log10(abs(now)) - logNow) };
}
/** How much |1/Ω − 1| grows from the end of inflation until now: a closed form, and the sum of its slopes over ln a. */
export const LATER = STANDARD.r / A_END ** 2;
export function laterCheck(M = STANDARD) {
  const slope = (u) => { const x = exp(u); return (4 * M.r / x ** 4 + 3 * M.m / x ** 3) / E2(x, M) - 2; };
  return exp(simpson(slope, log(A_END), 0, 4000));
}
/** What a patch of space looked like through inflation and after: log10 |1/Ω − 1| against log10 of the growth in size. */
export function flatTrack({ start, N }) {
  const top = N / Math.LN10;
  const first = log10(abs(1 / start - 1));
  const end = first - 2 * top;
  const pts = [[0, first], [top, end]];
  const span = -log10(A_END);
  for (let i = 1; i <= 40; i++) { const a = A_END * 10 ** ((span * i) / 40); pts.push([top + (span * i) / 40, end + log10(1 / (E2(a, STANDARD) * a * a)) + log10(LATER)]); }
  return pts;
}
/** |Ω − 1| against the scale factor in a universe of matter and light, no dark energy, from its value `dev` at `a0`. */
export function drift(dev, a0, a) {
  const M = STANDARD;
  const k = (1 / (1 + dev) - 1);
  const w = (x) => 1 / ((M.r / x ** 4 + M.m / x ** 3) * x * x);
  return 1 / (1 + (k * w(a)) / w(a0)) - 1;
}
/** The same by stepping dΩ/dln a = (1 + 3w)·Ω(Ω − 1), with w from the mix. */
export function driftCheck(dev, a0, a, n = 4000) {
  const M = STANDARD;
  const h = log(a / a0) / n;
  let y = [dev];
  for (let i = 0; i < n; i++) y = rk4((u, [d]) => { const x = a0 * exp(u); const light = M.r / (M.r + M.m * x); return [(1 + light) * (1 + d) * d]; }, i * h, y, h);
  return y[0];
}
export { hubbleTime, off };

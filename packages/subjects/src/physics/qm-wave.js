/** Unit 1 of Quantum Physics: probability, averages, Gaussian packets in position and wave number. */
import { HBAR, HBAR_SI, KE, simpson, stepper, moments, gapOf } from './qm-core.js';

const { PI, exp, sqrt, sin, cos, abs } = Math;
/** ħ/mₑ in nm²/fs. */
export const DRIFT = (2 * KE) / HBAR;

/** Error function, to about 1e-12, by its series or its continued fraction. */
export function erf(x) {
  const a = abs(x);
  if (a > 6) return Math.sign(x);
  if (a < 2.5) {
    let [s, t] = [a, a];
    for (let n = 1; n < 80; n++) { t *= (-a * a) / n; s += t / (2 * n + 1); }
    return (Math.sign(x) * 2 * s) / sqrt(PI);
  }
  let f = 0;
  for (let k = 60; k > 0; k--) f = k / 2 / (a + f);
  return Math.sign(x) * (1 - exp(-a * a) / (sqrt(PI) * (a + f)));
}

/**
 * Four states of an electron on a line, nm. `psi` is normalized. `upTo(x)` is the chance of finding it
 * to the left of x, in closed form. `mean` and `spread` are closed forms too.
 */
export const SHAPES = {
  one: { lo: 0, hi: 1, psi: (x) => sqrt(2) * sin(PI * x), upTo: (x) => x - sin(2 * PI * x) / (2 * PI), mean: 0.5, spread: sqrt(1 / 12 - 1 / (2 * PI ** 2)) },
  two: { lo: 0, hi: 1, psi: (x) => sqrt(2) * sin(2 * PI * x), upTo: (x) => x - sin(4 * PI * x) / (4 * PI), mean: 0.5, spread: sqrt(1 / 12 - 1 / (8 * PI ** 2)) },
  lean: { lo: 0, hi: 1, psi: (x) => sqrt(105) * x * x * (1 - x), upTo: (x) => 105 * (x ** 5 / 5 - x ** 6 / 3 + x ** 7 / 7), mean: 5 / 8, spread: sqrt(5 / 12 - 25 / 64) },
  tail: { lo: 0, hi: 1, psi: (x) => exp(-abs(x - 0.5) / 0.15) / sqrt(0.15), upTo: (x) => (x < 0.5 ? exp((2 * (x - 0.5)) / 0.15) / 2 : 1 - exp((-2 * (x - 0.5)) / 0.15) / 2), mean: 0.5, spread: 0.15 / sqrt(2) },
};

/** The chance of finding the electron between a and b, and the numbers that go with the shape. */
export function chance({ shape = 'one', a = 0.25, b = 0.5 } = {}) {
  const S = SHAPES[shape];
  const [lo, hi] = a < b ? [a, b] : [b, a];
  return { P: S.upTo(hi) - S.upTo(lo), lo, hi, mean: S.mean, spread: S.spread, width: hi - lo };
}
export function chanceBySum({ shape, a, b }) {
  const S = SHAPES[shape];
  const [lo, hi] = a < b ? [a, b] : [b, a];
  const f = (x) => S.psi(x) ** 2;
  // Split at the kink of the 'tail' shape, so Simpson's rule stays exact enough.
  const mid = Math.min(hi, Math.max(lo, 0.5));
  return simpson(f, lo, mid, 800) + simpson(f, mid, hi, 800);
}
/** Where the electron is found in each of `n` runs, from uniform random numbers. */
export function detections(shape, n, random) {
  const S = SHAPES[shape];
  return Array.from({ length: n }, () => {
    const u = random() * (S.upTo(1) - S.upTo(0)) + S.upTo(0);
    let [lo, hi] = [0, 1];
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (S.upTo(m) < u) lo = m; else hi = m; }
    return (lo + hi) / 2;
  });
}

/** A Gaussian packet: spread `sigma` in nm, mean wave number `k` in 1/nm. */
export function gaussian({ sigma = 0.5, k = 5 } = {}) {
  const dk = 1 / (2 * sigma);
  return {
    dk,
    dp: HBAR_SI * dk * 1e9,
    meanMomentum: HBAR_SI * k * 1e9,
    uncertainty: sigma * dk,
    energy: KE * (k * k + dk * dk),
    wavelength: k ? (2 * PI) / k : Infinity,
    density: (x) => exp((-x * x) / (2 * sigma * sigma)) / (sqrt(2 * PI) * sigma),
    wave: (x) => { const a = (2 * PI * sigma * sigma) ** -0.25 * exp((-x * x) / (4 * sigma * sigma)); return [a * cos(k * x), a * sin(k * x)]; },
    weight: (q) => exp(-((q - k) ** 2) / (2 * dk * dk)) / (sqrt(2 * PI) * dk),
  };
}
/** The same packet's wave numbers, by adding up e^(−iqx)ψ(x) over the line. */
export function transformAt({ sigma, k }, q, n = 1200) {
  const g = gaussian({ sigma, k });
  const L = 9 * sigma;
  const re = simpson((x) => { const [a, b] = g.wave(x); return a * cos(q * x) + b * sin(q * x); }, -L, L, n);
  const im = simpson((x) => { const [a, b] = g.wave(x); return b * cos(q * x) - a * sin(q * x); }, -L, L, n);
  return (re * re + im * im) / (2 * PI);
}
/** Mean and spread of the wave number from that sum. */
export function spectrumBySum(s) {
  const { dk } = gaussian(s);
  const [a, b] = [s.k - 8 * dk, s.k + 8 * dk];
  const w = (f) => simpson((q) => f(q) * transformAt(s, q, 400), a, b, 120);
  const norm = w(() => 1);
  const mean = w((q) => q) / norm;
  return { norm, mean, spread: sqrt(w((q) => (q - mean) ** 2) / norm) };
}

/** A free packet at time t: where its middle is and how wide it has become. Mass in electron masses. */
export function spreading({ sigma = 0.5, k = 5, mass = 1, t = 0 } = {}) {
  const v = (DRIFT * k) / mass;
  const tau = (2 * mass * sigma * sigma) / DRIFT;
  const width = sigma * sqrt(1 + (t / tau) ** 2);
  return {
    v, tau, width, t, x: v * t, phase: v / 2, dv: DRIFT / (2 * mass * sigma),
    /** The complex wave at x. */
    wave(x) {
      const y = x - v * t;
      const s = t / tau;
      // ψ = (2πσ²)^−¼ (1 + is)^−½ exp(−y²/4σ²(1 + is)) exp(i(kx − ωt))
      const m = 1 + s * s;
      const size = (2 * PI * sigma * sigma) ** -0.25 * m ** -0.25 * exp((-y * y) / (4 * sigma * sigma * m));
      const phase = -Math.atan(s) / 2 + (s * y * y) / (4 * sigma * sigma * m) + k * x - (DRIFT * k * k * t) / (2 * mass);
      return [size * cos(phase), size * sin(phase), phase];
    },
  };
}
/** The same packet stepped on a grid. Returns its norm, middle and width at time t. */
export function spreadingByGrid({ sigma, k, mass, t }, { n = 2400, steps = 600 } = {}) {
  const end = spreading({ sigma, k, mass, t });
  const [a, b] = [Math.min(0, end.x) - 7 * end.width, Math.max(0, end.x) + 7 * end.width];
  const dx = (b - a) / (n - 1);
  const start = gaussian({ sigma, k });
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let i = 0; i < n; i++) [re[i], im[i]] = start.wave(a + i * dx);
  const go = stepper({ x0: a, dx, n, dt: t / steps, mass });
  const before = moments(re, im, a, dx).norm;
  go(re, im, steps);
  const m = moments(re, im, a, dx);
  return { ...m, lost: gapOf(m.norm, before) };
}

/** Unit 3 of Quantum Physics: steps, barriers, and packets that meet them. */
import { HBAR, KE, moments, rk4, simpson, stepper } from './qm-core.js';
import { gaussian } from './qm-wave.js';

const { PI, sqrt, sin, cos, sinh, cosh, exp, abs } = Math;
/** Wave number of energy E above a level V, electron unless told otherwise. */
export const waveNumber = (E, V = 0, mass = 1) => sqrt((mass * abs(E - V)) / KE);
export const speed = (k, mass = 1) => (2 * KE * k) / (mass * HBAR);

/** A step up (V > 0) or down (V < 0) at x = 0. */
export function step({ E, V }) {
  const k = waveNumber(E);
  if (E <= V) return { k, q: 0, kappa: waveNumber(E, V), R: 1, T: 0, amp: null };
  const q = waveNumber(E, V);
  return { k, q, kappa: 0, R: ((k - q) / (k + q)) ** 2, T: (4 * k * q) / (k + q) ** 2, amp: (2 * k) / (k + q) };
}

/** Chance of passing a barrier of height V (eV, negative for a well) and width w (nm). */
export function transmission({ E, V, w, mass = 1 }) {
  const q = waveNumber(E, V, mass);
  const near = abs(E - V) < 1e-9;
  const s = near ? 0 : E > V ? sin(q * w) ** 2 : sinh(q * w) ** 2;
  return near ? 1 / (1 + (mass * V * w * w) / (4 * KE)) : 1 / (1 + (V * V * s) / (4 * E * abs(E - V)));
}
/** The estimate for a thick barrier. */
export const thick = ({ E, V, w, mass = 1 }) => 16 * (E / V) * (1 - E / V) * exp(-2 * waveNumber(E, V, mass) * w);
/** The same chance by carrying a wave leftward through the barrier with Runge and Kutta. */
export function transmissionByShot({ E, V, w, mass = 1 }, n = 800) {
  const k = waveNumber(E, 0, mass);
  const c = (mass * (V - E)) / KE;
  const f = (_, [a, b]) => [b, c * a];
  // At the far edge ψ = 1 and ψ′ = ik. Carry the real and the imaginary part back by −w.
  let re = [1, 0];
  let im = [0, k];
  for (let i = 0; i < n; i++) { re = rk4(f, 0, re, -w / n); im = rk4(f, 0, im, -w / n); }
  // ψ = A e^{ikx} + B e^{−ikx}: A = (ψ + ψ′/ik)/2.
  const a = [(re[0] + im[1] / k) / 2, (im[0] - re[1] / k) / 2];
  const b = [(re[0] - im[1] / k) / 2, (im[0] + re[1] / k) / 2];
  const A = a[0] ** 2 + a[1] ** 2;
  return { T: 1 / A, R: (b[0] ** 2 + b[1] ** 2) / A };
}
/** ψ everywhere, for an incoming wave of size 1. Returns [real, imaginary]. */
export function barrierWave({ E, V, w, mass = 1 }) {
  const k = waveNumber(E, 0, mass);
  const q = waveNumber(E, V, mass) || 1e-9;
  const up = E > V;
  // Inside, in terms of u = w − x: ψ = cos qu − (ik/q) sin qu, or its hyperbolic form.
  const inside = (u) => (up ? [cos(q * u), (-k / q) * sin(q * u)] : [cosh(q * u), (-k / q) * sinh(q * u)]);
  const slope = (u) => (up ? [q * sin(q * u), k * cos(q * u)] : [-q * sinh(q * u), k * cosh(q * u)]);
  const [p, d] = [inside(w), slope(w)];
  const a = [(p[0] + d[1] / k) / 2, (p[1] - d[0] / k) / 2];
  const b = [(p[0] - d[1] / k) / 2, (p[1] + d[0] / k) / 2];
  const size = a[0] ** 2 + a[1] ** 2;
  const over = ([x, y]) => [(x * a[0] + y * a[1]) / size, (y * a[0] - x * a[1]) / size];
  const r = over(b);
  const t = over([1, 0]);
  const turn = ([x, y], ph) => [x * cos(ph) - y * sin(ph), x * sin(ph) + y * cos(ph)];
  return (x) => {
    if (x < 0) { const back = turn(r, -k * x); return [cos(k * x) + back[0], sin(k * x) + back[1]]; }
    if (x <= w) return over(inside(w - x));
    return turn(t, k * (x - w));
  };
}
/** A delta barrier or well of strength α (eV·nm). */
export const deltaPass = ({ E, alpha }) => { const k = waveNumber(E); const beta = alpha / (2 * KE * k); return { beta, T: 1 / (1 + beta * beta) }; };

/** Chance per length of a tip-to-surface current, and the height of a tip that keeps its current fixed. */
export const workKappa = (phi) => sqrt(phi / KE);
/** The sum over surface atoms of e^(−2κd), against the value at height z0 above a lone atom. */
export const tipCurrent = ({ x, z, atoms, kappa, z0 }) => atoms.reduce((s, [a, h]) => s + exp(-2 * kappa * (sqrt((x - a) ** 2 + (z - h) ** 2) - z0)), 0);

/**
 * A packet of mean energy E meets a barrier at x = 0..w. Crank and Nicolson carry it until its center would
 * be as far past as it started before. Keeps `frames` pictures. The norm and both shares come with it.
 */
export function collide({ E, V, w, sigma = 1, start = 5, half = 15, n = 1500, steps = 600, frames = 60 }) {
  const k = waveNumber(E);
  const v = speed(k);
  const end = (2 * start) / v;
  const dx = (2 * half) / (n + 1);
  const x0 = -half + dx;
  const g = gaussian({ sigma, k });
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let i = 0; i < n; i++) [re[i], im[i]] = g.wave(x0 + i * dx + start);
  const pot = (x) => V * Math.max(0, Math.min(w, x + dx / 2) - Math.max(0, x - dx / 2)) / dx;
  const go = stepper({ V: pot, x0, dx, n, dt: end / steps });
  const shots = [];
  const keep = () => shots.push(Float32Array.from(re, (a, i) => a * a + im[i] * im[i]));
  keep();
  const every = steps / frames;
  for (let f = 0; f < frames; f++) { go(re, im, every); keep(); }
  const share = (d, a, b) => { let s = 0; for (let i = 0; i < n; i++) { const x = x0 + i * dx; if (x >= a && x < b) s += d[i] * dx; } return s; };
  const first = share(shots[0], -half, half);
  return { k, v, end, x0, dx, n, shots, norm: moments(re, im, x0, dx).norm, lost: abs(share(shots.at(-1), -half, half) - first), share, past: share(shots.at(-1), w, half), back: share(shots.at(-1), -half, 0) };
}
/** The same share by adding the plane waves of the packet, each with its own chance. */
export function passBySum({ E, V, w, sigma = 1 }) {
  const k = waveNumber(E);
  const dk = 1 / (2 * sigma);
  return simpson((q) => (q < 1e-6 ? 0 : (exp(-((q - k) ** 2) / (2 * dk * dk)) / (dk * sqrt(2 * PI))) * transmission({ E: KE * q * q, V, w })), Math.max(0, k - 6 * dk), k + 6 * dk, 1200);
}

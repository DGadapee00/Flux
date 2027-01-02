/** Unit 4 of Quantum Physics: one spin, or any system with two states. Angles in radians. */
import { rk4, simpson } from './qm-core.js';

const { PI, sin, cos, hypot, atan2, acos } = Math;
/** Turning rate for each tesla, as a frequency: an electron in GHz, a proton in MHz. */
export const GAMMA = { e: 28.02495, p: 42.57748 };
/** Energy between the two levels of a spin that turns at f GHz, in µeV. */
export const splitting = (f) => 4.135667696 * f;

/** A spin that is up along (θ, φ), as amplitudes [re, im] on up and down along z. */
export const spinor = (theta, phi = 0) => [[cos(theta / 2), 0], [sin(theta / 2) * cos(phi), sin(theta / 2) * sin(phi)]];
/** ⟨a|b⟩ */
export const overlap = (a, b) => a.reduce(([r, i], [x, y], n) => [r + x * b[n][0] + y * b[n][1], i + x * b[n][1] - y * b[n][0]], [0, 0]);
export const size2 = ([r, i]) => r * r + i * i;
/** The three averages ⟨σx⟩, ⟨σy⟩, ⟨σz⟩: the arrow on the Bloch sphere. */
export const arrowOf = ([a, b]) => [2 * (a[0] * b[0] + a[1] * b[1]), 2 * (a[0] * b[1] - a[1] * b[0]), size2(a) - size2(b)];

/**
 * Atoms come out of the first magnet up along θ. `open` says what the middle magnet does:
 * none (taken out), plus (only its upper beam goes on), both (the beams are joined again, unseen), seen
 * (both go on, and which one is written down). `plus` is the chance of + at the last one, for those that
 * reach it.
 */
export function chain({ theta, middle, analyzer, open = 'none' }) {
  const c2 = (x) => cos(x / 2) ** 2;
  const first = c2(theta - middle);
  const direct = c2(theta - analyzer);
  const pass = open === 'plus' ? first : 1;
  const plus = open === 'plus' ? c2(middle - analyzer) : open === 'seen' ? first * c2(middle - analyzer) + (1 - first) * (1 - c2(middle - analyzer)) : direct;
  return { first, pass, plus, minus: 1 - plus, mean: 2 * plus - 1, out: pass * plus };
}
/** The same by adding amplitudes, path by path. */
export function chainByAmplitudes({ theta, middle, analyzer, open = 'none' }) {
  const start = spinor(theta);
  const end = spinor(analyzer);
  const ways = [spinor(middle), spinor(middle + PI)];
  const amps = ways.map((m) => { const [x, y] = [overlap(m, start), overlap(end, m)]; return [x[0] * y[0] - x[1] * y[1], x[0] * y[1] + x[1] * y[0]]; });
  if (open === 'plus') { const pass = size2(overlap(ways[0], start)); return { pass, out: size2(amps[0]) }; }
  if (open === 'seen') return { pass: 1, out: size2(amps[0]) + size2(amps[1]) };
  return { pass: 1, out: size2([amps[0][0] + amps[1][0], amps[0][1] + amps[1][1]]) };
}

/** A spin circling about z at `f` turns per unit time. `way` is +1 for an electron, −1 for a proton. */
export function precess({ theta, phi, f, t, way = 1 }) {
  const a = phi + way * 2 * PI * f * t;
  return { phi: a, arrow: [sin(theta) * cos(a), sin(theta) * sin(a), cos(theta)], plusX: (1 + sin(theta) * cos(a)) / 2, plusZ: cos(theta / 2) ** 2 };
}
/** Runge and Kutta on the two amplitudes, for iħ dψ/dt = (ħ/2)(w·σ)ψ. `w` is in radians per unit time. */
export function turnBySteps(start, w, t, n = 2000) {
  const f = (_, [a, b, c, d]) => {
    // H/ħ = ½ [[wz, wx − iwy], [wx + iwy, −wz]] on (a + ib, c + id)
    const [x, y, z] = w;
    const ur = (z * a + x * c + y * d) / 2;
    const ui = (z * b + x * d - y * c) / 2;
    const dr = (x * a - y * b - z * c) / 2;
    const di = (x * b + y * a - z * d) / 2;
    return [ui, -ur, di, -dr];
  };
  let y = [...start[0], ...start[1]];
  for (let i = 0; i < n; i++) y = rk4(f, 0, y, t / n);
  return [[y[0], y[1]], [y[2], y[3]]];
}

/** Driven flips, in the frame that turns with the drive. f is the Rabi frequency and d the detuning. */
export function rabi({ f, d = 0, t }) {
  const full = hypot(f, d);
  const top = full ? (f * f) / (full * full) : 0;
  return { full, top, flip: top * sin(PI * full * t) ** 2, pi: 1 / (2 * f), period: 1 / full };
}
/** The arrow during the drive, turned about the axis (f, 0, d) from the south pole. */
export function rabiArrow({ f, d = 0, t }) {
  const w = hypot(f, d) || 1e-12;
  const [nx, nz] = [f / w, d / w];
  const a = 2 * PI * w * t;
  const v = [0, 0, -1];
  const dot = nz * v[2];
  const cross = [0 * v[2] - nz * 0, nz * 0 - nx * v[2], 0];
  return v.map((x, i) => x * cos(a) + cross[i] * sin(a) + [nx, 0, nz][i] * dot * (1 - cos(a)));
}
/** Angles of an arrow. */
export const anglesOf = ([x, y, z]) => ({ theta: acos(Math.max(-1, Math.min(1, z))), phi: atan2(y, x) });
/** Spread of the spin along a direction at angle g from the arrow, in units of ħ. */
export const spreadAt = (g) => sin(g) / 2;
/** Chance of + averaged over every direction of a start with no preferred one. */
export const unpolarized = () => simpson((a) => cos(a / 2) ** 2 * sin(a) * 0.5, 0, PI, 400);

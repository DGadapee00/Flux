/**
 * Special relativity for the Modern Physics course. Speeds are shares of light speed. Each model finds its answer
 * twice, by two different arguments, and `gap` is the disagreement.
 */
const { sqrt, abs, max } = Math;
export const C = 299792458;
/** Rest energies in MeV: CODATA 2022, rounded. */
export const REST = { electron: 0.51099895, muon: 105.6583755, pion: 139.57, pi0: 134.977, kaon: 493.68, proton: 938.2720894, neutron: 939.5654205 };
export const gapOf = (a, b) => abs(a - b) / max(1e-12, abs(a), abs(b));
export const gammaOf = (beta) => 1 / sqrt((1 - beta) * (1 + beta));

/** A light clock that moves sideways, and a rod that moves along its own length. */
export function lightClock({ beta = 0.6, tau = 2, length = 1 }) {
  const gamma = gammaOf(beta);
  // Second way: halve the interval until the slanted light path and the clock's own path make a right triangle.
  let [lo, hi] = [tau, 1e4 * tau];
  for (let i = 0; i < 90; i++) { const m = (lo + hi) / 2; if (m * m - (beta * m) ** 2 > tau * tau) hi = m; else lo = m; }
  // The rod: light runs to its far end and back in 2L₀/c of its own time, so in γ·2L₀/c of ours.
  const byLight = (gamma * 2 * length) / (1 / (1 - beta) + 1 / (1 + beta));
  const time = gamma * tau;
  const contracted = length / gamma;
  return { gamma, time, contracted, drift: beta * time, gap: max(gapOf(time, (lo + hi) / 2), gapOf(contracted, byLight)) };
}

/** An event (x in light-seconds, t in seconds), as told by someone moving at `beta` along x. */
export function transform({ beta = 0.6, x = 3, t = 1 }) {
  const gamma = gammaOf(beta);
  const t2 = gamma * (t - beta * x);
  const x2 = gamma * (x - beta * t);
  // Second way: the mover's own radar. Light leaves it, touches the event and comes back. Only its clock is read.
  const sent = (t - x) / (1 - beta) / gamma;
  const back = (t + x) / (1 + beta) / gamma;
  const s2 = t * t - x * x;
  return { gamma, x2, t2, s2, proper: s2 >= 0 ? sqrt(s2) : null, ruler: s2 < 0 ? sqrt(-s2) : null, gap: max(abs(t2 - (sent + back) / 2), abs(x2 - (back - sent) / 2)) / (1 + abs(t2) + abs(x2)) };
}

/** Out to `dist` light-years at `beta`, and back. */
export function trip({ beta = 0.8, dist = 4 }) {
  const gamma = gammaOf(beta);
  const home = (2 * dist) / beta;
  const away = home / gamma;
  // Second way: the traveller counts one flash a year from home, slow on the way out and fast on the way back.
  const out = sqrt((1 - beta) / (1 + beta));
  const counted = (away / 2) * out + (away / 2) / out;
  return { gamma, home, away, younger: home - away, seenOut: (away / 2) * out, near: dist / gamma, gap: gapOf(home, counted) };
}

/** Something fired at `u` from a ship that moves at `v`. */
export function addSpeeds({ v = 0.6, u = 0.5 }) {
  const w = (u + v) / (1 + u * v);
  // Second way: follow two ticks of the thing fired through the Lorentz transformation, and divide.
  const g = gammaOf(v);
  const two = (g * (u + v)) / (g * (1 + v * u));
  return { w, plain: u + v, gap: max(abs(w - two), abs(u) < 0.999 ? abs(w - Math.tanh(Math.atanh(u) + Math.atanh(v))) : 0) };
}

/** Light from a source that recedes at `beta` (negative: it approaches). `nm` is the wavelength it sends. */
export function doppler({ beta = 0.3, nm = 656.3 }) {
  const ratio = sqrt((1 + beta) / (1 - beta));
  // Second way: crest by crest. One period later by our clock the source is farther off, and its clock runs slow.
  const two = gammaOf(beta) * (1 + beta);
  return { ratio, seen: nm * ratio, freq: 1 / ratio, slow: nm * (1 + beta), gap: gapOf(ratio, two) };
}

/** A particle of rest energy `E0` given kinetic energy `K`. Both in MeV. */
export function push({ E0 = REST.electron, K = 1 }) {
  const E = E0 + K;
  const gamma = E / E0;
  const pc = sqrt(K * (K + 2 * E0));
  const beta = pc / E;
  // Second way: add up the work F·dx = v dp in small steps of momentum.
  const N = 2000;
  const f = (p) => p / sqrt(p * p + E0 * E0);
  let sum = f(0) + f(pc);
  for (let i = 1; i < N; i++) sum += (i % 2 ? 4 : 2) * f((pc * i) / N);
  const work = (sum * pc) / N / 3;
  return { E, gamma, pc, beta, newton: sqrt((2 * K) / E0), slowPc: sqrt(2 * E0 * K), gap: gapOf(K, work) };
}

/** Two particles meet head on along one line. Rest energies and momenta in the same unit; `p2` is negative to the left. */
export function merge({ m1 = 1, p1 = 2, m2 = 1, p2 = 0 }) {
  const E1 = sqrt(m1 * m1 + p1 * p1);
  const E2 = sqrt(m2 * m2 + p2 * p2);
  const E = E1 + E2;
  const p = p1 + p2;
  const M = sqrt(max(0, E * E - p * p));
  const beta = p / E;
  // Second way: go to the frame where the momenta cancel, and add the two energies there. Light that goes one way has no such frame.
  if (M < 1e-6 * E) return { E1, E2, E, p, M, beta, made: M - m1 - m2, plain: m1 + m2, gap: abs(m1 * m1 + m2 * m2 + 2 * (E1 * E2 - p1 * p2)) / (E * E) };
  const g = gammaOf(beta);
  const M2 = g * (E1 - beta * p1) + g * (E2 - beta * p2);
  const left = abs(g * (p1 - beta * E1) + g * (p2 - beta * E2));
  return { E1, E2, E, p, M, beta, made: M - m1 - m2, plain: m1 + m2, gap: max(gapOf(M, M2), left / E) };
}

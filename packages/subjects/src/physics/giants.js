/**
 * After the main sequence. The Sun's road to a giant, the beat of a Cepheid, and the shell a dying star throws off.
 * Units: Suns, kelvins, days, parsecs. Each number has a second route, used by the tests.
 */
import { luminosity, radius, radiusBySearch } from './starlight.js';

/**
 * The Sun's road: temperature and light at five points. The giant stages are the values in OpenStax Astronomy 2e,
 * Table 22.4. The turn at point 1 is placed by hand. The straight lines between them are ours.
 */
export const ROAD = [[5772, 1], [4900, 2.7], [3100, 2300], [4800, 50], [3100, 5200]];
/** Distances of the planets from the Sun now, in radii of the Sun. */
export const PLANETS = { mercury: 83.3, venus: 155.6, earth: 215.03 };
/** Earth with no air, in kelvins, in today's sunlight. */
export const BARE = 254.6;
const mix = (a, b, f) => a * (b / a) ** f;
export function onRoad(at) {
  const i = Math.min(ROAD.length - 2, Math.max(0, Math.floor(at)));
  const f = at - i;
  return { T: mix(ROAD[i][0], ROAD[i + 1][0], f), L: mix(ROAD[i][1], ROAD[i + 1][1], f) };
}
export function giant({ at, lost = 0 }) {
  const { T, L } = onRoad(at);
  const R = radius(T, L);
  const orbits = Object.fromEntries(Object.entries(PLANETS).map(([k, a]) => [k, a / (1 - lost)]));
  const far = orbits.earth / PLANETS.earth;
  return { T, L, R, orbits, inside: Object.keys(orbits).filter((k) => orbits[k] < R), earth: BARE * (L / far ** 2) ** 0.25, gap: Math.max(Math.abs(radiusBySearch(T, L) / R - 1), Math.abs(luminosity(T, R) / L - 1)) };
}
/** An orbit round a Sun that loses its mass slowly: step the mass down and keep the spin of the orbit. */
export function orbitBySteps(a, lost, n = 2000) {
  let M = 1; let r = a; const d = lost / n;
  for (let i = 0; i < n; i++) { const mid = M - d / 2; r += (r / mid) * d; M -= d; }
  return r;
}
/** Warmth of a bare planet by balance: what it takes in against what it gives off. */
export function bareByBalance(L, far, soaks = 0.7) {
  const income = (1361 * L * soaks) / far ** 2 / 4;
  let [lo, hi] = [10, 5000];
  for (let i = 0; i < 60; i++) { const T = (lo + hi) / 2; if (5.670374e-8 * T ** 4 < income) lo = T; else hi = T; }
  return lo;
}

/** The true brightness of a Cepheid as a magnitude, from its beat in days. */
export const trueMagnitude = (P) => -2.43 * (Math.log10(P) - 1) - 4.05;
export const SUN_MAGNITUDE = 4.83;
export const lightOf = (M) => 10 ** ((SUN_MAGNITUDE - M) / 2.5);
/** Distance in parsecs, from how bright it looks and how much dust lies in the way. */
export const distance = (m, M, dust = 0) => 10 ** ((m - dust - M) / 5 + 1);
/** The same through light: how far must this many Suns be to look this faint? A Sun at 10 parsecs looks 4.83. */
export function distanceByLight(m, L, dust = 0) {
  const seen = 10 ** (-0.4 * (m - dust - SUN_MAGNITUDE)); // against one Sun at 10 parsecs
  return 10 * Math.sqrt(L / seen);
}
export function cepheid({ logP, m, dust = 0 }) {
  const P = 10 ** logP;
  const M = trueMagnitude(P);
  const L = lightOf(M);
  const d = distance(m, M, dust);
  return { P, M, L, d, fooled: distance(m, M), gap: Math.abs(distanceByLight(m, L, dust) / d - 1) };
}
/** The shape of a beat: a quick rise and a slow fall, in magnitudes about the middle. `t` in beats. */
export function beat(t) {
  const u = ((t % 1) + 1) % 1;
  return u < 0.3 ? 0.45 * Math.cos((Math.PI * (0.3 - u)) / 0.3) : 0.45 * Math.cos((Math.PI * (u - 0.3)) / 0.7);
}

/** How much glowing gas a line of sight crosses at `b` from the centre of a shell from q to 1. */
export const path = (b, q) => (b >= 1 ? 0 : 2 * (Math.sqrt(1 - b * b) - (b < q ? Math.sqrt(q * q - b * b) : 0)));
export function pathBySteps(b, q, n = 20000) {
  let s = 0;
  for (let i = 0; i < n; i++) { const z = -1 + (2 * (i + 0.5)) / n; const r = Math.hypot(b, z); if (r >= q && r <= 1) s += 2 / n; }
  return s;
}
export function shell({ b, q }) {
  const here = path(b, q);
  const middle = path(0, q);
  const rim = path(q, q);
  return { here, middle, rim, contrast: rim / middle, gap: Math.abs(Math.sqrt((1 + q) / (1 - q)) / (rim / middle) - 1) };
}

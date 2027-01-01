/**
 * Galaxies together (AST 3303, unit 6): light bent by a mass, a small galaxy stripped by the tide of a large one,
 * and one that sinks through the dark halo it moves in. Space is taken as flat and at rest.
 */
import { ARCSEC, C_KMS, G_KPC, MYR_PER, V0, apart, bisect } from './galaxy-units.js';

const { PI, sqrt, abs, max } = Math;

/** Angle, arcsec, of the ring that a mass M (Suns) at DL makes of a source at DS straight behind it. Distances in Mpc. */
export const ringOf = (M, DL, DS) => sqrt((4 * G_KPC * M) / C_KMS ** 2 * ((DS - DL) / (DL * DS)) / 1000) * ARCSEC;
/** Where the two images fall, for a source an angle b off the line. The second lies on the other side. */
export const images = (b, e) => { const q = sqrt(b * b + 4 * e * e); return [(b + q) / 2, (b - q) / 2]; };
export function lens({ logM, DL, DS, u }) {
  const M = 10 ** logM;
  const E = ringOf(M, DL, DS);
  const b = u * E;
  const [p, q] = images(b, E);
  const bright = u > 0 ? (u * u + 2) / (u * sqrt(u * u + 4)) : Infinity;
  // Again: send light past the mass and see where the bend, 4GM/c²x, brings it to the eye.
  const bend = (t) => (4 * G_KPC * M) / (C_KMS ** 2 * ((t / ARCSEC) * DL * 1000)) * ARCSEC;
  const found = bisect((t) => t - (bend(t) * (DS - DL)) / DS - b, E * 1e-3, E * 40, 90);
  // And the brightness, from how much a small patch of sky is stretched.
  const h = 1e-4 * E;
  const grow = u > 0.01 ? [0, 1].reduce((s, i) => s + abs((images(b, E)[i] / b) * ((images(b + h, E)[i] - images(b - h, E)[i]) / (2 * h))), 0) : bright;
  return { M, DL, DS, E, b, far: p, near: q, apart: p - q, bright, mag: 2.5 * Math.log10(bright), kpc: (E / ARCSEC) * DL * 1000, gap: max(apart(p, found), u > 0.01 ? apart(bright, grow) : 0) };
}

/** Radius, kpc, past which a small galaxy of m Suns loses its stars, R kpc from the center of a halo with speed V. */
export const grip = (m, R, V = V0) => Math.cbrt((G_KPC * m * R * R) / (2 * V * V));
/** Closest a small galaxy of radius a may come and keep its stars. */
export const safe = (m, a, V = V0) => sqrt((2 * V * V * a ** 3) / (G_KPC * m));
export function strip({ logm, R, a }) {
  const m = 10 ** logm;
  const r = grip(m, R);
  // Again: along the line to the center, where do the pulls and the swing of the circle balance? With m very small
  // the answer is exact, and it scales as the cube root.
  const k = 1e-4;
  const mm = m * k ** 3;
  const w = V0 / R;
  const free = bisect((x) => w * w * (R - x) - (V0 * V0) / (R - x) + (G_KPC * mm) / (x * x), r * k * 0.05, r * k * 20, 90) / k;
  return { m, R, a, r, host: (V0 * V0 * R) / G_KPC, safe: safe(m, a), loses: a > r, held: Math.min(1, r / a), lap: ((2 * PI * R) / V0) * MYR_PER, gap: apart(r, free) };
}

/** A round value of the logarithm that says how far out the halo's stars feel the passing galaxy. */
export const LOG = 3;
/** Time to sink to the middle, billions of years, from r kpc on a circle. */
export const sinking = (m, r, V = V0) => ((r * r * V) / (0.856 * LOG * G_KPC * m)) * (MYR_PER / 1000);
const PER_GYR = (V0 / MYR_PER) * 1000; // kpc in a billion years
/** Distance out and angle turned, t billion years after the start at r, for a fall that takes T. */
export function along(r, T, t) { const q = sqrt(max(0, 1 - t / T)); return [r * q, ((2 * PER_GYR * T) / r) * (1 - q)]; }
export function sink({ logm, r, t }) {
  const m = 10 ** logm;
  const T = sinking(m, r);
  const [left, turn] = along(r, T, t);
  // Again: step the radius down by the drag, 0.428 ln Λ G m / (V r).
  const end = Math.min(t, 0.96 * T);
  let x = r;
  const n = 400;
  const rate = (q) => (-0.428 * LOG * G_KPC * m) / (V0 * q) * (1000 / MYR_PER);
  const h = end / n;
  for (let i = 0; i < n && h > 0; i++) { const a = rate(x); const b = rate(x + (h / 2) * a); x += h * b; }
  return { m, r, t, T, left, laps: turn / (2 * PI), done: t >= T, gap: apart(x, r * sqrt(1 - end / T)) };
}
/** Mass, Suns, of a round cluster of galaxies: radius R kpc, spread of speeds s km/s along our line of sight. */
export const cluster = (s, R) => (5 * s * s * R) / G_KPC;

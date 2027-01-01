/**
 * The turning disc (AST 3303, unit 3): what holds a star at its speed, the sky as seen from inside a turning disc,
 * and arms that wind or last. Distances in kpc, speeds in km/s, masses in Suns, times in millions of years.
 */
import { G_KPC, MYR_PER, R0, V0, apart, bisect, simpson } from './galaxy-units.js';

const { PI, exp, atan, sqrt, sin, cos, hypot, atan2, abs, max, log } = Math;
const RAD = PI / 180;

/** A round model of the Milky Way: a bulge, a disc taken as if its mass were a ball, and a dark halo with a flat core. */
export const BULGE = { M: 1e10, b: 0.4 };
export const DISC = { M: 4.5e10, h: 2.6 };
export const CORE = 3;
const bulgeIn = (R) => BULGE.M * R ** 3 / (R * R + BULGE.b ** 2) ** 1.5;
const discIn = (R) => DISC.M * (1 - exp(-R / DISC.h) * (1 + R / DISC.h));
const shape = (R) => 1 - (CORE / R) * atan(R / CORE);
/** Set so that stars and halo together give V0 at R0. */
const VH2 = (V0 ** 2 - (G_KPC * (bulgeIn(R0) + discIn(R0))) / R0) / shape(R0);
/** Mass in stars and gas inside R, and in the halo. `stars` and `halo` are strengths, 1 for the Milky Way. */
export const starsIn = (R, stars = 1) => stars * (bulgeIn(R) + discIn(R));
export const haloIn = (R, halo = 1) => (halo * VH2 * shape(R) * R) / G_KPC;
export const speedAt = (R, stars = 1, halo = 1) => sqrt((G_KPC * (starsIn(R, stars) + haloIn(R, halo))) / R);
export const lap = (R, V) => (2 * PI * R * MYR_PER) / V;

export function spin({ R, stars, halo }) {
  const [Ms, Mh] = [starsIn(R, stars), haloIn(R, halo)];
  const V = speedAt(R, stars, halo);
  const Vs = sqrt((G_KPC * Ms) / R);
  // Again: add the mass up shell by shell from the densities.
  const rho = (r) => (halo * VH2) / (4 * PI * G_KPC * (r * r + CORE ** 2));
  const shells = simpson((r) => 4 * PI * r * r * rho(r), 0, R, 400);
  const rings = stars * (simpson((r) => (DISC.M / DISC.h ** 2) * r * exp(-r / DISC.h), 0, R, 400) + simpson((r) => (3 * BULGE.M * BULGE.b ** 2 * r * r) / (r * r + BULGE.b ** 2) ** 2.5, 0, R, 2000));
  const M = Ms + Mh;
  return { R, stars, halo, V, Vs, Vh: sqrt((G_KPC * Mh) / R), M, Ms, Mh, dark: M ? Mh / M : 0, lap: lap(R, V), gap: M ? abs(M - shells - rings) / M : 0 };
}

/** A disc that turns at V0 everywhere, seen from R0. Longitude in degrees, distance d from us in kpc. */
export const radiusAt = (l, d) => sqrt(max(0, R0 ** 2 + d * d - 2 * R0 * d * cos(l * RAD)));
export const along = (l, d) => { const R = radiusAt(l, d); return R < 1e-6 ? 0 : V0 * (R0 / R - 1) * sin(l * RAD); };
export function sightline({ l, d }) {
  const R = radiusAt(l, d);
  const v = along(l, d);
  const c = cos(l * RAD);
  const inner = abs(l) < 90;
  const other = 2 * R0 * c - d;
  // Again: place us and the cloud on the map, give each its velocity, and project onto the line between.
  const [x, y] = [d * sin(l * RAD), R0 - d * c];
  const mine = [V0, 0];
  const its = R < 1e-6 ? mine : [(V0 * y) / R, (-V0 * x) / R];
  const los = d > 0 ? ((its[0] - mine[0]) * x + (its[1] - mine[1]) * (y - R0)) / d : 0;
  return { l, d, R, v, x, y, its, other: inner && other > 0 ? other : null, tangent: inner ? R0 * c : null, top: inner ? V0 * (Math.sign(l) - sin(l * RAD)) : null, freq: 1420.40575 / (1 + v / 299792.458), gap: abs(v - los) / V0 };
}

export const omega = (R, V = V0) => V / R;
/** An arm made of the same stars, in a disc of speed V0. It starts at pitch i0 (degrees) and has wound for t Myr. */
export const pitchAfter = (i0, t, R) => atan2(1, 1 / Math.tan(i0 * RAD) + (V0 * t) / (MYR_PER * R)) / RAD;
/** Angle of that arm at radius R, in radians. Zero at R0 when t is zero. */
export const armAngle = (i0, t, R) => -log(R / R0) / Math.tan(i0 * RAD) + (V0 * t) / (MYR_PER * R);
export function arms({ t, op, i0 }) {
  const W = V0 / R0;
  const pitch = pitchAfter(i0, t, R0);
  const turns = (V0 * t) / (MYR_PER * R0) / (2 * PI);
  const wraps = (armAngle(i0, t, 4) - armAngle(i0, t, 12)) / (2 * PI);
  const co = V0 / op;
  const drift = W - op;
  const between = abs(drift) < 1e-6 ? Infinity : (PI * MYR_PER) / abs(drift);
  // Again: the slope of the painted arm, and a search for the place where stars and pattern keep step.
  const e = 1e-4;
  const slope = atan2(2 * e, -(armAngle(i0, t, R0 + e * R0) - armAngle(i0, t, R0 - e * R0))) / RAD;
  const step = bisect((R) => V0 / R - op, 0.1, 100, 100);
  return { t, op, i0, pitch, turns, wraps, co, between, W, drift, gap: max(apart(pitch, slope), apart(co, step)) };
}

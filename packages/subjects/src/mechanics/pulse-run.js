/**
 * A body through a push whose force is known against time (Hibbeler §15.1): the force, the area so far, the speed
 * and the place at any time. Two kinds: a push in two pieces, and a hit that sends a body back.
 *
 * Pure functions, SI. The second method is `march`: RK4 on dv/dt = a(t), with no area used.
 */
import { SHAPE, crushDepth, motionAt, shapeAt, stopPulse } from './impact-pulse.js';

const { max, min } = Math;

/** F = f1 + s1 t for t1 seconds, then f2 for t2 seconds, on a body that starts at v0. */
export function pushRun({ m, v0, f1, s1 = 0, t1, f2 = 0, t2 = 0 }) {
  const J1 = f1 * t1 + 0.5 * s1 * t1 * t1;
  const J2 = f2 * t2;
  const x1 = v0 * t1 + (0.5 * f1 * t1 * t1 + (s1 * t1 ** 3) / 6) / m;
  const v1 = v0 + J1 / m;
  const T = t1 + t2;
  return {
    J1, J2, J: J1 + J2, T,
    at(t) {
      const a = min(max(t, 0), t1);
      const b = min(max(t - t1, 0), t2);
      const J = f1 * a + 0.5 * s1 * a * a + f2 * b;
      const x = (t <= t1 ? v0 * a + (0.5 * f1 * a * a + (s1 * a ** 3) / 6) / m : x1 + v1 * b + (0.5 * f2 * b * b) / m) + (v0 + (J1 + J2) / m) * max(0, t - T);
      return { F: t < 0 || t > T ? 0 : t < t1 || !t2 ? f1 + s1 * t : f2, J, v: v0 + J / m, x };
    },
  };
}

/** The same push k times as high and k times as brief. No area changes. */
export const squash = ({ f1, s1 = 0, t1, f2 = 0, t2 = 0 }, k) => ({ f1: f1 * k, s1: s1 * k * k, t1: t1 / k, f2: f2 * k, t2: t2 / k });

/**
 * A body that comes in at −v0, meets something for `tau` seconds, and leaves at +e v0. The push is positive.
 * With g the body falls on to it, and the push must hold the weight's impulse too.
 */
export function hitRun({ m, v0, e, tau, shape = 'half-sine', g = 0 }) {
  const spec = { m, v0, e, tau, shape, g };
  const p = stopPulse(spec);
  const { crush, tCrush } = crushDepth(spec);
  const x1 = motionAt(spec, tau).x;
  const part = (t) => (shape === 'square' ? t / tau : (1 - Math.cos((Math.PI * t) / tau)) / 2);
  return {
    J: p.J, peak: p.Fpk, mean: p.Fmean, crush, tCrush,
    at(t) {
      const J = p.J * part(min(max(t, 0), tau));
      if (t < 0) return { F: 0, J, v: -v0, x: -v0 * t };
      if (t > tau) return { F: 0, J, v: e * v0, x: x1 + e * v0 * (t - tau) };
      return { F: p.Fpk * shapeAt(shape, t, tau), J, ...motionAt(spec, t) };
    },
  };
}

/** How long that hit lasts if its force peaks at `peak`: k F τ = m(1 + e)v0 + m g τ. */
export const hitTime = ({ m, v0, e, shape = 'half-sine', g = 0 }, peak) => (m * (1 + e) * v0) / (SHAPE[shape] * peak - m * g);

/** dv/dt = a(t) from rest at 0 to t1 by RK4, cut where a(t) jumps. */
export function march(a, { v0 = 0, t1, cuts = [], steps = 2000 }) {
  let [x, v] = [0, v0];
  const ends = [0, ...cuts.filter((c) => c > 0 && c < t1), t1];
  for (let k = 1; k < ends.length; k++) {
    const h = (ends[k] - ends[k - 1]) / steps;
    const edge = 1e-9 * h;
    for (let i = 0; i < steps; i++) {
      const t = ends[k - 1] + i * h;
      const [a0, am, a2] = [a(t + edge), a(t + h / 2), a(t + h - edge)];
      x += h * v + ((h * h) / 6) * (a0 + 2 * am);
      v += (h / 6) * (a0 + 4 * am + a2);
    }
  }
  return { x, v };
}

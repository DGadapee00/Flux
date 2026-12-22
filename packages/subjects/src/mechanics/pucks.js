/**
 * Two smooth pucks that meet on an air table (Hibbeler §15.4). The line of impact is the x axis, A comes from the
 * left at `theta` degrees to it, and B moves along it at u2. They touch at t = 0.
 *
 * Pure functions, SI. The second method works in the frame of the mass centre, where an impact turns the
 * velocities along the line round and shrinks them by e.
 */
import { collideOblique, impactLoss } from './momentum.js';

const DEG = Math.PI / 180;

export function puckRun({ m1, m2, u1, u2 = 0, e, theta = 0, r1 = 0.25, r2 = 0.25 }) {
  const a0 = [u1 * Math.cos(theta * DEG), u1 * Math.sin(theta * DEG)];
  const b0 = [u2, 0];
  const hit = collideOblique({ m1, m2, un1: a0[0], ut1: a0[1], un2: u2, ut2: 0, e });
  const a = [hit.vn1, hit.vt1];
  const b = [hit.vn2, hit.vt2];
  const M = m1 + m2;
  const vc = [hit.vcm, (m1 * a0[1]) / M];
  const c0 = (m2 * r2 - m1 * r1) / M;
  return {
    a0, b0, a, b, vc, loss: impactLoss(m1, m2, a0[0], u2, e), J: m2 * (b[0] - u2),
    at(t) {
      const [va, vb] = t < 0 ? [a0, b0] : [a, b];
      return { a: [-r1 + va[0] * t, va[1] * t], b: [r2 + vb[0] * t, vb[1] * t], c: [c0 + vc[0] * t, vc[1] * t], va, vb };
    },
  };
}

export function byMassCentre({ m1, m2, u1, u2 = 0, e, theta = 0 }) {
  const [n, s] = [u1 * Math.cos(theta * DEG), u1 * Math.sin(theta * DEG)];
  const vc = (m1 * n + m2 * u2) / (m1 + m2);
  return { a: [vc - e * (n - vc), s], b: [vc - e * (u2 - vc), 0], vc };
}

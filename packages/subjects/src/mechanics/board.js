/**
 * A puck moved by hand over a tilted board, with a spring from a nail at the origin (Hibbeler §14.5). x runs across the
 * board and y up it. The weight and the spring store energy that depends only on the place,
 * V = m g y sin β + ½k (r − L)². The board pushes with m g cos β, so friction takes μ m g cos β for each metre of the route.
 *
 * Pure functions in SI. A route is a list of corners, [[x, y], …], joined by straight legs.
 */
import { G } from './constants.js';

const { abs, cos, hypot, min, max, sin } = Math;
const DEG = Math.PI / 180;

export function boardField({ mass, k, rest = 0, tilt = 0, mu = 0, g = G }) {
  const along = mass * g * sin(tilt * DEG);
  const normal = mass * g * cos(tilt * DEG);
  return {
    normal, along, friction: abs(mu) * normal,
    spring: (x, y) => 0.5 * k * (hypot(x, y) - rest) ** 2,
    weight: (x, y) => along * y,
    V: (x, y) => along * y + 0.5 * k * (hypot(x, y) - rest) ** 2,
    /** The force of the weight and the spring along the board. */
    force(x, y) {
      const r = hypot(x, y);
      const p = r > 1e-12 ? (-k * (r - rest)) / r : 0;
      return [p * x, p * y - along];
    },
  };
}

export const lengthOf = (route) => route.slice(1).reduce((L, q, i) => L + hypot(q[0] - route[i][0], q[1] - route[i][1]), 0);

/** The work done on the puck over a route, added up from the forces: Simpson on each leg, no potential used. */
export function workOf(field, route, n = 2000) {
  let kept = 0;
  let friction = 0;
  for (let i = 1; i < route.length; i++) {
    const [[x0, y0], [x1, y1]] = [route[i - 1], route[i]];
    const [dx, dy] = [x1 - x0, y1 - y0];
    const L = hypot(dx, dy);
    if (!L) continue;
    let sum = 0;
    for (let j = 0; j <= n; j++) {
      const [fx, fy] = field.force(x0 + (dx * j) / n, y0 + (dy * j) / n);
      sum += (j === 0 || j === n ? 1 : j % 2 ? 4 : 2) * (fx * dx + fy * dy);
    }
    kept += sum / (3 * n);
    friction -= field.friction * L;
  }
  return { kept, friction };
}

/** A route by distance: its length, the place after s metres, and the stored energy at n + 1 even marks. */
export function routeRun(field, route, n = 240) {
  const cut = [0];
  for (let i = 1; i < route.length; i++) cut.push(cut[i - 1] + hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]));
  const length = cut.at(-1);
  const at = (s) => {
    const u = min(max(s, 0), length);
    let i = 1;
    while (i < cut.length - 1 && cut[i] < u) i++;
    const f = (u - cut[i - 1]) / (cut[i] - cut[i - 1] || 1);
    return [0, 1].map((j) => route[i - 1][j] + f * (route[i][j] - route[i - 1][j]));
  };
  const s = Array.from({ length: n + 1 }, (_, i) => (length * i) / n);
  return { length, cut, at, s, V: s.map((u) => field.V(...at(u))) };
}

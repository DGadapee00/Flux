/**
 * A road y = f(x) seen from above, and a car driven along it with a steady tangential acceleration.
 *
 * Along the road the motion is one-dimensional in the arc length s: v = v0 + a_t t and
 * s = v0 t + a_t t²/2, whatever the road's shape. The shape only decides a_n = v²/ρ.
 * Arc length is ∫√(1 + y′²) dx by Simpson's rule on a fixed table, refined at the point asked for.
 */
import { normalTangential } from './path.js';

/** `y`, `yp`, `ypp` are functions of x, and the road runs from x0 to x1. */
export function createRoad({ y, yp, ypp, x0, x1, n = 400 }) {
  const rate = (x) => Math.hypot(1, yp(x));
  const piece = (a, b) => ((b - a) / 6) * (rate(a) + 4 * rate((a + b) / 2) + rate(b));
  const h = (x1 - x0) / n;
  const S = [0];
  for (let i = 0; i < n; i++) S.push(S[i] + piece(x0 + i * h, x0 + (i + 1) * h));
  const cell = (x) => Math.min(n - 1, Math.max(0, Math.floor((x - x0) / h)));
  const sAt = (x) => { const i = cell(x); return S[i] + piece(x0 + i * h, x); };
  function xAt(s) {
    let lo = 0;
    let hi = n;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (S[mid] <= s) lo = mid; else hi = mid; }
    let x = x0 + (lo + (s - S[lo]) / (S[lo + 1] - S[lo])) * h;
    for (let k = 0; k < 4; k++) x -= (sAt(x) - s) / rate(x);
    return x;
  }
  return { y, yp, ypp, x0, x1, length: S[n], sAt, xAt };
}

/**
 * The run through one known instant: at t = 0 the car is at `x` with `speed`, and a_t = `at`
 * throughout. The run starts where the road starts, or where the car was last at rest, and ends
 * where the road ends or where the car stops.
 */
export function drive(road, { x, speed, at }) {
  const s0 = road.sAt(x);
  /** The time to cover ds from the known instant; `side` is the direction in time. */
  const reach = (ds, side) => {
    if (speed <= 0 && at === 0) return 0;
    if (Math.abs(at) < 1e-9) return ds / speed;
    const v2 = speed * speed + 2 * at * ds;
    // It comes to rest, forward or backward in time, before it gets there.
    if (v2 <= 0 || side * (Math.sqrt(v2) - speed) * at < 0) return -speed / at;
    return (Math.sqrt(v2) - speed) / at;
  };
  const t0 = Math.min(0, reach(-s0, -1));
  const t1 = Math.max(0, reach(road.length - s0, 1));
  function state(t) {
    const s = s0 + speed * t + 0.5 * at * t * t;
    const px = road.xAt(s);
    const v = speed + at * t;
    return { t, s, x: px, y: road.y(px), v, ...normalTangential({ yp: road.yp(px), ypp: road.ypp(px), speed: v, at }) };
  }
  /** When the car is at arc length s. */
  const timeAt = (s) => Math.min(t1, Math.max(t0, reach(s - s0, Math.sign(s - s0) || 1)));
  return { t0, t1, state, timeAt };
}

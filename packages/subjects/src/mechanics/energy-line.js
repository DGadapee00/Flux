/**
 * A body moving under its energy line (Hibbeler §14.1–14.6). The stored energy V is a curve over the position, the
 * total E is a line, and the gap between them is the kinetic energy. Friction lowers E evenly with the distance
 * travelled, so the line slopes down whichever way the body goes.
 *
 * Pure functions. slideRun and slideByMarch are in SI. stopRun is in feet and seconds.
 */
import { G, G_FT } from './constants.js';
import { stopDistance } from './stopping.js';

const { PI, abs, atan2, cos, hypot, sign, sin, sqrt, acos, min, max } = Math;
const DEG = PI / 180;

/**
 * A collar on a rod `theta` degrees below the horizontal, with a spring along the rod. x runs down the rod from where
 * the spring is unstretched, and v1 is positive down the rod. Between turns the motion is simple harmonic about a
 * centre that friction shifts: m x″ = −k x + m g sin θ ∓ μ m g cos θ. Static friction is taken equal to kinetic.
 * The run ends at rest, or after `swings` half swings.
 */
export function slideRun({ mass, k, theta = 0, mu = 0, x1, v1 = 0, g = G, swings = mu > 0 ? 60 : 4 }) {
  const w = sqrt(k / mass);
  const W = mass * g * sin(theta * DEG);
  const f = abs(mu) * mass * g * cos(theta * DEG);
  const stuck = (x) => abs(W - k * x) <= f + 1e-12 * (abs(W) + k * abs(x) + 1);
  const legs = [];
  const turns = [];
  let [t, x, v, run] = [0, x1, v1, 0];
  let rests = false;
  // A run that starts moving ends its first leg early. A frictionless one then adds the piece it missed.
  while (legs.length < swings + (v1 && !mu ? 1 : 0)) {
    if (!v && stuck(x)) { rests = true; break; }
    const d = v ? sign(v) : sign(W - k * x);
    const c = (W - d * f) / k;
    const [A, B] = [x - c, v / w];
    // v = 0 where tan(wτ) = B/A, at the first positive time.
    let phase = v ? atan2(B, A) % PI : PI;
    if (phase <= 1e-12) phase += PI;
    const leg = { t, x, run, d, c, A, B, T: phase / w };
    legs.push(leg);
    t += leg.T;
    x = c + A * cos(phase) + B * sin(phase);
    run += abs(x - leg.x);
    v = 0;
    turns.push({ t, x, run });
  }
  const legAt = (time) => legs.findLast((o) => o.t <= time) || legs[0];
  const whole = v1 && !mu ? (4 * PI) / w : t;
  return {
    legs, turns, rests, T: whole, weight: W, friction: f, normal: mass * g * cos(theta * DEG), balance: W / k,
    at(time) {
      if (!legs.length) return { x: x1, v: 0, run: 0 };
      const u = min(max(time, 0), t);
      const o = legAt(u);
      const p = w * min(u - o.t, o.T);
      const place = o.c + o.A * cos(p) + o.B * sin(p);
      return { x: place, v: u >= t ? 0 : w * (o.B * cos(p) - o.A * sin(p)), run: o.run + abs(place - o.x) };
    },
    /** The first time after the start that it is at `goal`, or null when it never is. */
    timeAt(goal) {
      for (const o of legs) {
        const R = hypot(o.A, o.B);
        const q = (goal - o.c) / R;
        if (abs(q) > 1 + 1e-12) continue;
        const lead = atan2(o.B, o.A);
        const a = acos(min(1, max(-1, q)));
        const hits = [lead - a, lead + a, lead + 2 * PI - a, lead - 2 * PI + a].filter((p) => p > 1e-7 && p <= o.T * w + 1e-7);
        if (hits.length) return o.t + min(min(...hits) / w, o.T);
      }
      return null;
    },
  };
}

/** The same slide with no energy and no closed form: RK4 on Newton's law, friction set against the motion at each step. */
export function slideByMarch({ mass, k, theta = 0, mu = 0, x1, v1 = 0, g = G }, time, steps = 12000) {
  const W = g * sin(theta * DEG);
  const f = abs(mu) * g * cos(theta * DEG);
  let [t, x, v, run] = [0, x1, v1, 0];
  let d = v ? sign(v) : sign(W - (k / mass) * x);
  const h0 = time / steps;
  const step = (h) => {
    const a = (q) => W - (k / mass) * q - d * f;
    const [k1, l1] = [v, a(x)];
    const [k2, l2] = [v + (h / 2) * l1, a(x + (h / 2) * k1)];
    const [k3, l3] = [v + (h / 2) * l2, a(x + (h / 2) * k2)];
    const [k4, l4] = [v + h * l3, a(x + h * k3)];
    return [x + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4), v + (h / 6) * (l1 + 2 * l2 + 2 * l3 + l4)];
  };
  while (t < time - 1e-15) {
    const pull = W - (k / mass) * x;
    if (abs(v) < 1e-12) {
      if (abs(pull) <= f + 1e-9) break;
      d = sign(pull);
    }
    let h = min(h0, time - t);
    let next = step(h);
    if (next[1] * d < 0) {
      // It turns inside this step. Halve down to the moment it stops.
      let [lo, hi] = [0, h];
      for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (step(m)[1] * d < 0) hi = m; else lo = m; }
      h = max(hi, 1e-15);
      next = [step(h)[0], 0];
    }
    run += abs(next[0] - x);
    [x, v] = next;
    t += h;
  }
  return { x, v, run };
}

/**
 * A car stopping: a reaction at a steady speed, then the brakes. `at(t)` gives the place along the road in feet, the
 * speed in ft/s, and the head v²/2g: how high that speed could lift the car. The head falls evenly with the
 * distance braked, by decel/g for each foot.
 */
export function stopRun({ Vmph, t = 2.5, a = 11.2, grade = 0, g = G_FT }) {
  const q = stopDistance({ Vmph, t, a, grade, g });
  const T = t + q.tBrake;
  return {
    ...q, T, t, theta: Math.atan(grade) / DEG,
    at(time) {
      const u = min(max(time, 0), T);
      const b = max(0, u - t);
      const v = max(0, q.v - q.decel * b);
      return { x: q.v * min(u, t) + (q.v + v) * 0.5 * b, v, head: (v * v) / (2 * g) };
    },
    /** The head left after x feet. */
    headAt: (x) => max(0, (q.v ** 2 - 2 * q.decel * max(0, x - q.reaction)) / (2 * g)),
    /** When it has gone x feet, or null when it stops short. */
    timeAt(x) {
      if (x <= q.reaction) return x / q.v;
      const v2 = q.v ** 2 - 2 * q.decel * (x - q.reaction);
      return v2 < 0 ? null : t + (q.v - sqrt(v2)) / q.decel;
    },
  };
}
export const headOf = (v, g = G_FT) => (v * v) / (2 * g);

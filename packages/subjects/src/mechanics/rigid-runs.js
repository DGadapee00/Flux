/**
 * Plane motion of rigid bodies, played in time (Hibbeler §16.3 to §16.8).
 *
 * A body at one instant is a point A with its velocity, and one angular velocity: { A, vA, omega, ends }.
 * Every other velocity follows, v_P = v_A + ω × r. Each run gives `T`, how long it lasts, and `at(t)`.
 * SI units, counterclockwise positive, points as [x, y].
 */
import { circleCircle } from './rigid2d.js';
import { rotatingAxes } from './rotating.js';

const { PI, acos, cos, hypot, max, sin, sqrt } = Math;
const DEG = PI / 180;
const spin = (w, [x, y]) => [-w * y, w * x];
const add = ([a, b], [c, d]) => [a + c, b + d];
const sub = ([a, b], [c, d]) => [a - c, b - d];
const turn = ([x, y], th) => [x * cos(th) - y * sin(th), x * sin(th) + y * cos(th)];

export const velocityOf = ({ A, vA, omega }, P) => add(vA, spin(omega, sub(P, A)));

/** The point of the body, or of its extension, at rest at this instant. Null when the body does not turn. */
export function centreOf({ A, vA, omega }) {
  return Math.abs(omega) < 1e-9 ? null : [A[0] - vA[1] / omega, A[1] + vA[0] / omega];
}

/** A ladder whose foot moves out at a steady speed, until it is `flat` degrees from the floor. */
export function ladderRun({ length, theta, foot, flat = 20 }) {
  const x0 = length * cos(theta * DEG);
  return {
    T: foot > 0 ? max(0, (length * cos(flat * DEG) - x0) / foot) : 0,
    at(t) {
      const x = Math.min(length, x0 + foot * t);
      const y = sqrt(max(1e-12, length * length - x * x));
      return { A: [x, 0], vA: [foot, 0], omega: foot / y, ends: [[x, 0], [0, y]], theta: acos(x / length) / DEG };
    },
  };
}

/** A wheel rolling to the right without slip, for `turns` of a turn. Its ends are its hub and the mark that was on top. */
export function wheelRun({ radius, speed, turns = 1 }) {
  const w = speed / radius;
  return {
    T: speed ? (2 * PI * turns) / Math.abs(w) : 0,
    at(t) {
      const hub = [speed * t, radius];
      return { A: hub, vA: [speed, 0], omega: -w, ends: [hub, add(hub, [radius * sin(w * t), radius * cos(w * t)])] };
    },
  };
}

/** A free bar: A moves at a steady velocity while the bar turns at a steady rate. B starts at (bx, by) from A. */
export function barRun({ vx, vy, omega, bx, by, turns = 0.5 }) {
  return {
    T: omega ? (2 * PI * turns) / Math.abs(omega) : 1,
    at(t) {
      const A = [vx * t, vy * t];
      return { A, vA: [vx, vy], omega, ends: [A, add(A, turn([bx, by], omega * t))] };
    },
  };
}

/** The coupler of a four-bar. The crank turns at a steady rate about the origin; the rocker's pin is at (ground, 0). */
export function fourBarRun({ crank, coupler, rocker, ground, theta, omega }) {
  const C = [ground, 0];
  return {
    T: omega ? (2 * PI) / Math.abs(omega) : 0,
    at(t) {
      const th = theta * DEG + omega * t;
      const A = [crank * cos(th), crank * sin(th)];
      const hits = circleCircle({ x: A[0], y: A[1] }, coupler, { x: ground, y: 0 }, rocker);
      if (!hits) return { A, vA: spin(omega, A), omega: 0, ends: [A, A], pins: [[0, 0], C], rocker: 0, broken: true, theta: th / DEG };
      const up = hits[0].y >= hits[1].y ? hits[0] : hits[1];
      const B = [up.x, up.y];
      const vA = spin(omega, A);
      // The rocker lets B move only across itself: (v_A + ω × r_BA) · r_BC = 0.
      const [r, c] = [sub(B, A), sub(B, C)];
      const across = spin(1, r);
      const w = -(vA[0] * c[0] + vA[1] * c[1]) / (across[0] * c[0] + across[1] * c[1]);
      const vB = add(vA, spin(w, r));
      return { A, vA, omega: w, ends: [A, B], pins: [[0, 0], C], rocker: (c[0] * vB[1] - c[1] * vB[0]) / (rocker * rocker), theta: th / DEG };
    },
  };
}

/** A crank from angle `theta` (degrees) at ω with a steady α: one whole turn, or until it stops. */
export function crankRun({ theta, omega, alpha = 0 }) {
  const reach = omega * omega + 2 * alpha * 2 * PI;
  const T = !omega && !(alpha > 0) ? 0 : !alpha ? (2 * PI) / omega : reach >= 0 ? (sqrt(reach) - omega) / alpha : -omega / alpha;
  return { T, at: (t) => ({ deg: theta + (omega * t + 0.5 * alpha * t * t) / DEG, omega: omega + alpha * t }) };
}

/**
 * A mark on a wheel that rolls to the right. `mark` is its distance from the hub, more than the radius for a
 * flange, and `start` is its angle clockwise from the contact point, in degrees, at t = 0.
 */
export function rollRun({ radius, speed, accel = 0, mark, start = 0 }) {
  return {
    at(t) {
      const x = speed * t + 0.5 * accel * t * t;
      const v = speed + accel * t;
      const phi = start * DEG + x / radius;
      const r = [-mark * sin(phi), -mark * cos(phi)];
      const [w, al] = [-v / radius, -accel / radius];
      return { hub: [x, radius], phi: phi / DEG, omega: w, alpha: al, vHub: v, P: add([x, radius], r), v: add([v, 0], spin(w, r)), a: add(add([accel, 0], spin(al, r)), [-w * w * r[0], -w * w * r[1]]) };
    },
    /** When the hub has gone x along. */
    timeAt(x) {
      if (!accel) return x / speed;
      const q = speed * speed + 2 * accel * x;
      return q < 0 ? -speed / accel : (sqrt(q) - speed) / accel;
    },
  };
}

/** A planet gear rolling round a fixed sun gear. `start` is the mark's angle from the tooth in contact, in degrees. */
export function planetRun({ sun, planet, arm, mark, start = 0 }) {
  const R = sun + planet;
  const w = (arm * R) / planet;
  return {
    T: (2 * PI) / arm,
    at(t) {
      const [th, ph] = [arm * t, PI + start * DEG + w * t];
      const hub = [R * cos(th), R * sin(th)];
      const r = [mark * cos(ph), mark * sin(ph)];
      const vHub = spin(arm, hub);
      return { hub, touch: [sun * cos(th), sun * sin(th)], omega: w, speed: R * arm, phi: ph / DEG, P: add(hub, r), vHub, v: add(vHub, spin(w, r)), a: add([-arm * arm * hub[0], -arm * arm * hub[1]], [-w * w * r[0], -w * w * r[1]]) };
    },
  };
}

/**
 * Something that moves on a turntable of radius `R`, turning at W. `rel` is its place as the table sees it, and
 * `ground` as the floor does. The two frames agree at t = 0.
 *   walk: straight out along a painted line at u.
 *   coast: let go at r0, moving out at u over the table, with nothing to push it.
 *   round: round the table at u against its turning, at a steady r0.
 */
export function tableRun({ kind, r0, u, W, R = 2, x0 = r0 }) {
  const w = W || 1e-12;
  const v0 = [u, w * r0];
  const T = kind === 'walk' ? (R - x0) / u : kind === 'round' ? (2 * PI) / Math.abs(w) : (-(r0 * v0[0]) + sqrt(max(0, (r0 * v0[0]) ** 2 + (v0[0] ** 2 + v0[1] ** 2) * (R * R - r0 * r0)))) / (v0[0] ** 2 + v0[1] ** 2);
  return {
    T,
    at(t) {
      let [rel, vRel, aRel] = [[r0 + u * t, 0], [u, 0], [0, 0]];
      if (kind === 'coast') {
        // From the ground it goes straight on at the velocity it was let go with.
        const g = add([r0, 0], [v0[0] * t, v0[1] * t]);
        rel = turn(g, -w * t);
        vRel = sub(turn(v0, -w * t), spin(w, rel));
        const still = rotatingAxes({ W: w, r: rel, vRel });
        aRel = [-still.a[0], -still.a[1]];
      } else if (kind === 'round') {
        const q = -u / r0;
        rel = turn([r0, 0], q * t);
        vRel = spin(q, rel);
        aRel = [-q * q * rel[0], -q * q * rel[1]];
      }
      const { v, a, terms } = rotatingAxes({ W: w, r: rel, vRel, aRel });
      const th = w * t;
      return { rel, vRel, aRel, turned: th / DEG, ground: turn(rel, th), vGround: turn(v, th), aGround: turn(a, th), centripetal: terms.centripetal, coriolis: terms.coriolis, total: a };
    },
  };
}

/**
 * The path of a belt round two wheels, centres d apart on the x axis. `at(s)` is the place a length s along it,
 * counterclockwise round the first wheel. A crossed belt goes round the second one the other way.
 */
export function beltLoop({ r1, r2, d, crossed = false }) {
  const lean = acos((r1 + (crossed ? r2 : -r2)) / d);
  const spot = (x, r, a) => [x + r * cos(a), r * sin(a)];
  const wrap = [2 * PI - 2 * lean, crossed ? 2 * PI - 2 * lean : 2 * lean];
  const span = sqrt(d * d - (r1 + (crossed ? r2 : -r2)) ** 2);
  const [from, way] = crossed ? [PI - lean, -1] : [-lean, 1];
  const parts = [r1 * wrap[0], span, r2 * wrap[1], span];
  const length = parts.reduce((a, b) => a + b);
  const mix = (P, Q, f) => [P[0] + f * (Q[0] - P[0]), P[1] + f * (Q[1] - P[1])];
  return {
    length, wrap, span,
    at(s) {
      let u = ((s % length) + length) % length;
      if (u <= parts[0]) return spot(0, r1, lean + u / r1);
      u -= parts[0];
      if (u <= span) return mix(spot(0, r1, -lean), spot(d, r2, from), u / span);
      u -= span;
      if (u <= parts[2]) return spot(d, r2, from + (way * u) / r2);
      return mix(spot(d, r2, from + way * wrap[1]), spot(0, r1, lean), (u - parts[2]) / span);
    },
  };
}

/** A compound train from its tooth counts. Speeds in rpm, radii in metres, pitch-line speeds in m/s. */
export function trainOf({ N1, N2, N3, N4, rpm, m, idler }) {
  const r = (N) => (m * N) / 2000;
  const w2 = -(N1 / N2) * rpm;
  const w4 = -((idler ? N2 : N3) / N4) * w2;
  const RPM = PI / 30;
  return { w1: rpm, w2, w3: w2, w4, r1: r(N1), r2: r(N2), r3: r(N3), r4: r(N4), v12: r(N1) * Math.abs(rpm) * RPM, v34: r(idler ? N2 : N3) * Math.abs(w2) * RPM, ratio: rpm / w4 };
}

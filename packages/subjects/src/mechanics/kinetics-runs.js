/**
 * Rigid bodies and the forces that move them (Hibbeler ch. 17), as runs a picture can play: the inertia of a
 * body about any axis, a crate pushed until it slides or tips, a round body that rolls or slips, a swing on a pin.
 * Pure functions, SI. `at(t)` gives a run's state.
 */
import { G } from './constants.js';
import { swing } from './pinned.js';

const { PI, abs, ceil, cos, floor, hypot, max, min, sign, sin, sqrt } = Math;
const DEG = PI / 180;

/** I/(mR²) for a round body about its own axis. */
export const SHAPES = { hoop: 1, disk: 0.5, sphere: 0.4 };

/** A body as parts, each with its mass, its own central inertia and its place. A hole is a part of negative mass. */
export function bodyOf(s) {
  const round = (kind, m, R, x = 0) => ({ kind, m, R, x, y: 0, I: SHAPES[kind] * m * R * R });
  let parts;
  if (s.kind === 'rod') parts = [{ kind: 'rod', m: s.mass, L: s.length, x: 0, y: 0, I: (s.mass * s.length ** 2) / 12 }];
  else if (s.kind === 'plate') parts = [{ kind: 'plate', m: s.plateM, w: s.plateW, h: s.plateH, x: 0, y: 0, I: (s.plateM * (s.plateW ** 2 + s.plateH ** 2)) / 12 }, round('disk', s.diskM, s.diskR, s.diskX)];
  else if (s.kind === 'hole') parts = [round('disk', s.mass, s.radius), round('disk', -s.mass * (s.holeR / s.radius) ** 2, s.holeR, s.holeX)];
  else parts = [round(s.kind, s.mass, s.radius)];
  const m = parts.reduce((sum, p) => sum + p.m, 0);
  const centre = [parts.reduce((sum, p) => sum + p.m * p.x, 0) / m, parts.reduce((sum, p) => sum + p.m * p.y, 0) / m];
  return { parts, m, G: centre, IG: inertiaAt({ parts, m, G: centre }, centre).I };
}

/** The inertia about an axis through p, square to the body: each part's own, and its md². */
export function inertiaAt(body, [x, y]) {
  const rows = body.parts.map((p) => ({ own: p.I, shift: p.m * ((p.x - x) ** 2 + (p.y - y) ** 2) }));
  const I = rows.reduce((sum, r) => sum + r.own + r.shift, 0);
  return { I, rows, d: hypot(body.G[0] - x, body.G[1] - y), k: sqrt(I / body.m) };
}

/** The same, with no theorem: add up r² over many small masses. */
export function inertiaBySum(body, [x, y], n = 120) {
  let I = 0;
  const r2 = (px, py) => (px - x) ** 2 + (py - y) ** 2;
  for (const p of body.parts) {
    if (p.kind === 'rod') for (let i = 0; i < n * n; i++) I += (p.m / (n * n)) * r2(p.x + ((i + 0.5) / (n * n) - 0.5) * p.L, p.y);
    else if (p.kind === 'plate') for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) I += (p.m / (n * n)) * r2(p.x + ((i + 0.5) / n - 0.5) * p.w, p.y + ((j + 0.5) / n - 0.5) * p.h);
    else {
      // Rings. A disk's share of mass grows as r, a sphere seen from above also as its depth there.
      const share = (u) => (p.kind === 'hoop' ? 0 : p.kind === 'disk' ? 2 * u : 3 * u * sqrt(1 - u * u));
      const rings = p.kind === 'hoop' ? [[p.R, p.m]] : Array.from({ length: 6 * n }, (_, i) => { const u = (i + 0.5) / (6 * n); return [u * p.R, (p.m * share(u)) / (6 * n)]; });
      for (const [r, dm] of rings) for (let j = 0; j < 48; j++) I += (dm / 48) * r2(p.x + r * cos((j * PI) / 24), p.y + r * sin((j * PI) / 24));
    }
  }
  return I;
}

/**
 * A crate b wide and h tall on a rough floor. A level push at height hp grows by `ramp` of its weight each second,
 * and keeps growing. On a `truck` the bed brakes harder and harder instead: seen from the bed that is a push of ma
 * through the mass centre. At rest friction equals the push, and the floor's push N moves toward the front corner.
 * Then the crate slides, or it turns about that corner, or both. The run ends once it has clearly gone.
 */
export function pushRun({ m, b, h, hp, mu, truck = false, ramp = 0.25, g = G, slide = 1.2, tip = 40 * DEG, dt = 1 / 1500 }) {
  const W = m * g;
  const high = truck ? h / 2 : hp;
  const Pslide = mu * W;
  const Ptip = (W * b) / (2 * high);
  const first = Pslide < Ptip ? 'slide' : 'tip';
  const pushAt = (t) => ramp * W * t;
  const tGo = min(Pslide, Ptip) / (ramp * W);
  const IG = (m * (b * b + h * h)) / 12;
  const IC = IG + (m * (b * b + h * h)) / 4;
  /** From the front corner to G, and to where the push acts, once turned by q. */
  const place = (q) => { const [c, s] = [cos(q), sin(q)]; const turn = (x, y) => [x * c + y * s, -x * s + y * c]; const r = turn(-b / 2, h / 2); return { r, p: truck ? r : turn(-b, hp) }; };
  /** Forces and accelerations. `u` is the slip of the contact, `flat` while the whole base is down. */
  function solve(t, { q, w, u }, flat, stuck) {
    const P = pushAt(t);
    const { r, p } = place(q);
    if (flat) {
      const f = stuck ? P : mu * W;
      return { P, f, N: W, a: (P - f) / m, dw: 0, xN: (P * (high - h / 2) + (f * h) / 2) / W };
    }
    const hold = (P * p[1] + W * r[0]) / IC;
    const fNeed = P - m * (hold * r[1] - w * w * r[0]);
    const N0 = W - m * (hold * r[0] + w * w * r[1]);
    if (stuck && abs(fNeed) <= mu * N0) return { P, f: fNeed, N: N0, a: 0, dw: hold, xN: b / 2 };
    const way = stuck ? sign(fNeed) : sign(u) || 1;
    const k = way * mu * r[1] + r[0];
    const dw = (P * (p[1] - r[1]) + (W - m * w * w * r[1]) * k) / (IG + m * r[0] * k);
    const N = max(0, W - m * (dw * r[0] + w * w * r[1]));
    return { P, f: way * mu * N, N, a: (P - way * mu * N) / m - dw * r[1] + w * w * r[0], dw, xN: b / 2, slips: true };
  }
  const rows = [];
  let y = { q: 0, w: 0, x: 0, u: 0 };
  let [flat, stuck] = [first === 'slide', first === 'tip'];
  let work = 0;
  const note = (t, F) => rows.push({ t, ...y, ...F, flat, stuck, work });
  let t = tGo;
  note(t, solve(t, y, flat, stuck));
  while (rows.length < 9000 && y.x < slide && y.q < tip) {
    const rate = (tt, z) => { const F = solve(tt, z, flat, stuck); return { q: z.w, w: F.dw, x: z.u, u: F.a }; };
    const add = (z, d, k) => ({ q: z.q + k * d.q, w: z.w + k * d.w, x: z.x + k * d.x, u: z.u + k * d.u });
    const [k1, h2] = [rate(t, y), dt / 2];
    const k2 = rate(t + h2, add(y, k1, h2));
    const k3 = rate(t + h2, add(y, k2, h2));
    const k4 = rate(t + dt, add(y, k3, dt));
    const was = y;
    y = Object.fromEntries(['q', 'w', 'x', 'u'].map((n) => [n, y[n] + (dt / 6) * (k1[n] + 2 * k2[n] + 2 * k3[n] + k4[n])]));
    t += dt;
    if (!stuck && !flat && was.u * y.u < 0) { y.u = 0; stuck = true; }
    let F = solve(t, y, flat, stuck);
    if (flat && F.xN >= b / 2) { flat = false; F = solve(t, y, flat, stuck); }
    if (stuck && F.slips) stuck = false;
    // The push moves its own point, friction the contact.
    const at0 = place(was.q).p[0] + was.x;
    const at1 = place(y.q).p[0] + y.x;
    const before = rows.at(-1);
    work += 0.5 * (before.P + F.P) * (at1 - at0) - 0.5 * (before.f + F.f) * (y.x - was.x);
    note(t, F);
    // Pushed hard, a falling crate can leave the floor. It has tipped long before that.
    if (F.N <= 0) break;
  }
  const T = t;
  const rowAt = (tt) => { const v = min(rows.length - 1, max(0, (tt - tGo) / dt)); const i = min(rows.length - 2, floor(v)); return { a: rows[i], z: rows[i + 1], k: v - i }; };
  function at(tt) {
    if (tt <= tGo) { const P = pushAt(tt); return { P, f: P, N: W, xN: (P * high) / W, a: 0, alpha: 0, tilt: 0, x: 0, v: 0, w: 0, phase: 'rest', aG: [0, 0], G: [-b / 2, h / 2] }; }
    const { a, z, k } = rowAt(tt);
    const mix = (n) => a[n] + k * (z[n] - a[n]);
    const [q, w, dw] = [mix('q'), mix('w'), mix('dw')];
    const { r } = place(q);
    return {
      P: pushAt(tt), f: mix('f'), N: mix('N'), xN: mix('xN'), a: mix('a'), alpha: dw, tilt: q, x: mix('x'), v: mix('u'), w,
      phase: a.flat ? 'slide' : a.stuck ? 'tip' : 'both', aG: [mix('a') + dw * r[1] - w * w * r[0], -dw * r[0] - w * w * r[1]], G: [mix('x') + r[0], r[1]],
    };
  }
  /** The work done on the crate since it let go, and the energy it has. */
  function energy(tt) {
    const { a, z, k } = rowAt(tt);
    const q = at(tt);
    const { r } = place(q.tilt);
    const v = [q.v + q.w * r[1], -q.w * r[0]];
    return { work: a.work + k * (z.work - a.work), kinetic: 0.5 * m * (v[0] ** 2 + v[1] ** 2) + 0.5 * IG * q.w ** 2, lifted: W * (r[1] - h / 2) };
  }
  return { W, Pslide, Ptip, first, tGo, T, pushAt, at, energy, place };
}

/**
 * A round body on a slope, k = I/(mR²). Downhill is positive. A pull P along the slope acts e above the centre.
 * It may start with speed v0 and spin w0. While the contact slides friction is μN against the slide. Once the
 * contact is at rest friction is whatever rolling needs, if μN covers it. Every phase has constant acceleration.
 */
export function slopeRun({ m, R, k, theta, mu, P = 0, e = 0, v0 = 0, w0 = 0, g = G, D = 3, least = 0 }) {
  const th = theta * DEG;
  const A = g * sin(th) + P / m;
  const B = (P * e) / (m * R);
  const limit = mu * g * cos(th);
  const need = (B - k * A) / (1 + k);
  const phases = [];
  let [t0, x0, q0, v, w] = [0, 0, 0, v0, w0 * R];
  let tRoll = null;
  for (let i = 0; i < 4; i++) {
    const s = v - w;
    const still = abs(s) < 1e-9;
    const rolls = still && abs(need) <= limit + 1e-12;
    // With the contact at rest but the grip too weak, it starts to slide the way it would with no friction.
    const way = still ? sign(-need) : sign(s);
    const f = rolls ? need : -way * limit;
    const [a, b] = [A + f, (B - f) / k];
    if (rolls) tRoll ??= t0;
    phases.push({ t0, x0, q0, v0: v, w0: w, a, b, f, rolls });
    const close = -s / (a - b);
    if (rolls || still || !(close > 1e-12)) break;
    x0 += v * close + 0.5 * a * close * close;
    q0 += w * close + 0.5 * b * close * close;
    v += a * close;
    w = v;
    t0 += close;
  }
  function at(t) {
    const p = phases.findLast((q) => t >= q.t0 - 1e-12) || phases[0];
    const u = t - p.t0;
    const [vt, wt] = [p.v0 + p.a * u, p.w0 + p.b * u];
    return { x: p.x0 + p.v0 * u + 0.5 * p.a * u * u, turned: (p.q0 + p.w0 * u + 0.5 * p.b * u * u) / R, v: vt, w: wt / R, a: p.a, alpha: p.b / R, f: m * p.f, N: m * g * cos(th), mode: p.rolls ? 'roll' : 'slip' };
  }
  // The run ends D down the slope, or after 4 s if it never gets there.
  let T = 4;
  if (at(0.01).v > 0 || A > 0) {
    let [lo, hi] = [0, 0.01];
    while (at(hi).x < D && hi < 60) hi *= 1.5;
    for (let i = 0; i < 80; i++) { const c = (lo + hi) / 2; if (at(c).x < D) lo = c; else hi = c; }
    T = hi;
  }
  return { at, T: max(least, T), tRoll, phases, need: m * abs(need), limit: m * limit, k };
}

/** A swing about a pin from a release, for one whole cycle: back to where it began, or once right round. */
export function swingRun({ mass, IO, r0, omega0 = 0, g = G, most = 12 }) {
  const run = swing({ mass, IO, r0, omega0, g, tEnd: most, dt: 1 / 800 });
  const n = ceil(most * 800);
  let turns = 0;
  let T = null;
  const back = abs(omega0) < 1e-9 ? 2 : 3;
  let last = run.at(0);
  let marks = [];
  for (let i = 1; i <= n && T === null; i++) {
    const t = i / 800;
    const q = run.at(t);
    if (abs(q.phi) >= 2 * PI) { const k = (2 * PI - abs(last.phi)) / (abs(q.phi) - abs(last.phi)); T = t - (1 - k) / 800; break; }
    if (last.omega * q.omega < 0) { turns += 1; marks.push(t - q.omega / (q.omega - last.omega) / 800); }
    if (turns === back) break;
    last = q;
  }
  // From rest, two stops make a cycle. Already moving, two stops are half a cycle apart.
  if (T === null) T = marks.length > 1 ? (abs(omega0) < 1e-9 ? marks[1] : 2 * (marks[1] - marks[0])) : marks.length ? 2 * marks[0] : abs(run.at(most).phi) < 1e-6 ? 2 : most;
  return { at: run.at, T: min(T, most) };
}

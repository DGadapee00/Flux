/**
 * A particle on a smooth track that can only push (Hibbeler §13.5): a loop, a dip, a crest. The track is
 * a chain of straight lines and circular arcs. `k` is the bend, 1/ρ, positive where the track turns up.
 *
 *   along the track   dv/dt = −g sin ψ
 *   across it         N/m = v² k + g cos ψ
 *
 * Where N would have to pull, the particle leaves and flies as a projectile. Pure functions, SI.
 */
import { G } from './constants.js';

/** `start` is { x, y, psi } and `parts` is [{ L, k }, …]. at(s) gives { x, y, psi, k }. */
export function createTrack(start, parts) {
  const segs = [];
  let q = { s: 0, ...start };
  const along = (p, u) => {
    const psi = p.psi + p.k * u;
    if (!p.k) return { x: p.x + u * Math.cos(p.psi), y: p.y + u * Math.sin(p.psi), psi };
    return { x: p.x + (Math.sin(psi) - Math.sin(p.psi)) / p.k, y: p.y - (Math.cos(psi) - Math.cos(p.psi)) / p.k, psi };
  };
  for (const { L, k = 0 } of parts) {
    const seg = { ...q, L, k };
    segs.push(seg);
    q = { s: q.s + L, ...along(seg, L) };
  }
  const length = q.s;
  return {
    length,
    starts: segs.map((p) => p.s),
    at(s) {
      const p = segs.findLast((o) => s >= o.s) || segs[0];
      return { ...along(p, s - p.s), k: p.k };
    },
  };
}

/**
 * The ride from s0 at speed v0. `hits(x, y)` says when a particle in the air has come down.
 * at(s) is the first pass by energy: { v, push }, with push = N/m. state(t) is the same ride on the clock.
 */
export function ride(track, { s0 = 0, v0 = 0, g = G, T = Infinity, hits = () => false } = {}) {
  const y0 = track.at(s0).y;
  const at = (s) => {
    const p = track.at(s);
    const v2 = v0 * v0 - 2 * g * (p.y - y0);
    const v = Math.sqrt(Math.max(0, v2));
    return { ...p, v, reached: v2 >= -1e-9, push: v2 * p.k + g * Math.cos(p.psi) };
  };
  const pull = (s) => -g * Math.sin(track.at(s).psi);
  const step = ([s, v], h) => {
    const a1 = pull(s);
    const a2 = pull(s + (h / 2) * v);
    const a3 = pull(s + (h / 2) * (v + (h / 2) * a1));
    const a4 = pull(s + h * (v + (h / 2) * a2));
    return [s + h * v + (h * h * (a1 + a2 + a3)) / 6, v + (h * (a1 + 2 * a2 + 2 * a3 + a4)) / 6];
  };
  const pushAt = ([s, v]) => { const p = track.at(s); return v * v * p.k + g * Math.cos(p.psi); };
  /** The part of a step h after which `done` first holds. */
  const cut = (q, h, done) => {
    let [lo, hi] = [0, h];
    for (let i = 0; i < 48; i++) { const m = (lo + hi) / 2; if (done(step(q, m))) hi = m; else lo = m; }
    return hi;
  };
  const dt = Math.sqrt(track.length / g) / 2000;
  const most = Math.min(24000, Math.ceil(T / dt));
  const nodes = [[s0, v0]];
  let leaves = null;
  let tEnd = 0;
  let why = 'time';
  const leave = (t, [s, v]) => { const p = track.at(s); return { t, s, v, x: p.x, y: p.y, vx: v * Math.cos(p.psi), vy: v * Math.sin(p.psi) }; };
  if (pushAt(nodes[0]) < -1e-9) leaves = leave(0, nodes[0]);
  for (let i = 0; i < most && !leaves; i++) {
    const q = nodes[i];
    const next = step(q, dt);
    const off = (r) => pushAt(r) < -1e-9;
    const out = (r) => r[0] > track.length || r[0] < 0;
    if (off(next)) {
      const h = cut(q, dt, off);
      leaves = leave(i * dt + h, step(q, h));
      break;
    }
    if (out(next)) {
      tEnd = i * dt + cut(q, dt, out);
      why = 'end';
      break;
    }
    nodes.push(next);
    tEnd = (i + 1) * dt;
  }
  const fly = (u) => ({ x: leaves.x + leaves.vx * u, y: leaves.y + leaves.vy * u - 0.5 * g * u * u, vx: leaves.vx, vy: leaves.vy - g * u });
  if (leaves) {
    let u = 0;
    const down = (w) => { const p = fly(w); return hits(p.x, p.y); };
    // A step clear of the track first, since it leaves along it.
    while (u < 24000 * dt && leaves.t + u < T) {
      u += dt;
      if (u > 5 * dt && down(u)) {
        let [lo, hi] = [u - dt, u];
        for (let i = 0; i < 48; i++) { const m = (lo + hi) / 2; if (down(m)) hi = m; else lo = m; }
        u = hi;
        why = 'landed';
        break;
      }
    }
    tEnd = leaves.t + u;
  }
  return {
    at, leaves, tEnd, why,
    state(t) {
      if (leaves && t >= leaves.t) return { ...fly(t - leaves.t), s: leaves.s, on: false, push: 0 };
      const i = Math.min(nodes.length - 1, Math.max(0, Math.floor(t / dt)));
      const q = step(nodes[i], t - i * dt);
      const p = track.at(q[0]);
      return { x: p.x, y: p.y, psi: p.psi, k: p.k, s: q[0], v: q[1], vx: q[1] * Math.cos(p.psi), vy: q[1] * Math.sin(p.psi), on: true, push: pushAt(q) };
    },
    /** The time it first passes s, or null when it never gets there. */
    timeAt(s) {
      if (s <= s0) return 0;
      const i = nodes.findIndex((q) => q[0] >= s);
      if (i > 0) return (i - 1) * dt + cut(nodes[i - 1], dt, (r) => r[0] >= s);
      if (leaves && s <= leaves.s + 1e-9) return leaves.t;
      return null;
    },
  };
}

/** Keep the last few rides, since a picture asks for the same one at every frame. */
function kept(make) {
  const past = new Map();
  return (o) => {
    const key = JSON.stringify(o);
    if (!past.has(key)) {
      if (past.size > 6) past.delete(past.keys().next().value);
      past.set(key, make(o));
    }
    return past.get(key);
  };
}
/** The time a rider that turns round stops, found from the sign of v on the clock. */
function turnTime(run, T) {
  const n = 400;
  for (let i = 1; i <= n; i++) if (run.state((T * i) / n).v < 0) {
    let [lo, hi] = [(T * (i - 1)) / n, (T * i) / n];
    for (let j = 0; j < 48; j++) { const m = (lo + hi) / 2; if (run.state(m).v < 0) hi = m; else lo = m; }
    return hi;
  }
  return null;
}

/** The ramp's top, in loop radii. A faster entry comes in from above it. */
const TOP = 3.4;
const RAMP = (50 * Math.PI) / 180;
/**
 * Down a straight ramp, along the level, once round a loop of radius R whose bottom is (0, 0), and away.
 * `vb` is the speed at the bottom. `how` is round, leaves or back. timeAt(φ) is the first pass, φ in degrees.
 */
export const loopRide = kept(({ radius: R, vb, g = G }) => {
  const bend = 0.8 * R;
  const level = 0.9 * R;
  const drop = TOP * R - bend * (1 - Math.cos(RAMP));
  const straight = drop / Math.sin(RAMP);
  const x0 = -level - bend * Math.sin(RAMP) - drop / Math.tan(RAMP);
  const track = createTrack({ x: x0, y: TOP * R, psi: -RAMP }, [{ L: straight, k: 0 }, { L: bend * RAMP, k: 1 / bend }, { L: level, k: 0 }, { L: 2 * Math.PI * R, k: 1 / R }, { L: 2.4 * R, k: 0 }]);
  const sIn = track.starts[3];
  const H = (vb * vb) / (2 * g);
  const y = Math.min(H, TOP * R);
  let [lo, hi] = [0, track.starts[2]];
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (track.at(m).y > y) lo = m; else hi = m; }
  const s0 = y >= TOP * R ? 0 : lo;
  const v0 = Math.sqrt(Math.max(0, vb * vb - 2 * g * track.at(s0).y));
  const T = 30 * Math.sqrt(R / g);
  const run = ride(track, { s0, v0, g, T, hits: (x, yy) => Math.hypot(x, yy - R) >= R });
  const back = !run.leaves && run.why !== 'end';
  const turn = back ? turnTime(run, T) : null;
  return {
    ...run, track, sIn, s0, H, back, tTurn: turn,
    how: run.leaves ? 'leaves' : back ? 'back' : 'round',
    phiLeaves: run.leaves ? (run.leaves.s - sIn) / R : null,
    tEnd: back ? 2 * (turn ?? T / 2) : run.tEnd,
    timeAt: (deg) => run.timeAt(sIn + (R * deg * Math.PI) / 180),
  };
});

const SLOPE = 0.3;
/** Coasting along a road of crests and dips, every one of radius ρ, from the top of a crest or the foot of a dip. */
export const hillRide = kept(({ rho, v, from = 'crest', g = G }) => {
  const [up, down] = [{ L: rho * SLOPE * 2, k: 1 / rho }, { L: rho * SLOPE * 2, k: -1 / rho }];
  const half = (p) => ({ ...p, L: p.L / 2 });
  const parts = from === 'dip' ? [half(up), down, up, half(down)] : [half(down), up, down, half(up)];
  const track = createTrack({ x: 0, y: 0, psi: 0 }, parts);
  const n = 1200;
  const pts = Array.from({ length: n + 1 }, (_, i) => track.at((track.length * i) / n));
  const roadAt = (x) => {
    if (x >= pts[n].x) return pts[n].y;
    let [lo, hi] = [0, n];
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pts[m].x > x) hi = m; else lo = m; }
    const [a, b] = [pts[lo], pts[hi]];
    return a.y + ((x - a.x) / (b.x - a.x)) * (b.y - a.y);
  };
  const T = 60 * Math.sqrt(rho / g);
  const run = ride(track, { v0: v, g, T, hits: (x, y) => y < roadAt(x) });
  const back = !run.leaves && run.why !== 'end';
  const turn = back ? turnTime(run, T) : null;
  return { ...run, track, roadAt, back, tTurn: turn, tEnd: back ? 2 * (turn ?? T / 2) : run.tEnd, how: run.leaves ? 'leaves' : back ? 'back' : 'over' };
});

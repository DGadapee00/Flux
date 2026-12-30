/**
 * Shows that mechanical energy is shared between kinetic and potential, that the zero of potential
 * energy is a free choice that changes no speed, that friction moves energy into thermal energy, and
 * that a cart needs a release height of 2.5 R to get round a loop of radius R.
 *
 * A cart rides a track from a start height. The track is made of smooth pieces: cosine hills, straight
 * runs and a circular loop. A steady resistive force f acts against the motion, so the thermal energy
 * is f times the distance along the track. Energy at any point: K = K₀ + mg(y₀ − y) − f s. The check
 * drives the cart along the track with Newton's second law, m dv/dt = −mg sin θ − f, stepped in time by
 * RK4, and reads the speed where it arrives.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { gravitationalEnergy, kineticEnergy } from '@flux/subjects/mechanics/energy.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { PURPLE, WHITE, createArea, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createBody, v3 } from '../scene/bodies.js';
import { defineScene, markClock } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, atan2, cos, hypot, max, min, round, sqrt } = Math;

const scenarios = [
  { id: 'hills', short: 'Hills', name: 'Over the hills from 1 m/s, no friction', mode: 'hills', m: 400, v0: 1, f: 0, h: 5, R: 2, zero: 0, at: 2.0 },
  { id: 'rough', short: 'With friction', name: 'Over the hills at 1 m/s, with 200 N of rolling resistance', mode: 'hills', m: 400, v0: 1, f: 200, h: 5, R: 2, zero: 0, at: 2.0 },
  { id: 'loop', short: 'Loop', name: 'A loop of radius 2 m, released from 6 m', mode: 'loop', m: 400, v0: 0, f: 0, h: 6, R: 2, zero: 0, at: 2.5 },
];

/** A piece of track: a point and its derivative for u from 0 to 1. */
const cosine = (x0, y0, x1, y1) => ({
  p: (u) => ({ x: x0 + (x1 - x0) * u, y: y0 + ((y1 - y0) * (1 - Math.cos(Math.PI * u))) / 2 }),
  d: (u) => ({ x: x1 - x0, y: ((y1 - y0) * Math.PI * Math.sin(Math.PI * u)) / 2 }),
});
const straight = (x0, y0, x1, y1) => ({
  p: (u) => ({ x: x0 + (x1 - x0) * u, y: y0 + (y1 - y0) * u }),
  d: () => ({ x: x1 - x0, y: y1 - y0 }),
});
const loop = (cx, R) => ({
  p: (u) => ({ x: cx + R * Math.sin(2 * Math.PI * u), y: R - R * Math.cos(2 * Math.PI * u) }),
  d: (u) => ({ x: 2 * Math.PI * R * Math.cos(2 * Math.PI * u), y: 2 * Math.PI * R * Math.sin(2 * Math.PI * u) }),
  loop: true,
});

/** The hills scale with the start height h; the loop sits after a ramp from h. */
function pieces(s) {
  if (s.mode === 'loop') return [cosine(0, s.h, 5, 0), straight(5, 0, 7.5, 0), loop(7.5, s.R), straight(7.5, 0, 10.5, 0)];
  return [cosine(0, s.h, 4, 0), cosine(4, 0, 7, 0.6 * s.h), cosine(7, 0.6 * s.h, 10.5, 0.2 * s.h)];
}

/** Where the cart is: `at` counts pieces, so 2.5 is halfway along the third. */
function locate(s) {
  const ps = pieces(s);
  const at = Math.min(ps.length, Math.max(0, s.at));
  const i = Math.min(ps.length - 1, Math.floor(at));
  return { ps, i, u: at - i };
}

// Five-point Gauss–Legendre, composite: the length of a piece from 0 to u.
const GL = [[-0.9061798459386640, 0.2369268850561891], [-0.5384693101056831, 0.4786286704993665], [0, 0.5688888888888889], [0.5384693101056831, 0.4786286704993665], [0.9061798459386640, 0.2369268850561891]];
function lengthOf(piece, u1, n = 40) {
  let sum = 0;
  const h = u1 / n;
  for (let k = 0; k < n; k += 1) {
    const mid = (k + 0.5) * h;
    for (const [x, w] of GL) {
      const d = piece.d(mid + (x * h) / 2);
      sum += (w * h * Math.hypot(d.x, d.y)) / 2;
    }
  }
  return sum;
}

function energies(s) {
  const { ps, i, u } = locate(s);
  const start = ps[0].p(0);
  const here = ps[i].p(u);
  let dist = lengthOf(ps[i], u);
  for (let k = 0; k < i; k += 1) dist += lengthOf(ps[k], 1);
  const K0 = kineticEnergy(s.m, s.v0);
  const E0 = K0 + gravitationalEnergy(s.m, G, start.y - s.zero);
  const U = gravitationalEnergy(s.m, G, here.y - s.zero);
  const Eth = s.f * dist;
  const K = E0 - U - Eth;
  return { ps, i, u, here, dist, K0, E0, U, Eth, K };
}

/** Ride one piece from u0 to u1 by RK4 in time. Null if the cart stops first. */
function ride(piece, s, v0, u1, dt = 2e-3) {
  const rate = (u, v) => {
    const d = piece.d(u);
    const len = Math.hypot(d.x, d.y);
    return [v / len, (-G * d.y) / len - s.f / s.m];
  };
  const step = ([u, v], h) => {
    const k1 = rate(u, v);
    const k2 = rate(u + (h / 2) * k1[0], v + (h / 2) * k1[1]);
    const k3 = rate(u + (h / 2) * k2[0], v + (h / 2) * k2[1]);
    const k4 = rate(u + h * k3[0], v + h * k3[1]);
    return [u + (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), v + (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])];
  };
  let y = [0, v0];
  for (let n = 0; n < 3e5; n += 1) {
    if (u1 <= 0) return v0;
    const next = step(y, dt);
    if (next[1] <= 0) return null;
    if (next[0] >= u1) {
      // The last step is cut so the cart lands on u1 exactly.
      let lo = 0;
      let hi = dt;
      for (let k = 0; k < 80; k += 1) {
        const mid = 0.5 * (lo + hi);
        if (step(y, mid)[0] < u1) lo = mid;
        else hi = mid;
      }
      return step(y, 0.5 * (lo + hi))[1];
    }
    y = next;
  }
  return null;
}

/** The normal force at the top of the loop, from energy: N = mv²/R − mg. */
function loopTop(s) {
  if (s.mode !== 'loop') return null;
  const top = { ...s, at: 2.5 };
  const e = energies(top);
  return { K: e.K, N: (2 * e.K) / s.R - s.m * G };
}

/**
 * Whether the cart has fallen off the loop by the time it is at u on piece i. On the way up the track
 * pushes with N = mv²/R + mg cos φ, φ measured from the bottom; N only falls until the top, so past the
 * top the cart is still on only if it was on at the top.
 */
function fallen(s, i, u, v, round) {
  if (s.mode !== 'loop' || i !== 2 || v === null) return false;
  const phi = 2 * Math.PI * u;
  if (phi > Math.PI) return !round;
  return (s.m * v * v) / s.R + s.m * G * Math.cos(phi) < 0;
}

/** A cart left at rest on a flat crest, with friction holding it, never starts. */
const stuck = (s) => s.v0 <= 0 && s.f > 0;

/** The whole track as a list of places, with the distance along it. Kept until the track changes shape. */
const STEPS = 120;
let kept = { key: '' };
function table(s) {
  const key = `${s.mode},${s.h},${s.R}`;
  if (kept.key === key) return kept;
  const ps = pieces(s);
  const list = [];
  let d = 0;
  ps.forEach((piece, i) => {
    for (let k = i ? 1 : 0; k <= STEPS; k += 1) {
      const p = piece.p(k / STEPS);
      const last = list.at(-1);
      if (last) d += hypot(p.x - last.x, p.y - last.y);
      const q = piece.d(k / STEPS);
      list.push({ x: p.x, y: p.y, s: d, turn: atan2(q.y, q.x), rate: hypot(q.x, q.y) });
    }
  });
  kept = { key, list, L: d, n: ps.length };
  return kept;
}
/** The height at a distance along the track. */
function spotAt(list, d) {
  let [lo, hi] = [0, list.length - 1];
  while (hi - lo > 1) { const k = (lo + hi) >> 1; if (list[k].s <= d) lo = k; else hi = k; }
  const f = (d - list[lo].s) / (list[hi].s - list[lo].s || 1);
  return list[lo].y + min(1, max(0, f)) * (list[hi].y - list[lo].y);
}
/** The place `at` pieces along, and the kinetic energy there. */
function spot(s, at) {
  const { list } = table(s);
  const w = min(list.length - 1, max(0, at * STEPS));
  const i = min(list.length - 2, Math.floor(w));
  const [a, b] = [list[i], list[i + 1]];
  const mix = (k) => a[k] + (w - i) * (b[k] - a[k]);
  const turn = a.turn + (w - i) * atan2(Math.sin(b.turn - a.turn), cos(b.turn - a.turn));
  const y = mix('y');
  const K = kineticEnergy(s.m, s.v0) + s.m * G * (s.h - y) - s.f * mix('s');
  return { x: mix('x'), y, s: mix('s'), turn, rate: mix('rate'), K };
}
/** The push of the track while the cart is in the loop. It falls to zero where the cart leaves. */
const loopPush = (s, q) => (2 * q.K) / s.R + s.m * G * cos(q.turn);
/** How far the cart gets: to the end, to where its energy runs out, or to where it leaves the loop. */
function reach(s) {
  const { list, n } = table(s);
  const end = { at: n, why: '' };
  if (stuck(s)) return { at: 0, why: 'stuck' };
  for (let i = 1; i < list.length; i += 1) {
    const q = spot(s, i / STEPS);
    if (s.mode === 'loop' && i > 2 * STEPS && i <= 2.5 * STEPS && loopPush(s, q) < 0) return { at: i / STEPS, why: 'off' };
    if (q.K < -1e-6) return { at: (i - 1) / STEPS, why: 'stalls' };
  }
  return end;
}

const mark = markClock({ key: 'at', end: (s) => table(s).n });
const time = {
  ...mark,
  pace(s) { mark.pace(s); s.run.speed = 0.8; s.run.fly = null; },
  begin(s) { mark.begin(s); s.run.fly = null; },
  replay(s) { s.run.goal = null; if (s.run.fly != null || s.at >= reach(s).at - 1e-6) { s.at = 0; s.run.fly = null; } },
  tick(dt, s) {
    const { run } = s;
    if (!run.playing) return false;
    const far = reach(s);
    if (run.fly != null) {
      run.fly += dt * run.rate * run.speed;
      if (flight(s, run.fly).y <= 0) run.playing = false;
      return true;
    }
    const stop = min(run.goal ?? far.at, far.at);
    for (let i = 0; i < 6; i += 1) {
      const q = spot(s, s.at);
      // A cart at rest on a level crest is nudged off it.
      const v = max(s.at < 0.2 ? 0.5 : 0.05, sqrt(max(0, (2 * q.K) / s.m)));
      s.at += (v / q.rate) * ((dt * run.rate * run.speed) / 6);
    }
    if (s.at >= stop) {
      s.at = stop;
      if (far.why === 'off' && far.at <= stop + 1e-9) run.fly = 0;
      else Object.assign(run, { playing: false, goal: null });
    }
    return true;
  },
};
/** A cart that has left the loop is a projectile. */
function flight(s, t) {
  const q = spot(s, reach(s).at);
  const v = sqrt(max(0, (2 * q.K) / s.m));
  return { x: q.x + v * cos(q.turn) * t, y: q.y + v * Math.sin(q.turn) * t - 0.5 * G * t * t, turn: q.turn - 1.6 * t };
}

const LEFT = -3.65;
const GROUND = -0.5;
const N = 160;

function build(ctx) {
  const stage = createStage(ctx);
  const knob = (color) => { const o = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), new THREE.MeshBasicMaterial({ color }))); return Object.assign(o, { hold: grip(o, 0.42) }); };
  const cart = createBody(stage, 'cartSide', 0x4f86a8);
  const area = (color) => ({ past: createArea(stage, { n: N, color, opacity: 0.6 }), ahead: createArea(stage, { n: N, color, opacity: 0.13 }) });
  return {
    stage, cart, scrub: grip(cart.o, 0.5), top: knob(M.white), round: knob(M.white), level: knob(M.teal), points: [],
    rail: createLines(stage, { width: 4, opacity: 0.9, most: 520 }), ties: createLines(stage, { width: 1.6, opacity: 0.32, most: 90 }),
    ground: createLines(stage, { width: 1.8, opacity: 0.5, most: 2 }), zero: createLines(stage, { color: M.teal, width: 1.8, opacity: 0.85, most: 40 }),
    win: createWindow(stage, { x: { name: 'distance along the track', unit: 'm', at: [-3.2, 3.45], n: 6 }, y: { name: 'energy', unit: 'kJ', times: 1e-3, at: [-3.3, -1.55], n: 3 } }),
    U: area(M.blue), K: area(M.white), Eth: area(M.red),
    total: createLines(stage, { color: M.yellow, width: 2.6, opacity: 0.95, answer: true, most: 2 }), now: createLines(stage, { width: 1.8, opacity: 0.9, answer: true, most: 2 }),
    N: stage.force(M.green, CSS.green, 7), W: stage.force(M.blue, CSS.blue, 7), v: stage.force(M.white, WHITE, 8),
    tags: {
      h: stage.tag('', { rank: 7, given: true }), zero: stage.tag('U = 0', { cls: 'part', color: CSS.teal, rank: 5 }),
      U: stage.tag('', { cls: 'part', color: CSS.blue, rank: 7, answer: true }), K: stage.tag('', { cls: 'part', color: WHITE, rank: 8, answer: true }), Eth: stage.tag('', { cls: 'part', color: CSS.red, rank: 6, answer: true }),
      total: stage.tag('', { cls: 'part', color: CSS.yellow, rank: 5, answer: true }), R: stage.tag('', { cls: 'part', rank: 4, given: true }),
      said: stage.tag('', { cls: 'live', color: PURPLE, rank: 9, answer: true }), hint: stage.tag('Drag the start higher or lower', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'track', exam: 'u4', title: 'Energy track', scenarios,
  hint: 'Below the track is the cart’s energy at each point of it. Blue is potential, white is kinetic, red is thermal.',
  scene: {
    views: { side: { label: 'Track', flat: true, dir: [0, 0, 1], at: [-0.05, 0.05, 0], w: 4.0, h: 4.35 } },
    hand: {
      parts: (h) => [{ grip: h.top.hold, axis: 'y', key: 'h' }, { grip: h.round.hold, axis: 'y', key: 'R' }, { grip: h.level.hold, axis: 'y', key: 'zero' }, { grip: h.scrub, key: 'at', track: (q) => ({ points: q.points, i: q.i }) }],
      down(s, h, { key }) { take(s, h); s.run.fly = null; if (key !== 'zero' && key !== 'at') s.at = 0; },
      move(s, h, u, { key }) {
        if (key === 'at') { s.at = min(reach(s).at, u / 40); return; }
        const y = (u - GROUND) / h.q;
        if (key === 'h') s.h = min(7.5, max(1, round(y * 10) / 10));
        if (key === 'R') s.R = min(2.5, max(1, round((y / 2) * 20) / 20));
        if (key === 'zero') s.zero = min(6, max(-1, round(y * 10) / 10));
      },
      up(s, h, { key }) { h.held = false; if (key === 'h' || key === 'R') { s.at = 0; s.run.goal = null; s.run.playing = true; } },
    },
  },
  sliders: [
    ['at', 'Where the cart is, along the track (%)', [0, 100, 0.5]],
    ['h', 'Start height (m)', [1, 7.5, 0.1]],
    ['v0', 'Starting speed (m/s)', [0, 10, 0.1]],
    ['f', 'Rolling resistance (N)', [0, 1000, 10], CSS.red],
    ['zero', 'Height where U = 0 (m)', [-2, 6, 0.1], CSS.teal],
    ['R', 'Radius of the loop (m)', [1, 2.5, 0.05]],
    ['m', 'Mass of the cart and riders (kg)', [100, 1000, 10]],
  ],
  hidden: (s, key) => key === 'R' && s.mode !== 'loop',
  get: (s, key) => (key === 'at' ? round((1000 * s.at) / table(s).n) / 10 : s[key]),
  set(s, key, x) {
    s.run.fly = null;
    if (key === 'at') { s.at = (x / 100) * table(s).n; s.run.playing = false; } else s[key] = x;
  },
  ...time,
  predictions: [
    {
      id: 'track-zero',
      scenario: 'hills',
      ask: String.raw`Move the zero of potential energy up $3\ \mathrm{m}$, from the ground to the top of the second hill. What happens to the cart's potential energy and to its speed there?`,
      apply(s) { s.zero = 3; },
      watch: [
        { id: 'U', label: 'the potential energy', get: (c) => c.U, signed: true },
        { id: 'v', label: 'the speed', get: (c) => c.v },
      ],
      mode: 'dir',
      expect: { U: 'smaller', v: 'same' },
      why: String.raw`Every potential energy drops by $mg \times 3\ \mathrm{m}$, the start's included. Only differences in $U$ enter $K = K_0 + U_0 - U$, so the speed does not change.`,
    },
    {
      id: 'track-friction',
      scenario: 'hills',
      ask: String.raw`Add $200\ \mathrm{N}$ of rolling resistance. At the top of the second hill, what happens to the thermal energy and to the speed?`,
      apply(s) { s.f = 200; },
      watch: [
        { id: 'Eth', label: 'the thermal energy', get: (c) => c.Eth },
        { id: 'v', label: 'the speed', get: (c) => c.v },
      ],
      mode: 'dir',
      expect: { Eth: 'bigger', v: 'smaller' },
      why: String.raw`The resistance does work $-fs$ over the distance $s$ along the track. That energy leaves the kinetic and potential bars and becomes thermal energy, $fs$. The total stays the same; less of it is kinetic.`,
    },
    {
      id: 'track-loop',
      scenario: 'loop',
      ask: String.raw`Release the cart from $4\ \mathrm{m}$ instead of $6$: twice the loop's radius, exactly the loop's height. Does it get round the loop on the track?`,
      apply(s) { s.h = 4; },
      watch: [{ id: 'round', label: 'it stays on the track at the top', get: (c) => c.round, mode: 'bool' }],
      expect: { round: false },
      why: String.raw`At the top the track can only push down, so gravity alone must be enough to turn the cart: $v^2 \ge gR$. Energy then needs $mgh \ge mg(2R) + \tfrac12 mgR$, so $h \ge 2.5R = 5\ \mathrm{m}$. From the loop's own height the cart has no speed left at the top, and it leaves the track well before.`,
    },
  ],
  recompute(state, computed) {
    const e = energies(state);
    computed.U = e.U;
    computed.K = Math.max(0, e.K);
    computed.Eth = e.Eth;
    computed.E0 = e.E0;
    computed.s = e.dist;
    computed.y = e.here.y;
    computed.stalls = e.K < -1e-9 || (stuck(state) && state.at > 0);
    const top = loopTop(state);
    computed.Ntop = top ? top.N : null;
    computed.round = top ? top.N >= 0 && !stuck(state) : null;
    const v = computed.stalls ? null : Math.sqrt((2 * computed.K) / state.m);
    computed.fallen = fallen(state, e.i, e.u, v, computed.round);
    computed.v = computed.fallen ? null : v;
  },
  second(state) {
    // Newton's second law along the track, stepped in time, piece by piece.
    const { ps, i, u } = locate(state);
    // With no friction, a cart at rest on a flat crest needs a nudge to start; a micrometre per second
    // changes no digit shown. With friction it stays put, and ride() reports that.
    const start = state.v0 > 0 || state.f > 0 ? state.v0 : 1e-6;
    let v = start;
    for (let k = 0; k <= i && v !== null; k += 1) v = ride(ps[k], state, v, k === i ? u : 1);
    const out = {};
    let round = null;
    if (state.mode === 'loop') {
      let vt = start;
      for (let k = 0; k < 3 && vt !== null; k += 1) vt = ride(ps[k], state, vt, k === 2 ? 0.5 : 1);
      // A cart too slow to reach the top has fallen off on the way up.
      round = vt !== null && (state.m * vt * vt) / state.R - state.m * G >= 0;
      out.round = round;
      if (vt !== null) out.Ntop = (state.m * vt * vt) / state.R - state.m * G;
    }
    out.v = fallen(state, i, u, v, round) ? null : v;
    return out;
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    const { list, L, n } = table(s);
    const far = reach(s);
    const at = ctx.blind ? 0 : min(s.at, far.at);
    const flying = !ctx.blind && s.run.fly != null;
    const here = spot(s, at);
    if (!h.held) h.q = min(7.2 / 10.6, 4.0 / max(s.h, s.mode === 'loop' ? 2 * s.R : 0, 3));
    const q = h.q;
    const P = (x, y, z = 0) => [LEFT + 0.05 + x * (7.2 / 10.6), GROUND + y * q, z];
    // One scale across and up, so the loop stays round. A lower scale leaves the track short of the right edge.
    const put = (x, y, z = 0) => [LEFT + 0.05 + x * q, GROUND + y * q, z];
    h.rail.draw(list.map((p) => put(p.x, p.y)));
    h.ties.draw(...list.filter((p, i) => i % 12 === 6 && abs(p.turn) < 1.3 && !(s.mode === 'loop' && i > 2 * STEPS && i < 3 * STEPS) && p.y > 0.15).map((p) => [put(p.x, p.y, -0.1), put(p.x, 0, -0.1)]));
    h.ground.draw([P(-0.05, 0), P(10.65, 0)]);
    h.top.position.set(...put(0, s.h, 0.1));
    h.top.visible = h.top.hold.visible = !ctx.blind;
    stage.say(tags.h, `${fmt(s.h, 3)} m`);
    tags.h.position.set(LEFT + 0.45, GROUND + s.h * q + 0.42, 0);
    const looped = s.mode === 'loop';
    h.round.visible = h.round.hold.visible = looped && !ctx.blind;
    h.round.position.set(...put(7.5, 2 * s.R, 0.1));
    stage.say(tags.R, `R = ${fmt(s.R, 3)} m`);
    tags.R.position.set(...put(7.5, s.R));
    stage.show(tags.R, looped);
    const x1 = P(10.65, 0)[0];
    h.zero.draw(...(abs(s.zero) > 1e-9 ? Array.from({ length: 26 }, (_, i) => [[LEFT + (i * (x1 - LEFT)) / 26, GROUND + s.zero * q, -0.05], [LEFT + ((i + 0.55) * (x1 - LEFT)) / 26, GROUND + s.zero * q, -0.05]]) : []));
    h.level.position.set(x1, GROUND + s.zero * q, 0.05);
    h.level.visible = h.level.hold.visible = !ctx.blind;
    tags.zero.position.set(x1 - 0.55, GROUND + s.zero * q + 0.25, 0);

    // The cart, and once it has left the loop, its fall.
    const body = flying ? flight(s, s.run.fly) : here;
    const [cx, cy] = put(body.x, max(0, body.y), 0.1);
    h.cart.place(cx, cy, body.turn, 0.74, 0.1);
    h.cart.roll(here.s / 0.15);
    h.points = list.filter((_, i) => i % 3 === 0).map((p) => put(p.x, p.y, 0.1));
    h.i = at * 40;
    const v = sqrt(max(0, (2 * here.K) / s.m));
    const up = v3(-Math.sin(here.turn), cos(here.turn), 0);
    const seat = v3(cx, cy, 0.3).addScaledVector(up, 0.2);
    const inLoop = looped && at > 2 && at < 3;
    const F = 0.62 / (s.m * G);
    if (inLoop && !flying) {
      const N_ = max(0, loopPush(s, here));
      h.W.set(seat, v3(0, -1, 0), s.m * G * F, 'mg', v3(-0.26, -0.1, 0));
      h.N.set(seat, up, min(1.7, N_ * F), `N ${fmt(N_, 3)} N`, v3(0.62, 0, 0).addScaledVector(up, abs(up.x) > 0.7 ? 0.15 : 0).setX(abs(up.x) > 0.7 ? 0 : 0.62).add(v3(0, abs(up.x) > 0.7 ? 0.28 : 0, 0)));
    } else { h.N.hide(); h.W.hide(); }
    if (v > 0.05 && !flying) h.v.set(v3(cx, cy, 0.3).addScaledVector(up, 0.46), v3(cos(here.turn), Math.sin(here.turn), 0), 0.25 + 0.09 * v, `${fmt(v, 3)} m/s`, inLoop ? v3(0, 0, 0).addScaledVector(up, 0.27) : v3(0.2, 0.26, 0)); else h.v.hide();

    // The energies along the track. Moving the zero shifts the whole stack, and leaves the white part as it was.
    const U = (y) => s.m * G * (y - s.zero);
    const E0 = c.E0;
    const lows = [0, U(0), U(max(s.h, looped ? 2 * s.R : 0))];
    const top = max(E0, 0.02 * abs(lows[1]), ...(E0 > 0 ? [] : lows));
    const low = min(...lows);
    const room = 0.06 * (top - low);
    if (!h.held || h.key !== `${s.scenarioId}`) { win.fit({ x: [0, L], y: [low - (low < 0 ? room : 0), top + room] }); h.key = s.scenarioId; }
    win.face(ctx);
    const upto = spot(s, far.at).s;
    const layers = (e) => {
      const y = spotAt(list, e);
      const Eth = s.f * e;
      return [U(y), E0 - Eth, E0];
    };
    const fill = (piece, from, to, pick) => piece.draw((e) => { const d = from + e * (to - from); const [a, b] = pick(layers(d)); return [win.X(d), win.Y(a), win.Y(b), 0.01]; });
    for (const [k, pick] of [['U', ([u]) => [0, u]], ['K', ([u, r]) => [min(u, r), r]], ['Eth', ([, r, e]) => [r, e]]]) {
      fill(h[k].past, 0, here.s, pick);
      fill(h[k].ahead, here.s, max(here.s, upto), pick);
    }
    h.total.draw([[win.X(0), win.Y(E0), 0.03], [win.X(L), win.Y(E0), 0.03]]);
    h.now.draw([[win.X(here.s), win.Y(min(0, U(here.y))), 0.04], [win.X(here.s), win.Y(E0), 0.04]]);
    const right = here.s < 0.76 * L ? 1 : -1;
    const kJ = (x) => `${fmt(x / 1000, 3)} kJ`;
    const K = max(0, here.K);
    for (const [k, a, b, text] of [['U', 0, U(here.y), `U ${kJ(U(here.y))}`], ['K', U(here.y), U(here.y) + K, `K ${kJ(K)}`], ['Eth', E0 - s.f * here.s, E0, `thermal ${kJ(s.f * here.s)}`]]) {
      stage.say(tags[k], text);
      tags[k].center.set(right > 0 ? 0 : 1, 0.5);
      tags[k].element.style.color = right > 0 ? { U: CSS.blue, Eth: CSS.red }[k] || '' : '';
      tags[k].position.set(win.X(here.s) + 0.12 * right, max(win.at.y[0] + 0.16, win.Y((a + b) / 2)), 0.05);
      stage.show(tags[k], k !== 'Eth' || s.f > 0);
    }
    stage.say(tags.total, `total ${kJ(E0)}`);
    tags.total.position.set(win.X(L) - 0.5, win.Y(E0) + 0.2, 0);
    const over = !ctx.blind && at >= far.at - 1e-6 && far.why;
    stage.say(tags.said, { off: 'Too slow: it leaves the track', stalls: 'It has no energy left to climb', stuck: 'Friction holds it: it never starts' }[far.why] || '');
    tags.said.position.set(0.9, 3.95, 0);
    stage.show(tags.said, !!over);
    tags.hint.position.set(LEFT + 1.75, GROUND + s.h * q + 0.42, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law: () => [
    String.raw`K_0 + U_0 = K + U + E_{\text{th}},\qquad U = mgy,\quad E_{\text{th}} = fs`,
    String.raw`\text{top of a loop: } v^2 \ge gR \iff h \ge 2.5R`,
  ],
  readoutCells(state, computed) {
    const cells = [
      ['Speed here', computed.v === null ? (computed.stalls ? 'it never gets here' : 'it has left the track') : `${fmt(computed.v)} m/s`, computed.v === null ? 'warn' : ''],
      ['Kinetic energy', `${fmt(computed.K)} J`],
      ['Potential energy', `${fmt(computed.U)} J`],
      ['Thermal energy', `${fmt(computed.Eth)} J, over ${fmt(computed.s, 3)} m of track`],
      ['Total at the start', `${fmt(computed.E0)} J`],
      ['Height here', `${fmt(computed.y, 3)} m`],
    ];
    if (state.mode === 'loop') cells.push(['Normal force at the top of the loop', `${fmt(computed.Ntop)} N${computed.round ? '' : ': it leaves the track'}`, computed.round ? '' : 'warn']);
    return cells;
  },
  coach(state, computed) {
    const body = [
      String.raw`The total at the start is $K_0 + U_0 = ${fmt(computed.E0, 4)}$ J. At every point it is shared out as $K + U + E_{\text{th}}$. Gravity is conservative, so going down a hill and back up to the same height returns all of the kinetic energy. Only friction keeps any.`,
      String.raw`Where $U = 0$ is a choice. Moving it shifts every $U$ by the same amount, the start's included, so no speed changes. The teal line marks it when it is not the ground.`,
    ];
    if (state.mode === 'loop') {
      body.push(String.raw`At the top of the loop the track pushes down with $N = mv^2/R - mg = ${fmt(computed.Ntop, 4)}$ N. A negative value means the track would have to pull: the cart has already left it. With no friction the cart needs $h \ge 2.5R = ${fmt(2.5 * state.R, 3)}$ m.`);
    }
    body.push(String.raw`<b>What the model leaves out.</b> The resistance is one steady force; real rolling resistance grows with the normal force, which is large at the bottom of a loop. The wheels' turning energy is ignored, and the cart is a point.`);
    return { title: 'The bars trade, and the total holds', body };
  },
});

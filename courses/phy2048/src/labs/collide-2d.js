/**
 * Shows that momentum is conserved by components, and that equal masses with one at rest leave at a
 * right angle when the collision is elastic. A wreck is the other model: the two vehicles leave as one.
 *
 * The disc case projects the velocities onto the contact normal and runs a one-dimensional collision
 * there. The check writes those components out by hand and checks the lost energy against
 * ½μ(1 − e²)v_rel,n². The wreck adds the momenta as vectors. The check recomputes the shared
 * kinetic energy as p²/2M.
 */
import { kineticEnergy } from '@flux/subjects/mechanics/energy.js';
import { collide1D, discCollision, impactLoss } from '@flux/subjects/mechanics/momentum.js';
import { arc, createLines } from '@flux/shells/scene/bodies.js';
import { clock } from '@flux/shells/scene/clock.js';
import { WHITE, createAim, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createBody, paint, v3 } from '../scene/bodies.js';
import { createBars } from '../scene/charts.js';
import { defineScene, shortUnit } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, asin, atan2, cos, hypot, max, min, round, sin, sqrt } = Math;
const DEG = Math.PI / 180;
/** A sum that should cancel leaves roundoff, and that is zero beside the momentum that went in. */
const left = (p, s) => fmt(Math.abs(p) < 1e-9 * (Math.abs(s.m1 * s.u1) + Math.abs(s.m2 * s.u2)) ? 0 : p);
const MODES = [['disc', 'Smooth discs'], ['wreck', 'Wreck: they move as one']];

const scenarios = [
  { id: 'equal', short: 'Equal discs', name: 'Equal discs, one at rest, elastic', mode: 'disc', m1: 0.5, m2: 0.5, u1: 2, u2: 0, theta: 40, e: 1 },
  { id: 'heavy', short: 'Heavy target', name: 'A light disc into a heavy one', mode: 'disc', m1: 0.2, m2: 0.8, u1: 3, u2: 0, theta: 30, e: 1 },
  { id: 'traffic', short: 'Wreck', name: 'A wreck at a crossing: 1200 kg at 16.67 m/s and 3000 kg at 11.1 m/s, at 90°', mode: 'wreck', m1: 1200, m2: 3000, u1: 16.67, u2: 11.1, theta: 90, e: 0 },
];

/** Closed form. Disc 1 moves along +x. Disc 2 moves along +x too. The contact normal is at θ. */
function discClosed(state) {
  const hit = discCollision({
    m1: state.m1, m2: state.m2, u1x: state.u1, u1y: 0, u2x: state.u2, u2y: 0, thetaDeg: state.theta, e: state.e,
  });
  const K0 = kineticEnergy(state.m1, state.u1) + kineticEnergy(state.m2, state.u2);
  const K = kineticEnergy(state.m1, Math.hypot(hit.v1x, hit.v1y)) + kineticEnergy(state.m2, Math.hypot(hit.v2x, hit.v2y));
  const px = state.m1 * hit.v1x + state.m2 * hit.v2x - (state.m1 * state.u1 + state.m2 * state.u2);
  const py = state.m1 * hit.v1y + state.m2 * hit.v2y;
  return pack(hit.v1x, hit.v1y, hit.v2x, hit.v2y, K0, K, px, py);
}

/** The same collision written as a one-dimensional hit on the normal, by hand. */
function discByHand(state) {
  const th = state.theta * DEG;
  const nx = Math.cos(th);
  const ny = Math.sin(th);
  const tx = -ny;
  const ty = nx;
  const un1 = state.u1 * nx;
  const ut1 = state.u1 * tx;
  const un2 = state.u2 * nx;
  const ut2 = state.u2 * tx;
  const hit = collide1D(state.m1, state.m2, un1, un2, state.e);
  const v1x = hit.v1 * nx + ut1 * tx;
  const v1y = hit.v1 * ny + ut1 * ty;
  const v2x = hit.v2 * nx + ut2 * tx;
  const v2y = hit.v2 * ny + ut2 * ty;
  const K0 = 0.5 * state.m1 * state.u1 * state.u1 + 0.5 * state.m2 * state.u2 * state.u2;
  const K = 0.5 * state.m1 * (v1x * v1x + v1y * v1y) + 0.5 * state.m2 * (v2x * v2x + v2y * v2y);
  const px = state.m1 * v1x + state.m2 * v2x - (state.m1 * state.u1 + state.m2 * state.u2);
  const py = state.m1 * v1y + state.m2 * v2y;
  const out = pack(v1x, v1y, v2x, v2y, K0, K, px, py);
  out.lost = impactLoss(state.m1, state.m2, un1, un2, state.e);
  return out;
}

function wreckClosed(state) {
  const th = state.theta * DEG;
  const px0 = state.m1 * state.u1 + state.m2 * state.u2 * Math.cos(th);
  const py0 = state.m2 * state.u2 * Math.sin(th);
  const total = state.m1 + state.m2;
  const vx = px0 / total;
  const vy = py0 / total;
  const K0 = kineticEnergy(state.m1, state.u1) + kineticEnergy(state.m2, state.u2);
  const K = kineticEnergy(total, Math.hypot(vx, vy));
  const out = pack(vx, vy, vx, vy, K0, K, 0, 0);
  out.angle = Math.atan2(vy, vx) / DEG;
  return out;
}

/** p²/2M is the kinetic energy of one body carrying the whole momentum. */
function wreckEnergy(state) {
  const th = state.theta * DEG;
  const px0 = state.m1 * state.u1 + state.m2 * state.u2 * Math.cos(th);
  const py0 = state.m2 * state.u2 * Math.sin(th);
  const total = state.m1 + state.m2;
  const K0 = 0.5 * state.m1 * state.u1 * state.u1 + 0.5 * state.m2 * state.u2 * state.u2;
  const K = (px0 * px0 + py0 * py0) / (2 * total);
  const vx = px0 / total;
  const vy = py0 / total;
  const out = pack(vx, vy, vx, vy, K0, K, 0, 0);
  out.angle = Math.atan2(vy, vx) / DEG;
  out.lost = K0 - K;
  return out;
}

function between(v1x, v1y, v2x, v2y) {
  const a = Math.atan2(v1y, v1x);
  const b = Math.atan2(v2y, v2x);
  let deg = Math.abs(a - b) / DEG;
  if (deg > 180) deg = 360 - deg;
  return deg;
}

function pack(v1x, v1y, v2x, v2y, K0, K, px, py) {
  return {
    v1x, v1y, v2x, v2y,
    speed1: Math.hypot(v1x, v1y),
    speed2: Math.hypot(v2x, v2y),
    speed: Math.hypot(v1x, v1y),
    angle: between(v1x, v1y, v2x, v2y),
    K0, K, lost: K0 - K, px, py,
    p0: 0, p: 0,
  };
}

/** The run has a unit of time before the hit and another after it. */
const time = clock({ end: () => 2, watch: 5 });
/** The table seen from above, in scene places, and the spot of the hit. */
const TABLE = { x: [-3.95, 3.95], y: [0.5, 3.95] };
const HIT = [0.2, 1.75];
const FLOOR = -3.2;

/** Where a wreck happens, so that both roads and the way out all fit. */
function spot(s, c, th) {
  const ends = [[-s.u1, 0], [-s.u2 * cos(th), -s.u2 * sin(th)], [c.v1x, c.v1y]];
  const [xs, ys] = [0, 1].map((i) => ends.map((q) => q[i]));
  const middle = (list) => (max(...list) + min(...list)) / 2;
  const k = min(6.4 / max(1e-9, max(...xs) - min(...xs)), 2.3 / max(1e-9, max(...ys) - min(...ys)));
  return [-k * middle(xs), 2.35 - k * middle(ys)];
}
/** Where the two bodies touch, how big they are, and the scale that keeps the whole run on the table. */
function layout(s, c) {
  const th = s.theta * DEG;
  const wreck = s.mode === 'wreck';
  const [a, b] = [sqrt(s.m1), sqrt(s.m2)];
  const share = min(0.68, max(0.32, a / (a + b)));
  const r = [0.86 * share, 0.86 * (1 - share)];
  const hit = wreck ? spot(s, c, th) : HIT;
  const at = wreck ? [[hit[0] - 0.45, hit[1] + 0.1], [hit[0] - 0.55 * cos(th) + 0.1, hit[1] - 0.55 * sin(th)]] : [[HIT[0] - 0.86 * cos(th), HIT[1]], [HIT[0], HIT[1] + 0.86 * sin(th)]];
  const u = [[s.u1, 0], wreck ? [s.u2 * cos(th), s.u2 * sin(th)] : [s.u2, 0]];
  const v = [[c.v1x, c.v1y], [c.v2x, c.v2y]];
  let k = Infinity;
  const room = (q, w, [lo, hi]) => { if (abs(w) > 1e-12) k = min(k, (w > 0 ? hi - q : q - lo) / abs(w)); };
  at.forEach(([x, y], i) => {
    const pad = wreck ? 0.4 : r[i];
    const inX = [TABLE.x[0] + pad, TABLE.x[1] - pad];
    const inY = [TABLE.y[0] + pad * 0.6, TABLE.y[1] - pad * 0.6];
    room(x, v[i][0], inX); room(y, v[i][1], inY);
    room(x, -u[i][0], inX); room(y, -u[i][1], inY);
  });
  return { wreck, th, r, at, hit, u, v, k: Number.isFinite(k) ? k : 1, meet: wreck || (s.u1 - s.u2) * cos(th) > 0 };
}

function build(ctx) {
  const stage = createStage(ctx);
  const disc = (color) => {
    const o = stage.add(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.16, 56), paint(color)));
    o.rotation.x = PI / 2;
    return o;
  };
  const [one, two] = [[M.blue, CSS.blue], [M.gold, CSS.gold]];
  const discs = [disc(0x3f8fb5), disc(0xb98436)];
  const spot2 = stage.add(new THREE.Group());
  return {
    stage, discs, spot2, move: grip(spot2, 0.42), ghosts: createLines(stage, { width: 1.8, opacity: 0.45, most: 100 }), cars: [createBody(stage, 'carTop', 0x3f8fb5), createBody(stage, 'truckTop', 0xb98436)],
    lanes: createLines(stage, { width: 1.4, opacity: 0.35, most: 60 }), trails: [M.blue, M.gold].map((color) => createLines(stage, { color, width: 2.4, opacity: 0.8, answer: true, most: 1 })),
    aims: [createAim(stage, { color: M.white, css: WHITE, rank: 9 }), createAim(stage, { color: M.white, css: WHITE, rank: 8 })],
    out: [stage.force(M.white, WHITE, 9), stage.force(M.white, WHITE, 8)],
    square: createLines(stage, { width: 1.8, opacity: 0.8, answer: true, most: 24 }),
    p: [stage.force(...one, 8), stage.force(...two, 8), stage.force(M.teal, CSS.teal, 9)],
    K: createBars(stage, [['1', ...one], ['2', ...two], ['1', ...one], ['2', ...two], ['lost', M.red, CSS.red]], { w: 0.4 }),
    level: createLines(stage, { width: 1.8, opacity: 0.7, answer: true, most: 1 }),
    tags: {
      n: ['1', '2'].map((t, i) => stage.tag(t, { cls: 'name', color: [CSS.blue, CSS.gold][i], rank: 6 })),
      angle: stage.tag('', { cls: 'live', rank: 9, answer: true }), theta: stage.tag('', { rank: 6, given: true }),
      heads: [['momentum, tip to tail (kg·m/s)', -2.1], ['kinetic energy (J)', 2.6]].map(([t, x]) => stage.tag(t, { cls: 'part', rank: 7, x, y: -0.12 })),
      sides: [['before', 1.7], ['after', 3.2]].map(([t, x]) => stage.tag(t, { cls: 'part', rank: 5, x, y: FLOOR - 0.68 })),
      warn: stage.tag('Disc 1 never reaches disc 2', { cls: 'live', rank: 9, x: 0, y: 3.8 }),
      hint: stage.tag('', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'collide-2d', exam: 'u5', title: 'Collisions in two dimensions', scenarios,
  hint: 'Move the second disc to change how squarely they meet. The momenta always close the same triangle.',
  scene: {
    views: { top: { label: 'From above', flat: true, dir: [0, 0, 1], at: [0, 0, 0], w: 4.1, h: 4.15 } },
    hand: {
      parts: (h) => [{ grip: h.aims[0].grip, axis: 'x', key: 'u1' }, { grip: h.aims[1].grip, axis: 'xy', key: 'u2' }, { grip: h.move, axis: 'y', key: 'theta' }],
      down(s, h) { take(s, h); s.t = 0; },
      move(s, h, at, { key }) {
        if (key === 'theta') s.theta = min(85, max(5, round(asin(min(1, max(0, (at - HIT[1]) / 0.86))) / DEG)));
        else if (key === 'u1') s.u1 = min(40, max(0, round(((at - h.from[0][0]) / h.unit) * 10) / 10));
        else {
          const [x, y] = [at.x - h.from[1][0], at.y - h.from[1][1]];
          s.u2 = min(40, max(0, round(((s.mode === 'wreck' ? hypot(x, y) : x) / h.unit) * 10) / 10));
          if (s.mode === 'wreck' && s.u2 > 0) s.theta = min(170, max(5, round(atan2(y, x) / DEG)));
        }
      },
      up(s, h) { h.held = false; s.t = 0; time.pace(s); s.run.playing = true; },
    },
  },
  choices: [['mode', 'Model', MODES]],
  sliders: [
    ['theta', 'Angle θ (°)', (s) => [5, s.mode === 'wreck' ? 170 : 85, 1]],
    ['e', 'Restitution e', [0, 1, 0.01]],
    ['m1', 'Mass 1 (kg)', (s) => (s.mode === 'wreck' ? [500, 4000, 10] : [0.1, 5, 0.1]), CSS.blue],
    ['m2', 'Mass 2 (kg)', (s) => (s.mode === 'wreck' ? [500, 4000, 10] : [0.1, 5, 0.1]), CSS.gold],
    ['u1', 'Speed 1, along +x (m/s)', (s) => (s.mode === 'wreck' ? [0, 40, 0.1] : [0, 10, 0.1]), CSS.blue],
    ['u2', 'Speed 2 (m/s)', (s) => (s.mode === 'wreck' ? [0, 40, 0.1] : [0, 10, 0.1]), CSS.gold],
  ],
  hidden: (s, key) => key === 'e' && s.mode === 'wreck',
  set(s, key, x) {
    if (key === 'mode' && x !== s.mode) {
      const { mode, m1, m2, u1, u2, theta, e } = scenarios.find((q) => q.mode === x);
      Object.assign(s, { mode, m1, m2, u1, u2, theta, e, t: 0 });
    } else s[key] = x;
  },
  ...time,
  predictions: [
    {
      id: 'angle-fixed',
      scenario: 'equal',
      ask: 'Equal masses, one at rest, elastic. Change the incoming angle. What happens to the angle between the two outgoing velocities?',
      apply(s) { s.theta = 70; },
      watch: [{ id: 'angle', label: 'the angle between the outgoing velocities', get: (c) => c.angle }],
      mode: 'dir',
      expect: { angle: 'same' },
      why: String.raw`It stays a right angle. The masses are equal and the target is at rest, so the two velocity vectors after an elastic collision are perpendicular for any glancing angle.`,
    },
    {
      id: 'restitution-loss',
      scenario: 'equal',
      ask: 'Drop the restitution from 1 to 0. What happens to the kinetic energy lost?',
      apply(s) { s.e = 0; },
      watch: [{ id: 'lost', label: 'the kinetic energy lost', get: (c) => c.lost }],
      mode: 'dir',
      expect: { lost: 'bigger' },
      why: String.raw`At $e = 1$ nothing is lost. At $e = 0$ the normal relative velocity is removed. With no friction the discs still slide past each other along the tangent, so this is not a rigid stick.`,
    },
    {
      id: 'double-speed',
      scenario: 'equal',
      ask: 'Double disc 1’s incoming speed, with disc 2 at rest. What happens to disc 1’s outgoing speed, and to the kinetic energy?',
      apply(s) { s.u1 *= 2; },
      watch: [
        { id: 'speed1', label: 'disc 1’s outgoing speed', get: (c) => c.speed1, mode: 'factor' },
        { id: 'K', label: 'the kinetic energy afterward', get: (c) => c.K, mode: 'factor' },
      ],
      expect: { speed1: 2, K: 4 },
      why: String.raw`Every velocity scales with the one incoming speed, so each outgoing speed doubles. Kinetic energy scales with the square of the speed, so it becomes four times as large.`,
    },
    {
      id: 'wreck-speed',
      scenario: 'traffic',
      ask: 'In the wreck, double both incoming speeds. What happens to the shared speed?',
      apply(s) { s.u1 *= 2; s.u2 *= 2; },
      watch: [
        { id: 'speed', label: 'the shared speed', get: (c) => c.speed, mode: 'factor' },
        { id: 'lost', label: 'the kinetic energy lost', get: (c) => c.lost, mode: 'factor' },
      ],
      expect: { speed: 2, lost: 4 },
      why: String.raw`Both momenta double, and so does the shared velocity. The kinetic energy lost scales with the square of the speeds.`,
    },
  ],
  recompute(state, computed) {
    const r = state.mode === 'wreck' ? wreckClosed(state) : discClosed(state);
    const th = state.theta * DEG;
    const p0x = state.m1 * state.u1 + state.m2 * state.u2 * (state.mode === 'wreck' ? Math.cos(th) : 1);
    const p0y = state.mode === 'wreck' ? state.m2 * state.u2 * Math.sin(th) : 0;
    r.p0 = Math.hypot(p0x, p0y);
    r.p = Math.hypot(p0x + r.px, p0y + r.py);
    Object.assign(computed, r);
  },
  second(state) {
    const r = state.mode === 'wreck' ? wreckEnergy(state) : discByHand(state);
    const th = state.theta * DEG;
    const p0x = state.m1 * state.u1 + state.m2 * state.u2 * (state.mode === 'wreck' ? Math.cos(th) : 1);
    const p0y = state.mode === 'wreck' ? state.m2 * state.u2 * Math.sin(th) : 0;
    r.p0 = Math.hypot(p0x, p0y);
    r.p = Math.hypot(p0x + r.px, p0y + r.py);
    return r;
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags } = h;
    const g = layout(s, c);
    const t = ctx.blind ? 0 : min(2, max(0, s.t));
    const tau = g.meet ? t - 1 : min(0, t - 1);
    const after = g.meet && tau > 0;
    const k = h.held ? min(h.k, g.k) : g.k;
    h.k = k;
    const vel = after ? g.v : g.u;
    const pos = g.at.map(([x, y], i) => [x + k * vel[i][0] * tau, y + k * vel[i][1] * tau]);
    const start = g.at.map(([x, y], i) => [x - k * g.u[i][0], y - k * g.u[i][1]]);
    const top = max(1e-12, ...[...g.u, ...g.v].map((q) => hypot(...q)));
    if (!h.held) h.unit = 1.35 / top;
    h.from ||= [];
    h.spot2.position.set(...start[1], 0.2);
    h.ghosts.draw(...(g.wreck ? [] : start.map(([x, y], i) => arc(x, y, g.r[i], 0, 2 * PI, 48).map(([p1, p2]) => [p1, p2, -0.15]))));
    pos.forEach(([x, y], i) => {
      h.discs[i].visible = !g.wreck;
      h.cars[i].o.visible = g.wreck;
      if (g.wreck) h.cars[i].place(x, y, i ? g.th : 0, i ? 1.25 : 0.95);
      else { h.discs[i].position.set(x, y, 0); h.discs[i].scale.set(g.r[i], 1, g.r[i]); }
      tags.n[i].position.set(x, y, 0.3);
      const speed = hypot(...vel[i]);
      const d = speed > 1e-12 ? v3(vel[i][0] / speed, vel[i][1] / speed, 0) : v3(1, 0, 0);
      const size = g.wreck ? [0.52, 0.66][i] : g.r[i];
      if (after) { h.out[i].set(v3(x, y, 0.35), d, speed < 1e-9 * top ? 0 : speed * h.unit + (g.wreck ? 0 : size * 0.6), `${fmt(speed, 3)} m/s`, v3()); h.out[i].label.position.add(d.clone().multiplyScalar((speed * h.unit + (g.wreck ? 0 : size * 0.6)) * 0.25 + 0.2)).add(v3(d.x * 0.3, 0, 0)); } else h.out[i].hide();
      // The arrow for the start stays where the body set off, clear of the disc, so that both can be held at any time.
      const [sx, sy] = start[i];
      const set = hypot(...g.u[i]);
      const way = set > 1e-12 ? [g.u[i][0] / set, g.u[i][1] / set] : [1, 0];
      if (!h.held) h.from[i] = g.wreck ? (i ? [sx + way[1] * 0.55, sy - way[0] * 0.55] : [sx - 0.4, sy + 0.5]) : [sx, sy + size + 0.22];
      h.aims[i].set(v3(...h.from[i], 0.35), v3(g.u[i][0] * h.unit, g.u[i][1] * h.unit, 0), `${fmt(set, 3)} m/s`, g.wreck && i ? [0.62, 0, 0] : [0.05, 0.27, 0]);
      h.aims[i].hold(!ctx.blind);
      h.trails[i].draw(...(after ? [[[...g.at[i], -0.1], [x, y, -0.1]]] : []));
    });
    if (after && g.wreck) h.out[1].hide();
    h.move.visible = !ctx.blind && !g.wreck;
    const dash = ([x0, y0], [x1, y1]) => Array.from({ length: 24 }, (_, i) => [[x0 + ((x1 - x0) * i) / 24, y0 + ((y1 - y0) * i) / 24, -0.2], [x0 + ((x1 - x0) * (i + 0.5)) / 24, y0 + ((y1 - y0) * (i + 0.5)) / 24, -0.2]]);
    const line = (i) => dash(start[i], [g.at[i][0] + g.u[i][0] * k * 0.6, g.at[i][1] + g.u[i][1] * k * 0.6]);
    h.lanes.draw(...line(0), ...(hypot(...g.u[1]) > 0 ? line(1) : []));
    stage.say(tags.theta, `θ = ${fmt(s.theta, 3)}°`);
    const bend = g.wreck ? [g.hit[0] + 1.25, g.hit[1] + 0.4] : [HIT[0] - 0.95, HIT[1] + 0.4 + 0.5 * sin(g.th)];
    tags.theta.position.set(...bend, 0);
    stage.show(tags.theta, !after);
    // Before a hit of discs the angle is the one the line of centers makes, so that line is drawn at the hit.
    const ang = (q) => atan2(q[1], q[0]);
    const [a1, a2] = [ang(g.v[0]), ang(g.v[1])];
    const corner = g.at[1];
    h.square.draw(...(g.wreck ? (after ? [] : [arc(...g.hit, 0.75, 0, g.th)]) : after ? [] : [[g.at[0], corner], arc(...g.at[0], 0.42, 0, g.th)]));
    stage.say(tags.angle, g.wreck ? `${fmt(c.angle, 3)}° from the first car’s road` : `${fmt(c.angle, 3)}° between the two paths`);
    tags.angle.position.set(-2.0, 3.8, 0);
    stage.show(tags.angle, after && (g.wreck || (abs(a1 - a2) > 0 && min(c.speed1, c.speed2) > 1e-9 * top)));

    // Momentum arrows, tip to tail. The parts before a wreck, or after a glance, close on the same total.
    const parts = (g.wreck ? g.u : g.v).map(([x, y], i) => [x * [s.m1, s.m2][i], y * [s.m1, s.m2][i]]);
    const sum = [s.m1 * g.u[0][0] + s.m2 * g.u[1][0], s.m1 * g.u[0][1] + s.m2 * g.u[1][1]];
    const pts = [[0, 0], parts[0], sum];
    const [xs, ys] = [0, 1].map((i) => pts.map((q) => q[i]));
    const [w, tall] = [max(...xs) - min(...xs), max(...ys) - min(...ys)];
    const q = min(3.9 / max(w, 1e-12), 2.35 / max(tall, 1e-12));
    const P = ([x, y]) => v3(-2.15 + (x - (max(...xs) + min(...xs)) / 2) * q, -1.95 + (y - (max(...ys) + min(...ys)) / 2) * q, 0.05);
    const draw = (arrow, a, b, text, off, on) => {
      const [A, B] = [P(a), P(b)];
      const d = B.clone().sub(A);
      const L = d.length();
      if (!on || L < 1e-6) { arrow.hide(); return; }
      d.normalize();
      arrow.set(A, d, L, text, v3());
      arrow.label.position.copy(A).addScaledVector(d, L * 0.5).add(v3(-d.y * off * 1.7, d.x * off, 0));
    };
    const shown = g.wreck || after;
    const over = parts[0][1] >= 0 ? 1 : -1;
    draw(h.p[0], [0, 0], parts[0], `p₁ ${fmt(hypot(...parts[0]), 3)}`, g.wreck ? -0.24 : 0.26 * over, shown);
    draw(h.p[1], parts[0], sum, `p₂ ${fmt(hypot(...parts[1]), 3)}`, g.wreck ? -0.3 : 0.26 * over, shown);
    draw(h.p[2], [0, 0], sum, `total ${fmt(hypot(...sum), 3)}`, g.wreck ? 0.3 : -0.26 * over, !g.wreck || after);

    const E = (m, q2) => kineticEnergy(m, hypot(...q2));
    const [K1, K2, L1, L2] = [E(s.m1, g.u[0]), E(s.m2, g.u[1]), E(s.m1, g.v[0]), E(s.m2, g.v[1])];
    const kK = 2.4 / max(1e-60, c.K0);
    const J = c.K0 >= 1e4 ? shortUnit(c.K0, 'J') : { unit: 'J', times: 1 };
    stage.say(tags.heads[1], `kinetic energy (${J.unit})`);
    const rows = [[1.4, 0, K1], [1.9, K1, K1 + K2], [2.75, 0, L1], [3.25, L1, L1 + L2], [3.75, L1 + L2, max(L1 + L2, c.K0)]];
    h.K.draw(rows.map(([x, from, to], i) => ({ x, from, to, text: fmt(to - from < 1e-9 * c.K0 ? 0 : (to - from) * J.times, 3), off: i > 1 && !after })), { y: FLOOR, k: kK, x: [1.1, 4.0], under: FLOOR - 0.28, join: true });
    h.level.draw([[1.1, FLOOR + 2.4, 0.04], [4.0, FLOOR + 2.4, 0.04]]);
    stage.show(tags.sides[1], after);
    stage.show(tags.warn, !g.meet && !ctx.blind);
    stage.say(tags.hint, g.wreck ? 'Drag an arrow to change a speed or a road' : 'Drag disc 2 up or down');
    tags.hint.position.set(g.wreck ? -1.9 : 2.3, g.wreck ? 3.45 : 0.75, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law(state) {
    if (state.mode === 'wreck') return [String.raw`\vec p_1 + \vec p_2 = (m_1+m_2)\vec v`, String.raw`K = \dfrac{p^2}{2M}`];
    return [String.raw`v_{2n}-v_{1n} = e\,(u_{1n}-u_{2n})`, String.raw`\vec p_x,\ \vec p_y\ \text{each stay the same}`];
  },
  readoutCells(state, computed) {
    if (state.mode === 'wreck') {
      return [
        ['Shared speed', `${fmt(computed.speed)} m/s`],
        ['Direction from +x', `${fmt(computed.angle, 3)}°`],
        ['Momentum before', `${fmt(computed.p0)} kg·m/s`],
        ['Momentum after', `${fmt(computed.p)} kg·m/s`],
        ['Kinetic energy before', `${fmt(computed.K0)} J`],
        ['Kinetic energy after', `${fmt(computed.K)} J`],
        ['Kinetic energy lost', `${fmt(computed.lost)} J`],
      ];
    }
    return [
      ['Speed of disc 1', `${fmt(computed.speed1)} m/s`],
      ['Speed of disc 2', `${fmt(computed.speed2)} m/s`],
      ['Angle between them', `${fmt(computed.angle, 3)}°`],
      ['Change in p, east', `${left(computed.px, state)} kg·m/s`],
      ['Change in p, north', `${left(computed.py, state)} kg·m/s`],
      ['Kinetic energy before', `${fmt(computed.K0)} J`],
      ['Kinetic energy after', `${fmt(computed.K)} J`],
      ['Kinetic energy lost', `${fmt(computed.lost)} J`],
    ];
  },
  coach(state, computed) {
    if (state.mode === 'wreck') {
      return {
        title: 'One velocity afterward',
        body: [
          String.raw`The two vehicles move off together at $${fmt(computed.speed)}$ m/s, $${fmt(computed.angle, 3)}^\circ$ from the first vehicle’s direction. Kinetic energy drops by $${fmt(computed.lost)}$ J.`,
          'Restitution is not used here. A wreck is the perfectly inelastic case in two dimensions: one shared velocity, along the total momentum.',
        ],
      };
    }
    const right = state.m1 === state.m2 && state.u2 === 0 && state.e === 1;
    return {
      title: 'Only the normal is shared',
      body: [
        state.e === 0
          ? 'No normal rebound. The discs still keep their own tangent velocities, because a smooth contact has no friction. They do not lock into one rigid body.'
          : String.raw`The tangent part of each velocity is unchanged. The normal part is an ordinary one-dimensional collision with restitution $${fmt(state.e, 2)}$.`,
        right
          ? 'Equal mass, target at rest, elastic: the outgoing velocities stay perpendicular however you set the incoming angle.'
          : String.raw`The kinetic energy lost is $${fmt(computed.lost)}$ J. Momentum along each axis is unchanged.`,
      ],
    };
  },
});

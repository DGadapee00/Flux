/**
 * Application lab: a bathroom scale on the floor of an elevator.
 *
 * Shows that a scale reads the normal force it pushes with, m(g + a), and not the weight; that it
 * reads the weight at any steady speed, up or down; and that it reads more whenever the acceleration
 * points up, which includes an elevator slowing on its way down.
 *
 * Numbers: OpenStax University Physics Vol. 1 §6.1, "What Does the Bathroom Scale Read in an
 * Elevator?": a 75.0 kg man, an elevator accelerating up at 1.20 m/s². The book prints 825 N, and
 * 735 N at constant speed (g = 9.80). The closed form is `apparentWeight`, Newton's second law in the
 * ground's frame. The check works in the elevator's frame: there the man is at rest, so the scale's
 * push, his weight and a pseudo-force −ma add to zero.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { apparentWeight } from '@flux/subjects/mechanics/dynamics.js';
import { createLines, put } from '@flux/shells/scene/bodies.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { PURPLE, createLink, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createPerson, paint, v3 } from '../scene/bodies.js';
import { defineScene, markClock } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, max, min, round } = Math;
/** The trip: 1 s at rest, speed up for ta, cruise for tc, slow for ta, 1 s at rest. */
const REST = 1;
const N = 240;

const scenarios = [
  { id: 'start', short: 'Setting off', name: 'Going up, speeding up at 1.20 m/s²', m: 75, A: 1.2, dir: 'up', ta: 2, tc: 4, t: 2 },
  { id: 'cruise', short: 'Steady', name: 'Going up at a steady speed', m: 75, A: 1.2, dir: 'up', ta: 2, tc: 4, t: 5 },
  { id: 'arrive', short: 'Arriving', name: 'Going down, slowing to stop', m: 75, A: 1.2, dir: 'down', ta: 2, tc: 4, t: 8 },
];

/** The elevator's upward acceleration at time t of the trip. */
function accel(s, t) {
  const sign = s.dir === 'up' ? 1 : -1;
  const t1 = REST + s.ta;
  const t2 = t1 + s.tc;
  const t3 = t2 + s.ta;
  if (t < REST || t >= t3) return 0;
  if (t < t1) return sign * s.A;
  if (t < t2) return 0;
  return -sign * s.A;
}

/** Velocity and position at t, by the areas of the piecewise-constant a(t). */
function motion(s, t) {
  const edges = [0, REST, REST + s.ta, REST + s.ta + s.tc, REST + 2 * s.ta + s.tc, Infinity];
  let v = 0;
  let y = 0;
  for (let i = 0; i < edges.length - 1 && t > edges[i]; i += 1) {
    const dt = Math.min(t, edges[i + 1]) - edges[i];
    const a = accel(s, edges[i] + 1e-9);
    y += v * dt + 0.5 * a * dt * dt;
    v += a * dt;
  }
  return { v, y };
}

const span = (s) => 2 * REST + 2 * s.ta + s.tc;

const SHAFT = { x: -2.4, y: [-3.3, 3.4], w: 2.15, h: 2.6 };
const time = markClock({ key: 't', end: span, watch: 8 });
const settle = (s) => Object.assign(s.run, { playing: false, goal: null, mark: null, touched: true });

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, { x: { name: 'time', unit: 's', at: [0.6, 3.85], n: 5 }, y: { name: 'scale', unit: 'N', at: [-2.1, 2.3], n: 5, color: CSS.green } });
  const f = (color, css, rank) => stage.force(color, css, rank);
  const plate = stage.add(new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.1, 0.5), paint(0xb9b2a9)));
  const wall = stage.add(new THREE.Mesh(new THREE.PlaneGeometry(SHAFT.w, SHAFT.h), paint(0x26313a, { roughness: 1 })));
  const trace = createTrace(stage, N, M.green);
  const top = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), new THREE.MeshBasicMaterial({ color: M.purple })), true);
  return {
    stage, win, plate, wall, trace, scrub: grip(trace.dot, 0.4), top, lift: grip(top, 0.4),
    person: createPerson(stage), cab: createLines(stage, { width: 3, opacity: 0.85 }), shaft: createLines(stage, { width: 1.8, opacity: 0.4 }), cable: createLink(stage, { width: 2, opacity: 0.6, answer: false }),
    level: createLink(stage, { color: M.blue, width: 2.4, opacity: 0.9 }),
    W: f(M.blue, CSS.blue, 8), N: f(M.green, CSS.green, 9), a: f(M.purple, PURPLE, 6),
    tags: {
      dial: stage.tag('', { cls: 'live', color: CSS.green, rank: 9, answer: true }),
      level: stage.tag('', { cls: 'part', color: CSS.blue, rank: 7, answer: true }),
      phase: stage.tag('', { cls: 'part', rank: 6, answer: true }),
      hint: stage.tag('Drag the purple dot', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'elevator-scale', exam: 'u3', title: 'Elevator scale', app: true, scenarios,
  hint: 'Ride the trip. The scale reads the push it gives, not the weight.',
  scene: {
    views: { shaft: { label: 'Shaft', flat: true, dir: [0, 0, 1], at: [0.15, 0, 0], w: 4, h: 4 } },
    hand: {
      parts: (h) => [{ grip: h.scrub, axis: 'x', key: 't' }, { grip: h.lift, axis: 'y', key: 'A' }],
      down(s, h) { take(s, h); settle(s); },
      move(s, h, at, { key }) {
        if (key === 't') s.t = min(span(s), max(0, round(h.win.inv('x', at) * 20) / 20));
        else {
          const a = h.win.inv('y', at) / s.m - G;
          s.A = min(9.8, max(0, round((s.dir === 'up' ? a : -a) * 20) / 20));
        }
      },
      up(s, h) { h.held = false; },
    },
  },
  sliders: [
    ['t', 'Moment in the trip (s)', (s) => [0, span(s), 0.05]],
    ['A', 'Acceleration while starting and stopping (m/s²)', [0, 9.8, 0.05], PURPLE],
    ['m', 'Mass of the rider (kg)', [10, 150, 0.5], CSS.blue],
  ],
  set(s, key, x) { if (key === 't') settle(s); s[key] = x; },
  note: 'The blue level is the weight. Drag the purple dot to change how hard the elevator starts and stops.',
  ...time,
  predictions: [
    {
      id: 'scale-cruise',
      scenario: 'start',
      ask: String.raw`The elevator stops speeding up and climbs at a steady $2.4\ \mathrm{m/s}$. Does the scale now read the man's weight, $736\ \mathrm{N}$?`,
      apply(s) { s.t = 5; },
      watch: [{ id: 'weight', label: 'it reads his weight', get: (c) => Math.abs(c.N - c.W) < 1e-6, mode: 'bool' }],
      expect: { weight: true },
      why: String.raw`At a steady speed the acceleration is zero, so the scale's push must balance the weight exactly: $N = mg$. Moving up does not add anything. Only accelerating does.`,
    },
    {
      id: 'scale-arrive',
      scenario: 'arrive',
      ask: String.raw`The elevator is going down and slowing to a stop at the ground floor. Does the scale read more than the man's weight?`,
      apply() {},
      watch: [{ id: 'more', label: 'it reads more than his weight', get: (c) => c.N > c.W + 1e-6, mode: 'bool' }],
      expect: { more: true },
      why: String.raw`Slowing a downward motion takes an upward acceleration. The scale must push up with more than his weight to supply it: $N = m(g + 1.20) = 826\ \mathrm{N}$. The direction of motion does not matter; the direction of the acceleration does.`,
    },
    {
      id: 'scale-double',
      scenario: 'start',
      ask: String.raw`A faster elevator speeds up at $2.40\ \mathrm{m/s^2}$ instead of $1.20$. By what factor does the excess of the reading over his weight change?`,
      apply(s) { s.A *= 2; },
      watch: [{ id: 'extra', label: 'the reading minus the weight', get: (c) => c.N - c.W, mode: 'factor' }],
      expect: { extra: 2 },
      why: String.raw`$N - mg = ma$. The excess is the force that accelerates him, so it doubles with the acceleration: from $90$ to $180\ \mathrm{N}$. The reading itself does not double.`,
    },
  ],
  recompute(state, computed) {
    const a = accel(state, state.t);
    const r = apparentWeight({ mass: state.m, a, g: G });
    const mo = motion(state, state.t);
    computed.a = a;
    computed.N = r.N;
    computed.kg = r.kg;
    computed.W = r.weight;
    computed.v = mo.v;
    computed.peak = motion(state, REST + state.ta).v;
    computed.phase = a === 0 ? (Math.abs(mo.v) < 1e-9 ? 'at rest' : 'steady speed') : (a * mo.v > 0 ? 'speeding up' : 'slowing down');
  },
  second(state) {
    // In the elevator's frame the rider is at rest: N + (−mg) + (−ma) = 0, with up positive.
    const a = accel(state, state.t);
    const pseudo = -state.m * a;
    const N = -(-state.m * G + pseudo);
    // The speed by stepping the acceleration in small time steps.
    const h = 1e-4;
    let v = 0;
    for (let t = 0; t < state.t - 1e-12; t += h) v += accel(state, Math.min(t + 0.5 * h, state.t)) * Math.min(h, state.t - t);
    return { N: Math.max(0, N), a, v };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags } = h;
    const T = span(s);
    const t = min(T, max(0, s.t));
    const W = s.m * G;
    const push = (u) => max(0, s.m * (G + accel(s, u)));
    if (!h.held) win.fit({ x: [0, T], y: [0, max(W * 1.45, s.m * (G + s.A) * 1.12)] });
    win.face(ctx);

    // The car goes the whole shaft, whatever the trip's real height.
    const far = abs(motion(s, T).y) || 1;
    const rise = SHAFT.y[1] - SHAFT.y[0] - SHAFT.h - 0.5;
    const y = motion(s, t).y;
    const low = SHAFT.y[0] + 0.1 + (s.dir === 'up' ? (y / far) * rise : (1 + y / far) * rise);
    const [x0, x1] = [SHAFT.x - SHAFT.w / 2, SHAFT.x + SHAFT.w / 2];
    h.shaft.draw([[x0 - 0.12, SHAFT.y[0]], [x0 - 0.12, SHAFT.y[1]]], [[x1 + 0.12, SHAFT.y[0]], [x1 + 0.12, SHAFT.y[1]]], ...[0, 1, 2, 3].map((k) => { const q = SHAFT.y[0] + 0.1 + (k * rise) / 3; return [[x0 - 0.35, q], [x0 - 0.12, q]]; }));
    h.cab.draw([[x0, low], [x1, low], [x1, low + SHAFT.h], [x0, low + SHAFT.h], [x0, low]]);
    h.wall.position.set(SHAFT.x, low + SHAFT.h / 2, -0.5);
    h.cable.set([SHAFT.x, low + SHAFT.h, 0], [SHAFT.x, SHAFT.y[1] + 0.3, 0]);
    h.plate.position.set(SHAFT.x, low + 0.06, 0);
    h.person.place(SHAFT.x, low + 0.11, 0, 1.8);
    const F = 0.85 / W;
    const C = v3(SHAFT.x, low + 1.15, 0.5);
    put(h.W, C.clone().add(v3(-0.07, 0, 0)), -PI / 2, W, F, `mg ${fmt(W, 3)}`, v3(-0.62, 0.05, 0));
    put(h.N, C.clone().add(v3(0.07, 0, 0)), PI / 2, c.N, F, `push ${fmt(c.N, 3)}`, v3(0.72, -0.05, 0));
    put(h.a, v3(x1 + 0.34, low + 1.1, 0.4), c.a > 0 ? PI / 2 : -PI / 2, abs(c.a), 0.95 / max(s.A, 1.2), `a ${fmt(abs(c.a), 3)}`, v3(0.22, -0.3, 0));

    const { X, Y } = win;
    // Doubled points at each jump keep the corners square.
    const edges = [0, REST, REST + s.ta, REST + s.ta + s.tc, REST + 2 * s.ta + s.tc, T];
    const ts = edges.slice(1).flatMap((b, i) => Array.from({ length: N / 5 }, (_, k) => edges[i] + ((b - edges[i]) * k) / (N / 5 - 1)));
    const mid = (u, i) => push((edges[Math.floor(i / (N / 5))] + edges[Math.floor(i / (N / 5)) + 1]) / 2);
    const now = ctx.blind ? 0 : t;
    let k = ts.findIndex((u, i) => i + 1 < N && ts[i + 1] > now && u <= now);
    k = k < 0 ? N - 1 : k + (now - ts[k]) / (ts[k + 1] - ts[k] || 1);
    h.trace.draw(ts.map((u, i) => [X(u), Y(mid(u, i)), 0.04]), k);
    h.level.set([X(0), Y(W), 0.02], [X(T), Y(W), 0.02]);
    stage.say(tags.level, `weight ${fmt(W, 3)} N`);
    tags.level.position.set(X(T * 0.5), Y(W) + (s.A > 0 ? -0.27 : 0.27), 0);
    h.top.position.set(X(REST + s.ta / 2), Y(push(REST + s.ta / 2)), 0.06);
    h.top.visible = !ctx.blind;
    stage.say(tags.dial, `reads ${fmt(c.N, 3)} N`);
    tags.dial.position.set(min(2.9, max(1.1, X(t))), Y(c.N) + 0.38, 0);
    stage.say(tags.phase, `${c.phase === 'at rest' ? 'at rest' : `${s.dir}, ${c.phase}`}`);
    tags.phase.position.set(2.05, 3.2, 0);
    tags.hint.position.set((X(0) + X(T)) / 2, Y(0) + 0.45, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law: () => [
    String.raw`N - mg = ma \quad\Rightarrow\quad N = m(g + a)`,
    String.raw`\text{elevator frame: } N - mg - ma = 0`,
  ],
  readoutCells(state, computed) {
    return [
      ['Scale reads', `${fmt(computed.N)} N`],
      ['A scale marked in kg shows', `${fmt(computed.kg)} kg`],
      ['His weight, mg', `${fmt(computed.W)} N`],
      ['Elevator', `${computed.phase}, a = ${fmt(computed.a, 3)} m/s² (up +)`],
      ['Velocity', `${fmt(computed.v, 3)} m/s (up +)`],
    ];
  },
  coach(state, computed) {
    return {
      title: 'A scale reads the push, not the weight',
      body: [
        String.raw`Two forces act on the rider: his weight $mg$ down and the scale's push $N$ up. The scale shows $N$. Newton's second law, with up positive, gives $N = m(g + a) = ${fmt(computed.N, 4)}$ N. That is more than the weight while $a$ points up and less while it points down.`,
        String.raw`The direction of travel does not enter. Speeding up on the way up and slowing on the way down both have $a$ up, and both read high. At a steady speed, in either direction, the scale reads ${fmt(computed.W, 4)} N, the weight. The blue line on the graph is that weight.`,
        String.raw`<b>What the model leaves out.</b> A real elevator does not switch its acceleration on and off. Its controller ramps it smoothly to keep the jerk, the rate of change of acceleration, comfortable, so the reading slides between values instead of jumping. A spring scale also bounces for a moment after each change. The rider is a point who does not flex his knees.`,
      ],
    };
  },
});

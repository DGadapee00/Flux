/**
 * Shows where a car’s center of mass sits between the axles, and that braking
 * moves load onto the front wheels without moving that center.
 *
 * The closed form is the moment balance about the rear axle. The check is the
 * same balance about the front axle.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { axleSplit } from '@flux/subjects/mechanics/statics.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { clock } from '@flux/shells/scene/clock.js';
import { WHITE, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip, iron, smooth } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createBody, createFace, v3 } from '../scene/bodies.js';
import { defineScene, shortUnit, watchSpeed } from '../scene/lab.js';
import { fmt } from './define.js';

const { abs, max, min, round } = Math;

const base = { d: 2.5, share: 0.52, weight: 12000, h: 0.55, a: 0, g: G, t: 0 };
const scenarios = [
  { ...base, id: 'level', short: 'Steady', name: 'Level ground, 52% of the weight on the front axle' },
  { ...base, id: 'brake', short: 'Braking', name: 'Braking at 2.5 m/s²', a: 2.5 },
  { ...base, id: 'hard', short: 'Hard braking', name: 'Braking at 6.0 m/s²', a: 6 },
];

function closed(state) {
  return axleSplit({
    wheelbase: state.d,
    weight: state.weight,
    frontShare: state.share,
    height: state.h,
    decel: state.a,
    g: state.g,
  });
}

function aboutFront(state) {
  const xRear = state.share * state.d;
  const transfer = (state.weight * state.a * state.h) / (state.g * state.d);
  const rear = (state.weight * (state.d - xRear)) / state.d - transfer;
  const front = state.weight - rear;
  return { xRear, front, rear, transfer };
}

/** The car comes in at 8 m/s, runs level for a second, then brakes to a stop. With no braking it drives on. */
const V0 = 8;
const LEAD = 1;
const time = clock({ end: (s) => (s.a > 0.05 ? LEAD + V0 / s.a : 4) });
const pace = (s) => { s.run.speed = watchSpeed(time.end(s), 4, 6); };
const travel = (s, t) => { const b = max(0, t - LEAD); return V0 * t - (s.a > 0.05 ? 0.5 * s.a * b * b : 0); };

const ROAD = 0.72;
const AXLE = 1.92;
const CAR = AXLE / 0.3;
const TALL = 1.35;

function build(ctx) {
  const stage = createStage(ctx);
  const car = createBody(stage, 'carSide', 0x4f86a8);
  const plate = () => stage.add(new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.07, 1.4), iron()));
  const cm = stage.bead(0.12, M.yellow, false);
  const dot = stage.bead(0.11, M.purple);
  const line = (color, o = {}) => createLines(stage, { color, width: 3.4, opacity: 1, answer: true, most: 6, ...o });
  return {
    stage, car, cm, dot, hold: grip(cm, 0.45), brake: grip(dot, 0.45),
    road: createLines(stage, { width: 2.4, opacity: 0.7, most: 30 }), dims: createLines(stage, { width: 1.4, opacity: 0.5, most: 12 }),
    W: stage.force(M.blue, CSS.blue, 7), F: [stage.force(M.white, WHITE, 9), stage.force(M.green, CSS.green, 9)], f: stage.force(M.red, CSS.red, 7),
    win: createWindow(stage, { x: { name: 'braking', unit: 'm/s²', at: [-2.9, 3.1], n: 8 }, y: { name: 'load on an axle', unit: 'N', at: [-3.3, -1.55], n: 4, secret: true } }),
    lines: [line(M.white), line(M.green)], dots: [stage.bead(0.08, M.white), stage.bead(0.08, M.green)], now: createLines(stage, { width: 1.4, opacity: 0.5, most: 4 }), lift: createFace(stage, { color: M.red, opacity: 0.18 }),
    tags: {
      front: stage.tag('front', { cls: 'part', color: CSS.green, rank: 6, answer: true }), rear: stage.tag('rear', { cls: 'part', color: WHITE, rank: 6, answer: true }), lift: stage.tag('rear wheels lift', { cls: 'part', color: CSS.red, rank: 6, answer: true }),
      x: stage.tag('', { cls: 'part', color: CSS.yellow, rank: 8, answer: true }), h: stage.tag('', { cls: 'part', rank: 7, given: true }), d: stage.tag('', { cls: 'part', rank: 7, given: true }), a: stage.tag('', { cls: 'part', color: CSS.red, rank: 6, given: true }),
      hint: stage.tag('Drag the center of mass, or the purple dot', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'car-balance', exam: 'u8', title: 'Car weight balance', scenarios,
  hint: 'The axle split locates the center of mass. Braking moves load forward. It does not move the center.',
  scene: {
    views: { front: { label: 'Side', flat: true, dir: [0, 0, 1], at: [0, 0.05, 0], w: 4, h: 4.05 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'xy', key: 'share' }, { grip: h.brake, axis: 'x', key: 'a' }],
      down(s, h) { take(s, h); },
      move(s, h, at, { key }) {
        if (key === 'a') s.a = min(h.win.range.x[1], max(0, round(h.win.inv('x', at) * 10) / 10));
        else {
          s.share = min(0.7, max(0.3, round(((at.x + AXLE) / (2 * AXLE)) * 100) / 100));
          s.h = min(1.2, max(0.2, round(((at.y - ROAD) / TALL) * 100) / 100));
        }
      },
      up(s, h) { h.held = false; pace(s); s.t = 0; s.run.playing = true; },
    },
  },
  sliders: [
    ['share', 'Front share of the weight at rest', [0.3, 0.7, 0.01], CSS.yellow],
    ['h', 'Height of the center of mass (m)', [0.2, 1.2, 0.01], CSS.yellow],
    ['a', 'Braking (m/s²)', [0, 8, 0.1], CSS.red],
    ['d', 'Wheelbase (m)', [1.5, 4, 0.05]],
    ['weight', 'Weight of the car (N)', [2000, 30000, 100], CSS.blue],
  ],
  set(s, key, x) { s[key] = x; pace(s); s.t = min(s.t, time.end(s)); },
  ...time,
  pace,
  predictions: [
    {
      id: 'car-brake',
      scenario: 'brake',
      ask: 'Double the deceleration, from 2.5 m/s² to 5.0 m/s². What happens to the load that shifts onto the front axle?',
      apply(s) { s.a *= 2; },
      watch: [{ id: 'transfer', label: 'the load transfer', get: (c) => c.transfer, mode: 'factor' }],
      expect: { transfer: 2 },
      why: 'The transfer is W a h / (g d). It is proportional to the deceleration. The center of mass does not move.',
    },
    {
      id: 'car-base',
      scenario: 'brake',
      ask: 'Double the wheelbase and keep the height and the deceleration. What happens to the load transfer?',
      apply(s) { s.d *= 2; },
      watch: [{ id: 'transfer', label: 'the load transfer', get: (c) => c.transfer, mode: 'factor' }],
      expect: { transfer: 0.5 },
      why: 'A longer wheelbase is a longer lever arm for the axle forces, so the same inertial moment needs a smaller force.',
    },
    {
      id: 'car-share',
      scenario: 'level',
      ask: 'On level ground, with no braking, double the weight. What happens to the front axle force?',
      apply(s) { s.weight *= 2; },
      watch: [{ id: 'front', label: 'the front axle force', get: (c) => c.front, mode: 'factor' }],
      expect: { front: 2 },
      why: 'At rest the front axle carries a fixed share of the weight. Double the weight and that force doubles. The distance from the rear axle does not change.',
    },
  ],
  recompute(state, computed) {
    Object.assign(computed, closed(state));
  },
  second(state) {
    return aboutFront(state);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    const t = ctx.blind || h.held ? 0 : s.t;
    // Held, the picture shows the car while it brakes. In practice it stands level.
    const on = s.a <= 0.05 || ctx.blind ? 0 : h.held ? 1 : smooth(t, LEAD, LEAD + 0.12 * (time.end(s) - LEAD));
    const far = travel(s, t);
    const px = (2 * AXLE) / s.d;
    const dive = 0.012 * s.a * on;
    h.car.place(0, ROAD, 0, CAR);
    h.car.o.scale.z = 3.2;
    h.car.o.rotation.z = -0.35 * dive;
    h.car.roll((far * px) / (0.085 * CAR));
    h.car.brake(on > 0.3);
    const gap = 1.3;
    const shift = (far * px) % gap;
    const marks = Array.from({ length: 7 }, (_, i) => { const x = -3.6 + ((i * gap - shift + 7 * gap) % (6 * gap)); return x > -3.8 && x < 3.4 ? [[x, ROAD - 0.05], [min(3.7, x + 0.5), ROAD - 0.05]] : null; }).filter(Boolean);
    h.road.draw([[-3.8, ROAD], [3.7, ROAD]], ...marks);
    const X = -AXLE + s.share * 2 * AXLE;
    const Y = ROAD + s.h * TALL;
    h.cm.position.set(X, Y, 1.2);
    h.hold.visible = h.cm.visible = !ctx.blind;
    h.brake.visible = !ctx.blind;

    const front = c.front - c.transfer * (1 - on);
    const rear = s.weight - front;
    const K = 1.35 / s.weight;
    const up = v3(0, 1, 0);
    h.W.set(v3(X, Y, 1.3), v3(0, -1, 0), s.weight * K, `W ${fmt(s.weight, 4)} N`, v3(X > 0 ? -0.9 : 0.9, -0.42, 0));
    [[rear, -AXLE, 'rear'], [front, AXLE, 'front']].forEach(([N, x, name], i) => {
      if (N > 0) h.F[i].set(v3(x, ROAD - 0.08 - N * K, 0.6), up, N * K, `${fmt(N, 4)} N`, v3(x < 0 ? -0.75 : 0.72, -0.2, 0)); else h.F[i].hide();
    });
    const drag = (s.weight / s.g) * s.a * on;
    if (drag > 0) h.f.set(v3(X, ROAD - 0.02, 1.3), v3(-1, 0, 0), max(0.2, drag * K), `friction ${fmt(drag, 3)} N`, v3(-0.5, -0.28, 0)); else h.f.hide();
    const Z = 3.17;
    h.dims.draw([[-AXLE, Z], [X, Z]], [[-AXLE, Z - 0.1], [-AXLE, Z + 0.1]], [[X, Z - 0.1], [X, Z + 0.1]], [[-AXLE, Z + 0.42], [AXLE, Z + 0.42]], [[-AXLE, Z + 0.32], [-AXLE, Z + 0.52]], [[AXLE, Z + 0.32], [AXLE, Z + 0.52]]);
    stage.say(tags.x, `${fmt(c.xRear, 3)} m from the rear axle`);
    tags.x.position.set(X + 1.25, Z, 0);
    stage.say(tags.d, `wheelbase ${fmt(s.d, 3)} m`);
    tags.d.position.set(0, Z + 0.63, 0);
    stage.say(tags.h, `height ${fmt(s.h, 3)} m`);
    tags.h.position.set(X + 0.85, Y + 0.02, 0);
    stage.say(tags.a, on > 0.3 ? `slowing at ${fmt(s.a, 3)} m/s²` : s.a > 0.05 ? 'before braking' : 'steady speed');
    tags.a.position.set(-2.95, 3.95, 0);

    const most = max(8, s.a);
    const at = (a) => closed({ ...s, a });
    const values = [at(0), at(most)].flatMap((q) => [q.front, q.rear]);
    const [lo, hi] = [min(0, ...values), max(...values)];
    const { unit, times } = shortUnit(hi, 'N');
    win.label({ y: { unit, times } });
    if (!h.held) win.fit({ x: [0, most], y: [lo, hi * 1.1] });
    win.face(ctx);
    ['rear', 'front'].forEach((k, i) => {
      h.lines[i].draw([[win.X(0), win.Y(at(0)[k]), 0.05], [win.X(most), win.Y(at(most)[k]), 0.05]]);
      h.dots[i].position.set(win.X(s.a), win.Y(c[k]), 0.1);
    });
    h.now.draw([[win.X(s.a), win.at.y[0], 0.04], [win.X(s.a), win.at.y[1], 0.04]]);
    h.dot.position.set(win.X(s.a), win.at.y[1] + 0.05, 0.12);
    const zero = ((1 - s.share) * s.g * s.d) / s.h;
    h.lift.o.visible = zero < most;
    if (zero < most) h.lift.draw([[win.X(zero), win.at.y[0], 0.01], [win.X(most), win.at.y[0], 0.01], [win.X(most), win.at.y[1], 0.01], [win.X(zero), win.at.y[1], 0.01]]);
    stage.show(tags.lift, zero < 0.9 * most);
    tags.lift.position.set(min(2.4, win.X((zero + most) / 2)), win.at.y[0] + 0.2, 0);
    tags.front.position.set(win.X(0.62 * most), win.Y(at(0.62 * most).front) + 0.25, 0);
    tags.rear.position.set(win.X(0.62 * most), win.Y(at(0.62 * most).rear) - 0.25, 0);
    if (abs(at(0.62 * most).front - at(0.62 * most).rear) < 0.1 * hi) stage.show(tags.rear, false); else stage.show(tags.rear, true);
    tags.hint.position.set(0.1, -0.95, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law() {
    return [String.raw`x = s\,d`, String.raw`\Delta N = \dfrac{W a h}{g d}`];
  },
  readoutCells(state, computed) {
    return [
      ['CM from the rear axle', `${fmt(computed.xRear)} m`],
      ['Front axle', `${fmt(computed.front)} N`],
      ['Rear axle', `${fmt(computed.rear)} N`],
      ['Load shifted forward', `${fmt(computed.transfer)} N`],
    ];
  },
  coach(state, computed) {
    return {
      title: state.a > 0 ? 'Braking loads the front axle' : `The center sits ${fmt(100 * state.share, 3)}% of the way forward`,
      body: [
        String.raw`On level ground the center of mass is $${fmt(computed.xRear)}$ m ahead of the rear axle. The front axle carries $${fmt(computed.front)}$ N and the rear $${fmt(computed.rear)}$ N.`,
        state.a > 0
          ? String.raw`Braking at $${fmt(state.a)}$ m/s² shifts $${fmt(computed.transfer)}$ N forward. The center of mass stays put. The axle forces move.`
          : 'The weight cancels when you solve for the center. Only the share and the wheelbase remain.',
        '<b>What the model leaves out.</b> A real stop also pitches the body on its springs, and the two wheels on one axle are not a single force.',
      ],
    };
  },
});

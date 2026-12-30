/**
 * Shows that the period of a mass on a spring depends on m and k, not on the amplitude,
 * and that hanging the spring only moves the equilibrium.
 *
 * The closed form is T = 2π√(m/k). The check reads the period from RK4 zero crossings.
 *
 * Numbers: OpenStax University Physics Vol. 1 §15.1, "Determining the Equations of Motion
 * for a Block and a Spring" (2.00 kg, 32.0 N/m, released from rest at +0.0200 m).
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import {
  shm, shmEnergy, springOmega, springPeriod, springPeriodFromCrossings, verticalShift,
} from '@flux/subjects/mechanics/oscillation.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { WHITE, ladder, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createSpring, paint, v3 } from '../scene/bodies.js';
import { createBars } from '../scene/charts.js';
import { defineScene, loopClock, shortUnit } from '../scene/lab.js';
import { fmt } from './define.js';

const { abs, cbrt, max, min } = Math;

const base = { m: 2, k: 32, A: 0.02, t: 0, hang: 'flat' };
const scenarios = [
  { ...base, id: 'book', short: 'On a table', name: 'A 2.00 kg block' },
  { ...base, id: 'heavy', short: 'Twice the mass', name: 'Twice the mass', m: 4 },
  { ...base, id: 'hang', short: 'Hung up', name: 'The same spring, hung', hang: 'hang', A: 0.2 },
];

function closed(state) {
  const omega = springOmega(state.m, state.k);
  const T = springPeriod(state.m, state.k);
  const motion = shm({ A: state.A, omega, phi: 0, t: state.t });
  const shift = state.hang === 'hang' ? verticalShift(state.m, state.k, G) : 0;
  return {
    omega,
    T,
    f: 1 / T,
    vmax: state.A * omega,
    amax: state.A * omega * omega,
    E: shmEnergy(state.k, state.A),
    x: motion.x,
    v: motion.v,
    a: motion.a,
    shift,
  };
}

const T = (s) => springPeriod(s.m, s.k);
const clock = loopClock({ key: 't', end: (s) => 3 * T(s), watch: (s) => min(9, max(4, 3 * T(s))) });

const WALL = -3.75;
const REST = -1.05;
const TABLE = 1.75;
const ROOF = 3.8;
const HOOK = -2.3;
const LOOSE = 2.85;
const N = 220;

function build(ctx) {
  const stage = createStage(ctx);
  const block = stage.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), paint(0x4f86a8)));
  const hold = new THREE.Group();
  stage.add(hold);
  const line = (color, o = {}) => createLines(stage, { color, width: 3.4, opacity: 1, answer: true, most: N, ...o });
  return {
    stage, block, hold, grip: grip(hold, 0.6), spring: createSpring(stage), solid: createLines(stage, { width: 3, opacity: 0.8, most: 12 }), rest: createLines(stage, { width: 1.4, opacity: 0.5, most: 40 }), dims: createLines(stage, { width: 1.4, opacity: 0.5, most: 12, answer: true }),
    v: stage.force(M.white, WHITE, 8), F: stage.force(M.gold, CSS.gold, 7),
    bars: createBars(stage, [['K', M.white, WHITE], ['U', M.blue, CSS.blue], ['total', M.yellow, CSS.yellow]], { w: 0.5 }),
    win: createWindow(stage, { x: { name: 'time', unit: 's', at: [-2.9, 3.4], n: 7, secret: true }, y: { name: 'distance from rest', unit: 'cm', times: 100, at: [-3.35, -0.9], n: 4 } }),
    past: line(M.yellow), ahead: line(M.yellow, { width: 1.8, opacity: 0.4 }), dot: stage.bead(0.1, M.yellow), zero: createLines(stage, { width: 1.4, opacity: 0.5, most: 4 }),
    tags: {
      rest: stage.tag('rest', { cls: 'part', rank: 6 }), loose: stage.tag('unstretched', { cls: 'part', rank: 5 }), shift: stage.tag('', { cls: 'part', color: CSS.green, rank: 7, answer: true }), T: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 8, answer: true }), energy: stage.tag('energy (J)', { cls: 'part', rank: 5, answer: true }),
      hint: stage.tag('Pull the block and let go', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'spring-mass', exam: 'u11', title: 'Spring and mass', scenarios,
  hint: 'The period cares about the mass and the spring. The amplitude, and hanging the spring, do not change it.',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, 0.05, 0], w: 4, h: 4.05 } },
    hand: {
      parts: (h) => [{ grip: h.grip, axis: h.hung ? 'y' : 'x', key: 'A' }],
      down(s, h) { take(s, h); s.run.goal = null; h.from = h.hold.position[h.hung ? 'y' : 'x']; h.start = shm({ A: s.A, omega: springOmega(s.m, s.k), t: s.t }).x; s.t = 0; },
      move(s, h, at) { s.A = min(0.5, max(0.002, Number(abs(h.start + (at - h.from) / h.fit).toPrecision(2)))); h.flip = h.start + (at - h.from) / h.fit < 0 ? -1 : 1; },
      up(s, h) { h.held = false; h.flip = 1; s.t = 0; clock.pace(s); s.run.playing = true; },
    },
  },
  choices: [['hang', 'The spring', [['flat', 'On a table'], ['hang', 'Hung up']]]],
  get: (s, key) => (key === 'A' ? s.A * 100 : s[key]),
  sliders: [
    ['m', 'Mass (kg)', [0.2, 8, 0.1]],
    ['k', 'Spring constant (N/m)', [4, 80, 1]],
    ['A', 'Amplitude (cm)', [0.5, 30, 0.1], CSS.yellow],
    ['t', 'Time (s)', (s) => [0, Number((3 * T(s)).toPrecision(3)), 0.01]],
  ],
  set(s, key, x) {
    if (key === 't') { Object.assign(s.run, { playing: false, goal: null }); s.t = x; return; }
    s[key] = key === 'A' ? x / 100 : x;
    const at = s.t;
    clock.pace(s);
    s.t = at % clock.end(s);
  },
  ...clock,
  predictions: [
    {
      id: 'spring-mass',
      scenario: 'book',
      ask: 'Double the mass and leave the spring and the amplitude. What happens to the period?',
      apply(s) { s.m *= 2; },
      watch: [{ id: 'T', label: 'the period', get: (c) => c.T }],
      mode: 'factor',
      factors: [2, 1.414, 1, 0.5],
      expect: { T: 1.414 },
      why: 'T = 2π√(m/k). Twice the mass, and the same spring, multiplies the period by √2.',
    },
    {
      id: 'spring-amp',
      scenario: 'book',
      ask: 'Double the amplitude and leave the mass and the spring. What happens to the period?',
      apply(s) { s.A *= 2; },
      watch: [{ id: 'T', label: 'the period', get: (c) => c.T }],
      mode: 'factor',
      factors: [2, 1.414, 1, 0.5],
      expect: { T: 1 },
      why: 'The amplitude is not in T = 2π√(m/k). A larger swing takes a faster trip over a longer path, and the period stays put.',
    },
  ],
  recompute(state, computed) {
    state.m = Math.max(state.m, 1e-4);
    state.k = Math.max(state.k, 1e-4);
    state.A = Math.max(state.A, 1e-6);
    state.t = Math.max(state.t, 0);
    Object.assign(computed, closed(state));
  },
  second(state) {
    const measured = springPeriodFromCrossings(state.m, state.k);
    const want = springPeriod(state.m, state.k);
    if (!(Math.abs(measured - want) <= 1e-6 * Math.max(1, Math.abs(want)))) return { T: NaN };
    const omega = Math.sqrt(state.k / state.m);
    const phase = omega * state.t;
    const x = state.A * Math.cos(phase);
    return {
      omega,
      T: (2 * Math.PI) / omega,
      f: omega / (2 * Math.PI),
      vmax: state.A * omega,
      amax: state.A * omega * omega,
      E: 0.5 * state.k * state.A * state.A,
      x,
      v: -state.A * omega * Math.sin(phase),
      a: -omega * omega * x,
      shift: state.hang === 'hang' ? (state.m * G) / state.k : 0,
    };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    const hung = (h.hung = s.hang === 'hang');
    const x = ctx.blind ? s.A : h.held ? s.A * (h.flip || 1) : c.x;
    const v = ctx.blind || h.held ? 0 : c.v;
    if (!h.held) h.fit = hung ? 2.05 / ladder(1.02 * (c.shift + s.A)) : 1.25 / ladder(s.A);
    const K = h.fit;
    const size = 0.62 * min(1.3, max(0.6, cbrt(s.m / 2)));
    const y = hung ? LOOSE - K * c.shift + K * x : TABLE + size / 2;
    const X = hung ? HOOK : REST + K * x;
    const middle = hung ? y - size / 2 : y;
    h.block.position.set(X, middle, 0);
    h.block.scale.setScalar(size);
    h.hold.position.set(X, middle, 0.4);
    if (hung) {
      h.spring.draw([HOOK, ROOF], [HOOK, y]);
      h.solid.draw([[HOOK - 0.7, ROOF], [HOOK + 0.7, ROOF]]);
    } else {
      h.spring.draw([WALL, y], [X - size / 2, y]);
      h.solid.draw([[WALL, TABLE + 1.15], [WALL, TABLE], [1.0, TABLE]]);
    }
    const level = LOOSE - K * c.shift;
    const dash = (a, b, n) => Array.from({ length: n }, (_, i) => { const at = (f) => a.map((q, j) => q + (b[j] - q) * f); return [at(i / n), at((i + 0.55) / n)]; });
    if (hung) h.rest.draw(...dash([HOOK - 0.7, LOOSE], [HOOK + 0.9, LOOSE], 9), ...dash([HOOK - 0.7, level], [HOOK + 0.9, level], 9));
    else h.rest.draw(...dash([REST, TABLE - 0.12], [REST, TABLE + 1.45], 9));
    h.dims.draw(...(hung ? [[[HOOK + 0.75, LOOSE], [HOOK + 0.75, level]]] : []));
    tags.rest.position.set(hung ? HOOK - 1.05 : REST, hung ? level : TABLE + 1.62, 0);
    tags.loose.position.set(HOOK - 1.2, LOOSE, 0);
    stage.show(tags.loose, hung); stage.show(tags.shift, hung);
    stage.say(tags.shift, `mg/k = ${fmt(c.shift, 3)} m`);
    tags.shift.position.set(HOOK + 1.55, (LOOSE + level) / 2, 0);

    // Speed and the pull back toward rest. They take turns.
    const along = hung ? v3(0, 1, 0) : v3(1, 0, 0);
    const Lv = v / c.vmax;
    const La = -x / s.A;
    const from = (off) => (hung ? v3(X + off, middle, 0.8) : v3(X, y + off, 0.8));
    const side = hung ? v3(0.7, 0, 0) : v3(0, 0.26, 0);
    h.v.set(from(hung ? 0.12 : size / 2 + 0.2), along.clone().multiplyScalar(Lv < 0 ? -1 : 1), 0.95 * abs(Lv), `v ${fmt(v, 3)} m/s`, side);
    if (hung) h.F.hide(); else h.F.set(from(0), along.clone().multiplyScalar(La < 0 ? -1 : 1), 0.95 * abs(La), `−kx ${fmt(-s.k * x, 3)} N`, v3(0, -size / 2 - 0.27, 0));

    const E = 0.5 * s.k * s.A * s.A;
    const U = 0.5 * s.k * x * x;
    h.bars.draw([{ x: 1.9, from: 0, to: E - U, text: fmt(E - U, 3) }, { x: 2.65, from: 0, to: U, text: fmt(U, 3) }, { x: 3.4, from: 0, to: E, text: fmt(E, 3) }], { y: TABLE - 0.1, k: 1.55 / E, x: [1.55, 3.8] });
    tags.energy.position.set(2.65, 0.98, 0);

    const { unit, times } = shortUnit(3 * c.T, 's');
    const cm = s.A >= 0.01;
    win.label({ x: { unit, times }, y: { unit: cm ? 'cm' : 'mm', times: cm ? 100 : 1000 } });
    const reach = 1.12 * ladder(1.02 * s.A);
    win.fit({ x: [0, 3 * c.T], y: [-reach, reach] });
    win.face(ctx);
    const wave = (t) => [win.X(t), win.Y(s.A * Math.cos(c.omega * t)), 0.05];
    const upto = (a, b) => Array.from({ length: N + 1 }, (_, i) => wave(a + ((b - a) * i) / N));
    const now = h.held ? 0 : min(s.t, 3 * c.T);
    h.ahead.draw(upto(0, 3 * c.T)); h.past.draw(now > 0 ? upto(0, now) : []);
    h.dot.position.set(...wave(now).slice(0, 2), 0.1);
    h.zero.draw([[win.X(0), win.Y(0)], [win.X(3 * c.T), win.Y(0)]]);
    stage.say(tags.T, `one period: ${fmt(c.T, 3)} s`);
    tags.T.position.set(win.X(1.5 * c.T), win.at.y[1] + 0.35, 0);
    tags.hint.position.set(0.3, 4.0, 0);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law() {
    return [
      String.raw`\omega = \sqrt{k/m}`,
      String.raw`T = 2\pi\sqrt{m/k}`,
    ];
  },
  readoutCells(state, computed) {
    return [
      ['Period', `${fmt(computed.T)} s`],
      ['Angular frequency', `${fmt(computed.omega)} rad/s`],
      ['Position from equilibrium', `${fmt(computed.x)} m`],
      ['Velocity', `${fmt(computed.v)} m/s`],
      ['Max speed', `${fmt(computed.vmax)} m/s`],
      ['Max acceleration', `${fmt(computed.amax)} m/s²`],
      ['Energy', `${fmt(computed.E)} J`],
      ['Equilibrium shift', `${fmt(computed.shift)} m`],
    ];
  },
  coach(state, computed) {
    const hung = state.hang === 'hang';
    return {
      title: hung ? 'Gravity only moves the rest point' : 'The period ignores the amplitude',
      body: [
        hung
          ? String.raw`Hung, the spring stretches $${fmt(computed.shift)}$ m and then oscillates about that point. The period is still $${fmt(computed.T)}$ s, the same $${fmt(computed.omega)}$ rad/s as on the table.`
          : String.raw`Released from rest at $${fmt(state.A)}$ m, the block has period $${fmt(computed.T)}$ s. The fastest it gets is $${fmt(computed.vmax)}$ m/s. Doubling the amplitude leaves that period alone.`,
        'Speed is greatest at the rest point, where the spring pulls with nothing. The pull is greatest at the ends, where the block stops. The energy moves between the two and its total stays.',
      ],
    };
  },
});

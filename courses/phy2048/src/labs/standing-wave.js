/**
 * Shows nodes and antinodes on a string fixed at both ends, and f_n = nv/(2L).
 * Doubling the amplitude multiplies the power by four.
 *
 * The closed form is the mode sum. The check is a finite-difference period, read
 * from an antinode's zero crossings.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import {
  modeFrequency, standingPeriodFromCrossings, wavePower, waveSpeed,
} from '@flux/subjects/mechanics/waves.js';
import { arc, createLines } from '@flux/shells/scene/bodies.js';
import { ladder, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip, iron, steel } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createBars } from '../scene/charts.js';
import { defineScene, loopClock, shortUnit } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, cbrt, cos, max, min, round, sin } = Math;

const base = { L: 2, mu: 0.006, m: 2, n: 1, A: 0.02, cycles: 0, show: 'sum' };
const scenarios = [
  { ...base, id: 'book', short: 'First mode', name: '2.00 m, a 2.00 kg hanger, the fundamental' },
  { ...base, id: 'second', short: 'Second', name: 'The second mode', n: 2 },
  { ...base, id: 'third', short: 'Third', name: 'The third mode', n: 3 },
];

function fields(state) {
  const tension = state.m * G;
  const v = waveSpeed(tension, state.mu);
  const n = state.n;
  const f = modeFrequency(n, v, state.L);
  const omega = 2 * Math.PI * f;
  const T = 1 / f;
  const t = state.cycles * T;
  const k = (n * Math.PI) / state.L;
  const mid = state.L / (2 * n);
  const y = state.A * Math.sin(k * mid) * Math.cos(omega * t);
  return {
    v, f, f1: modeFrequency(1, v, state.L), T, omega, k, t, tension,
    y, lambda: (2 * state.L) / n,
    P: wavePower({ mu: state.mu, A: state.A, omega, v }),
  };
}

const clock = loopClock({ key: 'cycles', end: () => 2, watch: 6 });
const N = 200;
const POST = -3.6;
const LINE = 2.15;
const RISE = 0.85;
const WHEEL = 0.2;
const FIVE = [1, 2, 3, 4, 5];

function build(ctx) {
  const stage = createStage(ctx);
  const add = (g, m) => stage.add(new THREE.Mesh(g, m));
  const post = add(new THREE.BoxGeometry(0.16, 1.7, 0.4), iron());
  post.position.set(POST - 0.08, LINE, 0);
  const wheel = add(new THREE.CylinderGeometry(WHEEL, WHEEL, 0.16, 40).rotateX(PI / 2), steel());
  const mass = add(new THREE.BoxGeometry(1, 1, 1), steel());
  const line = (color, o = {}) => createLines(stage, { color, width: 3.4, opacity: 1, answer: true, most: N, ...o });
  return {
    stage, post, wheel, mass, hold: grip(wheel, 0.45),
    string: line(M.yellow, { width: 4.5, answer: false }), cord: createLines(stage, { color: 0xd9c08a, width: 2.6, opacity: 0.9, most: 14 }), edge: line(M.white, { width: 1.5, opacity: 0.35 }), ways: [line(M.blue, { width: 2.2, opacity: 0.85 }), line(M.gold, { width: 2.2, opacity: 0.85 })], rest: createLines(stage, { width: 1.2, opacity: 0.4, most: 40 }), dims: createLines(stage, { width: 1.4, opacity: 0.5, most: 8 }),
    nodes: Array.from({ length: 6 }, () => stage.bead(0.08, M.white)),
    win: createWindow(stage, { x: { name: 'time', unit: 's', at: [-2.9, 0.35], n: 4, secret: true }, y: { name: 'height of a loop', unit: 'cm', times: 100, at: [-3.35, -1.35], n: 4 } }),
    past: line(M.yellow), ahead: line(M.yellow, { width: 1.8, opacity: 0.4 }), dot: stage.bead(0.1, M.yellow), high: stage.bead(0.1, M.yellow),
    bars: createBars(stage, [...FIVE.map(() => ['', M.white, 'var(--dim)']), ['', M.yellow, CSS.yellow]], { w: 0.38 }), names: FIVE.map((n) => stage.tag(String(n), { cls: 'tick', rank: 5, answer: true })),
    tags: {
      L: stage.tag('', { cls: 'part', rank: 8, given: true }), m: stage.tag('', { cls: 'part', rank: 7, given: true }), node: stage.tag('node', { cls: 'part', rank: 5, answer: true }), one: stage.tag('to the right', { cls: 'part', color: CSS.blue, rank: 6, answer: true }), two: stage.tag('to the left', { cls: 'part', color: CSS.gold, rank: 6, answer: true }),
      f: stage.tag('frequency of each mode (Hz)', { cls: 'part', rank: 5, answer: true }), hint: stage.tag('Drag the pulley', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'standing-wave', exam: 'u12', title: 'Standing wave', scenarios,
  hint: 'A string fixed at both ends holds only the shapes with a node at each end. The frequencies are whole multiples of the lowest one.',
  note: 'The string is slowed down and drawn taller than it is.',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, 0.05, 0], w: 4, h: 4.05 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'x', key: 'L' }],
      down: (s, h) => { h.offered = false; h.held = true; },
      move(s, h, x) { s.L = min(4, max(0.5, round(((x - POST) / h.fit) * 20) / 20)); },
      up(s, h) { h.held = false; },
    },
  },
  choices: [
    ['n', 'Mode', FIVE.map((n) => [n, ['First', 'Second', 'Third', 'Fourth', 'Fifth'][n - 1]])],
    ['show', 'Draw', [['sum', 'The string'], ['ways', 'The two waves it is made of']]],
  ],
  get: (s, key) => (key === 'mu' ? s.mu * 1000 : key === 'A' ? s.A * 100 : s[key]),
  sliders: [
    ['L', 'Length (m)', [0.5, 4, 0.05]],
    ['m', 'Hanging mass (kg)', [0.4, 8, 0.1]],
    ['mu', 'Mass per length (g/m)', [1, 20, 0.5]],
    ['A', 'Amplitude (cm)', [0.5, 8, 0.1], CSS.yellow],
  ],
  set(s, key, x) { s[key] = key === 'mu' ? x / 1000 : key === 'A' ? x / 100 : key === 'n' ? Number(x) : x; },
  ...clock,
  predictions: [
    {
      id: 'stand-power',
      scenario: 'book',
      ask: 'Double the amplitude and keep the tension. What happens to the average power?',
      apply(s) { s.A *= 2; },
      watch: [{ id: 'P', label: 'the average power', get: (c) => c.P }],
      mode: 'factor',
      factors: [8, 4, 2, 1],
      expect: { P: 4 },
      why: 'The average power is ½μA²ω²v. The amplitude is squared. Twice the swing is four times the power.',
    },
    {
      id: 'stand-length',
      scenario: 'book',
      ask: 'Use half the length, the same hanger, still the fundamental. What happens to the frequency?',
      apply(s) { s.L *= 0.5; },
      watch: [{ id: 'f', label: 'the frequency', get: (c) => c.f }],
      mode: 'factor',
      factors: [4, 2, 1, 0.5],
      expect: { f: 2 },
      why: 'f₁ = v/(2L). Half the length doubles the fundamental. The speed did not change.',
    },
  ],
  recompute(state, computed) {
    state.L = Math.max(state.L, 0.2);
    state.mu = Math.max(state.mu, 1e-4);
    state.m = Math.max(state.m, 0.05);
    state.n = Math.min(5, Math.max(1, Math.round(state.n)));
    state.A = Math.max(state.A, 1e-4);
    Object.assign(computed, fields(state));
  },
  second(state) {
    const tension = state.m * G;
    const v = waveSpeed(tension, state.mu);
    const got = standingPeriodFromCrossings({
      tension, mu: state.mu, length: state.L, mode: state.n,
    });
    const expect = 1 / modeFrequency(state.n, v, state.L);
    if (!(Math.abs(got - expect) <= 0.004 * expect)) return { v: NaN };
    const row = fields(state);
    return { v: row.v, f: row.f, f1: row.f1, lambda: row.lambda, P: row.P, y: row.y };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    if (!h.held) h.fit = 6.3 / ladder(1.02 * s.L);
    const end = POST + h.fit * s.L;
    const gain = RISE / ladder(1.02 * s.A);
    const X = (x) => POST + h.fit * x;
    const path = (f) => Array.from({ length: N + 1 }, (_, i) => { const x = (s.L * i) / N; return [X(x), LINE + gain * f(x), 0.05]; });
    const beat = cos(c.omega * c.t);
    const still = ctx.blind;
    h.string.draw(path((x) => (still ? 0 : s.A * sin(c.k * x) * beat)));
    h.edge.draw(path((x) => s.A * sin(c.k * x)), path((x) => -s.A * sin(c.k * x)));
    const two = s.show === 'ways';
    h.ways[0].draw(two ? path((x) => 0.5 * s.A * sin(c.k * x - c.omega * c.t)) : []);
    h.ways[1].draw(two ? path((x) => 0.5 * s.A * sin(c.k * x + c.omega * c.t)) : []);
    stage.show(tags.one, two); stage.show(tags.two, two);
    tags.one.position.set(-2.6, LINE + RISE + 0.25, 0); tags.two.position.set(-1.2, LINE + RISE + 0.25, 0);
    h.nodes.forEach((o, i) => { o.visible = i <= s.n; o.position.set(X((s.L * i) / s.n), LINE, 0.12); });
    h.high.position.set(X(s.L / (2 * s.n)), LINE + gain * c.y, 0.14);
    tags.node.position.set(X(s.n > 1 ? s.L / s.n : 0) + (s.n > 1 ? 0 : 0.35), LINE - 0.25, 0);
    h.wheel.position.set(end, LINE - WHEEL, 0);
    const size = 0.5 * min(1.35, max(0.6, cbrt(s.m / 2)));
    h.cord.draw([...arc(end, LINE - WHEEL, WHEEL, PI / 2, 0, 10).map((p) => [...p, 0.1]), [end + WHEEL, LINE - 0.95, 0.1]]);
    h.mass.position.set(end + WHEEL, LINE - 0.95 - size / 2, 0);
    h.mass.scale.setScalar(size);
    stage.say(tags.m, `${fmt(s.m, 3)} kg`);
    tags.m.position.set(end + WHEEL, LINE - 0.95 - size - 0.2, 0);
    const yd = 0.95;
    h.dims.draw([[POST, yd], [end, yd]], [[POST, yd - 0.08], [POST, yd + 0.08]], [[end, yd - 0.08], [end, yd + 0.08]]);
    h.rest.draw([[POST, LINE], [end, LINE]]);
    stage.say(tags.L, `${fmt(s.L, 3)} m`);
    tags.L.position.set((POST + end) / 2, yd - 0.22, 0);

    const reach = 1.25 * ladder(1.02 * s.A);
    const last = 2 * c.T;
    const { unit, times } = shortUnit(last, 's');
    const cm = s.A >= 0.01;
    win.label({ x: { unit, times }, y: { unit: cm ? 'cm' : 'mm', times: cm ? 100 : 1000 } });
    win.fit({ x: [0, last], y: [-reach, reach] });
    win.face(ctx);
    const wave = (a, b) => Array.from({ length: 121 }, (_, i) => { const t = a + ((b - a) * i) / 120; return [win.X(t), win.Y(s.A * cos(c.omega * t)), 0.05]; });
    h.ahead.draw(wave(0, last)); h.past.draw(c.t > 0 ? wave(0, min(last, c.t)) : []);
    h.dot.position.set(win.X(min(last, c.t)), win.Y(c.y), 0.1);

    const top = 5 * c.f1;
    const at = (n) => 1.25 + (n - 1) * 0.58;
    const cell = (n) => ({ x: at(n), from: 0, to: n * c.f1, text: fmt(n * c.f1, 3) });
    h.bars.draw([...FIVE.map((n) => ({ ...cell(n), text: n === s.n ? '' : cell(n).text, off: n === s.n })), cell(s.n)], { y: -3.35, k: 1.7 / top, x: [0.95, 3.9] });
    h.names.forEach((o, i) => o.position.set(at(i + 1), -3.62, 0));
    tags.f.position.set(2.45, -1.2, 0);
    tags.hint.position.set(0.3, 4.0, 0);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law() {
    return [
      String.raw`v = \sqrt{mg/\mu}`,
      String.raw`f_n = n v/(2L)`,
    ];
  },
  readoutCells(state, computed) {
    return [
      ['Wave speed', `${fmt(computed.v)} m/s`],
      ['This mode', `${fmt(computed.f)} Hz`],
      ['Fundamental', `${fmt(computed.f1)} Hz`],
      ['Wavelength', `${fmt(computed.lambda)} m`],
      ['Antinode now', `${fmt(computed.y)} m`],
      ['Average power', `${fmt(computed.P)} W`],
    ];
  },
  coach(state, computed) {
    return {
      title: state.n === 1 ? 'Half a wavelength fits' : `${state.n} half-wavelengths fit`,
      body: String.raw`The hanger weighs $${fmt(computed.tension)}$ N, so the wave speed is $${fmt(computed.v)}$ m/s. Mode $${state.n}$ has wavelength $${fmt(computed.lambda)}$ m and frequency $${fmt(computed.f)}$ Hz. A node sits at each end, and at any interior mark. The graph shows its true height and its true time. Doubling that height would multiply the power by four.`,
    };
  },
});

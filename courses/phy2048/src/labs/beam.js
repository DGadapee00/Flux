/**
 * Shows that the two supports under a board trade off as a person walks, and that
 * a support force of zero is the tipping point.
 *
 * The closed form takes moments about the left support. The check takes them about the right.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { boardReactions, boardReactionsAboutRight } from '@flux/subjects/mechanics/statics.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip, iron, smooth } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createFace, createPerson, paint, v3 } from '../scene/bodies.js';
import { defineScene, markClock, shortUnit } from '../scene/lab.js';
import { fmt } from './define.js';

const { abs, cbrt, cos, max, min, round, sin } = Math;

const base = { L: 6, inset: 0, mBoard: 70, mPerson: 50, x: 1.5, g: G };
const scenarios = [
  { ...base, id: 'scaffold', short: 'Scaffold', name: 'A 50 kg person, 1.5 m from the left end of a 6.0 m scaffold' },
  { ...base, id: 'middle', short: 'Center', name: 'The same person at the center', x: 3 },
  { ...base, id: 'overhang', short: 'Near the end', name: 'Supports set in, person near the right end', inset: 1.2, x: 5.6, mPerson: 80 },
  { ...base, id: 'tips', short: 'It tips', name: 'The same person on a lighter board, 30 kg', inset: 1.2, x: 5.8, mPerson: 80, mBoard: 30 },
];

function weights(state) {
  return { weight: state.mBoard * state.g, load: state.mPerson * state.g };
}

function closed(state) {
  const spec = { length: state.L, inset: state.inset, at: state.x, ...weights(state) };
  const ends = boardReactions(spec);
  return { left: ends.left, right: ends.right, ...spec };
}

function aboutRight(state) {
  const spec = { length: state.L, inset: state.inset, at: state.x, ...weights(state) };
  return boardReactionsAboutRight(spec);
}

/** The walk goes from the left end to the right end. It stops first where the setup puts the person. */
const time = markClock({ key: 'x', end: (s) => s.L, watch: 7 });

const TOP = 1.55;
const GROUND = 0.35;
const LEFT = -3.1;
const WIDE = 5.9;

function build(ctx) {
  const stage = createStage(ctx);
  const board = stage.add(new THREE.Mesh(new THREE.BoxGeometry(WIDE, 0.13, 0.6), paint(0xa9835a)));
  const stands = [0, 1].map(() => { const o = stage.add(new THREE.Mesh(new THREE.ConeGeometry(0.34, TOP - 0.065 - GROUND, 4), iron())); o.rotation.y = Math.PI / 4; return o; });
  const person = createPerson(stage);
  const line = (color, o = {}) => createLines(stage, { color, width: 3.4, opacity: 1, answer: true, most: 6, ...o });
  return {
    stage, board, stands, person, hold: grip(person.o, 0.55),
    ground: createLines(stage, { width: 2, opacity: 0.6, most: 4 }), dims: createLines(stage, { width: 1.4, opacity: 0.45, most: 8 }),
    N: [stage.force(M.green, CSS.green, 9), stage.force(M.yellow, CSS.yellow, 9)], pull: stage.force(M.red, CSS.red, 9),
    W: stage.force(M.blue, CSS.blue, 7), P: stage.force(M.blue, CSS.blue, 8),
    win: createWindow(stage, { x: { name: 'where the person stands', unit: 'm', at: [-2.9, 3.1], n: 7 }, y: { name: 'support force', unit: 'N', at: [-3.2, -1.15], n: 4, secret: true } }),
    lines: [line(M.green), line(M.yellow)], zero: createLines(stage, { width: 1.8, opacity: 0.75, most: 4 }), now: createLines(stage, { width: 1.4, opacity: 0.5, most: 4 }),
    off: [createFace(stage, { color: M.red, opacity: 0.2 }), createFace(stage, { color: M.red, opacity: 0.2 })],
    dots: [stage.bead(0.09, M.green), stage.bead(0.09, M.yellow)],
    tags: {
      left: stage.tag('left', { cls: 'part', color: CSS.green, rank: 6, answer: true }), right: stage.tag('right', { cls: 'part', color: CSS.yellow, rank: 6, answer: true }),
      x: stage.tag('', { cls: 'part', rank: 7, given: true }), tip: stage.tag('', { cls: 'live', color: CSS.red, rank: 9, answer: true }), off: stage.tag('the board tips', { cls: 'part', color: CSS.red, rank: 5, answer: true }),
      hint: stage.tag('Drag the person along the board', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'beam', exam: 'u8', title: 'Beam', scenarios,
  hint: 'The supports trade off as the person walks. A support that would have to pull is the tipping point.',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, 0.05, 0], w: 4, h: 4.05 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'x', key: 'x' }],
      down(s, h) { take(s, h); Object.assign(s.run, { goal: null, mark: null }); },
      move(s, h, x) { s.x = min(s.L, max(0, round(((x - LEFT) / WIDE) * s.L * 20) / 20)); },
      up(s, h) { h.held = false; },
    },
  },
  sliders: [
    ['x', 'Person from the left end (m)', (s) => [0, s.L, 0.05]],
    ['mPerson', 'Mass of the person (kg)', [0, 150, 1], CSS.blue],
    ['mBoard', 'Mass of the board (kg)', [5, 200, 1], CSS.blue],
    ['L', 'Length of the board (m)', [2, 8, 0.1]],
    ['inset', 'Supports in from each end (m)', (s) => [0, min(2, round((s.L / 2 - 0.1) * 10) / 10), 0.05]],
  ],
  set(s, key, x) { if (key === 'x') Object.assign(s.run, { playing: false, goal: null, mark: null }); s[key] = x; },
  ...time,
  predictions: [
    {
      id: 'beam-walk',
      scenario: 'scaffold',
      ask: 'The person walks from 1.5 m to 4.5 m, still on the same board. What happens to the right support?',
      apply(s) { s.x = 4.5; },
      watch: [{ id: 'right', label: 'the right support', get: (c) => c.right }],
      mode: 'dir',
      expect: { right: 'bigger' },
      why: 'Moving the weight toward a support hands that support more of the load. The other one gives it up.',
    },
    {
      id: 'beam-mass',
      scenario: 'scaffold',
      ask: 'Double the person’s mass and leave the board alone. What happens to the right support?',
      apply(s) { s.mPerson *= 2; },
      watch: [{ id: 'right', label: 'the right support', get: (c) => c.right }],
      mode: 'dir',
      expect: { right: 'bigger' },
      why: 'The board’s weight does not change, so the right support grows, but not by a factor of two.',
    },
    {
      id: 'beam-board',
      scenario: 'middle',
      ask: 'Double the board’s mass and leave the person at the center. What happens to the left support?',
      apply(s) { s.mBoard *= 2; },
      watch: [{ id: 'left', label: 'the left support', get: (c) => c.left }],
      mode: 'dir',
      expect: { left: 'bigger' },
      why: 'The board is half of what the supports carry when the person stands at the center. A heavier board raises both supports. It does not double them, because the person is still there.',
    },
  ],
  recompute(state, computed) {
    state.inset = Math.min(state.inset, state.L / 2 - 0.05);
    state.x = Math.min(Math.max(state.x, 0), state.L);
    Object.assign(computed, closed(state));
  },
  second(state) {
    const ends = aboutRight(state);
    return { left: ends.left, right: ends.right, ...weights(state), length: state.L, inset: state.inset, at: state.x };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    const at = (x) => LEFT + (x / s.L) * WIDE;
    const all = c.weight + c.load;
    const slack = 1e-9 * all;
    const [offLeft, offRight] = [c.left < -slack, c.right < -slack];
    const tips = !ctx.blind && (offLeft || offRight);
    const [xl, xr] = [at(s.inset), at(s.L - s.inset)];
    // Past the balance point the board turns about the support that still pushes.
    const lack = tips ? -min(c.left, c.right) / all : 0;
    const turn = 0.17 * smooth(lack, 0, 0.12) * (offLeft ? -1 : 1);
    const pivot = offLeft ? xr : xl;
    const on = (x, up = 0) => [pivot + (at(x) - pivot) * cos(turn) - up * sin(turn), TOP + (at(x) - pivot) * sin(turn) + up * cos(turn)];
    h.board.position.set(...on(s.L / 2), 0);
    h.board.rotation.z = turn;
    h.stands.forEach((o, i) => o.position.set(i ? xr : xl, (TOP - 0.065 + GROUND) / 2, 0));
    h.ground.draw([[-3.7, GROUND], [3.4, GROUND]]);
    const size = c.load > 0 ? 1.25 * min(1.2, max(0.72, cbrt(s.mPerson / 70))) : 0;
    h.person.o.visible = h.hold.visible = c.load > 0;
    if (size) h.person.place(...on(s.x, 0.065), turn, size);
    h.hold.position.y = 0.5;

    const K = 1.55 / all;
    const up = v3(0, 1, 0);
    const down = v3(0, -1, 0);
    // The supports push from below, so their arrows end at the board. The weights hang under it.
    const push = (f, x, N, name) => (N > slack ? f.set(v3(x, TOP - 0.07 - N * K, 0.5), up, N * K, `${name} ${fmt(N, 3)} N`, v3(0, min(GROUND, TOP - 0.07 - N * K) - 0.24 - (TOP - 0.07 - 0.25 * N * K), 0)) : f.hide());
    push(h.N[0], xl, c.left, 'N');
    push(h.N[1], xr, c.right, 'N');
    if (tips) h.pull.set(v3(offLeft ? xl : xr, TOP + 0.75, 0.5), down, 0.62, '', null); else h.pull.hide();
    const mid = on(s.L / 2, -0.065);
    const near = abs(at(s.x) - at(s.L / 2)) < 0.85;
    h.W.set(v3(...mid, 0.6), down, c.weight * K, `W ${fmt(c.weight, 3)} N`, v3(near && s.x < s.L / 2 ? 0.75 : -0.75, 0, 0));
    if (size) h.P.set(v3(...on(s.x, -0.065), 0.6), down, c.load * K, `P ${fmt(c.load, 3)} N`, v3(s.x < s.L / 2 ? -0.75 : 0.75, 0, 0)); else h.P.hide();
    h.dims.draw([[LEFT, 3.55], [at(s.x), 3.55]], [[LEFT, 3.45], [LEFT, 3.65]], [[at(s.x), 3.45], [at(s.x), 3.65]]);
    stage.say(tags.x, `x = ${fmt(s.x, 3)} m`);
    tags.x.position.set(max(LEFT + 0.35, (LEFT + at(s.x)) / 2), 3.82, 0);

    // Both forces are straight lines in x, so two points fix each one.
    const ends = [0, s.L].map((x) => closed({ ...s, x }));
    const values = ends.flatMap((e) => [e.left, e.right]);
    const [lo, hi] = [min(0, ...values), max(...values)];
    const { unit, times } = shortUnit(hi, 'N');
    win.label({ y: { unit, times } });
    win.fit({ x: [0, s.L], y: [lo - 0.06 * (hi - lo), hi + 0.08 * (hi - lo)] });
    win.face(ctx);
    ['left', 'right'].forEach((side, i) => {
      const [a, b] = ends.map((e) => e[side]);
      h.lines[i].draw([[win.X(0), win.Y(a), 0.05], [win.X(s.L), win.Y(b), 0.05]]);
      h.dots[i].position.set(win.X(s.x), win.Y(c[side]), 0.1);
      const cross = a * b < 0 ? (s.L * a) / (a - b) : null;
      h.off[i].o.visible = cross != null;
      if (cross != null) {
        const [p, q] = side === 'left' ? [cross, s.L] : [0, cross];
        const [y0, y1] = win.at.y;
        h.off[i].draw([[win.X(p), y0, 0.01], [win.X(q), y0, 0.01], [win.X(q), y1, 0.01], [win.X(p), y1, 0.01]]);
      }
      if (side === 'left') { stage.show(tags.off, cross != null); if (cross != null) tags.off.position.set(min(2.5, win.X((cross + s.L) / 2)), win.at.y[1] - 0.18, 0); }
    });
    h.zero.draw([[win.X(0), win.Y(0), 0.03], [win.X(s.L), win.Y(0), 0.03]]);
    h.now.draw([[win.X(s.x), win.at.y[0], 0.04], [win.X(s.x), win.at.y[1], 0.04]]);
    tags.left.position.set(win.X(0.12 * s.L), win.Y(ends[0].left + 0.12 * (ends[1].left - ends[0].left)) + 0.24, 0);
    tags.right.position.set(win.X(0.12 * s.L), win.Y(ends[0].right + 0.12 * (ends[1].right - ends[0].right)) + 0.24, 0);
    stage.show(tags.tip, tips);
    stage.say(tags.tip, `the ${offLeft ? 'left' : 'right'} support would have to pull`);
    tags.tip.position.set(offLeft ? -1.55 : 1.4, 3.0, 0);
    tags.hint.position.set(0.2, 4.02, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return size ? [{ object: h.hold, r: 0.42 }] : [];
  },
  law() {
    return [String.raw`N_R = \dfrac{W(L/2 - a) + P(x - a)}{L - 2a}`, String.raw`N_L + N_R = W + P`];
  },
  readoutCells(state, computed) {
    const tip = computed.left < -1 || computed.right < -1;
    return [
      ['Left support', `${fmt(computed.left)} N`],
      ['Right support', `${fmt(computed.right)} N`],
      ['Board weight', `${fmt(computed.weight)} N`],
      ['Person weight', `${fmt(computed.load)} N`],
      ['Support that must pull', tip ? 'yes, the board tips' : 'no'],
    ];
  },
  coach(state, computed) {
    const tip = computed.left < -1 || computed.right < -1;
    return {
      title: tip ? 'One support has run out' : 'The two supports share the weight',
      body: [
        String.raw`The left support pushes with $${fmt(computed.left)}$ N and the right with $${fmt(computed.right)}$ N. Their sum is the board plus the person.`,
        tip
          ? 'A negative push means that support would have to hold the board down. A roller cannot do that, so the board tips about the other support.'
          : 'Walk the person toward one end and that support grows while the other shrinks. The trade is linear in the person’s position.',
      ],
    };
  },
});

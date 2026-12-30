/**
 * Shows that a pulley with inertia makes the two tensions differ, and that the
 * acceleration falls short of the massless Atwood machine.
 *
 * a = (m2 − m1) g / (m1 + m2 + I/R²), with I = ½ mp R² for a disk. The check is the
 * same acceleration from energy: the loss of potential equals the gain of ½mv² plus ½Iω².
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { atwoodPulley } from '@flux/subjects/mechanics/dynamics.js';
import { inertiaDisk } from '@flux/subjects/mechanics/rotation.js';
import { arc, createBlock, createLines, createRope, createWheel, put } from '@flux/shells/scene/bodies.js';
import { clock } from '@flux/shells/scene/clock.js';
import { WHITE, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { paint, v3 } from '../scene/bodies.js';
import { createBars } from '../scene/charts.js';
import { defineScene, watchSpeed } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, cbrt, cos, max, min, round, sin, sqrt } = Math;

const base = { m1: 1, m2: 3, mp: 2, R: 0.1 };
const scenarios = [
  { ...base, id: 'light', short: 'Light wheel', name: 'A light pulley: 1 kg and 3 kg', mp: 0 },
  { ...base, id: 'disk', short: 'Heavy wheel', name: 'A disk pulley of 2 kg and radius 10 cm' },
  { ...base, id: 'matched', short: 'Balanced', name: 'Equal masses, a heavy pulley', m1: 2, m2: 2, mp: 4, R: 0.2 },
];

function closed(state) {
  const I = state.mp > 0 ? inertiaDisk(state.mp, state.R) : 0;
  const run = atwoodPulley({ m1: state.m1, m2: state.m2, I, R: state.R, g: G });
  return { a: run.a, T1: run.T1, T2: run.T2, alpha: run.alpha, I };
}

/** Energy over a drop of 1 m: ΔU = ½(m1+m2)v² + ½Iω², and v² = 2 a s. */
function stepped(state) {
  const I = state.mp > 0 ? inertiaDisk(state.mp, state.R) : 0;
  const share = state.R > 0 ? I / (state.R * state.R) : 0;
  const a = ((state.m2 - state.m1) * G) / (state.m1 + state.m2 + share);
  const s = 1;
  const v2 = 2 * a * s;
  const lost = (state.m2 - state.m1) * G * s;
  const gained = 0.5 * (state.m1 + state.m2 + share) * v2;
  if (Math.abs(lost - gained) > 1e-8 * Math.max(1, Math.abs(lost))) {
    return { a: NaN, T1: NaN, T2: NaN, alpha: NaN, I };
  }
  return {
    a,
    T1: state.m1 * (G + a),
    T2: state.m2 * (G - a),
    alpha: state.R > 0 ? a / state.R : 0,
    I,
  };
}

/** The fall that is run, in metres, and how long one metre is drawn. The light wheel beside it covers it sooner. */
const DROP = 1;
const K = 1.25;
const light = (s) => ((s.m2 - s.m1) * G) / (s.m1 + s.m2);
const time = clock({ end: (s) => { const { a } = closed(s); return abs(a) > 0.01 ? sqrt((2 * DROP) / abs(a)) : 2; } });
const pace = (s) => { s.run.speed = watchSpeed(time.end(s), 3, 7); };
const sizeFor = (m) => min(1.35, max(0.5, 0.42 + 0.26 * cbrt(m)));
const TOP = 2.35;
const BASE = -3.2;

function build(ctx) {
  const stage = createStage(ctx);
  const f = (color, css, rank) => stage.force(color, css, rank);
  const side = () => { const tip = stage.bead(0.09, M.blue, false); return { W: f(M.blue, CSS.blue, 8), T: f(M.gold, CSS.gold, 9), tip, hold: grip(tip, 0.42), block: createBlock(stage, { w: 0.56, h: 0.56 }), tag: stage.tag('', { rank: 9, given: true }) }; };
  const plate = stage.add(new THREE.Group());
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 64), paint(0x5c7886));
  disk.rotation.x = PI / 2;
  const holes = [0, 1, 2].map((i) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.06, 24), paint(0x1b2024)); o.rotation.x = PI / 2; o.position.set(0.76 * cos((i * 2 * PI) / 3), 0.76 * sin((i * 2 * PI) / 3), 0); return o; });
  plate.add(disk, ...holes);
  const ghost = [createBlock(stage, { w: 0.4, h: 0.4 }), createBlock(stage, { w: 0.4, h: 0.4 })];
  for (const g of ghost) Object.assign(g.o.material, { transparent: true, opacity: 0.55 });
  return {
    stage, one: side(), two: side(), plate, rim: createWheel(stage, 0.75), rope: createRope(stage), thin: createWheel(stage, 0.5), thread: createRope(stage, { knots: 20, gap: 0.5 }), ghost,
    frame: createLines(stage, { width: 2.2, opacity: 0.5 }), floor: createLines(stage, { width: 1.4, opacity: 0.4, most: 40 }),
    twist: createLines(stage, { color: 0xb58bc8, width: 3, opacity: 0.95, answer: true, most: 30 }),
    bars: createBars(stage, [['lost', M.blue, CSS.blue], ['K of 1', M.white, WHITE], ['K of 2', M.white, WHITE], ['K of wheel', 0xb58bc8, '#b58bc8']], { w: 0.42 }),
    tags: {
      mp: stage.tag('', { cls: 'part', rank: 7, given: true }), thin: stage.tag('light wheel', { cls: 'part', rank: 5 }), down: stage.tag('1 m lower', { cls: 'part', rank: 4 }), a: stage.tag('', { cls: 'live', rank: 9, answer: true }), b: stage.tag('', { cls: 'part', rank: 7, answer: true }),
      twist: stage.tag('', { cls: 'part', color: '#b58bc8', rank: 6, answer: true }), energy: stage.tag('energy (J)', { cls: 'part', rank: 6, x: 2.9, y: 0.62 }), hint: stage.tag('Drag a weight', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'massive-pulley', exam: 'u6', title: 'Massive pulley', scenarios,
  hint: 'A wheel with mass has to be turned, so the two sides of the rope pull with different forces. The same weights on a light wheel fall sooner.',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, -0.05, 0], w: 4.1, h: 4.2 } },
    hand: {
      parts: (h) => [{ grip: h.two.hold, axis: 'y', key: 'm2', side: 'two' }, { grip: h.one.hold, axis: 'y', key: 'm1', side: 'one' }],
      down(s, h, { side }) { take(s, h); h.from = h[side].tip.position.y + s[side === 'one' ? 'm1' : 'm2'] * G * h.F; },
      move(s, h, y, { key }) { s[key] = min(12, max(0.2, round(((h.from - y) / (G * h.F)) * 10) / 10)); },
      up(s, h) { h.held = false; pace(s); s.t = 0; s.run.playing = true; },
    },
  },
  sliders: [
    ['mp', 'Mass of the wheel (kg)', [0, 12, 0.1], '#b58bc8'],
    ['m1', 'Mass 1, left (kg)', [0.2, 12, 0.1], CSS.blue],
    ['m2', 'Mass 2, right (kg)', [0.2, 12, 0.1], CSS.blue],
    ['R', 'Radius of the wheel (m)', [0.04, 0.4, 0.01]],
  ],
  set(s, key, x) { s[key] = x; pace(s); s.t = min(s.t, time.end(s)); },
  ...time,
  pace,
  predictions: [
    {
      id: 'pulley-radius',
      scenario: 'disk',
      ask: 'Double the pulley radius, and keep its mass. What happens to the acceleration?',
      apply(s) { s.R *= 2; },
      watch: [{ id: 'a', label: 'the acceleration', get: (c) => c.a, mode: 'factor' }],
      expect: { a: 1 },
      why: String.raw`A disk has $I = \frac12 mR^2$, so $I/R^2$ is $\frac12 m$. The radius cancels. The acceleration does not change.`,
    },
    {
      id: 'pulley-light',
      scenario: 'disk',
      ask: 'Take the pulley mass down to nothing. What happens to the acceleration?',
      apply(s) { s.mp = 0; },
      watch: [{ id: 'a', label: 'the acceleration', get: (c) => c.a }],
      mode: 'dir',
      expect: { a: 'bigger' },
      why: String.raw`The massless result is $a = (m_2-m_1)g/(m_1+m_2)$. A real pulley adds $I/R^2$ to the denominator, so removing it raises $a$.`,
    },
    {
      id: 'pulley-scale',
      scenario: 'disk',
      ask: 'Double both hanging masses and the pulley mass. What happens to the acceleration?',
      apply(s) { s.m1 *= 2; s.m2 *= 2; s.mp *= 2; },
      watch: [{ id: 'a', label: 'the acceleration', get: (c) => c.a, mode: 'factor' }],
      expect: { a: 1 },
      why: String.raw`Every term in $a = (m_2-m_1)g/(m_1+m_2+I/R^2)$ scales with the mass. The ratio, and so $a$, stays put.`,
    },
  ],
  recompute(state, computed) {
    Object.assign(computed, closed(state));
  },
  second(state) {
    return stepped(state);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, one, two } = h;
    const t = ctx.blind ? 0 : min(time.end(s), max(0, s.t));
    const gone = 0.5 * c.a * t * t;
    const a0 = light(s);
    // The light wheel stops when its weight has come down the same metre.
    const run0 = max(-DROP, min(DROP, 0.5 * a0 * t * t));
    const [W1, W2] = [s.m1 * G, s.m2 * G];
    if (!h.held) h.F = 1.5 / max(W1, W2, c.T1, c.T2);
    const { F } = h;
    const hub = [-2.35, TOP];
    const r = 0.55 + s.R;
    const spin = (-gone * K) / r;
    const heavy = s.mp > 0;
    h.plate.visible = heavy;
    h.plate.position.set(...hub, 0);
    h.plate.scale.set(r, r, 0.08 + 0.1 * cbrt(s.mp));
    h.plate.rotation.z = spin;
    h.rim.o.visible = !heavy;
    h.rim.o.scale.setScalar(r / 0.75);
    h.rim.place(...hub, spin);
    const [b1, b2] = [sizeFor(s.m1), sizeFor(s.m2)];
    const y0 = -0.35;
    const [p1, p2] = [[hub[0] - r, y0 + gone * K], [hub[0] + r, y0 - gone * K]];
    h.rope.draw([[p1[0], p1[1] + 0.28 * b1], [p1[0], hub[1]], ...arc(...hub, r, PI, 0, 30), [p2[0], hub[1]], [p2[0], p2[1] + 0.28 * b2]], gone * K);
    const hub0 = [0.62, TOP];
    const r0 = 0.5;
    h.thin.place(...hub0, (-run0 * K) / r0);
    const [q1, q2] = [[hub0[0] - r0, y0 + run0 * K], [hub0[0] + r0, y0 - run0 * K]];
    h.thread.draw([[q1[0], q1[1] + 0.2 * b1], [q1[0], hub0[1]], ...arc(...hub0, r0, PI, 0, 24), [q2[0], hub0[1]], [q2[0], q2[1] + 0.2 * b2]], run0 * K);
    h.ghost[0].place(...q1, 0, b1); h.ghost[1].place(...q2, 0, b2);
    h.frame.draw([[-3.4, 3.5], [1.3, 3.5]], [[hub[0], 3.5], hub], [[hub0[0], 3.5], hub0]);
        h.floor.draw(...(abs(c.a) > 0.01 ? Array.from({ length: 30 }, (_, i) => { const [x0, x1] = [-3.7, 1.5]; const y = y0 - K * DROP; return [[x0 + ((x1 - x0) * i) / 30, y, -0.3], [x0 + ((x1 - x0) * (i + 0.5)) / 30, y, -0.3]]; }) : []));
    for (const [o, m, q, b, W, T, out] of [[one, s.m1, p1, b1, W1, c.T1, -1], [two, s.m2, p2, b2, W2, c.T2, 1]]) {
      o.block.place(...q, 0, b);
      const at = v3(...q, 0.5);
      put(o.W, at, -PI / 2, W, F, `${fmt(W, 3)} N`, v3(out * 0.5, -0.1, 0));
      o.tip.position.set(q[0], q[1] - W * F, 0.52);
      o.tip.visible = o.hold.visible = !ctx.blind;
      put(o.T, at, PI / 2, T, F, `T ${fmt(T, 3)} N`, v3(out * (out < 0 ? 0.6 : 0.62), 0.1, 0));
      stage.say(o.tag, `${fmt(m, 3)} kg`);
      o.tag.position.set(q[0] + out * (0.28 * b + 0.42), q[1], 0);
    }
    // The wheel turns because one side pulls harder: an arc whose length is the difference.
    const gap = c.T2 - c.T1;
    const swing = min(2.2, abs(gap) * F * 2.6);
    const from = PI / 2 + (gap > 0 ? swing / 2 : -swing / 2);
    const to = PI / 2 - (gap > 0 ? swing / 2 : -swing / 2);
    const [e, dir] = [[hub[0] + (r + 0.2) * cos(to), hub[1] + (r + 0.2) * sin(to)], to + (gap > 0 ? -PI / 2 : PI / 2)];
    h.twist.draw(...(swing > 0.06 ? [arc(...hub, r + 0.2, from, to, 20).map(([x, y]) => [x, y, 0.4]), [2.6, -2.6].map((b) => [e[0] + 0.17 * cos(dir + b), e[1] + 0.17 * sin(dir + b), 0.4]).flatMap((q, i) => (i ? [[...e, 0.4], q] : [q]))] : []));
    stage.say(tags.twist, `T₂ − T₁ = ${fmt(gap, 3)} N`);
    tags.twist.position.set(hub[0] + r + 0.9, hub[1] + 0.62, 0);
    stage.show(tags.twist, swing > 0.06);
    stage.say(tags.mp, `${fmt(s.mp, 3)} kg`);
    tags.mp.position.set(...hub, 0.5);
    stage.show(tags.mp, heavy);
    tags.thin.position.set(hub0[0], 3.69, 0);
    tags.down.position.set(-0.85, y0 - K * DROP - 0.17, 0);
    stage.show(tags.down, abs(c.a) > 0.01);
    stage.say(tags.a, `a = ${fmt(c.a, 3)} m/s²`);
    tags.a.position.set(hub[0], BASE + 0.15, 0);
    stage.say(tags.b, `a = ${fmt(a0, 3)} m/s²`);
    tags.b.position.set(hub0[0], BASE + 0.15, 0);

    // Energy: what the weights have lost, and who has it.
    const v = c.a * t;
    const all = max(1e-12, abs(s.m2 - s.m1) * G * DROP);
    const lost = (s.m2 - s.m1) * G * gone;
    const own = [0.5 * s.m1 * v * v, 0.5 * s.m2 * v * v, 0.25 * s.mp * v * v];
    const X = (i) => 2.05 + 0.56 * i;
    let up = 0;
    h.bars.draw([{ x: X(0), from: 0, to: lost, text: fmt(lost, 3) }, ...own.map((q, i) => { const row = { x: X(i + 1), from: up, to: up + q, text: fmt(q, 3), off: i === 2 && !heavy }; up += q; return row; })], { y: BASE + 0.4, k: 2.7 / all, x: [1.75, 4.0], under: BASE + 0.12, join: true });
    h.bars.rows.forEach((row, i) => { if (i % 2) row.name.position.y = BASE - 0.16; });
    tags.hint.position.set(p2[0] + 0.7, p2[1] - W2 * F - 0.42, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [{ object: one.block.o, r: 0.2 }, { object: two.block.o, r: 0.2 }];
  },
  law: () => [
    String.raw`a = \dfrac{(m_2-m_1)g}{m_1+m_2+I/R^2}`,
    String.raw`I = \tfrac12 m_p R^2`,
  ],
  readoutCells(_state, computed) {
    return [
      ['Acceleration', `${fmt(computed.a)} m/s²`],
      ['Pulley moment', `${fmt(computed.I)} kg·m²`],
      ['Tension on mass 1', `${fmt(computed.T1)} N`],
      ['Tension on mass 2', `${fmt(computed.T2)} N`],
      ['Angular acceleration', `${fmt(computed.alpha)} rad/s²`],
    ];
  },
  coach(state, computed) {
    const gap = computed.T2 - computed.T1;
    return {
      title: Math.abs(gap) < 1e-6 ? 'A light pulley: one tension' : 'The two tensions are not equal',
      body: [
        String.raw`Mass 2 descends at $${fmt(computed.a)}$ m/s². The tensions are $${fmt(computed.T1)}$ N and $${fmt(computed.T2)}$ N.`,
        Math.abs(gap) < 1e-6
          ? 'The pulley is light, so the string has one tension. That is the ordinary Atwood machine.'
          : String.raw`The difference, $${fmt(gap)}$ N, is what twists the pulley: $(T_2-T_1)R = I\alpha$.`,
        'Energy gives the same acceleration. The heavier mass loses potential, and that energy becomes the kinetic energy of both masses and of the pulley.',
      ],
    };
  },
});

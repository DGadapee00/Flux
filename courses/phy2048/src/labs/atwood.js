/**
 * Shows that the string's tension is not the hanging weight while the system accelerates: it is less
 * than the falling block's weight and more than the rising one's. It equals the weight only when
 * nothing accelerates.
 *
 * Two set-ups: an Atwood machine (two blocks over a pulley) and a block on a table pulled by a hanging
 * one, with or without friction. The closed form solves ΣF = ma for each block (`atwood`,
 * `hangingIncline` on a level table). The check is energy: after the hanging block drops h,
 * ½(m₁ + m₂)v² equals the work of gravity less the work of friction, so a = v²/2h, and T follows from
 * the other block alone.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { atwood, hangingIncline } from '@flux/subjects/mechanics/dynamics.js';
import { arc, createBlock, createLines, createRope, createWheel, put } from '@flux/shells/scene/bodies.js';
import { clock } from '@flux/shells/scene/clock.js';
import { PURPLE, createLink, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { v3 } from '../scene/bodies.js';
import { defineScene, watchSpeed } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, cbrt, max, min, round, sqrt } = Math;
const DROP = 1;
/** Scene units for each metre of travel. */
const K = 1.5;

const scenarios = [
  { id: 'atwood', short: 'Two hang', name: 'An Atwood machine: 2.00 kg and 4.00 kg', mode: 'atwood', m1: 2, m2: 4, mu: 0 },
  { id: 'table', short: 'Table', name: 'A 5.00 kg block on a smooth table, 3.00 kg hanging', mode: 'table', m1: 5, m2: 3, mu: 0 },
  { id: 'rough', short: 'Rough', name: 'The same on a rough table, μ = 0.20', mode: 'table', m1: 5, m2: 3, mu: 0.2 },
];

/** a is positive when m2 (the right-hand or hanging block) goes down. */
function solve(s) {
  if (s.mode === 'atwood') {
    const r = atwood(s.m1, s.m2, G);
    return { a: r.a, T: r.T, holds: Math.abs(r.a) < 1e-12 };
  }
  const r = hangingIncline({ block: s.m1, hang: s.m2, thetaDeg: 0, muk: s.mu, mus: s.mu, g: G });
  return { a: r.a, T: r.T, holds: r.holds };
}

/** Seconds for the hanging block to drop a metre from rest. */
const time = clock({ end: (s) => { const { a } = solve(s); return abs(a) > 0.01 ? sqrt((2 * DROP) / abs(a)) : 2; } });
const pace = (s) => { s.run.speed = watchSpeed(time.end(s), 3, 7); };
const sizeFor = (m) => min(1.7, max(0.5, 0.42 + 0.33 * cbrt(m)));

function build(ctx) {
  const stage = createStage(ctx);
  const f = (color, css, rank) => stage.force(color, css, rank);
  const side = () => {
    const tip = stage.bead(0.09, M.blue, false);
    return { W: f(M.blue, CSS.blue, 8), T: f(M.gold, CSS.gold, 9), ma: f(M.purple, PURPLE, 6), tip, hold: grip(tip, 0.42), block: createBlock(stage, { w: 0.62, h: 0.62 }), tag: stage.tag('', { rank: 9, given: true }) };
  };
  const top = stage.add(new THREE.Mesh(new THREE.BoxGeometry(1, 0.14, 1.1), new THREE.MeshStandardMaterial({ color: 0x5b4a3a, roughness: 0.9 })));
  return {
    stage, one: side(), two: side(), top,
    wheel: createWheel(stage, 1.15), small: createWheel(stage, 0.36), rope: createRope(stage),
    frame: createLines(stage, { width: 2.4, opacity: 0.55 }), rough: createLines(stage, { color: M.red, width: 2, opacity: 0.8, most: 60 }),
    N: f(M.green, CSS.green, 6), f: f(M.red, CSS.red, 7),
    level: createLink(stage, { color: M.blue, width: 2, opacity: 0.8 }),
    tags: {
      level: stage.tag('as long as its weight', { cls: 'part', color: CSS.blue, rank: 5, answer: true }),
      hint: stage.tag('Drag a weight', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'atwood', exam: 'u3', title: 'Atwood machine', scenarios,
  hint: 'Pull the tip of a weight to change the mass. Compare the gold pull with the blue weight.',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, -0.05, 0], w: 3.9, h: 4 } },
    hand: {
      parts: (h) => [{ grip: h.two.hold, axis: 'y', key: 'm2', side: 'two' }, { grip: h.one.hold, axis: 'y', key: 'm1', side: 'one' }],
      down(s, h, { side }) { take(s, h); h.from = h[side].tip.position.y + s[side === 'one' ? 'm1' : 'm2'] * G * h.F; },
      move(s, h, y, { key }) { s[key] = min(20, max(0.1, round(((h.from - y) / (G * h.F)) * 10) / 10)); },
      up(s, h) { h.held = false; pace(s); s.t = 0; s.run.playing = true; },
    },
  },
  sliders: [
    ['m1', 'Mass 1, left or on the table (kg)', [0.1, 20, 0.1], CSS.blue],
    ['m2', 'Mass 2, hanging on the right (kg)', [0.1, 20, 0.1], CSS.blue],
    ['mu', 'Friction on the table, μ (static and kinetic)', [0, 1, 0.01], CSS.red],
  ],
  set(s, key, x) { s[key] = x; pace(s); s.t = min(s.t, time.end(s)); },
  hidden: (s, key) => key === 'mu' && s.mode === 'atwood',
  note: 'The hanging block runs 1 m from rest. All forces share one scale.',
  ...time,
  pace,
  predictions: [
    {
      id: 'atwood-double',
      scenario: 'atwood',
      ask: String.raw`Double both masses, to $4.00$ and $8.00\ \mathrm{kg}$. What happens to the acceleration and to the tension?`,
      apply(s) { s.m1 *= 2; s.m2 *= 2; },
      watch: [
        { id: 'a', label: 'the acceleration', get: (c) => c.a, mode: 'factor' },
        { id: 'T', label: 'the tension', get: (c) => c.T, mode: 'factor' },
      ],
      expect: { a: 1, T: 2 },
      why: String.raw`The acceleration is $(m_2 - m_1)g/(m_1 + m_2)$: doubling both masses doubles the top and the bottom, so it does not change. The tension is $m_1(g + a)$, and $m_1$ has doubled.`,
    },
    {
      id: 'atwood-hang',
      scenario: 'table',
      ask: String.raw`The $3.00\ \mathrm{kg}$ block hangs from the string. Is the tension in the string equal to its weight, $29.4\ \mathrm{N}$?`,
      apply() {},
      watch: [{ id: 'equal', label: 'the tension equals the hanging weight', get: (c, s) => Math.abs(c.T - s.m2 * G) < 1e-6, mode: 'bool' }],
      expect: { equal: false },
      why: String.raw`If the string pulled up with the full $29.4\ \mathrm{N}$, the hanging block would have no net force and could not speed up. It does speed up, at $3.68\ \mathrm{m/s^2}$, so $T = m_2(g - a) = 18.4\ \mathrm{N}$.`,
    },
    {
      id: 'atwood-rough',
      scenario: 'table',
      ask: String.raw`Roughen the table, from no friction to $\mu = 0.20$. What happens to the acceleration and to the tension?`,
      apply(s) { s.mu = 0.2; },
      watch: [
        { id: 'a', label: 'the acceleration', get: (c) => c.a },
        { id: 'T', label: 'the tension', get: (c) => c.T },
      ],
      mode: 'dir',
      expect: { a: 'smaller', T: 'bigger' },
      why: String.raw`Friction holds the table block back, so the pair speeds up more slowly. The hanging block then needs less net force, $m_2 a$, so the string holds back more of its weight: $T = m_2(g - a)$ grows from 18.4 to 22.1 N.`,
    },
  ],
  recompute(state, computed) {
    const r = solve(state);
    computed.a = r.a;
    computed.T = r.T;
    computed.holds = r.holds;
    computed.W2 = state.m2 * G;
    computed.f = state.mode === 'table' ? (r.holds ? state.m2 * G : state.mu * state.m1 * G) : 0;
    // Speed after the hanging block has dropped 1 m from rest.
    computed.v = Math.sqrt(2 * Math.abs(r.a) * DROP);
  },
  second(state) {
    // Energy over a 1 m drop of block 2, from rest: ½(m₁ + m₂)v² = (work of gravity) − (work of friction).
    const total = state.m1 + state.m2;
    let work;
    if (state.mode === 'atwood') work = (state.m2 - state.m1) * G * DROP;
    else {
      const drive = state.m2 * G;
      const grip = state.mu * state.m1 * G;
      work = drive > grip + 1e-9 ? (drive - grip) * DROP : 0;
    }
    const v = Math.sqrt((2 * Math.abs(work)) / total);
    const a = (Math.sign(work) * v * v) / (2 * DROP);
    // The tension from block 1 alone: it rises (Atwood) or is dragged along (table).
    let T;
    if (state.mode === 'atwood') T = state.m1 * (G + a);
    else T = a > 0 ? state.m1 * a + state.mu * state.m1 * G : state.m2 * G;
    return { a, T, v };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, one, two } = h;
    const table = s.mode === 'table';
    const t = ctx.blind ? 0 : min(time.end(s), max(0, s.t));
    // How far block 2 has gone down, in metres. Negative when it is the one that rises.
    const gone = c.holds ? 0 : 0.5 * c.a * t * t;
    const [W1, W2] = [s.m1 * G, s.m2 * G];
    if (!h.held) h.F = 1.75 / max(W1, W2, c.T);
    const { F } = h;
    const [b1, b2] = [sizeFor(s.m1), sizeFor(s.m2)];
    let p1;
    let p2;
    const { r } = h.wheel;
    h.wheel.o.visible = !table;
    h.small.o.visible = h.top.visible = table;
    if (table) {
      const y = 1.35;
      const edge = 0.95;
      const lift = 0.31 * b1;
      const hub = [edge + 0.42, y + lift - h.small.r];
      p1 = [-2.25 + gone * K, y + lift];
      p2 = [hub[0] + h.small.r, 0.05 - gone * K];
      h.top.position.set((edge - 3.7) / 2, y - 0.09, -0.1);
      h.top.scale.x = edge + 3.7;
      h.frame.draw([[-3.4, y - 0.16], [-3.4, -3.3]], [[edge - 0.35, y - 0.16], [edge - 0.35, -3.3]], [[edge, y - 0.1], hub]);
      h.small.place(...hub, (-gone * K) / h.small.r);
      h.rope.draw([[p1[0] + 0.31 * b1, y + lift], ...arc(...hub, h.small.r, PI / 2, 0, 12), [p2[0], p2[1] + 0.31 * b2]], gone * K);
      // Bristles where the table is rough.
      h.rough.draw(...(s.mu > 0 ? Array.from({ length: 26 }, (_, i) => [[-3.5 + i * 0.165, y - 0.02], [-3.44 + i * 0.165, y + 0.05]]) : []));
    } else {
      const hub = [0, 2.15];
      p1 = [-r, -0.55 + gone * K];
      p2 = [r, -0.55 - gone * K];
      h.frame.draw([[-1.2, 3.65], [1.2, 3.65]], [[0, 3.65], hub]);
      h.rough.draw();
      h.wheel.place(...hub, (-gone * K) / r);
      h.rope.draw([[p1[0], p1[1] + 0.31 * b1], [p1[0], hub[1]], ...arc(...hub, r, PI, 0, 30), [p2[0], hub[1]], [p2[0], p2[1] + 0.31 * b2]], gone * K);
    }
    for (const [o, m, q, b, W, sign] of [[one, s.m1, p1, b1, W1, 1], [two, s.m2, p2, b2, W2, -1]]) {
      o.block.place(...q, 0, b);
      const at = v3(...q, 0.5);
      const flat = table && o === one;
      const out = flat ? -1 : o === one ? -1 : 1;
      put(o.W, at, -PI / 2, W, F, `mg ${fmt(W, 3)} N`, v3(out * 0.8, -0.1, 0));
      o.tip.position.set(q[0], q[1] - W * F, 0.52);
      o.hold.visible = !ctx.blind;
      put(o.T, at, flat ? 0 : PI / 2, c.T, F, `T ${fmt(c.T, 3)} N`, flat ? v3(0.35, 0.3, 0) : v3(out * 0.7, 0.05, 0));
      const net = m * c.a * sign;
      const free = flat ? v3(q[0] - 1.25, q[1] + 0.8, 0.5) : v3(q[0] + out * 0.72, q[1] + (net > 0 ? -0.2 : 0.2), 0.5);
      put(o.ma, free, flat ? 0 : net > 0 ? PI / 2 : -PI / 2, abs(net), F, `ma ${fmt(abs(net), 3)}`, flat ? v3(0.4, 0.28, 0) : v3(out * 0.62, 0, 0));
      stage.say(o.tag, `${fmt(m, 3)} kg`);
      o.tag.position.set(q[0] + (flat ? -0.95 : out * -0.78), q[1], 0);
    }
    if (table) {
      const at = v3(...p1, 0.5);
      put(h.N, at, PI / 2, W1, F, `N ${fmt(W1, 3)} N`, v3(-0.7, 0, 0));
      put(h.f, v3(p1[0] - 0.31 * b1, 1.42, 0.5), PI, c.f, F, `friction ${fmt(c.f, 3)} N`, v3(-0.1, -0.35, 0));
    } else { h.N.hide(); h.f.hide(); }
    // Where the pull on the hanging block would end if it matched the weight.
    const y = p2[1] + W2 * F;
    h.level.set([p2[0] - 0.24, y, 0.55], [p2[0] + 0.24, y, 0.55]);
    tags.level.position.set(p2[0] + 1.25, y + 0.24, 0);
    stage.show(tags.level, abs(c.T - W2) * F > 0.12);
    tags.hint.position.set(p2[0] + 1.05, p2[1] - W2 * F - 0.1, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [{ object: one.block.o, r: 0.25 }, { object: two.block.o, r: 0.25 }];
  },
  law(state) {
    if (state && state.mode === 'table') {
      return [String.raw`T - \mu m_1 g = m_1 a,\qquad m_2 g - T = m_2 a`, String.raw`a = \dfrac{(m_2 - \mu m_1)g}{m_1 + m_2}`];
    }
    return [String.raw`T - m_1 g = m_1 a,\qquad m_2 g - T = m_2 a`, String.raw`a = \dfrac{(m_2 - m_1)g}{m_1 + m_2},\qquad T = \dfrac{2m_1m_2 g}{m_1 + m_2}`];
  },
  readoutCells(state, computed) {
    return [
      ['Acceleration', `${fmt(computed.a)} m/s²`],
      ['Tension', `${fmt(computed.T)} N`],
      ['Hanging weight, m₂g', `${fmt(computed.W2)} N`],
      ['Speed after a 1 m drop', `${fmt(computed.v)} m/s`],
      ...(state.mode === 'table' ? [['Friction on the table block', `${fmt(computed.f)} N${computed.holds ? ', static: it holds' : ''}`]] : []),
    ];
  },
  coach(state, computed) {
    const body = [
      String.raw`Draw each block on its own. The string pulls both with the same $T$, because it and the pulley have no mass and no friction. Newton's second law for each block gives two equations in $a$ and $T$.`,
      computed.holds
        ? String.raw`Nothing moves, so nothing accelerates, and the string holds the hanging block's full weight: $T = m_2 g = ${fmt(computed.T, 4)}$ N.`
        : String.raw`The hanging block speeds up, so the string cannot pull with its whole weight: $T = m_2(g - a) = ${fmt(computed.T, 4)}$ N, against $m_2 g = ${fmt(computed.W2, 4)}$ N. Setting $T = m_2 g$ would leave it no net force.`,
      String.raw`<b>What the model leaves out.</b> A real pulley has mass and turns, so it takes some of the force: Unit 6 adds that. A real string stretches a little, and the axle has friction.`,
    ];
    return { title: 'Tension is not the hanging weight', body };
  },
});

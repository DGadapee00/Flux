/**
 * Shows that momentum is conserved for every one-dimensional collision, that the kinetic energy
 * lost grows as the bodies stick more, and that equal masses with one at rest exchange velocities
 * when the collision is elastic.
 *
 * Closed form from momentum and the restitution. The check solves the same two equations by
 * eliminating one unknown, and checks the lost energy against ½μ(1−e²)v_rel².
 */
import { kineticEnergy } from '@flux/subjects/mechanics/energy.js';
import { collide1D, impactLoss } from '@flux/subjects/mechanics/momentum.js';
import { createLines, sizeOf } from '@flux/shells/scene/bodies.js';
import { clock } from '@flux/shells/scene/clock.js';
import { PURPLE, WHITE, createAim, take } from '@flux/shells/scene/parts.js';
import { CSS, M, createStage } from '@flux/shells/scene/stage.js';
import { createBody, v3 } from '../scene/bodies.js';
import { createBars } from '../scene/charts.js';
import { defineScene } from '../scene/lab.js';
import { fmt } from './define.js';

const { abs, max, min, round, sign } = Math;

const scenarios = [
  { id: 'exchange', short: 'Equal', name: 'Equal masses, elastic', m1: 2, m2: 2, u1: 4, u2: 0, e: 1 },
  { id: 'stick', short: 'They stick', name: 'Equal masses, they stick', m1: 2, m2: 2, u1: 4, u2: 0, e: 0 },
  { id: 'heavy', short: 'Heavy target', name: 'Heavy target, elastic', m1: 2, m2: 6, u1: 4, u2: 0, e: 1 },
];

/** The run has a unit of time before the hit and another after it. `REACH` is how far the fastest cart goes in one. */
const time = clock({ end: () => 2, watch: 5 });
const REACH = 2.7;
const TRACK = 1.75;
const FLOOR = -3.0;
const TALL = 2.5;

function build(ctx) {
  const stage = createStage(ctx);
  const [one, two] = [[M.blue, CSS.blue], [M.gold, CSS.gold]];
  const cm = stage.bead(0.08, M.purple || 0xb58bc8);
  return {
    stage, cm, carts: [createBody(stage, 'trolley', 0x3f8fb5), createBody(stage, 'trolley', 0xb98436)],
    track: createLines(stage, { width: 5, opacity: 0.8, most: 1 }), stem: createLines(stage, { color: 0xb58bc8, width: 1.6, opacity: 0.8, answer: true, most: 1 }),
    aims: [createAim(stage, { color: M.white, css: WHITE, rank: 9 }), createAim(stage, { color: M.white, css: WHITE, rank: 8 })],
    out: [stage.force(M.white, WHITE, 9), stage.force(M.white, WHITE, 8)],
    p: createBars(stage, [['1', ...one], ['2', ...two], ['1', ...one], ['2', ...two]], { w: 0.5 }),
    K: createBars(stage, [['1', ...one], ['2', ...two], ['1', ...one], ['2', ...two], ['lost', M.red, CSS.red]], { w: 0.5 }),
    level: createLines(stage, { color: M.teal, width: 2.4, opacity: 0.95, answer: true, most: 1 }), levelK: createLines(stage, { color: M.white, width: 1.8, opacity: 0.7, answer: true, most: 1 }),
    tags: {
      n: ['1', '2'].map((t, i) => stage.tag(t, { cls: 'name', color: [CSS.blue, CSS.gold][i], rank: 6 })),
      cm: stage.tag('center of mass', { cls: 'part', color: PURPLE, rank: 5, answer: true }),
      heads: [['momentum (kg·m/s)', -2.3], ['kinetic energy (J)', 2.05]].map(([t, x]) => stage.tag(t, { cls: 'part', rank: 7, x, y: 0.42 })),
      sides: [['before', -3.15], ['after', -1.45], ['before', 0.9], ['after', 2.8]].map(([t, x]) => stage.tag(t, { cls: 'part', rank: 5, x, y: FLOOR - 0.72 })),
      p: stage.tag('', { cls: 'part', color: CSS.teal, rank: 8, answer: true }),
      warn: stage.tag('Cart 1 never catches cart 2', { cls: 'live', rank: 9, x: 0, y: 0.75 }),
      hint: stage.tag('Drag a starting arrow', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'collide', exam: 'u5', title: 'Collisions', scenarios,
  hint: 'Slide the restitution from 1 (elastic) to 0 (they stick). The momentum adds to the same total either way.',
  scene: {
    views: { side: { label: 'Side', flat: true, dir: [0, 0, 1], at: [0, -0.05, 0], w: 4.15, h: 4.1 } },
    hand: {
      parts: (h) => h.aims.map((a, i) => ({ grip: a.grip, axis: 'x', key: `u${i + 1}` })),
      down(s, h) { take(s, h); s.t = 0; },
      move(s, h, x, { key }) {
        const i = key === 'u1' ? 0 : 1;
        s[key] = min(12, max(-8, round(((x - h.from[i]) / h.unit) * 10) / 10));
      },
      up(s, h) { h.held = false; s.t = 0; time.pace(s); s.run.playing = true; },
    },
  },
  sliders: [
    ['e', 'Restitution e', [0, 1, 0.01]],
    ['m1', 'Mass of cart 1 (kg)', [0.01, 20, 0.01], CSS.blue],
    ['m2', 'Mass of cart 2 (kg)', [0.01, 20, 0.01], CSS.gold],
    ['u1', 'Velocity of cart 1 (m/s)', [-8, 12, 0.01], CSS.blue],
    ['u2', 'Velocity of cart 2 (m/s)', [-8, 12, 0.01], CSS.gold],
  ],
  ...time,
  predictions: [
    {
      id: 'collide-stick',
      scenario: 'exchange',
      ask: 'Drop the restitution from 1 to 0, so the masses stick. What happens to the kinetic energy lost?',
      apply(s) { s.e = 0; },
      watch: [
        { id: 'lost', label: 'the kinetic energy lost', get: (c) => c.lost },
      ],
      mode: 'dir',
      expect: { lost: 'bigger' },
      why: String.raw`An elastic collision keeps the kinetic energy, so the loss is zero. Sticking throws away the motion relative to the center of mass, which is the most this collision can lose. Momentum is conserved in both.`,
    },
    {
      id: 'collide-speed',
      scenario: 'exchange',
      ask: 'Double the incoming speed. Leave the collision elastic. What happens to the target’s final speed, and to the kinetic energy?',
      apply(s) { s.u1 *= 2; },
      watch: [
        { id: 'v2', label: 'the target\'s final speed', get: (c) => c.v2, mode: 'factor' },
        { id: 'K', label: 'the kinetic energy afterward', get: (c) => c.K, mode: 'factor' },
      ],
      expect: { v2: 2, K: 4 },
      why: String.raw`Every velocity in this collision scales with the incoming speed, so the target leaves twice as fast. Kinetic energy scales with the square of the speed, so it becomes four times as large.`,
    },
    {
      id: 'collide-heavy',
      scenario: 'exchange',
      ask: 'Make the target three times as heavy. Keep the collision elastic. What happens to the incoming mass’s final velocity?',
      apply(s) { s.m2 = 6; },
      watch: [
        { id: 'v1', label: 'the incoming mass\'s final velocity', get: (c) => c.v1, mode: 'dir', signed: true },
      ],
      expect: { v1: 'smaller' },
      why: String.raw`Equal masses exchange velocities, so the incoming mass stops. A heavier target sends it back, and the velocity changes sign.`,
    },
  ],
  recompute(state, computed) {
    const hit = collide1D(state.m1, state.m2, state.u1, state.u2, state.e);
    const K0 = kineticEnergy(state.m1, state.u1) + kineticEnergy(state.m2, state.u2);
    const K = kineticEnergy(state.m1, hit.v1) + kineticEnergy(state.m2, hit.v2);
    computed.v1 = hit.v1;
    computed.v2 = hit.v2;
    computed.K0 = K0;
    computed.K = K;
    computed.lost = K0 - K;
    computed.p0 = state.m1 * state.u1 + state.m2 * state.u2;
    computed.p = state.m1 * hit.v1 + state.m2 * hit.v2;
  },
  second(state) {
    const { m1, m2, u1, u2, e } = state;
    const p = m1 * u1 + m2 * u2;
    const rel = e * (u1 - u2);
    const det = m1 + m2;
    const v1 = (p - m2 * rel) / det;
    const v2 = (p + m1 * rel) / det;
    const K0 = 0.5 * m1 * u1 * u1 + 0.5 * m2 * u2 * u2;
    const K = 0.5 * m1 * v1 * v1 + 0.5 * m2 * v2 * v2;
    return { v1, v2, K0, K, lost: impactLoss(m1, m2, u1, u2, e), p0: p, p: m1 * v1 + m2 * v2 };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags } = h;
    const meet = s.u1 > s.u2;
    const t = ctx.blind ? 0 : min(2, max(0, s.t));
    const tau = meet ? t - 1 : t;
    const after = meet && tau > 0;
    const top = max(1e-30, abs(s.u1), abs(s.u2), ...(meet ? [abs(c.v1), abs(c.v2)] : []));
    if (!h.held) h.unit = 1.25 / max(1e-30, abs(s.u1), abs(s.u2), abs(c.v1), abs(c.v2));
    const k = REACH / top;
    const big = max(s.m1, s.m2);
    const size = [s.m1, s.m2].map((m) => max(0.62, 1.2 * Math.cbrt(m / big)));
    const v = after ? [c.v1, c.v2] : [s.u1, s.u2];
    h.track.draw([[-4.05, TRACK], [4.05, TRACK]]);
    const place = [];
    v.forEach((u, i) => {
      const x = (i ? 0.5 : -0.5) * size[i] + k * u * tau;
      place.push(x);
      const seen = abs(x) < 4.05;
      h.carts[i].o.visible = seen;
      h.carts[i].place(x, TRACK + 0.03, 0, size[i]);
      h.carts[i].roll(x / (0.07 * size[i]));
      stage.show(tags.n[i], seen);
      tags.n[i].position.set(x, TRACK - 0.26, 0);
      const y = TRACK + 0.62 * size[i] + 0.3 + (i ? 0.42 : 0);
      // The arrow for the start stays where the cart set off, so it can be held at any time.
      const before = [s.u1, s.u2][i];
      h.from ||= [0, 0];
      if (!h.held) h.from[i] = max(-3.9, min(3.9, (i ? 0.5 : -0.5) * size[i] + (meet ? -k * before : 0)));
      h.aims[i].set(v3(h.from[i], i ? 3.2 : 3.6, 0.3), v3(before * h.unit, 0, 0), `${fmt(before, 3)} m/s`, [0, 0.25, 0]);
      h.aims[i].hold(!ctx.blind);
      if (after && seen) h.out[i].set(v3(x, y, 0.3), v3(sign(u) || 1, 0, 0), abs(u) * h.unit, `${fmt(abs(u) < 1e-9 * top ? 0 : u, 3)} m/s`, v3(0, 0.27, 0)); else h.out[i].hide();
    });
    const X = (s.m1 * place[0] + s.m2 * place[1]) / (s.m1 + s.m2);
    h.cm.position.set(X, TRACK - 0.52, 0.1);
    h.cm.visible = abs(X) < 4;
    h.stem.draw([[X, TRACK - 0.05, 0.1], [X, TRACK - 0.52, 0.1]]);
    h.stem.o.visible = h.cm.visible;
    tags.cm.position.set(X, TRACK - 0.78, 0);
    stage.show(tags.cm, h.cm.visible);
    stage.show(tags.warn, !meet && !ctx.blind);

    // Two stacks each time: cart 2 starts where cart 1 ends, so the far end is the total.
    const stack = (a, b, x) => [{ x, from: 0, to: a, text: fmt(a, 3) }, { x: x + 0.6, from: a, to: a + b, text: fmt(b, 3) }];
    const later = (rows) => rows.map((r) => ({ ...r, off: !after }));
    const [a, b, a2, b2] = [s.m1 * s.u1, s.m2 * s.u2, s.m1 * c.v1, s.m2 * c.v2];
    const levels = [0, a, a + b, ...(meet ? [a2, a2 + b2] : [])];
    const [lo, hi] = [min(...levels), max(...levels)];
    const kp = TALL / max(1e-30, hi - lo);
    const y0 = FLOOR - lo * kp;
    const clean = (rows) => rows.map((r) => ({ ...r, text: fmt(abs(r.to - r.from) < 1e-9 * (hi - lo) ? 0 : r.to - r.from, 3) }));
    h.p.draw([...clean(stack(a, b, -3.45)), ...later(clean(stack(a2, b2, -1.75)))], { y: y0, k: kp, x: [-3.9, -0.7], under: FLOOR - 0.3, join: true });
    h.level.draw([[-3.9, y0 + (a + b) * kp, 0.04], [-0.7, y0 + (a + b) * kp, 0.04]]);
    stage.say(tags.p, `total ${fmt(c.p0, 3)}`);
    tags.p.center.set(0, 0.5);
    tags.p.position.set(-0.66, y0 + (a + b) * kp, 0);
    const [K1, K2, L1, L2] = [kineticEnergy(s.m1, s.u1), kineticEnergy(s.m2, s.u2), kineticEnergy(s.m1, c.v1), kineticEnergy(s.m2, c.v2)];
    const kK = TALL / max(1e-60, c.K0);
    const lost = abs(c.lost) < 1e-9 * c.K0 ? 0 : c.lost;
    const energy = [...stack(K1, K2, 0.6), ...later([...stack(L1, L2, 2.2), { x: 3.4, from: L1 + L2, to: L1 + L2 + lost, text: fmt(lost, 3) }])];
    h.K.draw(energy.map((r) => ({ ...r, text: fmt(abs(r.to - r.from) < 1e-9 * c.K0 ? 0 : r.to - r.from, 3) })), { y: FLOOR, k: kK, x: [0.2, 3.8], under: FLOOR - 0.3, join: true });
    h.levelK.draw([[0.2, FLOOR + TALL, 0.04], [3.8, FLOOR + TALL, 0.04]]);
    for (const i of [1, 3]) stage.show(tags.sides[i], after);
    tags.hint.position.set(2.3, 3.8, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && meet);
    return [];
  },
  law() {
    return [String.raw`m_1 u_1 + m_2 u_2 = m_1 v_1 + m_2 v_2`, String.raw`v_2 - v_1 = e\,(u_1 - u_2)`];
  },
  readoutCells(_state, computed) {
    return [
      ['Velocity of mass 1 after', `${fmt(computed.v1)} m/s`],
      ['Velocity of mass 2 after', `${fmt(computed.v2)} m/s`],
      ['Momentum before', `${fmt(computed.p0)} kg·m/s`],
      ['Momentum after', `${fmt(computed.p)} kg·m/s`],
      ['Kinetic energy before', `${fmt(computed.K0)} J`],
      ['Kinetic energy after', `${fmt(computed.K)} J`],
      ['Kinetic energy lost', `${fmt(computed.lost)} J`],
    ];
  },
  coach(state) {
    return {
      title: 'Restitution',
      body: [
        String.raw`$e = 1$ keeps the kinetic energy. $e = 0$ means the two masses leave together. Between those, momentum is kept and some kinetic energy is not.`,
        state.m1 === state.m2 && state.u2 === 0 && state.e === 1
          ? 'Equal masses, target at rest, elastic: they exchange velocities. The incoming mass stops.'
          : 'The centre-of-mass velocity does not change. Only the motion relative to it can be lost.',
      ],
    };
  },
});

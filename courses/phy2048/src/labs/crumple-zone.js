/**
 * Application lab: a driver stopped by a seatbelt, and the same driver stopped by the steering wheel.
 * Shows that the same change of momentum over a longer time cuts the average force.
 *
 * F = Δp/Δt for a stop from v to rest. The check is the work–energy view: the average force times
 * the stopping distance equals ½mv², with the distance read by stepping a constant acceleration.
 * Numbers from OpenStax University Physics Vol. 1 §9.2, "The Benefits of Impulse": 27 m/s, weight
 * 860 N, 2.5 s against 0.20 s. The book uses g = 9.80 and prints 948 N and 1.185 × 10⁴ N.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { clock } from '@flux/shells/scene/clock.js';
import { WHITE, createArea, createRuler, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createBody, v3 } from '../scene/bodies.js';
import { defineScene, shortUnit, watchSpeed } from '../scene/lab.js';
import { fmt } from './define.js';

const { abs, max, min } = Math;
const BOOK_M = 860 / G;

const scenarios = [
  { id: 'belt', short: 'Seat belt', name: 'Seatbelt and airbag: stopped from 27 m/s in 2.5 s', m: BOOK_M, v: 27, T: 2.5 },
  { id: 'wheel', short: 'Steering wheel', name: 'Steering wheel: the same stop in 0.20 s', m: BOOK_M, v: 27, T: 0.2 },
];

function closed(state) {
  const J = -state.m * state.v;
  const F = J / state.T;
  const K = 0.5 * state.m * state.v * state.v;
  return { J, F, d: (state.v * state.T) / 2, K, a: F / state.m, m: state.m };
}

/** Step a constant acceleration to a stop, and read the distance. The force is mΔv/Δt. */
function stepped(state) {
  const a = -state.v / state.T;
  const n = 4000;
  const dt = state.T / n;
  let x = 0;
  let vel = state.v;
  let J = 0;
  const F = state.m * a;
  for (let i = 0; i < n; i += 1) {
    const vm = vel + 0.5 * a * dt;
    x += vm * dt;
    vel += a * dt;
    J += F * dt;
  }
  const K = 0.5 * state.m * state.v * state.v;
  return { J, F, d: K / Math.abs(F), K, a, m: state.m, x };
}

/** The car rolls in at full speed for a while before the stop begins. */
const LEAD = 0.25;
const base = clock({ end: (s) => (1 + LEAD) * s.T });
const time = { ...base, pace(s) { s.run.speed = watchSpeed(base.end(s), 3.5, 5); } };
const ROAD = 1.95;
const [LOW, HIGH] = [-3.2, 0.1];

function build(ctx) {
  const stage = createStage(ctx);
  const knob = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), new THREE.MeshBasicMaterial({ color: M.gold })), true);
  const area = (color, opacity) => createArea(stage, { n: 2, color, opacity });
  return {
    stage, knob, hold: grip(knob, 0.5),
    car: createBody(stage, 'carOpen', 0x4f86a8), ghost: createLines(stage, { width: 1.6, opacity: 0.4, most: 6 }),
    ruler: createRuler(stage, { x: [-3.6, 3.7], y: ROAD, name: 'x', unit: 'm' }),
    span: createLines(stage, { color: M.white, width: 2, opacity: 0.8, answer: true, most: 4 }),
    byT: createWindow(stage, { x: { name: 'time', unit: 's', at: [-3.35, -0.35], n: 4 }, y: { name: 'force', unit: 'N', at: [LOW, HIGH], n: 4, color: CSS.gold } }),
    byX: createWindow(stage, { x: { name: 'distance', unit: 'm', at: [1.0, 3.9], n: 4 }, y: { name: 'force', unit: 'N', at: [LOW, HIGH], n: 4, color: CSS.gold } }),
    p: [area(M.teal, 0.45), area(M.teal, 0.12)], K: [area(M.white, 0.42), area(M.white, 0.1)],
    line: createLines(stage, { color: M.gold, width: 3.2, opacity: 1, answer: true, most: 6 }), hyper: createLines(stage, { color: M.gold, width: 1.6, opacity: 0.5, answer: true, most: 80 }),
    F: stage.force(M.gold, CSS.gold, 9), v: stage.force(M.white, WHITE, 8),
    tags: {
      d: stage.tag('', { cls: 'part', rank: 8, answer: true }),
      p: stage.tag('', { cls: 'part', color: CSS.teal, rank: 7, answer: true }), K: stage.tag('', { cls: 'part', rank: 7, answer: true }),
      F: stage.tag('', { cls: 'live', rank: 9, answer: true }),
      hint: stage.tag('Drag the gold dot: every spot takes away the same momentum', { cls: 'hint', rank: 10 }),
    },
    offered: true, unit: '',
  };
}

export default defineScene({
  id: 'crumple-zone', exam: 'u5', title: 'Crumple zone', app: true, scenarios,
  hint: 'The same change of momentum, spread over a longer time, takes a smaller force.',
  scene: {
    views: { side: { label: 'Side', flat: true, dir: [0, 0, 1], at: [0.05, -0.15, 0], w: 4.15, h: 4.2 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'x', key: 'T' }],
      down(s, h) { take(s, h); s.t = time.end(s); },
      move(s, h, x) {
        const least = (s.m * s.v) / h.byT.range.y[1];
        s.T = max(0.05, least, Number(min(4, h.byT.range.x[1], h.byT.inv('x', x)).toPrecision(2)));
        s.t = time.end(s);
      },
      up(s, h) { h.held = false; s.t = 0; time.pace(s); s.run.playing = true; },
    },
  },
  sliders: [
    ['T', 'Stopping time (s)', [0.05, 4, 0.05], CSS.gold],
    ['v', 'Speed (m/s)', [5, 40, 0.1]],
    ['m', 'Mass (kg)', [40, 120, 0.1]],
  ],
  set(s, key, x) { const share = s.t / time.end(s); s[key] = x; s.t = share * time.end(s); time.pace(s); },
  ...time,
  predictions: [
    {
      id: 'crumple-time',
      scenario: 'belt',
      ask: 'Take twice as long to stop, from the same speed. What happens to the average force, and to the stopping distance?',
      apply(s) { s.T *= 2; },
      watch: [
        { id: 'F', label: 'the average force', get: (c) => Math.abs(c.F), mode: 'factor' },
        { id: 'd', label: 'the stopping distance', get: (c) => c.d, mode: 'factor' },
      ],
      expect: { F: 0.5, d: 2 },
      why: String.raw`Impulse is $F\Delta t = \Delta p$. The change of momentum is fixed, so twice the time halves the force. A steady stop covers $d = v\Delta t/2$, so the distance doubles.`,
    },
    {
      id: 'crumple-speed',
      scenario: 'belt',
      ask: 'Double the speed, and stop in the same time. What happens to the average force, and to the kinetic energy?',
      apply(s) { s.v *= 2; },
      watch: [
        { id: 'F', label: 'the average force', get: (c) => Math.abs(c.F), mode: 'factor' },
        { id: 'K', label: 'the kinetic energy', get: (c) => c.K, mode: 'factor' },
      ],
      expect: { F: 2, K: 4 },
      why: String.raw`$\Delta p = mv$, so the force doubles with the speed. Kinetic energy scales with the square of the speed, so it becomes four times as large.`,
    },
    {
      id: 'crumple-wheel',
      scenario: 'belt',
      ask: 'Stop in 0.20 s instead, against the wheel. Is the average force more than ten times the driver’s weight?',
      apply(s) { s.T = 0.2; },
      watch: [{ id: 'heavy', label: 'force above ten weights', get: (c, s) => Math.abs(c.F) > 10 * s.m * G, mode: 'bool' }],
      expect: { heavy: true },
      why: String.raw`The seatbelt stop is about one weight. The wheel stop is $2.5/0.20 = 12.5$ times shorter, so the force is 12.5 times larger: about 14 weights.`,
    },
  ],
  recompute(state, computed) {
    Object.assign(computed, closed(state));
  },
  second(state) {
    const r = stepped(state);
    delete r.x;
    return r;
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, byT, byX } = h;
    const t = (ctx.blind ? 0 : min(time.end(s), max(0, s.t))) - LEAD * s.T;
    const a = -s.v / s.T;
    const now = min(s.T, max(0, t));
    const x = t < 0 ? s.v * t : s.v * now + 0.5 * a * now * now;
    const v = t < 0 ? s.v : max(0, s.v + a * now);
    if (!h.held) h.ruler.fit(-0.52 * c.d, 1.12 * c.d);
    const X = (q) => min(4.6, h.ruler.X(q));
    const size = min(1.5, max(0.75, 4.4 * (7.3 / (1.64 * c.d))));
    h.car.place(X(x), ROAD + 0.03, 0, size);
    h.car.roll((x * 7.3) / (1.64 * c.d) / (0.085 * size));
    h.car.o.visible = h.ruler.X(x) < 4.2;
    const seat = v3(X(x) - 0.08 * size, ROAD + 0.03 + 0.32 * size, 0.5);
    const F = abs(c.F);
    if (!h.held) h.long = 1.5 / max(F, 4 * s.m * G);
    h.F.set(seat, v3(-1, 0, 0), t >= 0 && v > 0 ? min(1.9, F * h.long) : 0, `${fmt(F, 3)} N`, v3(-0.25, 0.27, 0));
    h.v.set(v3(X(x), ROAD + 0.68 * size, 0.3), v3(1, 0, 0), (1.3 * v) / s.v, `${fmt(v, 3)} m/s`, v3(0.1, 0.27, 0));
    const y = ROAD - 0.62;
    h.span.draw([[X(0), y], [X(c.d), y]], [[X(0), y - 0.09], [X(0), y + 0.09]], [[X(c.d), y - 0.09], [X(c.d), y + 0.09]]);
    stage.say(tags.d, `it stops in ${fmt(c.d, 3)} m`);
    tags.d.position.set((X(0) + X(c.d)) / 2, y - 0.24, 0);

    // One force, two areas: over time it is the momentum, over distance the energy.
    if (!h.held) {
      const u = shortUnit(F, 'N');
      if (u.unit !== h.unit) { h.unit = u.unit; byT.label({ y: u }); byX.label({ y: u }); }
      byT.fit({ x: [0, 1.7 * s.T], y: [0, 1.6 * F] });
      byX.fit({ x: [0, 1.7 * c.d], y: [0, 1.6 * F] });
    }
    byT.face(ctx); byX.face(ctx);
    const box = (w, areas, done, end) => {
      const cap = min(w.at.x[1], w.X(end));
      const Y = min(HIGH, w.Y(F));
      areas[0].draw((q) => [w.X(0) + q * (min(cap, w.X(done)) - w.X(0)), LOW, Y, 0.02]);
      areas[1].draw((q) => [min(cap, w.X(done)) + q * (cap - min(cap, w.X(done))), LOW, Y, 0.02]);
      return [[w.X(0), Y, 0.04], [cap, Y, 0.04], [cap, LOW, 0.04]];
    };
    h.line.draw(box(byT, h.p, now, s.T), box(byX, h.K, max(0, x), c.d));
    const pts = Array.from({ length: 60 }, (_, i) => { const q = byT.range.x[1] * (0.02 + (0.98 * i) / 59); return [byT.X(q), byT.Y((s.m * s.v) / q), 0.03]; }).filter(([, q]) => q <= HIGH);
    h.hyper.draw(pts);
    h.knob.position.set(min(byT.at.x[1], byT.X(s.T)), min(HIGH, byT.Y(F)), 0.06);
    h.knob.visible = h.hold.visible = !ctx.blind;
    stage.say(tags.p, `area ${fmt(abs(c.J), 3)} N·s = mv`);
    tags.p.center.set(0, 0.5);
    tags.p.position.set(byT.X(0) + 0.06, min(HIGH, byT.Y(F)) + 0.2, 0.05);
    stage.say(tags.K, `area ${fmt(c.K, 3)} J = ½mv²`);
    tags.K.center.set(0, 0.5);
    tags.K.position.set(byX.X(0) + 0.06, min(HIGH, byX.Y(F)) + 0.2, 0.05);
    stage.say(tags.F, `${fmt(F / (s.m * G), 3)} times the driver’s weight`);
    tags.F.position.set(0.05, 3.3, 0);
    tags.hint.position.set(0.05, 3.8, 0);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law: () => [String.raw`F_{\mathrm{avg}} = \dfrac{\Delta p}{\Delta t}`, String.raw`F_{\mathrm{avg}}\,d = \tfrac12 mv^2`],
  readoutCells(state, computed) {
    return [
      ['Average force', `${fmt(computed.F)} N`],
      ['Stopping distance', `${fmt(computed.d)} m`],
      ['Impulse', `${fmt(computed.J)} N·s`],
      ['Kinetic energy', `${fmt(computed.K)} J`],
      ['Mass', `${fmt(computed.m)} kg`],
      ['Acceleration', `${fmt(computed.a)} m/s²`],
      ['Force, in weights', fmt(Math.abs(computed.F) / (state.m * G), 3)],
    ];
  },
  coach(state, computed) {
    const weights = Math.abs(computed.F) / (state.m * G);
    return {
      title: 'Spread the same impulse',
      body: [
        String.raw`Stopping from $${fmt(state.v)}$ m/s changes the momentum by $${fmt(computed.J)}$ N·s. Over $${fmt(state.T)}$ s the average force is $${fmt(computed.F)}$ N, about $${fmt(weights, 3)}$ times the weight.`,
        String.raw`The car travels $${fmt(computed.d)}$ m while it stops. The force times that distance equals the kinetic energy, $${fmt(computed.K)}$ J.`,
        String.raw`<b>What the model leaves out.</b> A real stop is not one constant force. The belt, the airbag and the crumple zone share it, and the body is not a single mass.`,
      ],
    };
  },
});

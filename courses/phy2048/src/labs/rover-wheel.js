/**
 * Application lab: one wheel from the Curiosity rover, rolling without slipping
 * down a basin.
 * Shows the speed at the bottom from energy, with the rotational share, and
 * how a slide with no friction is faster because nothing is stored in the spin.
 *
 * Numbers from OpenStax University Physics Vol. 1 §11.1, "Curiosity Rover":
 * radius 25 cm, mass 5 kg, a 25 m drop, Mars g = 3.71 m/s², modeled as a hoop.
 * The book prints 9.63 m/s.
 */
import { inertiaDisk, inertiaHoop, inertiaSphere, rollingSpeed } from '@flux/subjects/mechanics/rotation.js';
import { createBlock, createLines } from '@flux/shells/scene/bodies.js';
import { clock } from '@flux/shells/scene/clock.js';
import { PURPLE, WHITE, take } from '@flux/shells/scene/parts.js';
import { CSS, M, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createFace, createRoller, paint, v3 } from '../scene/bodies.js';
import { createBars } from '../scene/charts.js';
import { defineScene, watchSpeed } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, cos, max, min, round, sin, sqrt } = Math;

const SHAPES = [['hoop', 'Thin hoop'], ['disk', 'Solid disk'], ['sphere', 'Solid sphere'], ['slide', 'Slides, no friction']];
const base = { shape: 'hoop', m: 5, R: 0.25, h: 25, g: 3.71, theta: 20, t: 0 };
const scenarios = [
  { ...base, id: 'mars', short: 'On Mars', name: 'Curiosity’s wheel, a hoop, 25 m down on Mars' },
  { ...base, id: 'slide', short: 'It slides', name: 'The same drop with no friction, so it slides', shape: 'slide' },
  { ...base, id: 'earth', short: 'On Earth', name: 'The same hoop dropped 25 m on Earth', g: 9.81 },
];

function moment(state) {
  if (state.shape === 'disk') return inertiaDisk(state.m, state.R);
  if (state.shape === 'sphere') return inertiaSphere(state.m, state.R);
  if (state.shape === 'slide') return 0;
  return inertiaHoop(state.m, state.R);
}

function closed(state) {
  const I = moment(state);
  const k = state.shape === 'slide' ? 0 : I / (state.m * state.R * state.R);
  const speed = state.shape === 'slide'
    ? { v: Math.sqrt(2 * state.g * state.h), omega: 0, k: 0 }
    : rollingSpeed({ mass: state.m, radius: state.R, I, height: state.h, g: state.g });
  const Ktrans = 0.5 * state.m * speed.v * speed.v;
  const Krot = 0.5 * (state.shape === 'slide' ? 0 : I) * (speed.omega ** 2);
  return { v: speed.v, omega: speed.omega, k, Ktrans, Krot, I };
}

function stepped(state) {
  const exact = closed(state);
  const th = state.theta * Math.PI / 180;
  const s = state.h / Math.sin(th);
  const a = state.g * Math.sin(th) / (1 + exact.k);
  if (!(a > 0)) return exact;
  const t = Math.sqrt((2 * s) / a);
  const n = 5000;
  const dt = t / n;
  let x = 0;
  let v = 0;
  for (let i = 0; i < n; i += 1) {
    x += v * dt + 0.5 * a * dt * dt;
    v += a * dt;
  }
  const omega = state.shape === 'slide' ? 0 : v / state.R;
  const I = state.shape === 'slide' ? 0 : exact.I;
  return { ...exact, v, omega, Ktrans: 0.5 * state.m * v * v, Krot: 0.5 * I * omega * omega };
}

/** How long the wheel and a block with no friction take over the same slope, from rest. */
const lasts = (s, k) => sqrt((2 * s.h * (1 + k)) / s.g) / sin((s.theta * PI) / 180);
const time = clock({ end: (s) => lasts(s, closed(s).k) });
const pace = (s) => { s.run.speed = watchSpeed(time.end(s), 4, 6); };

const FOOT = [2.55, 0.35];
const LOW = -3.05;
/** Scene units for each metre of drop, so that the slope fills the picture. */
const sizeOf = (s) => min(2.8, 4.8 * Math.tan((s.theta * PI) / 180)) / s.h;

function build(ctx) {
  const stage = createStage(ctx);
  const block = createBlock(stage, { w: 0.62, h: 0.36, d: 0.4 });
  Object.assign(block.o, { material: paint(0x8a857f, { transparent: true, opacity: 0.6 }) });
  const knob = stage.bead(0.11, M.white, false);
  const line = (color, opacity = 1, width = 3.2) => createLines(stage, { color, width, opacity, answer: true, most: 60 });
  return {
    stage, block, wheel: createRoller(stage, { color: 0x9a6b4f, depth: 0.3 }), knob, hold: grip(knob, 0.5),
    soil: createFace(stage, { n: 4, color: 0x6b4230, opacity: 0.55, answer: false }), ground: createLines(stage, { width: 3, opacity: 0.85, most: 4 }), drop: createLines(stage, { color: M.blue, width: 2, opacity: 0.8, most: 40 }),
    v: stage.force(M.white, WHITE, 8), u: stage.force(M.grey, WHITE, 6),
    bars: createBars(stage, [['mgh lost', M.blue, CSS.blue], ['½mv²', M.white, WHITE], ['½Iω²', M.purple, PURPLE]], { w: 0.7 }),
    win: createWindow(stage, { x: { name: 'height fallen', unit: 'm', at: [0.55, 3.75], n: 4 }, y: { name: 'v', unit: 'm/s', at: [-2.9, -0.85], n: 4, secret: true } }),
    roll: line(M.yellow), slide: line(M.white, 0.5, 2.2), dots: [stage.bead(0.08, M.white), stage.bead(0.1, M.yellow)],
    tags: {
      h: stage.tag('', { color: CSS.blue, rank: 9, given: true }), th: stage.tag('', { cls: 'part', rank: 6, given: true }), ghost: stage.tag('slides, no friction', { cls: 'part', rank: 5 }),
      roll: stage.tag('', { cls: 'part', color: CSS.yellow, rank: 7, answer: true }), slide: stage.tag('slides', { cls: 'part', rank: 6, answer: true }), energy: stage.tag('energy of the wheel (J)', { cls: 'part', rank: 6, x: -2.1, y: -0.32 }),
      hint: stage.tag('Drag the top of the slope', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'rover-wheel', exam: 'u7', title: 'Rover wheel', scenarios,
  hint: 'A rolling wheel is slower than a slide down the same drop. Part of the energy is in the spin.',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, 0.15, 0], w: 4.1, h: 4.1 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'y', key: 'h' }],
      down(s, h) { take(s, h); h.K = sizeOf(s); s.t = 0; },
      move(s, h, y) { const top = min(3.2, 6 * Math.tan((s.theta * PI) / 180)); s.h = max(1, round((min(top, max(0.4, y - FOOT[1])) / h.K) * 2) / 2); },
      up(s, h) { h.held = false; pace(s); s.t = 0; s.run.playing = true; },
    },
  },
  choices: [['shape', 'Body', SHAPES]],
  sliders: [
    ['h', 'Drop (m)', [1, 60, 0.5], CSS.blue],
    ['theta', 'Slope (°)', [10, 45, 1]],
    ['g', 'g (m/s²)', [1, 12, 0.01]],
    ['m', 'Mass (kg)', [1, 20, 0.1]],
    ['R', 'Radius (m)', [0.05, 1, 0.01]],
  ],
  set(s, key, x) { s[key] = x; pace(s); s.t = min(s.t, time.end(s)); },
  ...time,
  pace,
  predictions: [
    {
      id: 'rover-drop',
      scenario: 'mars',
      ask: 'Double the drop, and keep the wheel and the planet. What happens to the speed at the bottom?',
      apply(s) { s.h *= 2; },
      watch: [{ id: 'v', label: 'the speed', get: (c) => c.v, mode: 'factor' }],
      factors: [4, 2, 1.414, 1, 0.5],
      expect: { v: 1.414 },
      why: String.raw`$v = \sqrt{2gh/(1+k)}$. Twice the height brings a square root of two, about 1.414, not a factor of two.`,
    },
    {
      id: 'rover-radius',
      scenario: 'mars',
      ask: 'Double the wheel’s radius, at the same mass. What happens to the speed at the bottom?',
      apply(s) { s.R *= 2; },
      watch: [{ id: 'v', label: 'the speed', get: (c) => c.v, mode: 'factor' }],
      expect: { v: 1 },
      why: String.raw`For a hoop, $I = mR^2$, so $k = 1$ at any radius. The speed depends on the drop and on $k$, not on the radius.`,
    },
    {
      id: 'rover-slide',
      scenario: 'mars',
      ask: 'Let the wheel slide with no friction, instead of rolling. What happens to the speed at the bottom?',
      apply(s) { s.shape = 'slide'; },
      watch: [{ id: 'v', label: 'the speed', get: (c) => c.v }],
      mode: 'dir',
      expect: { v: 'bigger' },
      why: String.raw`A slide puts the whole drop into $\frac12 mv^2$. Rolling also fills $\frac12 I\omega^2$, so the center is slower.`,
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
    const { stage, tags, win } = h;
    const slides = s.shape === 'slide';
    const T = time.end(s);
    const t = ctx.blind ? 0 : min(T, max(0, s.t));
    if (!h.held) h.K = sizeOf(s);
    const th = (s.theta * PI) / 180;
    const [ux, uy, nx, ny] = [cos(th), -sin(th), sin(th), cos(th)];
    const tall = h.K * s.h;
    const head = [FOOT[0] - tall / Math.tan(th), FOOT[1] + tall];
    const len = tall / sin(th);
    // The wheel is drawn far larger than the slope would make it, so that its turning shows.
    const r = 0.32;
    const run = len - 2 * r - 0.1;
    const fell = (k) => min(1, (t / lasts(s, k)) ** 2);
    const spot = (f, up) => [head[0] + (r + 0.1 + run * f) * ux + up * nx, head[1] + (r + 0.1 + run * f) * uy + up * ny];
    const f = fell(c.k);
    const W = spot(f, r);
    h.wheel.shape(slides ? 'hoop' : s.shape);
    h.wheel.place(...W, slides ? 0 : -(run * f) / r, r, 0.25);
    const g = fell(0);
    const Q = spot(g, 0.18);
    h.block.place(...Q, -th);
    h.block.o.position.z = -0.35;
    h.block.o.visible = !slides;
    h.ground.draw([head, FOOT, [3.85, FOOT[1]]]);
    h.soil.draw([[head[0], FOOT[1], -0.3], [FOOT[0], FOOT[1], -0.3], [...head, -0.3], [...head, -0.3]]);
    h.knob.position.set(...head, 0.3);
    h.knob.visible = h.hold.visible = !ctx.blind;
    const X = head[0] - 0.22;
    h.drop.draw([[X, head[1]], [X, FOOT[1]]], [[X - 0.1, FOOT[1]], [X + 0.1, FOOT[1]]]);
    stage.say(tags.h, `h = ${fmt(s.h, 3)} m`);
    tags.h.position.set(max(-3.2, X + 0.72), FOOT[1] - 0.24, 0);
    stage.say(tags.th, `${fmt(s.theta, 3)}°`);
    tags.th.position.set(FOOT[0] - 1.25, FOOT[1] + 0.2, 0);
    const v = c.v * sqrt(f);
    const u = sqrt(2 * s.g * s.h * g);
    const K = 0.95 / sqrt(2 * s.g * s.h);
    const down = v3(ux, uy, 0);
    const live = !h.held && t > 0;
    if (live) h.v.set(v3(...W, 0.75), down, v * K, `${fmt(v, 3)} m/s`, v3(0.55 * nx - 0.1, 0.5 * ny, 0)); else h.v.hide();
    if (live && !slides && g < 1) h.u.set(v3(...Q, 0.1), down, u * K, `${fmt(u, 3)} m/s`, v3(0.6 * nx + 0.25, 0.5 * ny, 0)); else h.u.hide();
    tags.ghost.position.set(3.1, FOOT[1] - 0.24, 0);
    stage.show(tags.ghost, !slides && g >= 1);

    const all = s.m * s.g * s.h;
    const [lost, move, spin] = [all * f, 0.5 * s.m * v * v, 0.5 * c.I * (slides ? 0 : v / s.R) ** 2];
    h.bars.draw([
      { x: -3.35, from: 0, to: lost, text: fmt(lost, 3) }, { x: -2.15, from: 0, to: move, text: fmt(move, 3) }, { x: -0.95, from: move, to: move + spin, text: fmt(spin, 3), off: slides },
    ], { y: LOW, k: 2.15 / all, x: [-3.85, -0.45], under: LOW - 0.26, join: true });

    const most = max(sqrt(2 * s.g * s.h), 1e-9);
    if (!h.held) win.fit({ x: [0, 1.06 * s.h], y: [0, 1.12 * most] });
    win.face(ctx);
    const put = (y, k, z = 0.05) => [win.X(y), min(win.at.y[1], win.Y(sqrt((2 * s.g * y) / (1 + k)))), z];
    const curve = (k) => Array.from({ length: 51 }, (_, i) => put(min(s.h, win.range.x[1]) * (i / 50) ** 2, k));
    h.slide.draw(curve(0)); h.roll.draw(...(slides ? [] : [curve(c.k)]));
    h.dots[0].position.set(...put(s.h * g, 0, 0.09)); h.dots[1].position.set(...put(s.h * f, c.k, 0.1));
    h.dots[0].visible = !slides;
    tags.slide.position.set(win.X(0.36 * s.h), put(0.36 * s.h, 0)[1] + 0.26, 0);
    stage.say(tags.roll, `${{ hoop: 'hoop', disk: 'disk', sphere: 'sphere' }[s.shape] || ''} rolls`);
    tags.roll.position.set(win.X(0.72 * s.h), put(0.72 * s.h, c.k)[1] - 0.27, 0);
    stage.show(tags.roll, !slides);
    tags.hint.position.set(min(2.4, head[0] + 1.5), head[1] + 0.55, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law: (state) => (state.shape === 'slide'
    ? [String.raw`v = \sqrt{2gh}`]
    : [String.raw`v = \sqrt{\dfrac{2gh}{1+k}}`, String.raw`k = I/(mR^2)`]),
  readoutCells(_state, computed) {
    return [
      ['Speed at the bottom', `${fmt(computed.v)} m/s`],
      ['Translational energy', `${fmt(computed.Ktrans)} J`],
      ['Rotational energy', `${fmt(computed.Krot)} J`],
      ['k = I/(mR²)', fmt(computed.k)],
    ];
  },
  coach(state, computed) {
    return {
      title: 'Some of the drop is in the spin',
      body: [
        String.raw`The wheel arrives at $${fmt(computed.v)}$ m/s. Translation holds $${fmt(computed.Ktrans)}$ J and rotation $${fmt(computed.Krot)}$ J.`,
        state.shape === 'hoop'
          ? 'The wheel is a thin hoop, so k = 1 and v = √(gh). Its mass cancels.'
          : 'A steeper slope changes the time, not this speed. Without slipping, the drop and the shape are the whole story.',
        String.raw`<b>What the model leaves out.</b> A real rover wheel is not a thin hoop, and the basin is not a straight ramp. The tire sinks, and the sand drags. The no-friction slide is there to compare with.`,
      ],
    };
  },
});

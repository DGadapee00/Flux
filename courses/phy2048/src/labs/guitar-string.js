/**
 * A six-string guitar's high E and low E. Shows why a heavier string needs a
 * different tension for the same wave speed, and why the pitch follows √(F/μ).
 *
 * Numbers: OpenStax University Physics Vol. 1 §16.3. High E, μ = 3.09×10⁻⁴ kg/m
 * at 56.40 N, prints 427.23 m/s. Low E, μ = 5.78×10⁻³ kg/m, prints 1055 N for
 * that same speed. The open pitches 329.63 Hz and 82.41 Hz are the section's.
 * The scale length is v/(2f) from those two high-E figures.
 *
 * The closed form is v = √(F/μ) and f = v/(2L). The check is the finite-difference
 * period of the open string.
 */
import {
  lengthFromPitch, modeFrequency, standingPeriodFromCrossings, tensionForSpeed, waveSpeed,
} from '@flux/subjects/mechanics/waves.js';
import { arc, createLines } from '@flux/shells/scene/bodies.js';
import { ladder } from '@flux/shells/scene/parts.js';
import { CSS, M, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createFace } from '../scene/bodies.js';
import { defineScene, loopClock } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, acos, cos, max, min, round, sin } = Math;

const HIGH_MU = 3.09e-4;
const LOW_MU = 5.78e-3;
const HIGH_T = 56.4;
const HIGH_PITCH = 329.63;
const LOW_PITCH = 82.41;
const SCALE = lengthFromPitch(waveSpeed(HIGH_T, HIGH_MU), HIGH_PITCH);

const high = { mu: HIGH_MU, tension: HIGH_T, length: SCALE, pitch: HIGH_PITCH, cycles: 0 };
const scenarios = [
  { ...high, id: 'high', short: 'High E', name: 'High E at 56.40 N' },
  {
    ...high,
    id: 'same',
    short: 'Low E, too tight',
    name: 'Low E at the high-E speed',
    mu: LOW_MU,
    tension: tensionForSpeed(LOW_MU, waveSpeed(HIGH_T, HIGH_MU)),
    pitch: HIGH_PITCH,
  },
  {
    ...high,
    id: 'tuned',
    short: 'Low E, tuned',
    name: 'Low E at 82.41 Hz',
    mu: LOW_MU,
    tension: tensionForSpeed(LOW_MU, 2 * SCALE * LOW_PITCH),
    pitch: LOW_PITCH,
  },
];

function fields(state) {
  const v = waveSpeed(state.tension, state.mu);
  const f = modeFrequency(1, v, state.length);
  const T = 1 / f;
  const t = state.cycles * T;
  const k = Math.PI / state.length;
  const y = 0.002 * Math.sin(k * state.length / 2) * Math.cos(2 * Math.PI * f * t);
  return { v, f, T, t, y, length: state.length };
}

const clock = loopClock({ key: 'cycles', end: () => 2, watch: 5 });

/** The bridge, the middle of the neck, and the space between two strings. The fifth of a scale is one fret's worth. */
const BRIDGE = 2.55;
const NECK = 2.2;
const GAP = 0.13;
const NUT = -3.35;
const N = 120;
const UPPER = { x: 0.95, r: 1.0 };
const LOWER = { x: 2.55, r: 1.3 };

/** Two overlapping circles. The outline keeps the outer arc of each, so it has a waist. */
function outline() {
  const d = LOWER.x - UPPER.x;
  const u = acos((UPPER.r ** 2 + d ** 2 - LOWER.r ** 2) / (2 * UPPER.r * d));
  const l = acos((LOWER.r ** 2 + d ** 2 - UPPER.r ** 2) / (2 * LOWER.r * d));
  return [...arc(UPPER.x, NECK, UPPER.r, 2 * PI - u, u, 40), ...arc(LOWER.x, NECK, LOWER.r, PI - l, l - PI, 60)];
}

function build(ctx) {
  const stage = createStage(ctx);
  const shape = outline();
  const wood = createFace(stage, { color: 0xb07a45, opacity: 0.5, n: shape.length, answer: false });
  const neck = createFace(stage, { color: 0x5b4030, opacity: 0.95, answer: false });
  const head = createFace(stage, { color: 0x6b4a34, opacity: 0.95, answer: false });
  const hole = createFace(stage, { color: 0x140d08, opacity: 0.95, n: 40, answer: false });
  const line = (color, o = {}) => createLines(stage, { color, width: 3.4, opacity: 1, answer: true, most: N, ...o });
  wood.draw(shape.map(([x, y]) => [x, y, -0.3]));
  hole.draw(arc(1.45, NECK, 0.42, 0, 2 * PI, 39).map(([x, y]) => [x, y, -0.25]));
  const finger = stage.bead(0.13, M.gold, false);
  return {
    stage, shape, wood, neck, head, hole, finger, hold: grip(finger, 0.45),
    rim: createLines(stage, { width: 2, opacity: 0.6, most: 130 }), frets: createLines(stage, { width: 1.5, opacity: 0.55, most: 30 }), others: createLines(stage, { width: 1.3, opacity: 0.5, most: 10 }), saddle: createLines(stage, { width: 5, opacity: 0.8, most: 2 }),
    string: createLines(stage, { color: M.yellow, width: 4, opacity: 1, most: N }), blur: line(M.yellow, { width: 1.5, opacity: 0.4 }), dims: createLines(stage, { width: 1.4, opacity: 0.55, most: 8 }),
    win: createWindow(stage, { x: { name: 'length that shakes', unit: 'cm', times: 100, at: [-2.9, 3.4], n: 7 }, y: { name: 'pitch', unit: 'Hz', at: [-3.35, -0.75], n: 4, secret: true } }),
    curve: line(M.yellow), drop: createLines(stage, { width: 1.3, opacity: 0.45, most: 6, answer: true }), dot: stage.bead(0.11, M.yellow),
    tags: {
      which: stage.tag('', { cls: 'part', rank: 6 }), L: stage.tag('', { cls: 'part', rank: 8, answer: true }), f: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }), fret: stage.tag('', { cls: 'part', color: CSS.gold, rank: 7, answer: true }), hint: stage.tag('Slide the finger along the neck', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'guitar-string', exam: 'u12', title: 'Guitar string', app: true, scenarios,
  hint: 'The pitch is v/(2L), and v is √(F/μ). Shorter, tighter and lighter all raise it.',
  note: 'The string is slowed down, and its swing is drawn larger than it is.',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, 0.05, 0], w: 4, h: 4.05 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'x', key: 'length' }],
      down: (s, h) => { h.offered = false; h.held = true; },
      move(s, h, x) { s.length = min(SCALE, max(0.2, round(((BRIDGE - x) / h.fit) * 500) / 500)); },
      up(s, h) { h.held = false; },
    },
  },
  get: (s, key) => (key === 'length' ? s.length * 100 : key === 'mu' || key === 'tension' ? Math.log10(s[key]) : s[key]),
  sliders: [
    ['length', 'Length that shakes (cm)', [20, 130, 0.1]],
    ['tension', 'Tension (N)', [0.7, 3.3, 0.005], CSS.gold, [10, 1]],
    ['mu', 'Mass per length (g/m)', [-4, -1.7, 0.005], '', [10, 1e-3]],
  ],
  set(s, key, x) { s[key] = key === 'length' ? x / 100 : 10 ** x; },
  ...clock,
  predictions: [
    {
      id: 'guitar-tension',
      scenario: 'high',
      ask: 'Quadruple the high E tension and keep the string. What happens to the wave speed?',
      apply(s) { s.tension *= 4; },
      watch: [{ id: 'v', label: 'the wave speed', get: (c) => c.v }],
      mode: 'factor',
      factors: [4, 2, 1, 0.5],
      expect: { v: 2 },
      why: 'v = √(F/μ). Four times the tension doubles the speed, and the open pitch rises with it.',
    },
    {
      id: 'guitar-length',
      scenario: 'high',
      ask: 'Double the vibrating length. What happens to the frequency?',
      apply(s) { s.length *= 2; },
      watch: [{ id: 'f', label: 'the frequency', get: (c) => c.f }],
      mode: 'factor',
      factors: [4, 2, 1, 0.5],
      expect: { f: 0.5 },
      why: 'f = v/(2L). Twice the length halves the frequency. A finger does the opposite: it shortens the vibrating length and the pitch rises.',
    },
  ],
  recompute(state, computed) {
    state.tension = Math.max(state.tension, 0.1);
    state.mu = Math.max(state.mu, 1e-6);
    state.length = Math.max(state.length, 0.05);
    Object.assign(computed, fields(state));
  },
  second(state) {
    const v = waveSpeed(state.tension, state.mu);
    const got = standingPeriodFromCrossings({
      tension: state.tension, mu: state.mu, length: state.length, mode: 1,
    });
    const expect = (2 * state.length) / v;
    if (!(Math.abs(got - expect) <= 0.004 * Math.max(expect, 1e-4))) return { v: NaN };
    const row = fields(state);
    return { v: row.v, f: row.f, y: row.y };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    const long = max(SCALE, s.length);
    if (!h.held) h.fit = (BRIDGE - NUT) / long;
    const K = h.fit;
    const nut = BRIDGE - K * long;
    const half = 3.4 * GAP;
    h.neck.draw([[nut, NECK - half, -0.2], [UPPER.x, NECK - half, -0.2], [UPPER.x, NECK + half, -0.2], [nut, NECK + half, -0.2]]);
    h.head.draw([[nut, NECK - half, -0.2], [nut, NECK + half, -0.2], [nut - 0.5, NECK + half + 0.15, -0.2], [nut - 0.5, NECK - half - 0.15, -0.2]]);
    h.rim.draw(h.shape.map(([x, y]) => [x, y, -0.28]));
    h.frets.draw(...Array.from({ length: 20 }, (_, i) => BRIDGE - K * long * 2 ** (-i / 12)).map((x) => [[x, NECK - half, -0.1], [x, NECK + half, -0.1]]));
    h.saddle.draw([[BRIDGE, NECK - half - 0.08, 0], [BRIDGE, NECK + half + 0.08, 0]]);
    // The high string is at the bottom of the drawing, as it is on a guitar held to play.
    const heavy = s.mu > 0.001;
    const mine = heavy ? 2.5 : -2.5;
    h.others.draw(...[-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].filter((q) => q !== mine).map((q) => [[nut, NECK + q * GAP, 0], [BRIDGE, NECK + q * GAP, 0]]));
    const y = NECK + mine * GAP;
    const end = BRIDGE - K * s.length;
    const shake = (e) => Array.from({ length: N + 1 }, (_, i) => [end + ((BRIDGE - end) * i) / N, y + 0.26 * sin((PI * i) / N) * e, 0.1]);
    h.string.draw([[nut, y, 0.1], ...shake(ctx.blind ? 0 : cos(2 * PI * s.cycles))]);
    h.blur.draw(shake(1), shake(-1));
    h.finger.position.set(end, y, 0.3);
    h.finger.visible = h.hold.visible = !ctx.blind;
    stage.say(tags.which, heavy ? 'low E' : 'high E');
    tags.which.position.set(nut - 0.25, y + (heavy ? 0.5 : -0.5), 0);
    const yd = 0.62;
    h.dims.draw([[end, yd], [BRIDGE, yd]], [[end, yd - 0.08], [end, yd + 0.08]], [[BRIDGE, yd - 0.08], [BRIDGE, yd + 0.08]]);
    stage.say(tags.L, `${fmt(100 * s.length, 3)} cm shakes`);
    tags.L.position.set((end + BRIDGE) / 2, yd - 0.22, 0);
    const n = 12 * Math.log2(SCALE / s.length);
    stage.show(tags.fret, n > 0.5);
    stage.say(tags.fret, `near fret ${round(n)}`);
    tags.fret.position.set(end, NECK + half + 0.3, 0);

    const far = ladder(1.02 * long);
    if (!h.held) win.fit({ x: [0, far], y: [0, ladder(1.02 * modeFrequency(1, c.v, 0.42 * SCALE))] });
    win.face(ctx);
    const top = win.range.y[1];
    const from = max(0.02, c.v / (2 * top));
    h.curve.draw(Array.from({ length: 101 }, (_, i) => { const L = from * (far / from) ** (i / 100); return [win.X(L), win.Y(modeFrequency(1, c.v, L)), 0.05]; }));
    const at = [win.X(s.length), win.Y(min(top, c.f))];
    h.dot.position.set(...at, 0.1);
    h.drop.draw([[at[0], win.at.y[0]], at, [win.at.x[0], at[1]]]);
    stage.say(tags.f, `f = ${fmt(c.f, 4)} Hz`);
    tags.f.position.set(min(2.9, at[0] + 0.9), at[1] + 0.25, 0);
    tags.hint.position.set(-1.0, 3.95, 0);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law() {
    return [
      String.raw`v = \sqrt{F/\mu}`,
      String.raw`f = v/(2L)`,
    ];
  },
  readoutCells(state, computed) {
    return [
      ['Wave speed', `${fmt(computed.v)} m/s`],
      ['Frequency', `${fmt(computed.f)} Hz`],
      ['Tension', `${fmt(state.tension)} N`],
      ['Mass per length', `${fmt(state.mu)} kg/m`],
      ['Vibrating length', `${fmt(state.length)} m`],
      ['Midpoint now', `${fmt(computed.y)} m`],
    ];
  },
  coach(state, computed) {
    const heavy = state.mu > 0.001;
    return {
      title: heavy ? 'The heavier string' : 'The high E',
      body: [
        String.raw`This string's wave speed is $${fmt(computed.v)}$ m/s, so a length of $${fmt(state.length)}$ m sounds at $${fmt(computed.f)}$ Hz. The high E in the section is $3.09\times 10^{-4}\ \mathrm{kg/m}$ at $56.40\ \mathrm{N}$, and $427.23\ \mathrm{m/s}$. The same speed on the low E, about twenty times heavier, takes about $1055\ \mathrm{N}$.`,
        '<b>What the model leaves out.</b> A real guitar does not put 1055 N on the low E. It tunes that string to 82.41 Hz, so the wave is slower and the tension stays ordinary. The picture slows the string down and enlarges its swing. The midpoint reading is for a 2.00 mm pluck, an illustrative amplitude. The body and stiffness of a real string are not in v = √(F/μ).',
      ],
    };
  },
});

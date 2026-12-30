/**
 * Shows a uniform beam, pivoted at one end, tuned to a building’s sway, and the two
 * of them moving against each other.
 *
 * The closed form is T = 2π√(2L/3g), so L = 3g/(8π²f²). The check is an RK4 of the rod
 * alone, and an RK4 of the building and the beam together.
 *
 * Numbers: OpenStax University Physics Vol. 1 §15.4, "Reducing the Swaying of a Skyscraper"
 * (0.50 Hz, a uniform beam of 100 metric tons). The building’s mass, 1.00×10⁶ kg, is
 * illustrative. The section does not print it.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import {
  angularPeriodFromCrossings, coupledDamper, tunedDamperLength,
} from '@flux/subjects/mechanics/oscillation.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { WHITE, ladder, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { paint } from '../scene/bodies.js';
import { defineScene, loopClock } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, atan2, cos, hypot, max, min, sin, sqrt } = Math;

const BUILDING = 1e6;
const SAMPLES = 241;
const DEG = PI / 180;
/** Four sways, whatever the frequency. */
const span = (f) => 4 / f;
/** Drawing units per real meter of sway, and the factor on the beam angle. Both are named in the coach. */
const SWAY = 28;
const ANGLE = 8;
const base = { f: 0.5, m: 1e5, t: 0 };
const scenarios = [
  { ...base, id: 'book', short: 'A tall tower', name: '0.50 Hz, 100 metric tons' },
  { ...base, id: 'faster', short: 'A faster sway', name: 'A 1.00 Hz sway', f: 1 },
  { ...base, id: 'later', short: 'Moving apart', name: 'The beam against the sway', t: 2.75 },
];

/** One integration over the plotted window, reused while the mass and the frequency stay put. */
let stored = { key: '' };
function history(f, m) {
  const key = `${f}|${m}`;
  if (stored.key === key) return stored;
  const L = tunedDamperLength(f, G);
  const run = coupledDamper({
    M: BUILDING, m, L, f, g: G, x0: 0.02, t1: span(f), steps: 4000, trace: SAMPLES,
  });
  stored = { key, T: 1 / f, L, I: (m * L * L) / 3, run };
  return stored;
}

function atTime(run, t) {
  const ts = run.traceT;
  const tt = Math.min(Math.max(t, 0), ts[ts.length - 1]);
  let i = 1;
  while (i < ts.length - 1 && ts[i] < tt) i += 1;
  const span = ts[i] - ts[i - 1];
  const u = span > 0 ? (tt - ts[i - 1]) / span : 0;
  return {
    x: run.traceX[i - 1] + u * (run.traceX[i] - run.traceX[i - 1]),
    th: run.traceTh[i - 1] + u * (run.traceTh[i] - run.traceTh[i - 1]),
  };
}

function pose(state) {
  const row = history(state.f, state.m);
  const p = atTime(row.run, state.t);
  return { T: row.T, L: row.L, I: row.I, x: p.x, th: p.th, run: row.run };
}

const clock = loopClock({ key: 't', end: (s) => span(s.f), watch: (s) => min(12, max(6, span(s.f))) });

/** The tower: its middle, foot and roof, and half its width. The beam hangs in a hall under the roof. */
const TOWER = { x: -2.45, foot: -3.6, roof: 3.3, half: 0.95, hall: 0.2 };

function build(ctx) {
  const stage = createStage(ctx);
  const beam = stage.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 1, 0.2), paint(0xc9963c)));
  const tip = stage.bead(0.1, M.white, false);
  const line = (color, o = {}) => createLines(stage, { color, width: 3.2, opacity: 1, answer: true, most: SAMPLES, ...o });
  const panel = (name, unit, times, y) => createWindow(stage, { x: { name: 'time', unit: 's', at: [0.35, 3.6], n: 4 }, y: { name, unit, times, at: y, n: name[0] === 's' ? 3 : 6, secret: true } });
  return {
    stage, beam, tip, hold: grip(tip, 0.45), frame: createLines(stage, { width: 3.4, opacity: 0.85, most: 40 }), floors: createLines(stage, { width: 1.6, opacity: 0.45, most: 40 }), still: createLines(stage, { width: 1.2, opacity: 0.4, most: 40 }),
    top: panel('sway of the tower', 'cm', 100, [0.95, 3.2]), low: panel('angle of the beam', '°', 1 / DEG, [-3.35, -1.1]),
    alone: line(M.white, { width: 1.8, opacity: 0.45 }), x: line(M.white), th: line(M.gold), faint: [line(M.white, { width: 1.8, opacity: 0.35 }), line(M.gold, { width: 1.8, opacity: 0.35 })], dots: [stage.bead(0.09, M.white), stage.bead(0.09, M.gold)],
    tags: {
      L: stage.tag('', { cls: 'live', color: CSS.gold, rank: 9, answer: true }), alone: stage.tag('with no beam', { cls: 'part', color: WHITE, rank: 5, answer: true }), hint: stage.tag('Drag the end of the beam', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'skyscraper-damper', exam: 'u11', title: 'Skyscraper damper', app: true, scenarios,
  hint: 'A beam tuned to the building’s frequency swings the other way and takes energy out of the sway. The plots are the true motion.',
  note: 'The picture stretches the sway 28 times and the angle 8 times. The graphs show the true sizes.',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, 0.05, 0], w: 4, h: 4.05 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'y', key: 'f' }],
      down(s, h) { take(s, h); s.run.goal = null; s.t = 0; },
      move(s, h, y) { const L = max(0.1, (TOWER.roof - 0.1 - y) / h.fit); s.f = min(1.5, max(0.2, Number(sqrt((3 * G) / (8 * PI * PI * L)).toPrecision(3)))); },
      up(s, h) { h.held = false; s.t = 0; clock.pace(s); s.run.playing = true; },
    },
  },
  get: (s, key) => (key === 'm' ? s.m / 1000 : s[key]),
  sliders: [
    ['f', 'Frequency of the tower (Hz)', [0.2, 1.5, 0.01]],
    ['m', 'Mass of the beam (metric tons)', [20, 400, 5], CSS.gold],
    ['t', 'Time (s)', (s) => [0, Number(span(s.f).toPrecision(3)), 0.01]],
  ],
  set(s, key, x) {
    if (key === 't') { Object.assign(s.run, { playing: false, goal: null }); s.t = x; return; }
    s[key] = key === 'm' ? x * 1000 : x;
    const at = s.t;
    clock.pace(s);
    s.t = at % clock.end(s);
  },
  ...clock,
  predictions: [
    {
      id: 'sway-fast',
      scenario: 'book',
      ask: 'Double the building’s frequency and retune the beam. What happens to the length?',
      apply(s) { s.f *= 2; },
      watch: [{ id: 'L', label: 'the beam length', get: (c) => c.L }],
      mode: 'factor',
      factors: [4, 1, 0.5, 0.25],
      expect: { L: 0.25 },
      why: 'The length follows 1/f². Twice the frequency is a quarter of the length.',
    },
    {
      id: 'sway-mass',
      scenario: 'book',
      ask: 'Double the beam’s mass and keep the frequency. What happens to the length?',
      apply(s) { s.m *= 2; },
      watch: [{ id: 'L', label: 'the beam length', get: (c) => c.L }],
      mode: 'factor',
      factors: [4, 1, 0.5, 0.25],
      expect: { L: 1 },
      why: 'For a uniform beam about one end the mass cancels. The length is set by the frequency and by g.',
    },
  ],
  recompute(state, computed) {
    state.f = Math.max(state.f, 0.05);
    state.m = Math.max(state.m, 100);
    state.t = Math.max(state.t, 0);
    Object.assign(computed, pose(state));
  },
  second(state) {
    const T = 1 / state.f;
    const L = (3 * G) / (8 * Math.PI * Math.PI * state.f * state.f);
    const I = (state.m * L * L) / 3;
    const period = angularPeriodFromCrossings((3 * G) / (2 * L), 0.005);
    if (!(Math.abs(period - T) <= 1e-4 * Math.max(1, T))) return { L: NaN };
    const beat = coupledDamper({
      M: BUILDING, m: state.m, L, f: state.f, g: G, x0: 0.02, t1: 6, steps: 5000,
    });
    const drift = Math.abs(beat.energy1 - beat.energy0);
    if (!(drift <= 1e-4 * Math.abs(beat.energy0) && beat.thPeak > 1e-3 && beat.opposed)) return { L: NaN };
    const shown = pose(state);
    return { T, L, I, x: shown.x, th: shown.th };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, top, low } = h;
    const { x: X0, foot, roof, half, hall } = TOWER;
    if (!h.held) h.fit = 2.5 / ladder(1.02 * c.L);
    const still = ctx.blind || h.held;
    const sway = still ? 0 : c.x * SWAY;
    const lean = (y) => X0 + sway * ((y - foot) / (roof - foot)) ** 1.5;
    const side = (e) => Array.from({ length: 9 }, (_, i) => { const y = foot + ((roof - foot) * i) / 8; return [lean(y) + e * half, y, 0]; });
    const [left, right] = [side(-1), side(1)];
    h.frame.draw([...left, ...right.reverse()], [[X0 - 1.35, foot], [X0 + 1.35, foot]], [[lean(hall) - half, hall], [lean(hall) + half, hall]], [[lean(roof), roof], [lean(roof), roof + 0.4]]);
    h.floors.draw(...Array.from({ length: 9 }, (_, i) => { const y = foot + 0.38 * (i + 1); return [[lean(y) - half, y], [lean(y) + half, y]]; }), ...[-0.35, 0.35].map((e) => Array.from({ length: 7 }, (_, i) => { const y = foot + ((hall - foot) * i) / 6; return [lean(y) + e, y]; })));
    h.still.draw(...Array.from({ length: 14 }, (_, i) => [[X0, roof + 0.35 - i * 0.26], [X0, roof + 0.23 - i * 0.26]]).slice(0, 13));
    const pivot = [lean(roof), roof - 0.1];
    const a = still ? 0 : c.th * ANGLE;
    const len = ctx.blind ? 1.4 : h.fit * c.L;
    const end = [pivot[0] + len * sin(a), pivot[1] - len * cos(a)];
    h.beam.position.set((pivot[0] + end[0]) / 2, (pivot[1] + end[1]) / 2, 0.2);
    h.beam.rotation.z = atan2(end[0] - pivot[0], pivot[1] - end[1]);
    h.beam.scale.y = hypot(end[0] - pivot[0], end[1] - pivot[1]);
    h.tip.position.set(...end, 0.5);
    h.tip.visible = h.hold.visible = !ctx.blind;
    stage.say(tags.L, `beam ${fmt(c.L, 3)} m`);
    tags.L.position.set(X0, hall - 0.25 < end[1] - 0.35 ? end[1] - 0.35 : end[1] - 0.35, 0);

    const { run } = history(s.f, s.m);
    const last = span(s.f);
    const t = h.held ? 0 : s.t;
    const deg = max(run.thPeak || 0, ...run.traceTh.map(Math.abs));
    top.fit({ x: [0, last], y: [-0.025, 0.025] });
    low.fit({ x: [0, last], y: [-1.25 * deg, 1.25 * deg] });
    top.face(ctx); low.face(ctx);
    const path = (w, list, to) => { const out = []; run.traceT.forEach((q, i) => { if (q <= to + 1e-9) out.push([w.X(q), w.Y(list[i]), 0.05]); }); return out; };
    const cutAt = (w, list, now) => (t > 0 ? [...path(w, list, t), [w.X(t), w.Y(now), 0.05]] : []);
    h.faint[0].draw(path(top, run.traceX, last)); h.faint[1].draw(path(low, run.traceTh, last));
    h.x.draw(cutAt(top, run.traceX, c.x)); h.th.draw(cutAt(low, run.traceTh, c.th));
    h.alone.draw(...Array.from({ length: 48 }, (_, i) => [0, 0.3, 0.6].map((e) => { const q = (last * (i + e)) / 48; return [top.X(q), top.Y(0.02 * cos(2 * PI * s.f * q)), 0.04]; })));
    h.dots[0].position.set(top.X(t), top.Y(h.held ? 0.02 : c.x), 0.1);
    h.dots[1].position.set(low.X(t), low.Y(h.held ? 0 : c.th), 0.1);
    tags.alone.position.set(3.0, top.at.y[1] + 0.2, 0);
    tags.hint.position.set(-0.2, 4.02, 0);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law() {
    return [
      String.raw`T = 2\pi\sqrt{2L/(3g)}`,
      String.raw`L = 3g/(8\pi^{2} f^{2})`,
    ];
  },
  readoutCells(state, computed) {
    return [
      ['Beam length', `${fmt(computed.L)} m`],
      ['Period', `${fmt(computed.T)} s`],
      ['Moment about the pivot', `${fmt(computed.I)} kg·m²`],
      ['Building displacement', `${fmt(computed.x)} m`],
      ['Beam angle', `${fmt(computed.th)} rad`],
      ['Building mass, fixed', `${fmt(BUILDING)} kg`],
    ];
  },
  coach(state, computed) {
    const oppose = computed.x * computed.th < 0;
    return {
      title: oppose ? 'The beam moves the other way' : 'Tune the length to the sway',
      body: [
        String.raw`A sway of $${fmt(state.f)}$ Hz has period $${fmt(computed.T)}$ s. A uniform beam about one end needs length $${fmt(computed.L)}$ m. The mass, $${fmt(state.m)}$ kg, cancels. At this instant the building is at $${fmt(computed.x)}$ m and the beam is at $${fmt(computed.th)}$ rad.`,
        '<b>What the model leaves out.</b> The picture stretches the sway about 28 times and the angle about 8 times, so a few centimetres and a few degrees can be seen. The plots beside the tower are the true values. The building mass, 1.00×10⁶ kg, is not in the section. A real tower is not a rigid block on one spring, and the damper is often a tuned mass or a water tank, not a uniform beam. The small-angle equations miss a large storm.',
      ],
    };
  },
});
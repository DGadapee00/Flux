/**
 * Shows that two waves on one string add, height by height. The same two waves can make a bigger wave, nothing at
 * all, or a pattern that stands still. Two pulses pass through each other and come out unchanged.
 *
 * The closed forms are 2A cos(φ/2) for two waves that travel together and 2A sin(kx) for two that meet. The check
 * takes the amplitude from samples of the sum, and marches the string itself step by step.
 *
 * Section: OpenStax University Physics Vol. 1 §16.5. The numbers are our own.
 */
import { amplitudeFromSamples, stringMarch, twoWaveAmplitude } from '@flux/subjects/mechanics/waves.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { ladder, take } from '@flux/shells/scene/parts.js';
import { CSS, M, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { v3 } from '../scene/bodies.js';
import { defineScene, loopClock, onPhone, shortUnit } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, cos, exp, max, min, round, sin } = Math;
const DEG = PI / 180;

const base = { A: 0.05, lambda: 2, v: 4, phi: 0, ratio: 1, probe: 1.5, cycles: 0, kind: 'same' };
const scenarios = [
  { ...base, id: 'step', short: 'In step', name: 'Two waves in step' },
  { ...base, id: 'part', short: 'Out of step', name: 'A third of a cycle out of step', phi: 120 * DEG },
  { ...base, id: 'cancel', short: 'They cancel', name: 'Half a cycle out of step', phi: PI },
  { ...base, id: 'stand', short: 'Face to face', name: 'Two waves that meet head on', kind: 'opposite' },
  { ...base, id: 'pulses', short: 'Two pulses', name: 'A pulse and an upside-down pulse', kind: 'pulses', ratio: -1, probe: 3 },
];

/** The length of string in the picture, in meters. The pulses start a fifth of it from each end. */
const VIEW = 6;
const WIDTH = 0.42;
const tenth = (m) => (100 * m).toFixed(1).replace('-', '−').replace('−0.0', '0.0');
const run = (s) => (s.kind === 'pulses' ? (0.7 * VIEW) / s.v : (2 * s.lambda) / s.v);

function first(s, x, t) {
  if (s.kind === 'pulses') return s.A * exp(-(((x - 0.15 * VIEW - s.v * t) / WIDTH) ** 2));
  return s.A * sin(((2 * PI) / s.lambda) * (x - s.v * t));
}
function second(s, x, t) {
  if (s.kind === 'pulses') return s.ratio * s.A * exp(-(((x - 0.85 * VIEW + s.v * t) / WIDTH) ** 2));
  const way = s.kind === 'opposite' ? 1 : -1;
  return s.A * sin(((2 * PI) / s.lambda) * (x + way * s.v * t) + s.phi);
}
const sum = (s, x, t) => first(s, x, t) + second(s, x, t);

const clock = loopClock({ key: 'cycles', end: () => 2, watch: 7 });
const N = 260;
const [LEFT, RIGHT] = [-3.6, 3.6];
const ROW = { one: 3.05, two: 1.8, sum: -0.15 };
const X = (x) => LEFT + ((RIGHT - LEFT) * x) / VIEW;

function build(ctx) {
  const stage = createStage(ctx);
  const line = (color, o = {}) => createLines(stage, { color, width: 3.4, opacity: 1, answer: true, most: N, ...o });
  const crest = stage.bead(0.11, M.gold, false);
  const bead = stage.bead(0.12, M.yellow, false);
  return {
    stage, crest, bead, holds: { phi: grip(crest, 0.45), probe: grip(bead, 0.42) },
    one: line(M.blue, { answer: false }), two: line(M.gold, { answer: false }), both: line(M.yellow, { width: 4.4 }), shell: line(M.yellow, { width: 1.4, opacity: 0.35 }), rest: createLines(stage, { width: 1.2, opacity: 0.35, most: 6 }), rail: createLines(stage, { width: 1.3, opacity: 0.4, most: 40 }),
    // The two heights at the marked place, set end to end. They reach the sum.
    parts: [line(M.blue, { width: 7, most: 2 }), line(M.gold, { width: 7, most: 2 })], marks: [stage.bead(0.09, M.blue), stage.bead(0.09, M.gold)],
    way: [stage.force(M.blue, CSS.blue, 6), stage.force(M.gold, CSS.gold, 6)],
    win: createWindow(stage, { x: { name: '', unit: '', at: [-2.9, 3.4], n: 6 }, y: { name: '', unit: 'cm', times: 100, at: [-3.35, -2.1], n: 3, secret: true } }),
    curve: line(M.yellow), faint: [line(M.blue, { width: 1.6, opacity: 0.6 }), line(M.gold, { width: 1.6, opacity: 0.6 })], dot: stage.bead(0.1, M.yellow),
    tags: {
      one: stage.tag('wave 1', { given: true, cls: 'part', color: CSS.blue, rank: 7 }), two: stage.tag('wave 2', { given: true, cls: 'part', color: CSS.gold, rank: 7 }), sum: stage.tag('what the string does', { cls: 'part', color: CSS.yellow, rank: 6, answer: true }), y: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }),
      hint: stage.tag('', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'superposition', exam: 'u12', title: 'Adding waves', scenarios,
  hint: 'At every place the string’s height is the sum of the two heights. In step they build. Half a cycle out they cancel. Head on, they make a pattern that stands still.',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, 0.05, 0], w: 4, h: 4.05 } },
    hand: {
      parts: (h) => (h.kind === 'pulses' ? [{ grip: h.holds.probe, axis: 'x', key: 'probe' }] : [{ grip: h.holds.phi, axis: 'x', key: 'phi' }, { grip: h.holds.probe, axis: 'x', key: 'probe' }]),
      down(s, h, { key }) { take(s, h); s.run.goal = null; if (key === 'phi') { h.from = h.crest.position.x; h.start = s.phi; h.first = h.at; } },
      move(s, h, x, { key }) {
        const m = (VIEW * (x - (key === 'phi' ? h.from : LEFT))) / (RIGHT - LEFT);
        if (key === 'probe') { s.probe = min(VIEW, max(0, round(m * 50) / 50)); return; }
        const phi = h.start - (2 * PI * m) / s.lambda;
        s.phi = round((((phi % (2 * PI)) + 2 * PI) % (2 * PI)) / DEG) * DEG;
        h.at = h.first + m;
      },
      up(s, h) { h.held = false; clock.pace(s); s.run.playing = true; },
    },
  },
  choices: [['kind', 'The two waves', [['same', 'Travel the same way'], ['opposite', 'Travel opposite ways'], ['pulses', 'Are single pulses']]]],
  get: (s, key) => (key === 'phi' ? s.phi / DEG : key === 'A' ? s.A * 100 : s[key]),
  sliders: [
    ['phi', 'Wave 2 is out of step by (°)', [0, 360, 1], CSS.gold],
    ['ratio', 'Height of pulse 2, as a share of pulse 1', [-1, 1, 0.05], CSS.gold],
    ['A', 'Amplitude of each (cm)', [1, 10, 0.5]],
    ['lambda', 'Wavelength (m)', [0.8, 4, 0.1]],
    ['v', 'Wave speed (m/s)', [1, 10, 0.1]],
    ['probe', 'Marked place (m)', [0, VIEW, 0.02], CSS.yellow],
  ],
  hidden: (s, key) => (s.kind === 'pulses' ? ['phi', 'lambda'] : ['ratio']).includes(key),
  set(s, key, x) { s[key] = key === 'phi' ? x * DEG : key === 'A' ? x / 100 : x; },
  ...clock,
  predictions: [
    {
      id: 'sup-third',
      scenario: 'step',
      ask: 'The two waves are in step. Shift one by a third of a cycle, 120°. What happens to the amplitude of the sum?',
      apply(s) { s.phi = 120 * DEG; },
      watch: [{ id: 'peak', label: 'the amplitude of the sum', get: (c) => c.peak }],
      mode: 'factor',
      factors: [1, 0.75, 0.5, 0],
      expect: { peak: 0.5 },
      why: 'The sum has amplitude 2A cos(φ/2). Half of 120° is 60°, and its cosine is one half. The sum is then no taller than one of the waves alone.',
    },
    {
      id: 'sup-node',
      scenario: 'stand',
      ask: 'Two equal waves meet head on. Halve the wavelength of both. What happens to the distance from one still point to the next?',
      apply(s) { s.lambda /= 2; },
      watch: [{ id: 'nodes', label: 'the distance between still points', get: (c) => c.nodes }],
      mode: 'factor',
      factors: [2, 1, 0.5, 0.25],
      expect: { nodes: 0.5 },
      why: 'sin(kx) is zero every half wavelength. Halve the wavelength and the still points close up by half.',
    },
  ],
  recompute(state, computed) {
    state.A = max(state.A, 1e-4);
    state.lambda = max(state.lambda, 0.05);
    state.v = max(state.v, 0.01);
    state.ratio = min(1, max(-1, state.ratio));
    const k = (2 * PI) / state.lambda;
    const t = (state.cycles / 2) * run(state);
    const y1 = first(state, state.probe, t);
    const y2 = second(state, state.probe, t);
    // The tallest the sum gets at the marked place. Waves that travel together are as tall everywhere.
    const peak = state.kind === 'same' ? twoWaveAmplitude(state.A, state.phi)
      : state.kind === 'opposite' ? 2 * state.A * abs(sin(k * state.probe + state.phi / 2))
        : state.A * (1 + state.ratio);
    const y = state.kind === 'same' ? 2 * state.A * cos(state.phi / 2) * sin(k * (state.probe - state.v * t) + state.phi / 2)
      : state.kind === 'opposite' ? 2 * state.A * sin(k * state.probe + state.phi / 2) * cos(k * state.v * t + state.phi / 2)
        : y1 + y2;
    Object.assign(computed, { t, y1, y2, y, peak, nodes: state.lambda / 2, f: state.v / state.lambda, T: state.lambda / state.v });
  },
  second(state) {
    const t = (state.cycles / 2) * run(state);
    const T = state.lambda / state.v;
    // Pulses overlap fully halfway along, at half of the run.
    const peak = state.kind === 'pulses' ? stringMarch({ shape: (x, q) => sum(state, x, q), v: state.v, x: VIEW / 2, t: (0.35 * VIEW) / state.v }) : amplitudeFromSamples((q) => sum(state, state.probe, q), T);
    return { y: stringMarch({ shape: (x, q) => sum(state, x, q), v: state.v, x: state.probe, t }), y1: stringMarch({ shape: (x, q) => first(state, x, q), v: state.v, x: state.probe, t }), y2: stringMarch({ shape: (x, q) => second(state, x, q), v: state.v, x: state.probe, t }), peak, T, f: 1 / T };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    h.kind = s.kind;
    const pulses = s.kind === 'pulses';
    const G = 0.52 / ladder(1.02 * s.A);
    const path = (f, y0) => Array.from({ length: N + 1 }, (_, i) => { const x = (VIEW * i) / N; return [X(x), y0 + G * f(x), 0.05]; });
    const t = c.t;
    h.one.draw(path((x) => first(s, x, t), ROW.one));
    h.two.draw(path((x) => second(s, x, t), ROW.two));
    h.both.draw(path((x) => sum(s, x, t), ROW.sum));
    const k = (2 * PI) / s.lambda;
    const tall = (x) => (s.kind === 'same' ? twoWaveAmplitude(s.A, s.phi) : 2 * s.A * abs(sin(k * x + s.phi / 2)));
    h.shell.draw(...(pulses ? [] : [path(tall, ROW.sum), path((x) => -tall(x), ROW.sum)]));
    h.rest.draw(...Object.values(ROW).map((y) => [[LEFT, y], [RIGHT, y]]));
    const x = X(s.probe);
    h.rail.draw(...Array.from({ length: 24 }, (_, i) => [[x, -1.3 + i * 0.2], [x, -1.2 + i * 0.2]]));
    h.marks[0].position.set(x, ROW.one + G * c.y1, 0.1); h.marks[1].position.set(x, ROW.two + G * c.y2, 0.1);
    h.bead.position.set(x, ROW.sum + G * (ctx.blind ? 0 : c.y), 0.3);
    h.parts[0].draw([[x - 0.05, ROW.sum, 0.15], [x - 0.05, ROW.sum + G * c.y1, 0.15]]);
    h.parts[1].draw([[x + 0.05, ROW.sum + G * c.y1, 0.15], [x + 0.05, ROW.sum + G * c.y, 0.15]]);
    h.way[0].set(v3(2.9, ROW.one + 0.72, 0.3), v3(1, 0, 0), 0.6, '', null);
    h.way[1].set(v3(s.kind === 'same' ? 2.9 : 3.5, ROW.two + 0.68, 0.3), v3(s.kind === 'same' ? 1 : -1, 0, 0), 0.6, '', null);
    tags.one.position.set(-3.25, ROW.one + 0.72, 0); tags.two.position.set(-3.25, ROW.two + 0.68, 0); tags.sum.position.set(-2.75, ROW.sum + 1.28, 0);

    // The handle rides one crest of wave 2.
    h.crest.visible = h.holds.phi.visible = !pulses && !ctx.blind;
    if (!pulses) {
      const way = s.kind === 'opposite' ? -1 : 1;
      const at = (PI / 2 - s.phi) / k + way * s.v * t;
      const near = h.held ? h.at ?? VIEW / 2 : VIEW / 2;
      const cx = at + s.lambda * round((near - at) / s.lambda);
      if (!h.held) h.at = cx;
      h.crest.position.set(X(cx), ROW.two + G * s.A, 0.3);
    }
    stage.say(tags.y, `${tenth(c.y1)} ${c.y2 < 0 ? '−' : '+'} ${tenth(abs(c.y2))} = ${tenth(c.y)} cm`);
    const flip = x > 1.9;
    tags.y.position.set(x + (flip ? -1.25 : 1.25), ROW.sum - 1.25, 0);

    const reach = 1.12 * 2 * ladder(1.02 * s.A);
    if (s.kind === 'same') {
      win.label({ x: { name: 'how far out of step', unit: '°', times: 1 / DEG, step: 60 }, y: { name: onPhone() ? 'sum' : 'amplitude of the sum' } });
      win.fit({ x: [0, 2 * PI], y: [0, reach] });
      win.face(ctx);
      h.curve.draw(Array.from({ length: 121 }, (_, i) => { const p = (2 * PI * i) / 120; return [win.X(p), win.Y(twoWaveAmplitude(s.A, p)), 0.05]; }));
      h.faint.forEach((o) => o.draw());
      h.dot.position.set(win.X(s.phi), win.Y(c.peak), 0.1);
    } else {
      const last = run(s);
      const { unit, times } = shortUnit(last, 's');
      win.label({ x: { name: 'time', unit, times, step: undefined }, y: { name: 'height at the mark' } });
      win.fit({ x: [0, last], y: [-reach, reach] });
      win.face(ctx);
      const trace = (f) => Array.from({ length: 161 }, (_, i) => { const q = (last * i) / 160; return [win.X(q), win.Y(f(s, s.probe, q)), 0.05]; });
      h.curve.draw(trace(sum)); h.faint[0].draw(trace(first)); h.faint[1].draw(trace(second));
      h.dot.position.set(win.X(t), win.Y(c.y), 0.1);
    }
    stage.say(tags.hint, pulses ? 'Slide the marked place' : 'Slide wave 2, or the marked place');
    tags.hint.position.set(0, 4.0, 0);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law(state) {
    if (state?.kind === 'pulses') return [String.raw`y = y_1 + y_2`];
    return [String.raw`y = y_1 + y_2`, state?.kind === 'opposite' ? String.raw`y = 2A\sin(kx)\cos(\omega t)` : String.raw`A_{\mathrm{sum}} = 2A\cos(\varphi/2)`];
  },
  readoutCells(state, computed) {
    const rows = [
      ['Wave 1 at the mark', `${fmt(computed.y1)} m`],
      ['Wave 2 at the mark', `${fmt(computed.y2)} m`],
      ['The sum there', `${fmt(computed.y)} m`],
    ];
    if (state.kind === 'same') return [['Amplitude of the sum', `${fmt(computed.peak)} m`], ['Out of step by', `${fmt(state.phi)} rad`], ...rows];
    if (state.kind === 'opposite') return [['Largest height at the mark', `${fmt(computed.peak)} m`], ['Between still points', `${fmt(computed.nodes)} m`], ...rows];
    return [['Height when they overlap', `${fmt(computed.peak)} m`], ['Time', `${fmt(computed.t)} s`], ...rows];
  },
  coach(state, computed) {
    if (state.kind === 'pulses') {
      return {
        title: 'They pass through each other',
        body: [
          String.raw`While they overlap the heights add. Where both peaks meet the string is $${fmt(computed.peak)}$ m high. Afterwards each pulse has its old shape and its old speed.`,
          state.ratio < 0 ? 'When they cancel, the string is flat but it is not at rest. Its points are moving fast, and that motion carries the energy on.' : 'Both pulses are upright, so the string is tallest at the moment they meet.',
        ],
      };
    }
    if (state.kind === 'opposite') {
      return {
        title: 'Two moving waves, one still pattern',
        body: [
          String.raw`The sum does not travel. It is zero at fixed points, $${fmt(computed.nodes)}$ m apart, which is half a wavelength. Halfway between them it swings to twice the height of one wave.`,
          'Those still points are nodes. A string tied at both ends makes this pattern on its own, because each end sends the wave back.',
        ],
      };
    }
    const d = ((state.phi / DEG) % 360 + 360) % 360;
    return {
      title: d < 1 || d > 359 ? 'In step, they build' : abs(d - 180) < 1 ? 'Half a cycle out, they cancel' : 'The step between them sets the height',
      body: [
        String.raw`The two waves are $${fmt(state.phi)}$ rad out of step. Their sum has amplitude $2A\cos(\varphi/2) = ${fmt(computed.peak)}$ m. It is still a sine wave, with the same wavelength and the same speed.`,
        `Each wave alone is ${fmt(state.A)} m tall. The sum can be anything from nothing to twice that.`,
      ],
    };
  },
});

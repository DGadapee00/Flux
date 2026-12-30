/**
 * Shows a driven oscillator’s steady amplitude, a peak near the natural frequency,
 * and the phase lag that passes through π/2 there. A free ring-down is on the same page.
 *
 * The closed form is A = F₀ / √(m²(ω₀² − ω²)² + b²ω²). The check integrates to steady
 * state and reads the late peak.
 */
import {
  amplitudePeakOmega, drivenAmplitude, drivenLag, drivenSteadyAmplitude, resonanceAmplitude,
  springOmega, underdampedMotion,
} from '@flux/subjects/mechanics/oscillation.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { ladder, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createSpring, paint, v3 } from '../scene/bodies.js';
import { defineScene, loopClock, shortUnit } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, ceil, cos, exp, max, min, sin } = Math;

const base = { m: 1, k: 100, b: 0.5, F0: 2, omega: 10, A0: 0.05, t: 0, free: false };
const scenarios = [
  { ...base, id: 'light', short: 'Light damping', name: 'Light damping, driven at ω₀' },
  { ...base, id: 'heavy', short: 'Heavy damping', name: 'Heavier damping, still at ω₀', b: 2 },
  { ...base, id: 'half', short: 'Half of ω₀', name: 'The same oscillator, driven at ω₀/2', omega: 5 },
  { ...base, id: 'ring', short: 'Let it ring', name: 'No drive: it rings down', b: 2, free: true },
];

function closed(state) {
  const omega0 = springOmega(state.m, state.k);
  const A = drivenAmplitude({
    F0: state.F0, mass: state.m, k: state.k, b: state.b, omega: state.omega,
  });
  const lag = drivenLag(state.m, state.k, state.b, state.omega);
  const ring = underdampedMotion({
    A0: state.A0, mass: state.m, k: state.k, b: state.b, t: state.t,
  });
  return {
    omega0,
    A,
    lag,
    Amax: resonanceAmplitude(state.F0, state.b, omega0),
    peak: amplitudePeakOmega(state.m, state.k, state.b),
    envelope: ring.envelope,
    omegaD: ring.omega,
    x: ring.x,
    drivenX: A * Math.sin(state.omega * state.t - lag),
  };
}

/** Four cycles of the drive, or a ring-down until a thirtieth is left. */
const ends = (s) => (s.free ? min(7 * (s.m / s.b), (30 * 2 * PI) / springOmega(s.m, s.k)) : (8 * PI) / s.omega);
const clock = loopClock({ key: 't', end: ends, watch: (s) => (s.free ? 8 : 6) });

const WALL = -3.75;
const TABLE = 1.75;
const REST = -1.35;
const SIZE = 0.7;
const N = 520;

function build(ctx) {
  const stage = createStage(ctx);
  const block = stage.add(new THREE.Mesh(new THREE.BoxGeometry(SIZE, SIZE, SIZE), paint(0x4f86a8)));
  const hold = new THREE.Group();
  stage.add(hold);
  const line = (color, o = {}) => createLines(stage, { color, width: 3.4, opacity: 1, answer: true, most: N, ...o });
  const dot = stage.bead(0.11, M.yellow);
  return {
    stage, block, hold, dot, holds: { A0: grip(hold, 0.6), omega: grip(dot, 0.45) }, spring: createSpring(stage), solid: createLines(stage, { width: 3, opacity: 0.8, most: 6 }), rest: createLines(stage, { width: 1.4, opacity: 0.5, most: 24 }),
    F: stage.force(M.gold, CSS.gold, 8),
    big: createWindow(stage, { x: { name: 'how fast it is pushed, ω', unit: 'rad/s', at: [-2.9, 3.4], n: 6 }, y: { name: 'steady amplitude', unit: 'cm', times: 100, at: [-3.35, -0.75], n: 4, secret: true } }),
    small: createWindow(stage, { x: { name: 'time', unit: 's', at: [1.35, 3.6], n: 3, secret: true }, y: { name: '', unit: '', at: [1.45, 3.15], n: 2, secret: true } }),
    curve: line(M.yellow), first: createLines(stage, { width: 1.5, opacity: 0.6, most: 24 }), push: line(M.gold, { width: 2.4, most: 130 }), moves: line(M.yellow, { width: 2.8, most: 130 }), at: [stage.bead(0.08, M.gold), stage.bead(0.08, M.yellow)], ahead: line(M.yellow, { width: 1.6, opacity: 0.35 }), shell: line(M.white, { width: 1.8, opacity: 0.6, most: 130 }),
    tags: {
      w0: stage.tag('', { cls: 'part', rank: 7, answer: true }), push: stage.tag('the push', { cls: 'part', color: CSS.gold, rank: 7, answer: true }), moves: stage.tag('the block', { cls: 'part', color: CSS.yellow, rank: 7, answer: true }), A: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }), rest: stage.tag('rest', { cls: 'part', rank: 4 }),
      env: stage.tag('', { cls: 'part', rank: 7, answer: true }), hint: stage.tag('', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'resonance', exam: 'u11', title: 'Resonance', scenarios,
  hint: 'The steady swing is tallest near the natural frequency, and taller when the damping is lighter. The lag there is a quarter cycle.',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, 0.05, 0], w: 4, h: 4.05 } },
    hand: {
      parts: (h) => (h.free ? [{ grip: h.holds.A0, axis: 'x', key: 'A0' }] : [{ grip: h.holds.omega, axis: 'x', key: 'omega' }]),
      down(s, h) { take(s, h); s.run.goal = null; s.t = 0; h.from = h.hold.position.x; },
      move(s, h, at, { key }) {
        if (key === 'omega') { const [a, b] = h.big.at.x; const [lo, hi] = h.big.range.x; s.omega = min(30, max(1, Number((lo + ((at - a) / (b - a)) * (hi - lo)).toFixed(1)))); } else s.A0 = min(0.12, max(0.005, Number(abs((at - REST) / h.fit).toPrecision(2))));
      },
      up(s, h) { h.held = false; s.t = 0; clock.pace(s); s.run.playing = true; },
    },
  },
  get: (s, key) => (key === 'A0' ? s.A0 * 100 : s[key]),
  sliders: [
    ['omega', 'How fast it is pushed, ω (rad/s)', [1, 30, 0.1], CSS.yellow],
    ['b', 'Damping b (kg/s)', [0.2, 4, 0.1]],
    ['F0', 'Largest push (N)', [0.5, 6, 0.1], CSS.gold],
    ['A0', 'Starting amplitude (cm)', [0.5, 12, 0.1], CSS.yellow],
    ['m', 'Mass (kg)', [0.4, 3, 0.1]],
    ['k', 'Spring constant (N/m)', [40, 200, 1]],
    ['t', 'Time (s)', (s) => [0, Number(ends(s).toPrecision(3)), 0.01]],
  ],
  hidden: (s, key) => (s.free ? ['omega', 'F0'] : ['A0', 't']).includes(key),
  set(s, key, x) {
    if (key === 't') { Object.assign(s.run, { playing: false, goal: null }); s.t = x; return; }
    s[key] = key === 'A0' ? x / 100 : x;
    const at = s.t;
    clock.pace(s);
    s.t = at % clock.end(s);
  },
  ...clock,
  predictions: [
    {
      id: 'damp-half',
      scenario: 'light',
      ask: 'Double the damping while driving at the natural frequency. What happens to the steady amplitude?',
      apply(s) { s.b *= 2; },
      watch: [{ id: 'A', label: 'the steady amplitude', get: (c) => c.A }],
      mode: 'factor',
      factors: [2, 1, 0.5, 0.25],
      expect: { A: 0.5 },
      why: 'On resonance, A = F₀/(b ω₀). Twice the damping halves the amplitude. Off resonance the factor is not exactly one half.',
    },
    {
      id: 'drive-peak',
      scenario: 'half',
      ask: 'Drive at the natural frequency instead of at half of it. What happens to the steady amplitude?',
      apply(s) { s.omega = Math.sqrt(s.k / s.m); },
      watch: [{ id: 'A', label: 'the steady amplitude', get: (c) => c.A }],
      mode: 'dir',
      expect: { A: 'bigger' },
      why: 'Half the natural frequency is far from the peak. Moving the drive onto ω₀ raises the steady amplitude.',
    },
  ],
  recompute(state, computed) {
    state.m = Math.max(state.m, 0.05);
    state.k = Math.max(state.k, 1);
    state.b = Math.min(Math.max(state.b, 0.05), 0.85 * 2 * Math.sqrt(state.m * state.k));
    state.F0 = Math.max(state.F0, 1e-4);
    state.omega = Math.max(state.omega, 0.2);
    state.A0 = Math.max(state.A0, 1e-4);
    state.t = Math.max(state.t, 0);
    Object.assign(computed, closed(state));
  },
  second(state) {
    const omega0 = Math.sqrt(state.k / state.m);
    const A = drivenAmplitude({
      F0: state.F0, mass: state.m, k: state.k, b: state.b, omega: state.omega,
    });
    const steady = drivenSteadyAmplitude({
      mass: state.m, k: state.k, b: state.b, F0: state.F0, omega: state.omega,
    });
    if (!(Math.abs(steady - A) <= 2e-3 * Math.max(1, Math.abs(A)))) return { A: NaN };
    const lag = drivenLag(state.m, state.k, state.b, state.omega);
    const gamma = state.b / (2 * state.m);
    const inside = state.k / state.m - gamma * gamma;
    const omegaD = Math.sqrt(inside);
    const envelope = state.A0 * Math.exp(-gamma * state.t);
    return {
      omega0,
      A,
      lag,
      Amax: state.F0 / (state.b * omega0),
      peak: amplitudePeakOmega(state.m, state.k, state.b),
      envelope,
      omegaD,
      x: envelope * Math.cos(omegaD * state.t),
      drivenX: A * Math.sin(state.omega * state.t - lag),
    };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, big, small } = h;
    const free = (h.free = s.free);
    const t = h.held && free ? 0 : s.t;
    const w = c.omega0;
    const crest = drivenAmplitude({ F0: s.F0, mass: s.m, k: s.k, b: s.b, omega: max(0.05 * w, c.peak || 0.05 * w) });
    if (!h.held) h.fit = 1.15 / ladder(1.02 * (free ? s.A0 : crest));
    const x = ctx.blind ? 0 : free ? (h.held ? s.A0 : c.x) : c.drivenX;
    const X = REST + h.fit * x;
    const y = TABLE + SIZE / 2;
    h.block.position.set(X, y, 0);
    h.hold.position.set(X, y, 0.4);
    h.spring.draw([WALL, y], [X - SIZE / 2, y]);
    h.solid.draw([[WALL, TABLE + 1.15], [WALL, TABLE], [0.75, TABLE]]);
    h.rest.draw(...Array.from({ length: 9 }, (_, i) => [[REST, TABLE - 0.1 + i * 0.15], [REST, TABLE - 0.02 + i * 0.15]]));
    tags.rest.position.set(REST, TABLE - 0.27, 0);
    const f = sin(s.omega * t);
    if (free) h.F.hide(); else h.F.set(v3(X, y, 0.8), v3(f < 0 ? -1 : 1, 0, 0), 1.0 * abs(f), `push ${fmt(s.F0 * f, 2)} N`, v3(0, SIZE / 2 + 0.25, 0));
    for (const o of [tags.push, tags.moves, tags.w0]) stage.show(o, !free);
    stage.show(tags.env, free);
    h.dot.visible = true;
    h.holds.omega.visible = !free && !ctx.blind;
    h.holds.A0.visible = free && !ctx.blind;
    h.at.forEach((o) => { o.visible = !free; });

    if (free) {
      small.hide(); h.push.draw(); h.moves.draw(); h.first.draw();
      const last = ends(s);
      const { unit, times } = shortUnit(last, 's');
      big.label({ x: { name: 'time', unit, times }, y: { name: 'distance from rest' } });
      const reach = 1.12 * ladder(1.02 * s.A0);
      big.fit({ x: [0, last], y: [-reach, reach] });
      big.face(ctx);
      const g = s.b / (2 * s.m);
      const path = (fn, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const u = a + ((b - a) * i) / n; return [big.X(u), big.Y(fn(u)), 0.05]; });
      const ring = (u) => s.A0 * exp(-g * u) * cos(c.omegaD * u);
      h.ahead.draw(path(ring, 0, last, N)); h.curve.draw(t > 0 ? path(ring, 0, t, N) : []);
      h.shell.draw(path((u) => s.A0 * exp(-g * u), 0, last, 60), path((u) => -s.A0 * exp(-g * u), 0, last, 60));
      h.dot.position.set(big.X(t), big.Y(ring(t)), 0.1);
      stage.say(tags.env, 'the envelope, A₀ e^(−bt/2m)');
      tags.env.position.set(big.X(0.45 * last) + 0.9, big.Y(s.A0 * exp(-g * 0.45 * last)) + 0.35, 0);
      stage.say(tags.A, `after ${fmt(t, 2)} s: ${fmt(100 * s.A0 * exp(-g * t), 3)} cm`);
      tags.A.position.set(2.2, y, 0);
      stage.say(tags.hint, 'Pull the block and let go');
      tags.hint.position.set(0.3, 4.0, 0);
      stage.show(tags.hint, h.offered && !ctx.blind);
      return [];
    }

    h.shell.draw(); h.ahead.draw();
    big.label({ x: { name: 'how fast it is pushed, ω', unit: 'rad/s', times: 1 }, y: { name: 'steady amplitude' } });
    const far = max(2.5 * w, 1.1 * s.omega);
    if (!h.held) big.fit({ x: [0, ceil(far / 5) * 5], y: [0, 1.08 * ladder(1.02 * crest)] });
    big.face(ctx);
    const A = (omega) => drivenAmplitude({ F0: s.F0, mass: s.m, k: s.k, b: s.b, omega });
    const right = big.range.x[1];
    // Half of the points sit near the peak, so a sharp one keeps its height.
    const near = 0.35 * w;
    const all = [...Array.from({ length: 200 }, (_, i) => (right * (i + 0.02)) / 199), ...Array.from({ length: 300 }, (_, i) => w - near + (2 * near * i) / 299), c.peak].filter((q) => q > 0 && q <= right).sort((p, q) => p - q);
    h.curve.draw(all.map((q) => [big.X(q), big.Y(A(q)), 0.05]));
    h.first.draw(...Array.from({ length: 14 }, (_, i) => [0, 0.55].map((e) => [big.X(w), big.at.y[0] + ((i + e) / 14) * (big.at.y[1] - big.at.y[0]), 0.04])));
    stage.say(tags.w0, `ω₀ = ${fmt(w, 3)}`);
    tags.w0.position.set(big.X(w), big.at.y[1] + 0.22, 0);
    h.dot.position.set(big.X(s.omega), big.Y(c.A), 0.12);
    const right2 = big.X(s.omega) < 1.6 && !(s.omega < w && s.omega > 0.35 * w);
    stage.say(tags.A, `A = ${fmt(100 * c.A, 3)} cm`);
    tags.A.position.set(big.X(s.omega) + (right2 ? 0.85 : -0.85), min(big.at.y[1] - 0.15, big.Y(c.A) + 0.3), 0);

    // Two cycles of the push and the block, each at its own scale. The gap between their peaks is the lag.
    const T = (2 * PI) / s.omega;
    const { unit, times } = shortUnit(2 * T, 's');
    small.label({ x: { unit, times } });
    small.fit({ x: [0, 2 * T], y: [-1.25, 1.25] });
    small.face(ctx);
    const wave = (lag) => Array.from({ length: 121 }, (_, i) => { const u = (2 * T * i) / 120; return [small.X(u), small.Y(sin(s.omega * u - lag)), 0.05]; });
    h.push.draw(wave(0)); h.moves.draw(wave(c.lag));
    const u = t % (2 * T);
    [0, c.lag].forEach((lag, i) => h.at[i].position.set(small.X(u), small.Y(sin(s.omega * u - lag)), 0.1));
    tags.push.position.set(1.85, 3.42, 0); tags.moves.position.set(3.0, 3.42, 0);
    stage.say(tags.hint, 'Drag the dot along the curve');
    tags.hint.position.set(0.3, 4.0, 0);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law() {
    return [
      String.raw`A = \dfrac{F_0}{\sqrt{m^{2}(\omega_0^{2}-\omega^{2})^{2} + b^{2}\omega^{2}}}`,
      String.raw`A(\omega_0) = \dfrac{F_0}{b\,\omega_0}`,
    ];
  },
  readoutCells(state, computed) {
    if (state.free) {
      return [
        ['Position now', `${fmt(computed.x)} m`],
        ['Envelope now', `${fmt(computed.envelope)} m`],
        ['Damped ω', `${fmt(computed.omegaD)} rad/s`],
        ['Natural frequency', `${fmt(computed.omega0)} rad/s`],
        ['Time', `${fmt(state.t)} s`],
      ];
    }
    return [
      ['Steady amplitude', `${fmt(computed.A)} m`],
      ['Phase lag', `${fmt(computed.lag)} rad`],
      ['Natural frequency', `${fmt(computed.omega0)} rad/s`],
      ['Amplitude at ω₀', `${fmt(computed.Amax)} m`],
      ['True peak of A(ω)', `${fmt(computed.peak)} rad/s`],
    ];
  },
  coach(state, computed) {
    if (state.free) {
      return {
        title: 'Each swing keeps the same share of the last',
        body: [
          String.raw`The block starts $${fmt(state.A0)}$ m out. By $${fmt(state.t)}$ s the envelope has shrunk to $${fmt(computed.envelope)}$ m. The envelope is $A_0 e^{-bt/2m}$.`,
          String.raw`It swings at $${fmt(computed.omegaD)}$ rad/s, a little slower than $\omega_0 = ${fmt(computed.omega0)}$ rad/s.`,
        ],
      };
    }
    return {
      title: 'The peak sits near the natural frequency',
      body: [
        String.raw`Driving at $${fmt(state.omega)}$ rad/s gives a steady amplitude $${fmt(computed.A)}$ m and a lag of $${fmt(computed.lag)}$ rad. At $\omega_0$ the amplitude would be $${fmt(computed.Amax)}$ m. The true peak of this formula is at $${fmt(computed.peak)}$ rad/s, a little under $\omega_0$ when the damping is not tiny.`,
        'Below the peak the block nearly keeps step with the push. At the peak it is a quarter cycle behind, so the push always points along the motion. Far above the peak it moves against the push.',
      ],
    };
  },
});

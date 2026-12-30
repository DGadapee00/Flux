/**
 * Shows that the speed is set by the rope, v = √(F/μ), not by the frequency or the
 * amplitude, and that a point of the rope only moves up and down.
 *
 * The closed form is v = √(F/μ) and y = A sin(kx − ωt). The check is a finite-difference
 * pulse: its peak must travel at that speed.
 */
import {
  pulseSpeed, travelingWave, wavePower, waveSpeed,
} from '@flux/subjects/mechanics/waves.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { WHITE, ladder, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { paint, v3 } from '../scene/bodies.js';
import { defineScene, loopClock, shortUnit } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, floor, max, min, round } = Math;

const base = { tension: 5, mu: 0.2, f: 2, A: 0.2, probe: 2.5, cycles: 0 };
const scenarios = [
  { ...base, id: 'rope', short: 'A rope', name: 'A 30 m rope: the wave takes 6.00 s' },
  { ...base, id: 'tight', short: 'Pulled tighter', name: 'Four times the tension', tension: 20 },
  { ...base, id: 'formula', short: 'From its equation', name: 'y = 0.200 sin(6.28x − 1.57t)', tension: 0.0125, mu: 0.2, f: 0.25, A: 0.2, probe: 0.6 },
];

function fields(state) {
  const v = waveSpeed(state.tension, state.mu);
  const T = 1 / state.f;
  const lambda = v * T;
  const omega = (2 * Math.PI) / T;
  const k = omega / v;
  const t = state.cycles * T;
  const here = travelingWave({ A: state.A, k, omega, x: state.probe, t });
  return {
    v, T, lambda, omega, k, t,
    y: here.y,
    vy: here.vy,
    vmax: state.A * omega,
    P: wavePower({ mu: state.mu, A: state.A, omega, v }),
  };
}

const clock = loopClock({ key: 'cycles', end: () => 2, watch: 6 });
const N = 240;
/** The rope is this long, in meters. */
const VIEW = 8;
const [LEFT, RIGHT] = [-2.9, 3.4];

function build(ctx) {
  const stage = createStage(ctx);
  const hand = stage.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.34, 0.3), paint(0xc58c6a)));
  const bead = stage.bead(0.12, M.yellow, false);
  const line = (color, o = {}) => createLines(stage, { color, width: 3.4, opacity: 1, answer: true, most: N, ...o });
  return {
    stage, hand, bead, holds: { probe: grip(bead, 0.4), A: grip(hand, 0.45) },
    top: createWindow(stage, { x: { name: 'distance along the rope', unit: 'm', at: [LEFT, RIGHT], n: 6, secret: true }, y: { name: 'height', unit: 'cm', times: 100, at: [0.95, 2.95], n: 4, secret: true } }),
    low: createWindow(stage, { x: { name: 'time', unit: 's', at: [LEFT, RIGHT], n: 6, secret: true }, y: { name: 'height of the bead', unit: 'cm', times: 100, at: [-3.35, -1.35], n: 4, secret: true } }),
    rope: createLines(stage, { color: 0xd9c08a, width: 5, opacity: 1, most: N }), arm: createLines(stage, { width: 2.4, opacity: 0.6, most: 4 }), dims: createLines(stage, { width: 1.6, opacity: 0.75, most: 16, answer: true }), rail: createLines(stage, { color: M.yellow, width: 1.4, opacity: 0.4, most: 4 }),
    past: line(M.yellow), ahead: line(M.yellow, { width: 1.8, opacity: 0.4 }), dot: stage.bead(0.1, M.yellow),
    v: stage.force(M.white, WHITE, 9), vy: stage.force(M.yellow, CSS.yellow, 8),
    tags: {
      lambda: stage.tag('', { cls: 'part', color: CSS.blue, rank: 8, answer: true }), T: stage.tag('', { cls: 'part', color: CSS.blue, rank: 7, answer: true }), pull: stage.tag('', { cls: 'part', color: CSS.gold, rank: 6, answer: true }), hint: stage.tag('Drag the bead, or shake harder with the hand', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'traveling-wave', exam: 'u12', title: 'Traveling wave', scenarios,
  hint: 'The tension and the mass per length set the speed. Frequency and amplitude do not. A point of the rope moves across it.',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, 0.05, 0], w: 4, h: 4.05 } },
    hand: {
      parts: (h) => [{ grip: h.holds.probe, axis: 'x', key: 'probe' }, { grip: h.holds.A, axis: 'y', key: 'A' }],
      down(s, h, { key }) { take(s, h); s.run.goal = null; if (key === 'A') { s.cycles = 0.75; h.from = h.hand.position.y; h.start = s.A; } },
      move(s, h, at, { key }) {
        if (key === 'probe') { const [a, b] = [LEFT, RIGHT]; s.probe = min(h.view, max(0, round(((at - a) / (b - a)) * h.view * 200) / 200)); } else s.A = min(0.4, max(0.01, Number((h.start + (at - h.from) / h.rise).toPrecision(2))));
      },
      up(s, h, { key }) { h.held = false; if (key === 'A') s.cycles = 0.75; clock.pace(s); s.run.playing = true; },
    },
  },
  get: (s, key) => (key === 'tension' || key === 'mu' || key === 'f' ? Math.log10(s[key]) : key === 'A' ? s.A * 100 : s[key]),
  sliders: [
    ['tension', 'Tension (N)', [-4, 2.6, 0.01], CSS.gold, [10, 1]],
    ['mu', 'Mass per length (g/m)', [-3, 0.3, 0.01], '', [10, 1e-3]],
    ['f', 'Shakes per second (Hz)', [-1, 1.9, 0.01], '', [10, 1]],
    ['A', 'Amplitude (cm)', [1, 40, 0.5]],
    ['probe', 'Where the bead is (m)', [0, VIEW, 0.05], CSS.yellow],
  ],
  set(s, key, x) { s[key] = ['tension', 'mu', 'f'].includes(key) ? 10 ** x : key === 'A' ? x / 100 : x; },
  ...clock,
  predictions: [
    {
      id: 'wave-tension',
      scenario: 'rope',
      ask: 'Quadruple the tension and keep the rope. What happens to the wave speed?',
      apply(s) { s.tension *= 4; },
      watch: [{ id: 'v', label: 'the wave speed', get: (c) => c.v }],
      mode: 'factor',
      factors: [4, 2, 1, 0.5],
      expect: { v: 2 },
      why: 'v = √(F/μ). Four times the tension is twice the speed. The frequency was not in it.',
    },
    {
      id: 'wave-frequency',
      scenario: 'rope',
      ask: 'Shake the end twice as fast, at the same tension. What happens to the wave speed?',
      apply(s) { s.f *= 2; },
      watch: [{ id: 'v', label: 'the wave speed', get: (c) => c.v }],
      mode: 'factor',
      factors: [2, 1, 0.5, 0.25],
      expect: { v: 1 },
      why: 'The speed is a property of the rope. Twice the frequency cuts the wavelength in half, and v = fλ stays put.',
    },
  ],
  recompute(state, computed) {
    state.tension = Math.max(state.tension, 1e-6);
    state.mu = Math.max(state.mu, 1e-6);
    state.f = Math.max(state.f, 0.05);
    state.A = Math.max(state.A, 1e-4);
    state.probe = Math.min(Math.max(state.probe, 0), VIEW);
    state.cycles = Math.min(Math.max(state.cycles, 0), 2);
    Object.assign(computed, fields(state), { A: state.A });
  },
  second(state) {
    const v = waveSpeed(state.tension, state.mu);
    const got = pulseSpeed({ tension: state.tension, mu: state.mu });
    if (!(Math.abs(got - v) <= 0.02 * v)) return { v: NaN };
    const row = fields(state);
    return { v: row.v, T: row.T, lambda: row.lambda, y: row.y, vy: row.vy, P: row.P };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, top, low } = h;
    // The view keeps its length while the wave still fits it, so a longer wave looks longer.
    const count = h.view / c.lambda;
    if (h.of !== s.scenarioId || !(count >= 1.1 && count <= 9) || s.probe > h.view) { h.view = ladder(max(2.4 * c.lambda, s.probe)); h.of = s.scenarioId; }
    const reach = 1.25 * ladder(1.02 * s.A);
    const cm = s.A >= 0.01;
    for (const w of [top, low]) w.label({ y: { unit: cm ? 'cm' : 'mm', times: cm ? 100 : 1000 } });
    const along = shortUnit(h.view, 'm');
    top.label({ x: { unit: h.view < 1.5 ? 'cm' : along.unit, times: h.view < 1.5 ? 100 : along.times } });
    top.fit({ x: [0, h.view], y: [-reach, reach] });
    top.face(ctx);
    h.rise = top.Y(1) - top.Y(0);
    const y = (x, t) => travelingWave({ A: s.A, k: c.k, omega: c.omega, x, t }).y;
    h.rope.draw(Array.from({ length: N + 1 }, (_, i) => { const x = (h.view * i) / N; return [top.X(x), top.Y(y(x, c.t)), 0.05]; }));
    h.hand.position.set(LEFT - 0.17, top.Y(y(0, c.t)), 0.2);
    h.arm.draw([[LEFT - 0.17, top.Y(y(0, c.t)) - 0.17], [LEFT - 0.17, 0.75]]);
    const bx = top.X(s.probe);
    h.bead.position.set(bx, top.Y(c.y), 0.3);
    h.holds.A.visible = !ctx.blind;
    h.rail.draw([[bx, top.at.y[0]], [bx, top.at.y[1]]]);
    // One crest, followed as it goes.
    const crest = c.lambda * (0.25 + (s.cycles % floor(max(1, h.view / c.lambda - 0.25))));
    const cx = top.X(crest);
    h.v.set(v3(cx, top.Y(s.A) + 0.16, 0.4), v3(1, 0, 0), 0.8, `v ${fmt(c.v, 3)} m/s`, v3(0.1, 0.22, 0));
    const f = c.vy / c.vmax;
    h.vy.set(v3(bx, top.Y(c.y), 0.4), v3(0, f < 0 ? -1 : 1, 0), 0.8 * abs(f), '', null);
    const yl = top.Y(-s.A) - 0.16;
    const [a, b] = [top.X(0.25 * c.lambda + 0.5 * c.lambda), top.X(1.75 * c.lambda)];
    const bar = (p, q, at) => [[[p, at], [q, at]], [[p, at - 0.07], [p, at + 0.07]], [[q, at - 0.07], [q, at + 0.07]]];

    const last = 2 * c.T;
    const { unit, times } = shortUnit(last, 's');
    low.label({ x: { unit, times } });
    low.fit({ x: [0, last], y: [-reach, reach] });
    low.face(ctx);
    const path = (from, to) => Array.from({ length: N + 1 }, (_, i) => { const t = from + ((to - from) * i) / N; return [low.X(t), low.Y(y(s.probe, t)), 0.05]; });
    h.ahead.draw(path(0, last)); h.past.draw(c.t > 0 ? path(0, min(last, c.t)) : []);
    h.dot.position.set(low.X(min(last, c.t)), low.Y(c.y), 0.1);
    const ty = low.at.y[1] + 0.12;
    const fits = 1.75 * c.lambda <= h.view;
    h.dims.draw(...(fits ? bar(a, b, yl) : bar(top.X(0), top.X(c.lambda), yl)), ...bar(low.X(0.5 * c.T), low.X(1.5 * c.T), ty));
    stage.say(tags.lambda, `λ = ${fmt(c.lambda, 3)} m`);
    tags.lambda.position.set(fits ? (a + b) / 2 : top.X(0.5 * c.lambda), yl - 0.18, 0);
    stage.say(tags.T, `T = ${fmt(c.T, 3)} s`);
    tags.T.position.set(low.X(c.T), ty + 0.2, 0);
    stage.say(tags.pull, `pulled with ${fmt(s.tension, 3)} N`);
    tags.pull.position.set(2.85, 3.3, 0);
    tags.hint.position.set(-0.3, 4.0, 0);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law() {
    return [
      String.raw`v = \sqrt{F/\mu}`,
      String.raw`y = A\sin(kx - \omega t)`,
    ];
  },
  readoutCells(state, computed) {
    return [
      ['Wave speed', `${fmt(computed.v)} m/s`],
      ['Wavelength', `${fmt(computed.lambda)} m`],
      ['Period', `${fmt(computed.T)} s`],
      ['Height at the point', `${fmt(computed.y)} m`],
      ['Particle speed there', `${fmt(computed.vy)} m/s`],
      ['Average power', `${fmt(computed.P)} W`],
    ];
  },
  coach(state, computed) {
    const across = Math.abs(computed.vy) > 0.2 * computed.vmax;
    return {
      title: across ? 'The point moves across, not along' : 'The wave passes, the rope stays',
      body: String.raw`The speed is $${fmt(computed.v)}$ m/s, from the tension and the mass per length. The wavelength is $${fmt(computed.lambda)}$ m. At the watched point the rope is $${fmt(computed.y)}$ m from rest and its transverse speed is $${fmt(computed.vy)}$ m/s. The fastest that point ever goes is $${fmt(computed.vmax)}$ m/s, which is not the wave speed. Both graphs show true heights. The rope is drawn taller than it is long, so the wave can be seen.`,
    };
  },
});

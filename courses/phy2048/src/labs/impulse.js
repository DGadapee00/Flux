/**
 * Shows that a short large force and a long small one with the same area give the same change of
 * momentum, and that the shape of the pulse matters: the same peak and the same duration do not
 * mean the same impulse.
 *
 * The area is the closed form for a rectangle, a tent, or a half-sine. The check is a midpoint
 * sum of the same F(t). A scenario is the book's driver, stopped by a steady force (§9.2).
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { pulseForce, pulseImpulse } from '@flux/subjects/mechanics/momentum.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { clock } from '@flux/shells/scene/clock.js';
import { WHITE, createArea, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip, steel } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createBody, v3 } from '../scene/bodies.js';
import { createBars } from '../scene/charts.js';
import { defineScene, shortUnit } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, cos, max, min, sign } = Math;
const SHAPES = [['rect', 'Steady push'], ['tri', 'Triangle'], ['sine', 'Half of a sine wave']];

const scenarios = [
  { id: 'stop', short: 'Steady', name: 'A steady push that stops a 2 kg mass', m: 2, v0: 4, peak: -16, T: 0.5, shape: 'rect' },
  { id: 'tent', short: 'Triangle', name: 'The same change of momentum, as a triangle', m: 2, v0: 4, peak: -32, T: 0.5, shape: 'tri' },
  { id: 'belt', short: 'Seat belt', name: 'A driver in a seat belt: 860 N, 27 m/s, stopped in 2.5 s', m: 860 / G, v0: 27, peak: -(860 / G) * 27 / 2.5, T: 2.5, shape: 'rect' },
];

function areaOf(state) {
  const piece = (t0, t1) => {
    const n = 4000;
    const dt = (t1 - t0) / n;
    let sum = 0;
    for (let i = 0; i < n; i += 1) sum += pulseForce(state.shape, state.peak, state.T, t0 + (i + 0.5) * dt) * dt;
    return sum;
  };
  if (state.shape === 'tri') return piece(0, state.T / 2) + piece(state.T / 2, state.T);
  return piece(0, state.T);
}

function numbers(state) {
  const J = pulseImpulse(state.shape, state.peak, state.T);
  const dv = J / state.m;
  return { J, dv, vf: state.v0 + dv, Favg: J / state.T, peak: state.peak };
}

/** The impulse given by time t into the pulse. */
function soFar({ shape, peak, T }, t) {
  if (t <= 0) return 0;
  if (t >= T) return pulseImpulse(shape, peak, T);
  if (shape === 'rect') return peak * t;
  if (shape === 'sine') return ((peak * T) / PI) * (1 - cos((PI * t) / T));
  return t < T / 2 ? (peak * t * t) / T : (peak * T) / 2 - (peak * (T - t) ** 2) / T;
}

/** The body coasts in, is pushed for T seconds, and coasts on. `LEAD` is each coast as a share of T. */
const LEAD = 0.45;
const N = 240;
function trip(s) {
  const dt = ((1 + 2 * LEAD) * s.T) / N;
  const v = (i) => s.v0 + soFar(s, i * dt - LEAD * s.T) / s.m;
  const x = [0];
  for (let i = 1; i <= N; i += 1) x.push(x[i - 1] + v(i - 0.5) * dt);
  return { x, lo: min(...x), hi: max(...x) };
}
const time = clock({ end: (s) => (1 + 2 * LEAD) * s.T, watch: 5 });

const ROAD = 2.0;
const [L, R] = [-3.2, 3.2];
const FLOOR = -3.3;

function build(ctx) {
  const stage = createStage(ctx);
  const knob = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), new THREE.MeshBasicMaterial({ color: M.gold })));
  return {
    stage, knob, hold: grip(knob, 0.5),
    ball: stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.32, 40, 28), steel())), car: createBody(stage, 'carOpen', 0x4f86a8),
    road: createLines(stage, { width: 4, opacity: 0.8, most: 1 }), marks: createLines(stage, { width: 1.8, opacity: 0.45, most: 4 }),
    win: createWindow(stage, { x: { name: 'time', unit: 's', at: [-3.1, 0.75], n: 4 }, y: { name: 'force', unit: 'N', at: [FLOOR, 0.35], n: 5, color: CSS.gold } }),
    area: createArea(stage, { n: 160, color: M.teal, opacity: 0.45 }), rest: createArea(stage, { n: 160, color: M.teal, opacity: 0.12 }),
    curve: createLines(stage, { color: M.gold, width: 3.4, opacity: 1, most: 170 }), mean: createLines(stage, { color: M.pink, width: 2, opacity: 0.9, answer: true, most: 12 }),
    F: stage.force(M.gold, CSS.gold, 8), v: stage.force(M.white, WHITE, 9),
    bars: createBars(stage, [['at the start', M.white, WHITE], ['impulse', M.teal, CSS.teal], ['now', M.white, WHITE]], { w: 0.6 }),
    tags: {
      J: stage.tag('', { cls: 'part', rank: 8, answer: true }), mean: stage.tag('', { cls: 'part', color: '#e39bc4', rank: 6, answer: true }),
      p: stage.tag('momentum (kg·m/s)', { cls: 'part', rank: 7 }), top: stage.tag('', { cls: 'part', color: CSS.gold, rank: 7, given: true }),
      hint: stage.tag('Drag the gold dot to reshape the push', { cls: 'hint', rank: 10 }),
    },
    offered: true, unit: '',
  };
}

export default defineScene({
  id: 'impulse', exam: 'u5', title: 'Impulse', scenarios,
  hint: 'The push changes the momentum by the area under its graph. Drag the push and watch the area.',
  scene: {
    views: { side: { label: 'Side', flat: true, dir: [0, 0, 1], at: [0, -0.15, 0], w: 4.1, h: 4.2 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'xy', key: 'peak' }],
      down(s, h) { take(s, h); s.t = time.end(s); },
      move(s, h, at) {
        const [lo, hi] = h.win.range.y;
        const F = min(hi, max(lo, h.win.inv('y', at.y)));
        const t = min(h.win.range.x[1], h.win.inv('x', at.x)) * (s.shape === 'rect' ? 1 : 2);
        s.peak = Number(F.toPrecision(2));
        s.T = Number(max(0.08 * h.win.range.x[1], t).toPrecision(2));
        s.t = time.end(s);
      },
      up(s, h) { h.held = false; s.t = 0; time.pace(s); s.run.playing = true; },
    },
  },
  choices: [['shape', 'Shape of the push', SHAPES]],
  sliders: [
    ['peak', 'Peak force (N)', [-2000, 2000, 1], CSS.gold],
    ['T', 'Duration (s)', [0.05, 4, 0.05], CSS.gold],
    ['m', 'Mass (kg)', [0.05, 120, 0.05]],
    ['v0', 'Starting velocity (m/s)', [-40, 40, 0.1]],
  ],
  set(s, key, x) { const share = s.t / time.end(s); s[key] = x; s.t = share * time.end(s); time.pace(s); },
  ...time,
  predictions: [
    {
      id: 'impulse-longer',
      scenario: 'stop',
      ask: String.raw`Keep the area the same and take twice as long. What happens to the peak force?`,
      apply(s) { s.T *= 2; s.peak *= 0.5; },
      watch: [
        { id: 'J', label: 'the impulse', get: (c) => c.J },
        { id: 'peak', label: 'the peak force', get: (c) => c.peak },
      ],
      mode: 'dir',
      expect: { J: 'same', peak: 'smaller' },
      why: String.raw`Impulse is the area under $F(t)$. Stretching the pulse and halving its height leaves the area, and so $\Delta p$, alone. The peak force is what gets smaller. That is the whole point of a long stop.`,
    },
    {
      id: 'impulse-shape',
      scenario: 'stop',
      ask: String.raw`Keep the same peak and the same duration, but make the pulse a triangle instead of a rectangle. What happens to the impulse?`,
      apply(s) { s.shape = 'tri'; },
      watch: [{ id: 'J', label: 'the impulse', get: (c) => Math.abs(c.J), mode: 'factor' }],
      expect: { J: 0.5 },
      why: String.raw`A triangle with the same base and the same height has half the area of the rectangle. The peak is not the impulse. The area is.`,
    },
    {
      id: 'impulse-mass',
      scenario: 'stop',
      ask: String.raw`The same push acts on a mass twice as large. What happens to the change of velocity?`,
      apply(s) { s.m *= 2; },
      watch: [{ id: 'dv', label: 'the change of velocity', get: (c) => Math.abs(c.dv), mode: 'factor' }],
      expect: { dv: 0.5 },
      why: String.raw`$J = \Delta p = m\,\Delta v$. The impulse did not change, so twice the mass means half the change of velocity.`,
    },
  ],
  recompute(state, computed) {
    Object.assign(computed, numbers(state));
  },
  second(state) {
    const J = areaOf(state);
    const dv = J / state.m;
    return { J, dv, vf: state.v0 + dv, Favg: J / state.T, peak: state.peak };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    const end = time.end(s);
    const t = ctx.blind ? 0 : min(end, max(0, s.t));
    const tau = t - LEAD * s.T;
    const go = trip(s);
    const i = min(N, (t / end) * N);
    const x = go.x[Math.floor(i)] + (i % 1) * ((go.x[Math.floor(i) + 1] ?? go.x[N]) - go.x[Math.floor(i)]);
    const X = (q) => (go.hi - go.lo < 1e-12 ? 0 : L + ((q - go.lo) / (go.hi - go.lo)) * (R - L));
    h.road.draw([[-3.9, ROAD], [3.9, ROAD]]);
    const contact = [LEAD * s.T, (1 + LEAD) * s.T].map((q) => X(go.x[Math.round((q / end) * N)]));
    h.marks.draw(...contact.map((u) => [[u, ROAD - 0.05], [u, ROAD - 0.28]]));
    const belt = s.scenarioId === 'belt';
    h.ball.visible = !belt;
    h.car.o.visible = belt;
    const mid = [X(x), ROAD + (belt ? 0.42 : 0.35)];
    h.ball.position.set(...mid, 0);
    h.ball.rotation.z = -(X(x) - L) / 0.32;
    h.car.place(X(x), ROAD + 0.03, 0, 1.2);
    h.car.roll((X(x) - L) / 0.1);
    const v = s.v0 + soFar(s, tau) / s.m;
    const fast = max(1e-12, abs(s.v0), abs(c.vf));
    const lift = belt ? 1.0 : 0.85;
    h.v.set(v3(mid[0], ROAD + lift, 0.3), v3(sign(v) || 1, 0, 0), abs(v) < 1e-9 * fast ? 0 : (1.25 * abs(v)) / fast, `${fmt(v, 3)} m/s`, v3(sign(v) * -0.1, 0.27, 0));
    const F = pulseForce(s.shape, s.peak, s.T, tau);
    h.F.set(v3(mid[0] + sign(F) * (belt ? -0.0 : 0.3), mid[1], 0.4), v3(sign(F) || 1, 0, 0), tau < 0 || tau > s.T || s.peak === 0 ? 0 : (1.3 * abs(F)) / abs(s.peak), `${fmt(F, 3)} N`, v3(sign(F) * 0.4, -0.86, 0));

    // The pulse. The scale holds still while the hand moves it.
    if (!h.held) {
      const big = abs(s.peak) || 1;
      const y = shortUnit(big, 'N');
      const xs = s.T < 0.1 ? { unit: 'ms', times: 1e3 } : { unit: 's', times: 1 };
      const known = ctx.given?.(s.peak) !== false;
      const key = `${y.unit} ${xs.unit} ${known}`;
      if (key !== h.unit) { h.unit = key; win.label({ x: xs, y: { ...y, bare: !known } }); }
      const up = s.peak >= 0;
      win.fit({ x: [0, 1.3 * s.T], y: up ? [-0.3 * big, 1.25 * big] : [-1.25 * big, 0.3 * big] });
    }
    win.face(ctx);
    const Y = (f) => min(win.at.y[1], max(win.at.y[0], win.Y(f)));
    const f = (q) => pulseForce(s.shape, s.peak, s.T, q);
    const now = min(s.T, max(0, tau));
    h.area.draw((q) => [win.X(q * now), Y(0), Y(f(q * now)), 0.02]);
    h.rest.draw((q) => { const u = now + q * (s.T - now); return [win.X(u), Y(0), Y(f(u)), 0.02]; });
    h.curve.draw([[win.X(0), Y(0), 0.04], ...Array.from({ length: 161 }, (_, k) => { const u = (k / 160) * s.T; return [win.X(u), Y(f(u)), 0.04]; }), [win.X(s.T), Y(0), 0.04]], [[win.X(0), Y(0), 0.03], [win.X(win.range.x[1]), Y(0), 0.03]]);
    const apex = [win.X(s.shape === 'rect' ? s.T : s.T / 2), Y(s.peak)];
    h.knob.position.set(...apex, 0.06);
    h.knob.visible = h.hold.visible = !ctx.blind;
    const Fm = Y(c.Favg);
    const even = s.shape === 'rect';
    h.mean.draw(...(even ? [] : Array.from({ length: 9 }, (_, k) => [[win.X((s.T * k) / 9), Fm, 0.05], [win.X((s.T * (k + 0.6)) / 9), Fm, 0.05]])));
    stage.say(tags.mean, `average ${fmt(c.Favg, 3)} N`);
    tags.mean.center.set(0, 0.5);
    tags.mean.position.set(win.X(s.T) + 0.1, Fm, 0);
    stage.show(tags.mean, !even);
    stage.say(tags.top, `${fmt(s.peak, 3)} N`);
    tags.top.position.set(apex[0] + (even ? -0.5 : 0), apex[1] + (s.peak < 0 ? -0.24 : 0.24), 0);
    stage.say(tags.J, `area ${fmt(c.J, 3)} N·s`);
    tags.J.position.set(win.X(s.T / 2), Y(0) + (Y(s.peak) - Y(0)) * (even ? 0.5 : 0.3), 0.05);

    // The momentum: where it began, what the push has given, where it is.
    const [p0, dp] = [s.m * s.v0, soFar(s, tau)];
    const ends = [p0, p0 + c.J];
    const [lo, hi] = [min(0, ...ends), max(0, ...ends)];
    const k = 3.0 / max(1e-30, hi - lo);
    const base = FLOOR + 0.12 - lo * k;
    h.bars.draw([
      { x: 1.95, from: 0, to: p0, text: fmt(p0, 3) }, { x: 2.75, from: p0, to: p0 + dp, text: `${dp > 0 ? '+' : ''}${fmt(dp, 3)}` },
      { x: 3.55, from: 0, to: p0 + dp, text: fmt(abs(p0 + dp) < 1e-9 * abs(p0) ? 0 : p0 + dp, 3) },
    ], { y: base, k, x: [1.5, 4.0], under: FLOOR - 0.3, join: true });
    tags.p.position.set(2.75, 0.77, 0);
    tags.hint.position.set(-1.2, 1.35, 0);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law: () => [
    String.raw`J = \int F\,dt = \Delta p = m\,\Delta v`,
    String.raw`\text{steady } FT,\quad \text{triangle }\tfrac12 FT,\quad \text{half-sine }\dfrac{2FT}{\pi}`,
  ],
  readoutCells(state, computed) {
    return [
      ['Impulse', `${fmt(computed.J)} N·s`],
      ['Velocity afterward', `${fmt(computed.vf)} m/s`],
      ['Average force', `${fmt(computed.Favg)} N`],
      ['Peak force', `${fmt(state.peak)} N`],
      ['Change of velocity', `${fmt(computed.dv)} m/s`],
    ];
  },
  coach(state, computed) {
    const same = Math.abs(computed.J - pulseImpulse('rect', state.peak, state.T)) < 1e-6;
    return {
      title: 'The area is the whole story',
      body: [
        String.raw`The impulse is the area under the curve, $${fmt(computed.J)}$ N·s. It equals $m\Delta v$, so the velocity goes from $${fmt(state.v0)}$ to $${fmt(computed.vf)}$ m/s.`,
        same
          ? 'This pulse is a steady push, so the average force is the peak.'
          : String.raw`The peak is $${fmt(state.peak)}$ N, but the average over the duration is only $${fmt(computed.Favg)}$ N. A triangle or a half-sine spends time below its peak.`,
        state.scenarioId === 'belt'
          ? String.raw`The belt stops a driver of weight 860 N from 27 m/s in 2.5 s. The average force is a little more than the driver’s own weight.`
          : 'Stretch the pulse and the peak falls, if you keep the area fixed. Shorten it and the peak rises.',
      ],
    };
  },
});

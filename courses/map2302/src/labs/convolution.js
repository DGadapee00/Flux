/** Shows a slow sensor as a fading memory: each moment of the input leaves its own trace, and the
 * reading is what the traces add up to. The pulse and the convolution integral give the reading;
 * verify() steps the sensor's equation by RK4 from one corner of the input to the next. */
import { rcConvolution, rcPulse } from '@flux/subjects/math/causal-response.js';
import { integrate } from '@flux/subjects/math/ode.js';
import { defineScene, term, total } from '../scene/lab.js';
import { CSS, M, THREE, createStage, fatLine, fatSegments, grip, updateFatLine } from '../scene/stage.js';
import { setFatSegments } from '@flux/core/scene3d/manim.js';
import { clock } from '../scene/clock.js';
import { createRun, createWindow } from '../scene/window.js';
import { corners } from '../scene/strip.js';
import { signed, steady } from '../scene/phase.js';
import { niceStep } from '../scene/run.js';

const { abs, ceil, exp, expm1, max, min } = Math;
/** A chosen probe with a time constant of 4 s, in a duct whose air warms for a while. */
const probe = { a: 0.25, U: 40, delay: 2, duration: 6, t0: 0, t: 10, long: 24, unit: '°C', what: 'air' };
const scenarios = [
  { id: 'pulse', short: 'Warm gust', name: 'A probe in a gust of warm air', ...probe, kind: 'pulse' },
  { id: 'slow', short: 'Slower probe', name: 'The same gust, a probe with a longer memory', ...probe, a: 0.08, kind: 'pulse' },
  { id: 'burst', short: 'Short burst', name: 'A gust so short that it only leaves the memory', ...probe, U: 100, duration: 1, t: 6, kind: 'pulse' },
  { id: 'record', short: 'Real air', name: 'Air that keeps changing', ...probe, kind: 'record', D: 20, samples: [0, 6, 18, 30, 26, 12, 8, 22, 38, 34, 16, 6, 2, 0], t: 12 },
  { id: 'step', name: 'Air that warms and stays warm', ...probe, kind: 'step', t: 6 },
  { id: 'rc', name: 'A capacitor charged through a resistor', a: 2, U: 3, delay: 0.5, duration: 1, t0: 0, t: 2, long: 5, unit: 'V', what: 'source', kind: 'pulse' },
];
const until = (s) => (s.kind === 'record' ? s.D : s.kind === 'step' ? Infinity : s.delay + s.duration);
const at = (s, i) => (i * s.D) / (s.samples.length - 1);
/** The input. A record is straight lines between its samples. */
export function input(s, t) {
  if (s.kind !== 'record') return t >= s.delay && t < until(s) ? s.U : 0;
  const u = (t / s.D) * (s.samples.length - 1);
  if (u < 0 || u >= s.samples.length - 1) return 0;
  const i = Math.floor(u);
  return s.samples[i] + (u - i) * (s.samples[i + 1] - s.samples[i]);
}
/** The reading. On each straight piece of a record the integral has a closed form. */
export function reading(s, t) {
  if (s.kind !== 'record') return rcPulse(s.a, s.U, t, s.delay, s.duration, s.kind);
  let y = 0;
  for (let i = 0; i < s.samples.length - 1 && at(s, i) < t; i++) {
    const h = min(t, at(s, i + 1)) - at(s, i);
    const q = (s.samples[i + 1] - s.samples[i]) / (at(s, i + 1) - at(s, i));
    // y′ + a y = p + q τ, so y = p/a·a − q/a + q τ + C e^(−aτ), with the gain a already in the input.
    const base = s.samples[i] - q / s.a;
    y = base + q * h + (y - base) * exp(-s.a * h);
  }
  return t > s.D ? y * exp(-s.a * (t - s.D)) : y;
}
const end = (s) => s.long;
const time = clock({ end, watch: 10 });
const TRACES = 18;
const PTS = 120;
const FRONT = 3.9;

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, {
    x: { name: 'time', unit: 's', n: 7, at: [-5.4, 5.6] },
    y: { name: '', unit: '', n: 5, at: [-2.9, 2.7] },
    z: { name: 'when it arrived', unit: 's', color: CSS.gold, n: 5, at: [FRONT, -4] },
  });
  const line = (n, color, width, opacity = 1, answer = true) => stage.add(fatLine(new Array(n * 3).fill(0), { color, width, opacity }), answer);
  const ball = (color) => stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), new THREE.MeshBasicMaterial({ color })));
  const gust = ball(M.gold);
  const nowBall = ball(M.white);
  return {
    stage, win, gust, nowBall,
    run: createRun(stage, { n: 500 }),
    input: line(60, M.gold, 3, 1, false),
    ridge: line(200, M.gold, 2.2, 0.7),
    traces: Array.from({ length: TRACES }, () => line(PTS, M.teal, 2, 0.75)),
    slice: line(200, M.teal, 4),
    fill: stage.add(fatSegments(new Array(90 * 6).fill(0), { color: M.teal, width: 3.2, opacity: 0.4 }), true),
    gustGrip: grip(gust, 0.8), nowGrip: grip(nowBall, 0.8),
    tags: {
      now: stage.tag('', { color: CSS.yellow, rank: 8, answer: true }),
      area: stage.tag('', { color: CSS.teal, rank: 7, answer: true }),
      input: stage.tag('', { color: CSS.gold, rank: 6, given: true }),
      old: stage.tag('older', { cls: 'part', rank: 3 }),
      fresh: stage.tag('newer', { cls: 'part', rank: 3 }),
    },
    hint: stage.tag('Drag now, or the gust', { cls: 'hint', rank: 9 }),
    offered: true,
    key: '',
  };
}
const VIEWS = {
  space: { label: '3D', dir: [0.5, 0.4, 0.78], at: [-0.1, -0.2, 0], w: 7.3, h: 5 },
  graph: { label: 'Reading', flat: true, dir: [0, 0, 1], at: [-0.2, -0.2, 0], w: 6.5, h: 4.3 },
  past: { label: 'What it remembers', flat: true, dir: [1, 0, 0], at: [0, -0.2, 0], w: 5.2, h: 4.3 },
};

export default defineScene({
  id: 'convolution', exam: 'u3', title: 'Memory', hint: 'Drag the white ball to choose now. Drag the gold one to change the gust.', gapLimit: 2e-6, scenarios,
  scene: {
    views: VIEWS,
    hand: {
      parts: (h) => [{ grip: h.nowGrip, axis: 'x', now: true }, ...(h.gust.visible ? [{ grip: h.gustGrip, axis: 'xy' }] : [])],
      down(s, h) {
        h.offered = false;
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
      },
      move(s, h, value, part) {
        if (part.now) { s.t = min(max(h.win.inv('x', value), 0), s.long); return; }
        const u = niceStep(s.long / 200);
        s.duration = Number((Math.round(min(max(h.win.inv('x', value.x) - s.delay, u), 0.75 * s.long - s.delay) / u) * u).toPrecision(6));
        const f = niceStep(s.most / 100);
        s.U = Number((Math.round(min(max(h.win.inv('y', value.y), 0), s.most) / f) * f).toPrecision(6));
      },
    },
  },
  sliders: [
    ['a', 'Rate a (per second)', (s) => (s.unit === 'V' ? [0.25, 4, 0.05] : [0.04, 1.5, 0.01]), CSS.teal],
    ['U', 'Height of the input', (s) => [0, s.most || 200, niceStep((s.most || 200) / 100)], CSS.gold],
    ['duration', 'It lasts (s)', (s) => [0.1, Number((0.6 * s.long).toPrecision(2)), 0.1], CSS.gold],
  ],
  hidden: (s, key) => (key === 'duration' ? s.kind !== 'pulse' : key === 'U' ? s.kind === 'record' : false),
  note: 'Gold is the input. Each teal line is what one moment of it still counts for.',
  ...time,
  compute(s) {
    const y = reading(s, s.t);
    const last = until(s);
    const peakAt = s.kind === 'pulse' ? last : null;
    return { t: s.t, y, input: input(s, s.t), tau: 1 / s.a, rate: s.a * (input(s, s.t) - y), ...(peakAt === null ? {} : { peak: reading(s, peakAt), since: s.t - last }) };
  },
  verify(s, c) {
    const cuts = (s.kind === 'record' ? s.samples.map((_, i) => at(s, i)) : [s.delay, until(s)]).filter((q) => q > 0 && q < s.t);
    let y = 0;
    let from = 0;
    for (const to of [...cuts, s.t]) {
      const mid = (from + to) / 2;
      const [p, q] = [input(s, mid), (input(s, mid + 1e-3 * (to - from)) - input(s, mid - 1e-3 * (to - from))) / (2e-3 * (to - from))];
      y = integrate((t, v) => s.a * (p + q * (t - mid) - v), from, y, to, 1024).end;
      from = to;
    }
    const size = s.kind === 'record' ? max(...s.samples) : s.U || 1;
    // The integral over the past, added up directly.
    const sum = s.kind === 'record' ? c.y : rcConvolution(s.a, s.U, s.t, s.delay, s.kind === 'step' ? s.t + 1 : s.duration);
    return max(abs(y - c.y), abs(sum - c.y)) / size;
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags } = h;
    if (s.run.fresh) {
      h.offered = true;
      s.run.fresh = false;
      h.key = '';
      s.long = max(s.long, 1.2 * s.t);
      s.most = s.kind === 'record' ? 1.15 * max(...s.samples) : (s.scenarioId === 'burst' ? 1.15 : 1.35) * max(s.U, 1e-6);
      const u = niceStep(s.most / 10);
      s.most = Math.round(s.most / u) * u;
      s.reach = s.kind === 'step' ? s.long : s.kind === 'record' ? s.D : min(s.long, max(until(s) * 1.5, 0.45 * s.long));
      win.label({ x: { unit: 's' }, y: { name: s.unit === 'V' ? 'voltage' : 'above the room', unit: s.unit } });
      win.fit({ x: [0, s.long], y: [0, s.most], z: [-0.12 * s.reach, s.reach] }, true);
      time.pace(s);
    }
    if (until(s) < Infinity && until(s) > s.reach) { s.reach = until(s) * 1.1; win.fit({ z: [-0.12 * s.reach, s.reach] }); h.key = ''; }
    const seen = win.face(ctx);
    const { X, Y, Z } = win;
    const right = seen.right;
    const last = min(until(s), s.reach);
    const first = s.kind === 'record' ? 0 : s.delay;
    const key = [s.a, s.U, s.delay, s.duration, s.kind, s.reach].join();
    if (key !== h.key || seen.moved) {
      h.key = key;
      const pts = s.kind === 'record' ? s.samples.map((v, i) => [at(s, i), v]) : corners(s.kind === 'step' ? [[s.delay, s.U]] : [[s.delay, s.U], [until(s), -s.U]], 0, s.long);
      if (s.kind === 'record') pts.push([s.long, 0]);
      updateFatLine(h.input, new Float32Array(Array.from({ length: 60 }, (_, i) => { const [t, v] = pts[min(i, pts.length - 1)]; return [X(t), Y(v), FRONT]; }).flat()));
      // Each trace begins where its moment of input arrived, at the height of that input.
      h.traces.forEach((o, i) => {
        const q = first + ((i + 0.5) / TRACES) * (last - first);
        const v = input(s, q);
        updateFatLine(o, new Float32Array(Array.from({ length: PTS }, (_, j) => { const age = (j / (PTS - 1)) * (s.long - q); return [X(q + age), Y(v * exp(-s.a * age)), Z(q)]; }).flat()));
      });
      updateFatLine(h.ridge, new Float32Array(Array.from({ length: 200 }, (_, i) => { const q = first + (i / 199) * (last - first) * 0.99999; return [X(q), Y(input(s, q)), Z(q)]; }).flat()));
    }
    const now = h.run.draw(0, ctx.t, s.long, (t) => [X(t), Y(reading(s, t)), FRONT]);
    const y = reading(s, now);
    // What every past moment still counts for now. Its area, times a, is the reading.
    const to = min(now, last);
    const count = (q) => input(s, min(q, last - 1e-9 * s.long)) * exp(-s.a * (now - q));
    const some = to > first;
    h.slice.visible = some && !seen.front;
    h.fill.visible = h.slice.visible;
    if (h.slice.visible) {
      updateFatLine(h.slice, new Float32Array(Array.from({ length: 200 }, (_, i) => { const q = first + (i / 199) * (to - first); return [X(now), Y(count(q)), Z(q)]; }).flat()));
      setFatSegments(h.fill, Array.from({ length: 90 }, (_, i) => { const q = first + ((i + 0.5) / 90) * (to - first); return [X(now), Y(0), Z(q), X(now), Y(count(q)), Z(q)]; }).flat());
    }
    h.traces.forEach((o, i) => { o.visible = !seen.end; o.material.opacity = seen.front ? 0.28 : first + ((i + 0.5) / TRACES) * (last - first) < now ? 0.8 : 0.25; });
    h.ridge.visible = !seen.front && !seen.end;
    h.input.visible = !seen.end;
    for (const o of [h.run.dot, ...h.run.lines.flatMap((q) => [q.past.line, q.ahead.line])]) o.visible = !seen.end;

    h.gust.visible = s.kind === 'pulse' && !seen.end;
    h.gust.position.set(X(until(s)), Y(s.U), FRONT);
    h.nowBall.visible = !seen.end;
    h.nowBall.position.set(X(now), Y(0), FRONT);
    const step = niceStep(s.most / 60);
    stage.say(tags.now, `${steady(y, step)} ${s.unit}`);
    tags.now.position.set(X(now), Y(y) + (c.rate >= 0 ? -0.36 : 0.36), FRONT).addScaledVector(right, 0.62);
    stage.show(tags.now, !seen.end);
    stage.say(tags.area, some ? `a × area = ${steady(y, step)} ${s.unit}` : '');
    if (some) { const q = first + 0.6 * (to - first); tags.area.position.set(X(now), seen.end ? win.at.y[1] - 0.2 : Y(count(to)) + 0.45, seen.end ? (FRONT - 4) / 2 : Z(q)); }
    stage.show(tags.area, some && seen.end);
    stage.say(tags.input, s.kind === 'record' ? s.what : `${s.what} ${signed(s.U)} ${s.unit}`);
    const mid = s.kind === 'record' ? at(s, 8) : s.kind === 'step' ? s.delay + 0.3 * (s.long - s.delay) : s.delay + s.duration / 2;
    tags.input.position.set(X(mid), Y(input(s, mid)) + 0.3, FRONT);
    stage.show(tags.input, !seen.end);
    tags.old.position.set(X(now), win.at.y[0] + 0.25, Z(first) + 0.5);
    tags.fresh.position.set(X(now), win.at.y[0] + 0.25, Z(to) - 0.55);
    stage.show(tags.old, some && seen.end);
    stage.show(tags.fresh, some && seen.end);
    stage.say(h.hint, h.gust.visible ? 'Drag now, or the gust' : 'Drag now');
    h.hint.position.copy(h.nowBall.position).add(new THREE.Vector3(0, 0.62, 0)).addScaledVector(right, 1.1);
    stage.show(h.hint, h.offered && h.nowBall.visible && !ctx.blind);
    return [{ object: h.nowBall, r: 0.16 }, ...(h.gust.visible ? [{ object: h.gust, r: 0.16 }] : [])];
  },
  law: () => [String.raw`\textcolor{#ffff00}{y}'=a\,(\textcolor{#f0ac5f}{f}-\textcolor{#ffff00}{y})`, String.raw`\textcolor{#ffff00}{y(t)}=a\int_0^t\textcolor{#5cd0b3}{f(\tau)\,e^{-a(t-\tau)}}\,d\tau`],
  liveRows(s, c) {
    const n = (v) => `${signed(Number(v.toPrecision(3)))} ${s.unit}`;
    return term(`${s.what} now`, n(c.input), CSS.gold) + total('reading y', n(c.y)) + (c.peak === undefined ? '' : term('highest reading', n(c.peak), CSS.yellow)) + term('memory 1/a', `${signed(Number(c.tau.toPrecision(3)))} s`, CSS.teal) + (c.since > 0 ? term('left of it since', `${signed(Number((100 * exp(-s.a * c.since)).toPrecision(3)))}%`) : '');
  },
  coach: (s, c) => (s.kind === 'record' ? { title: 'Peaks come out late and low', body: 'The reading is a weighted average of the recent past. It rounds off every peak, and it is highest after the air has already begun to cool.' }
    : s.duration * s.a < 0.3 ? { title: 'This is the impulse response', body: 'The gust is over before the probe has moved far. What is left is the memory itself, a e^(−at), scaled by how much warmth went in.' }
      : c.since > 0 ? { title: 'The gust is over. The reading is not', body: 'No warm air is arriving, but its traces are still fading. Turn to “What it remembers” and drag time: the whole shape shrinks together.' }
        : { title: 'It is always catching up', body: 'The probe never reads what the air is now. It reads the past, with the newest moments counting most. Raise a and it forgets faster, so it follows more closely.' }),
});

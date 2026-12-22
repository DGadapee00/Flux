/** Shows a first-order system following an input that changes: a building through three days, and a
 * steel part cooling. The complex response F/(a+iω) gives the steady part; verify() steps the
 * equation by RK4, once from the start and once around a full steady cycle. */
import { cooling, integrate } from '@flux/subjects/math/ode.js';
import { defineScene, term, total } from '../scene/lab.js';
import { CSS, M, THREE, createStage, fatLine, grip, updateFatLine } from '../scene/stage.js';
import { clock, holdStart, runOn } from '../scene/clock.js';
import { createRun, createWindow } from '../scene/window.js';
import { signed, steady } from '../scene/phase.js';
import { niceStep } from '../scene/run.js';

const { PI, abs, atan2, cos, exp, hypot, log, max, min, sin } = Math;
const DAY = (2 * PI) / 24;
const house = { kind: 'day', a: 0.2, M0: 10, B: 8, H: 0, w: DAY, y0: 15, t0: 0, t: 30, long: 72 };
const part = { kind: 'cool', y0: 90, Ta: 20, Ta2: 20, a: 0.001, move: 300, target: 45, t0: 0, t: 600, long: 3000 };
const scenarios = [
  { id: 'day', short: 'Building', name: 'A building through three days', ...house },
  { id: 'heated', short: 'With heating', name: 'The same building with a heater on', ...house, H: 2 },
  { id: 'insulated', short: 'Well insulated', name: 'The same building, better insulated', ...house, a: 0.05 },
  { id: 'cool', short: 'Steel part', name: 'A hot steel part in still air', ...part },
  { id: 'switch', short: 'Moved outside', name: 'A hot steel part carried into colder air', ...part, Ta2: 5 },
  { id: 'slow', name: 'One sinusoid in, one sinusoid out', kind: 'signal', a: 1, A: 2, w: 1, M0: 0, B: 0, H: 0, y0: 0, t0: 0, t: 8, long: 20 },
];

/** The steady response as a turning arrow: its centre, its size and angle at t=0, and what drives it. */
export function parts(s) {
  const signal = s.kind === 'signal';
  const shown = signal ? s.A : -s.B;
  const F = signal ? s.A : -s.a * s.B;
  const d = s.a * s.a + s.w * s.w;
  const [re, im] = [(F * s.a) / d, (-F * s.w) / d];
  const mean = signal ? 0 : s.M0 + s.H / s.a;
  return { mid: signal ? 0 : s.M0, mean, shown, re, im, amp: hypot(re, im), C: s.y0 - mean - re };
}
const spin = ([re, im], a) => [re * cos(a) - im * sin(a), re * sin(a) + im * cos(a)];
const cool = (s) => s.kind === 'cool';
const temperature = (s, t) => cooling(s.y0, s.Ta, s.a, t, s.Ta2, s.move).T;
const forcing = (s) => (s.kind === 'signal' ? (t) => s.A * cos(s.w * t) : (t) => s.a * (s.M0 - s.B * cos(s.w * t)) + s.H);
const time = clock({ end: (s) => s.long, watch: 11 });
/** When the part first reaches its target, from the closed form of whichever segment it is in. */
function reach(s) {
  const at = (T0, Ta) => (T0 > s.target && s.target > Ta ? log((T0 - Ta) / (s.target - Ta)) / s.a : Infinity);
  const first = at(s.y0, s.Ta);
  return first <= s.move ? first : s.move + at(temperature(s, s.move), s.Ta2);
}

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, {
    x: { name: 'time', unit: 'h', n: 6, at: [-6, 6] },
    y: { name: 'temperature', unit: '°C', n: 6, at: [-3, 3] },
    z: { name: '', bare: true, n: 6, at: [-3, 3] },
  });
  const line = (color, width, opacity, answer = true) => stage.add(fatLine([0, 0, 0, 0, 0, 0], { color, width, opacity }), answer);
  const start = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), new THREE.MeshBasicMaterial({ color: M.white })));
  const door = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), new THREE.MeshBasicMaterial({ color: M.blue })));
  return {
    stage, win, start, door,
    run: createRun(stage, { n: 420 }),
    outside: stage.strand(420, () => 0.75, { width: 2.6, color: M.blue, answer: false }),
    inTip: line(M.yellow, 4.4), outTip: line(M.blue, 3.6, 1, false),
    outDot: stage.bead(0.1, M.blue, false),
    mean: line(M.white, 1.3, 0.4), hub: stage.strand(160, () => 0.5, { width: 1.6, color: M.gold }),
    arc: line(M.gold, 2.4), peaks: line(M.gold, 2.4), goal: line(M.green, 1.8, 0.8, false),
    startGrip: grip(start, 0.8), doorGrip: grip(door, 0.8),
    tags: {
      now: stage.tag('', { color: CSS.yellow, rank: 8, answer: true }),
      out: stage.tag('', { color: CSS.blue, rank: 7, given: true }),
      lag: stage.tag('', { color: CSS.gold, rank: 6, answer: true }),
      mean: stage.tag('', { cls: 'part', rank: 4, answer: true }),
      goal: stage.tag('', { color: CSS.green, rank: 6 }),
    },
    hint: stage.tag('', { cls: 'hint', rank: 9 }),
    offered: true,
  };
}
const SPACE = { label: '3D', dir: [0.6, 0.34, 0.76], at: [0, -0.1, 0], w: 6.6, h: 4.7 };
const GRAPH = { label: 'Time graph', flat: true, dir: [0, 0, 1], at: [-0.2, -0.2, 0], w: 6.8, h: 4.3 };
const VIEWS = { space: SPACE, graph: GRAPH, arrows: { label: 'Turning arrows', flat: true, dir: [1, 0, 0], at: [0, 0, 0], w: 4.2, h: 4.2 } };

export default defineScene({
  id: 'first-order-response', exam: 'u1', title: 'Heat through a day', hint: 'Drag the starting temperature.', gapLimit: 1e-6, scenarios,
  scene: {
    views: (s) => (cool(s) ? { graph: GRAPH } : VIEWS),
    hand: {
      parts: (h) => [{ grip: h.startGrip, axis: 'y' }, ...(h.door.visible ? [{ grip: h.doorGrip, axis: 'x', door: true }] : [])],
      down(s, h) {
        h.offered = false;
        holdStart(s);
      },
      move(s, h, value, part) {
        const [lo, hi] = h.win.goal.y;
        if (part.door) {
          s.move = Math.round(min(max(h.win.inv('x', value), 0), 0.9 * s.long) / 10) * 10;
          s.t = s.move;
        } else {
          const u = niceStep((hi - lo) / 200);
          s.y0 = Number((Math.round(min(max(h.win.inv('y', value), lo), hi) / u) * u).toPrecision(6));
        }
      },
      up: (s, h, p) => { if (p.door) s.run.playing = true; else runOn(s); },
    },
  },
  sliders: [
    ['y0', 'Starting value', (s) => (cool(s) ? [30, 150, 1] : s.kind === 'signal' ? [-4, 4, 0.1] : [-5, 40, 0.5])],
    ['a', 'Leak rate K', (s) => (cool(s) ? [0.0002, 0.004, 0.0001] : s.kind === 'signal' ? [0.1, 4, 0.05] : [0.02, 1, 0.01]), CSS.yellow],
    ['B', 'Outdoor swing (°C)', [0, 15, 0.5], CSS.blue],
    ['H', 'Heating (°C per hour)', [0, 5, 0.1]],
    ['A', 'Input size A', [0.1, 5, 0.1], CSS.blue],
    ['w', 'Input ω', [0.1, 6, 0.1], CSS.blue],
    ['Ta2', 'Outside air (°C)', [-20, 20, 1], CSS.blue],
  ],
  hidden: (s, key) => ({ B: s.kind !== 'day', H: s.kind !== 'day', A: s.kind !== 'signal', w: s.kind !== 'signal', Ta2: s.scenarioId !== 'switch' })[key] || false,
  note: 'Blue is what drives it. Yellow is how it answers.',
  ...time,
  compute(s) {
    if (cool(s)) {
      const T = temperature(s, s.t);
      const air = s.t < s.move ? s.Ta : s.Ta2;
      const out = { t: s.t, y: T, T, air, rate: -s.a * (T - air), half: Math.LN2 / s.a };
      const when = reach(s);
      if (Number.isFinite(when)) out.when = when;
      return out;
    }
    const p = parts(s);
    const phase = atan2(s.w, s.a);
    const free = p.C * exp(-s.a * s.t);
    const steadyPart = p.mean + spin([p.re, p.im], s.w * s.t)[0];
    const y = steadyPart + free;
    return { t: s.t, y, steady: steadyPart, free, mean: p.mean, amp: p.amp, swing: p.amp, gain: p.amp / (abs(p.shown) || 1), phase, lag: phase / s.w, input: p.mid + p.shown * cos(s.w * s.t), rate: forcing(s)(s.t) - s.a * y };
  },
  verify(s, c) {
    if (cool(s)) {
      const go = (y, a, b, Ta) => (b > a ? integrate((t, T) => -s.a * (T - Ta), a, y, b, 4096).end : y);
      const T = go(go(s.y0, 0, min(s.t, s.move), s.Ta), s.move, s.t, s.Ta2);
      const at = c.when === undefined ? s.target : go(go(s.y0, 0, min(c.when, s.move), s.Ta), s.move, c.when, s.Ta2);
      return max(abs(T - c.T), abs(at - s.target)) / 100;
    }
    const f = forcing(s);
    const rk = (y, a, b) => integrate((t, T) => f(t) - s.a * T, a, y, b, 8192).end;
    const size = max(1, abs(c.mean), c.amp);
    // The steady part has to come back to itself after one turn, and stand at its top one lag after the input does.
    const p = parts(s);
    const from = p.mean + p.re;
    const topAt = c.lag + (s.kind === 'signal' ? 0 : PI / s.w);
    return max(abs(rk(s.y0, 0, s.t) - c.y), abs(rk(from, 0, (2 * PI) / s.w) - from), abs(rk(from, 0, topAt) - (p.mean + p.amp))) / size;
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win } = h;
    const isCool = cool(s);
    const signal = s.kind === 'signal';
    const p = isCool ? null : parts(s);
    if (s.run.fresh) {
      h.offered = true;
      s.run.fresh = false;
      s.long = max(s.long, 1.1 * s.t);
      if (signal) s.long = max((4 * 2 * PI) / s.w, 1.1 * s.t);
      win.flat(isCool);
      win.label({ x: { name: signal ? 't' : 'time', unit: isCool ? 's' : signal ? '' : 'h' }, y: { name: signal ? 'y' : 'temperature', unit: signal ? '' : '°C' } });
      h.sized = '';
      time.pace(s);
    }
    // Room for both circles at one scale, so that they stay circles seen end on.
    const want = isCool ? [min(0, s.Ta2 < 0 ? s.Ta2 - 5 : 0), max(100, s.y0 * 1.1)] : (() => {
      const hi = max(p.mid + abs(p.shown), p.mean + p.amp, s.y0);
      const lo = min(p.mid - abs(p.shown), p.mean - p.amp, s.y0);
      const u = niceStep((hi - lo) / 12);
      const mid = Math.round((hi + lo) / 2 / u) * u;
      const R = Math.ceil(((hi - lo) / 2) * 1.12 / u) * u || 1;
      return [mid - R, mid + R];
    })();
    const sized = [...want, s.long].join();
    if (sized !== h.sized) {
      const first = !h.sized;
      h.sized = sized;
      const R = (want[1] - want[0]) / 2;
      win.fit({ x: [0, s.long], y: want, z: [-R, R] }, first && !h.seen);
      h.seen = true;
    }
    const seen = win.face(ctx);
    const { X, Y, Z } = win;
    const { tags } = h;
    const t = min(ctx.t, s.long);
    const hid = [h.inTip, h.outTip, h.outDot, h.mean, h.hub.line, h.arc, h.peaks];
    for (const o of hid) o.visible = !isCool;
    h.goal.visible = isCool && !!s.target;
    h.door.visible = isCool && s.scenarioId === 'switch';
    const side = seen.right;
    const u = signal ? '' : ' °C';
    const step = niceStep((want[1] - want[0]) / 40);
    const say = (v) => `${steady(v, step)}${u}`;

    if (isCool) {
      const at = (q) => [X(q), Y(temperature(s, q)), 0];
      const now = h.run.draw(0, t, s.long, at);
      const y = temperature(s, now);
      h.outside.draw((_, f) => { const q = f * s.long; const edge = s.move / s.long; return [X(q), Y(f < edge ? s.Ta : s.Ta2), 0]; });
      h.start.position.set(X(0), Y(s.y0), 0);
      h.door.position.set(X(s.move), Y(s.Ta2), 0);
      if (h.goal.visible) updateFatLine(h.goal, [X(0), Y(s.target), 0, X(s.long), Y(s.target), 0]);
      stage.say(tags.now, say(y));
      tags.now.position.set(min(X(now) + 0.8, 5.3), Y(y) + 0.4, 0);
      stage.show(tags.now, now > 0.02 * s.long);
      stage.say(tags.out, h.door.visible ? 'colder air' : 'the air');
      tags.out.position.set(X(0.86 * s.long), Y(s.Ta2) - 0.28, 0);
      stage.show(tags.out, true);
      stage.say(tags.goal, 'cool enough to handle');
      tags.goal.position.set(X(0.8 * s.long), Y(s.target) + 0.28, 0);
      stage.show(tags.goal, h.goal.visible);
      stage.say(tags.lag, c.when < s.long ? `${Math.round(c.when)} s` : '');
      if (c.when) tags.lag.position.set(X(c.when) - 0.1, Y(s.target) - 0.36, 0);
      stage.show(tags.lag, c.when < s.long && now >= c.when);
      stage.show(tags.mean, false);
    } else {
      const inner = (q) => { const [re, im] = spin([p.re, p.im], s.w * q); return [p.mean + re + p.C * exp(-s.a * q), im]; };
      const outer = (q) => { const [re, im] = spin([p.shown, 0], s.w * q); return [p.mid + re, im]; };
      const flat = seen.front ? 0 : 1;
      const place = (q, [v, im]) => [X(q), Y(v), Z(im) * flat];
      const now = h.run.draw(0, t, s.long, (q) => place(q, inner(q)));
      h.outside.draw((_, f) => place(f * s.long, outer(f * s.long)));
      const I = place(now, inner(now));
      const O = place(now, outer(now));
      // The indoor arrow turns about a centre that drifts in as the start is forgotten.
      const hub = (q) => [X(q), Y(p.mean + p.C * exp(-s.a * q)), 0];
      h.hub.draw((_, f) => hub(f * s.long));
      updateFatLine(h.inTip, [...hub(now), ...I]);
      updateFatLine(h.outTip, [X(now), Y(p.mid), 0, ...O]);
      h.outDot.position.set(...O);
      updateFatLine(h.mean, [X(0), Y(p.mean), 0, X(s.long), Y(p.mean), 0]);
      h.start.position.set(X(0), Y(s.y0), place(0, inner(0))[2]);

      // How late: the angle between the arrows end on, the gap between two peaks on the time graph.
      const first = (signal ? 0 : PI) / s.w;
      const turn = (2 * PI) / s.w;
      const late = c.lag;
      const top = first + turn * max(0, Math.floor((s.long - late - first) / turn));
      h.arc.visible = !seen.front && p.amp > 0;
      const a0 = s.w * now + (p.shown < 0 ? PI : 0);
      const r = 0.5 * min(abs(Y(p.shown) - Y(0)), abs(Y(p.amp) - Y(0)), 2.2);
      const dir = (a) => [X(now), Y(p.mean) + r * cos(a), r * sin(a)];
      updateFatLine(h.arc, new Float32Array(Array.from({ length: 24 }, (_, i) => dir(a0 - (i / 23) * c.phase)).flat()));
      h.peaks.visible = seen.front;
      const yo = Y(max(p.mid + abs(p.shown), p.mean + p.amp)) + 0.16;
      updateFatLine(h.peaks, [X(top), Y(p.mid + abs(p.shown)), 0, X(top), yo, 0, X(top + late), yo, 0, X(top + late), Y(p.mean + p.amp), 0]);
      stage.say(tags.lag, `${steady(late, 0.3)}${signal ? '' : ' h'} later`);
      if (seen.front) tags.lag.position.set(X(top + late / 2), yo + 0.26, 0);
      else { const [x, y, z] = dir(a0 - c.phase / 2); tags.lag.position.set(x, Y(p.mean) + (y - Y(p.mean)) * 1.7, z * 1.7); }
      stage.show(tags.lag, p.amp > 0 && (seen.front || seen.end));

      const push = (o, [x, y, z], up, k = 0.62) => o.position.set(x, y + up, z).addScaledVector(side, k);
      stage.say(tags.now, say(inner(now)[0]));
      stage.say(tags.out, signal ? say(outer(now)[0]) : `outside ${say(outer(now)[0])}`);
      const over = I[1] >= O[1];
      push(tags.now, I, over ? 0.38 : -0.38);
      push(tags.out, O, over ? -0.4 : 0.4, 0.75);
      stage.show(tags.now, true);
      stage.show(tags.out, true);
      stage.say(tags.mean, signal ? '' : `mean ${signed(p.mean)}${u}`);
      tags.mean.position.set(X(s.long) - 0.9, Y(p.mean) + 0.24, 0);
      stage.show(tags.mean, !signal && !seen.end);
      stage.show(tags.goal, false);
    }
    stage.say(h.hint, h.door.visible ? 'Drag when it moves, or its start' : 'Drag the start');
    h.hint.position.copy(h.start.position).add(new THREE.Vector3(0, Y(s.y0) > 1.8 ? -0.7 : 0.7, 0)).addScaledVector(side, h.door.visible ? 1.7 : 1.1);
    stage.show(h.hint, h.offered && !ctx.blind && !seen.end);
    return [{ object: h.start, r: 0.16 }];
  },
  law: (s) => (cool(s) ? [String.raw`T'=-k\,(T-T_a)`, String.raw`T=T_a+(T_0-T_a)e^{-kt}`]
    : s.kind === 'signal' ? [String.raw`y'+ay=A\cos\omega t`, String.raw`y=\dfrac{A}{\sqrt{a^2+\omega^2}}\cos(\omega t-\varphi)+Ce^{-at}`]
      : [String.raw`T'=K\,(M(t)-T)+H`, String.raw`T=\underbrace{\bar T-B_\mathrm{in}\cos(\omega t-\varphi)}_\text{steady}+Ce^{-Kt}`]),
  liveRows(s, c) {
    if (cool(s)) return term('air Tₐ', `${signed(c.air)} °C`, CSS.blue) + term('excess T − Tₐ', `${signed(c.T - c.air)} °C`) + term('T′', `${signed(c.rate)} °C/s`) + total('T', `${signed(c.T)} °C`) + term('excess halves every', `${signed(c.half)} s`) + (c.when ? term(`at ${signed(s.target)} °C after`, `${signed(c.when)} s`, CSS.green) : '');
    const u = s.kind === 'signal' ? '' : ' °C';
    return term('steady part', `${signed(c.steady)}${u}`) + term('left from the start', `${signed(c.free)}${u}`) + total(s.kind === 'signal' ? 'y' : 'T', `${signed(c.y)}${u}`) + term('swing out', `${signed(c.amp)}${u}`, CSS.yellow) + term('swing in', `${signed(s.kind === 'signal' ? s.A : s.B)}${u}`, CSS.blue) + term('lag φ/ω', `${signed(c.lag)}${s.kind === 'signal' ? '' : ' h'}`, CSS.gold);
  },
  coach: (s) => (cool(s)
    ? s.scenarioId === 'switch' ? { title: 'The slope jumps. The temperature does not', body: 'Colder air changes where the part is heading, so it cools faster at once. Its temperature carries on from where it was. Move it out sooner and see how much time that saves.' }
      : { title: 'It is the excess that halves', body: 'The part cools toward the air, not toward zero. The gap to the air halves in the same time whether the gap is large or small.' }
    : s.kind === 'signal' ? { title: 'Smaller and later', body: 'Dividing by a + iω shortens the arrow and turns it back. The start only adds a part that fades.' }
      : s.scenarioId === 'insulated' ? { title: 'Slower walls, a flatter day', body: 'A small K cuts the indoor swing and pushes the lag toward six hours, a quarter of the day. It can never pass that.' }
        : s.H > 0 ? { title: 'Heating lifts, and changes nothing else', body: 'A steady heater raises the mean by H/K. The swing and the lag are the same as without it.' }
          : { title: 'Two arrows, turning together', body: 'Look along the time axis. Both arrows turn once a day. The indoor one is shorter and always the same angle behind. The start fades, and the pattern that is left does not depend on it.' }),
});

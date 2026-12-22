/** Shows that every tap and every switch starts its own copy of one response, on its own clock.
 * Impulse and step responses are closed forms; verify() steps the equation by RK4 from one switch to
 * the next, with the jump in velocity put in by hand. */
import { switchedDecay, switchedOscillator } from '@flux/subjects/math/causal-response.js';
import { integrate } from '@flux/subjects/math/ode.js';
import { freeOscillator } from '@flux/subjects/math/oscillator.js';
import { defineScene, term, total } from '../scene/lab.js';
import { Arrow, CSS, M, THREE, coil, createStage, fatLine, grip, iron, steel, updateFatLine } from '../scene/stage.js';
import { clock } from '../scene/clock.js';
import { createRun, createWindow } from '../scene/window.js';
import { corners, createStrip } from '../scene/strip.js';
import { signed, steady } from '../scene/phase.js';
import { niceStep } from '../scene/run.js';

const { PI, abs, ceil, exp, max, min, sqrt } = Math;
/** The machine on its mount from Unit 2. */
const mount = { order: 2, m: 64, c: 320, k: 40000, x0: 0, v0: 0, delay: 0.2, duration: 0.3, t0: 0, t: 0.35, long: 1.6, most: 40 };
const warm = { order: 1, x0: 0, t0: 0 };
const scenarios = [
  { id: 'impulse', short: 'Tap', name: 'One hammer tap on a machine', ...mount, kind: 'impulse', F: 16 },
  { id: 'step', short: 'Push', name: 'A push that stays on', ...mount, kind: 'step', F: 400, most: 1000 },
  { id: 'moving', short: 'Already moving', name: 'A push on a machine that is already moving', ...mount, kind: 'step', F: 400, x0: 0.012, delay: 0.5, t: 0.9, most: 1000 },
  { id: 'heater', short: 'Heater', name: 'A heater that comes on late and then cycles', ...warm, kind: 'cycle', a: 0.05, F: 3, delay: 10, on: 10, period: 20, t: 35, long: 120, most: 6 },
  { id: 'motor', short: 'Motor', name: 'A motor started from rest, then loaded', ...warm, kind: 'load', a: 2, F: 300, load: 100, delay: 2, t: 3, long: 5, most: 200 },
  { id: 'pulse', name: 'A push that lasts a set time', ...mount, kind: 'pulse', F: 400, most: 1000 },
];
const second = (s) => s.order === 2;
/** Every input is a list of switches: [when, how much is added]. */
export function switches(s) {
  if (s.kind === 'step') return [[s.delay, s.F]];
  if (s.kind === 'pulse') return [[s.delay, s.F], [s.delay + s.duration, -s.F]];
  if (s.kind === 'load') return [[0, s.F], [s.delay, -s.load]];
  if (s.kind === 'cycle') return Array.from({ length: ceil(max(0, max(s.long, s.t) - s.delay) / s.period) }, (_, i) => [[s.delay + i * s.period, s.F], [s.delay + i * s.period + s.on, -s.F]]).flat();
  return [];
}
/** Position and velocity, or value and rate, at time t. */
export function respond(s, t) {
  if (second(s)) return switchedOscillator(s.m, s.c, s.k, s.x0, s.v0, t, s.delay, s.F, s.kind, s.duration);
  const r = switchedDecay(s.a, s.x0, switches(s), t);
  return { x: r.y, v: r.rate, input: r.input };
}
/** The motion as separate pieces that add up to it: what was there before, then one per event. */
function pieces(s) {
  const out = [];
  if (second(s)) {
    if (s.x0 || s.v0) out.push([0, (t) => freeOscillator(s.m, s.c, s.k, s.x0, s.v0, t).x]);
    if (s.kind === 'pulse') { out.push([s.delay, (t) => switchedOscillator(s.m, s.c, s.k, 0, 0, t, s.delay, s.F, 'step').x], [s.delay + s.duration, (t) => -switchedOscillator(s.m, s.c, s.k, 0, 0, t, s.delay + s.duration, s.F, 'step').x]); }
    else if (out.length) out.push([s.delay, (t) => switchedOscillator(s.m, s.c, s.k, 0, 0, t, s.delay, s.F, s.kind).x]);
    return out;
  }
  const sw = switches(s);
  if (s.kind === 'cycle') for (let i = 0; i < sw.length; i += 2) out.push([sw[i][0], (t) => switchedDecay(s.a, 0, [sw[i], sw[i + 1]], t).y]);
  else for (const one of sw) out.push([one[0], (t) => switchedDecay(s.a, 0, [one], t).y]);
  return out;
}
const time = clock({ end: (s) => s.long, watch: 9 });
const PIECES = 8;
const PTS = 260;
const TOP = 3.35;

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, {
    x: { name: 'time', unit: 's', n: 8, at: [-4.6, 5.6] },
    y: { name: 'moved', unit: 'mm', n: 6, at: [-3.2, 2.4] },
    z: { name: 'velocity', unit: 'm/s', color: CSS.green, n: 5, at: [3, -3] },
  });
  const body = stage.add(new THREE.Group());
  body.add(new THREE.Mesh(new THREE.BoxGeometry(1, 0.8, 0.8), steel()));
  const slab = stage.add(new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 1.2), iron()));
  slab.position.set(-6.4, -3.2, 0);
  const ball = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), new THREE.MeshBasicMaterial({ color: M.gold })));
  return {
    stage, win, body, slab, ball,
    spring: coil(stage, { coils: 6, radius: 0.3 }),
    run: createRun(stage, { n: 700 }),
    strip: createStrip(stage, win, { base: TOP, height: 0.95 }),
    pieces: Array.from({ length: PIECES }, () => stage.add(fatLine(new Array(PTS * 3).fill(0), { color: M.teal, width: 2, opacity: 0.75 }), true)),
    kick: stage.add(new Arrow(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 1, M.gold, undefined, undefined, 0.05)),
    jump: stage.add(fatLine([0, 0, 0, 0, 0, 0], { color: M.green, width: 3.4 }), true),
    hit: stage.add(new Arrow(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 1, M.gold, undefined, undefined, 0.05), true),
    still: stage.add(fatLine([0, 0, 0, 0, 0, 0], { color: M.white, width: 1.4, opacity: 0.45 }), true),
    ballGrip: grip(ball, 0.85),
    tags: {
      now: stage.tag('', { color: CSS.yellow, rank: 8, answer: true }),
      jump: stage.tag('', { color: CSS.green, rank: 7, answer: true }),
      still: stage.tag('', { cls: 'part', rank: 5, answer: true }),
      piece: stage.tag('', { cls: 'part', color: CSS.teal, rank: 4, answer: true }),
    },
    hint: stage.tag('', { cls: 'hint', rank: 9 }),
    offered: true,
  };
}
const GRAPH = { label: 'Time graph', flat: true, dir: [0, 0, 1], at: [-0.7, 0.35, 0], w: 6.9, h: 4.6 };
const VIEWS = {
  space: { label: '3D', dir: [0.56, 0.34, 0.78], at: [-0.5, 0.25, 0], w: 7.1, h: 5 },
  graph: GRAPH,
  phase: { label: 'Phase portrait', flat: true, dir: [1, 0, 0], at: [0, -0.4, 0], w: 4.3, h: 4 },
};
const UNIT = { impulse: 'N s', step: 'N', pulse: 'N', cycle: '°C a minute', load: 'rad/s²' };

export default defineScene({
  id: 'laplace', exam: 'u3', title: 'Taps and switches', hint: 'Drag the gold ball to change when it happens, and how hard.', gapLimit: 2e-6, scenarios,
  scene: {
    views: (s) => (second(s) ? VIEWS : { graph: GRAPH }),
    hand: {
      parts: (h) => (h.ball.visible ? [{ grip: h.ballGrip, axis: 'xy' }] : []),
      down(s, h) {
        h.offered = false;
        s.run.playing = false;
        s.run.stopAt = null;
        s.run.touched = true;
      },
      move(s, h, { x, y }) {
        const u = niceStep(s.long / 200);
        const when = min(max(h.win.inv('x', x), 0), 0.85 * s.long);
        s.delay = Number((Math.round(when / u) * u).toPrecision(6));
        const f = niceStep(s.most / 100);
        const v = Number((Math.round(min(max(h.strip.inv(y), 0), s.most) / f) * f).toPrecision(6));
        if (s.kind === 'load') s.load = max(0, min(s.F, s.F - v));
        else s.F = v;
        s.t = s.delay;
      },
      // Pick it up a little before the event, so that the change is seen.
      up(s) {
        s.t = max(0, s.delay - 0.06 * s.long);
        s.run.playing = true;
      },
    },
  },
  sliders: [
    ['delay', 'When it happens', (s) => [0, Number((0.85 * s.long).toPrecision(3)), niceStep(s.long / 200)], CSS.gold],
    ['F', 'How much', (s) => (s.kind === 'load' ? [100, 400, 5] : [0, s.most, niceStep(s.most / 100)]), CSS.gold],
    ['load', 'Load taken off (rad/s²)', [0, 300, 5], CSS.gold],
    ['on', 'On for (min)', [2, 20, 1], CSS.gold],
    ['period', 'Repeats every (min)', [10, 40, 1], CSS.gold],
    ['a', 'Loss rate a', (s) => (s.kind === 'load' ? [0.5, 5, 0.1] : [0.01, 0.2, 0.005]), CSS.yellow],
    ['x0', 'Moved at the start (mm)', (s) => [-20 * (s.span || 1), 20 * (s.span || 1), 0.5]],
    ['c', 'Damping c (N s/m)', (s) => [0, Number((2 * sqrt(s.m * s.k)).toPrecision(2)), Number((sqrt(s.m * s.k) / 100).toPrecision(1))], CSS.green],
  ],
  get: (s, key) => (key === 'x0' ? s.x0 * 1000 : s[key]),
  set(s, key, v) {
    s[key] = key === 'x0' ? v / 1000 : v;
    if (s.kind === 'cycle') s.on = min(s.on, s.period);
    if (s.kind === 'load') s.load = min(s.load, s.F);
  },
  hidden: (s, key) => ({ load: s.kind !== 'load', on: s.kind !== 'cycle', period: s.kind !== 'cycle', a: second(s), c: !second(s), x0: s.scenarioId !== 'moving' })[key] || false,
  switches: [['parts', 'Pieces']],
  note: 'Gold is what is done to it. Yellow is how it answers. Teal is what each event does alone.',
  ...time,
  compute(s) {
    const r = respond(s, s.t);
    const out = { t: s.t, x: r.x, y: r.x, v: r.v, delay: s.delay };
    if (second(s)) return Object.assign(out, { free: freeOscillator(s.m, s.c, s.k, s.x0, s.v0, s.t).x, still: s.kind === 'impulse' ? 0 : s.F / s.k, kick: s.kind === 'impulse' ? s.F / s.m : 0, wn: sqrt(s.k / s.m), zeta: s.c / (2 * sqrt(s.k * s.m)) });
    out.input = r.input;
    if (s.kind === 'load') return Object.assign(out, { still: (s.F - s.load) / s.a, before: s.F / s.a });
    // Once the cycle has settled, the value at each switch-on and switch-off repeats.
    const q = exp(-s.a * (s.period - s.on));
    const hi = ((s.F / s.a) * (1 - exp(-s.a * s.on))) / (1 - exp(-s.a * s.period));
    return Object.assign(out, { high: hi, low: hi * q, still: s.F / s.a });
  },
  verify(s, c) {
    const sw = s.kind === 'impulse' ? [[s.delay, 0]] : switches(s);
    const cuts = [...new Set([...sw.map((q) => q[0]).filter((q) => q > 0 && q < s.t), s.t])];
    const push = (t) => sw.reduce((q, [at, z]) => q + (at < t ? z : 0), 0);
    let y = [s.x0, s.v0 || 0];
    let from = 0;
    if (s.kind === 'impulse' && s.delay === 0) y[1] += s.F / s.m;
    for (const to of cuts) {
      const F = push((from + to) / 2);
      y = integrate(second(s) ? (t, [x, v]) => [v, (F - s.c * v - s.k * x) / s.m] : (t, [x]) => [F - s.a * x, 0], from, y, to, 2048).end;
      if (s.kind === 'impulse' && to === s.delay) y[1] += s.F / s.m;
      from = to;
    }
    const size = second(s) ? max(abs(s.x0), abs(s.v0) / c.wn, abs(c.still), c.kick / c.wn, 1e-9) : c.before ?? c.still;
    let gap = max(abs(y[0] - c.x) / size, second(s) ? abs(y[1] - c.v) / (size * c.wn) : 0);
    // A settled cycle comes back to where it began.
    if (c.high !== undefined) gap = max(gap, abs(integrate((t, z) => -s.a * z, 0, integrate((t, z) => s.F - s.a * z, 0, c.low, s.on, 1024).end, s.period - s.on, 1024).end - c.low) / size);
    return gap;
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, strip, tags } = h;
    const two = second(s);
    if (s.run.fresh) {
      h.offered = true;
      s.run.fresh = false;
      h.sized = '';
      h.seen = false;
      if (two) {
        // A system out of the notes or a problem can be far slower than the machine.
        const T = (2 * PI) / c.wn;
        s.long = max(s.long && abs(c.wn - 25) < 1e-9 ? s.long : ceil(4 * T), 1.25 * s.t);
      } else s.long = max(s.long, 1.2 * s.t);
      s.most = max(s.most, 1.6 * s.F);
      if (two && abs(c.wn - 25) > 1e-9) s.most = 2 * s.F;
      time.pace(s);
    }
    const w = two ? c.wn : 1;
    const key = [s.kind, s.F, s.delay, s.load, s.on, s.period, s.a, s.x0, s.v0, s.c, s.k, s.m, s.duration, s.long, s.show.parts !== false].join();
    if (key !== h.sized) {
      h.sized = key;
      let R = 0;
      let lo = 0;
      const parts = s.show.parts !== false ? pieces(s) : [];
      for (let i = 0; i <= 300; i++) {
        const t = (i / 300) * s.long;
        const r = respond(s, t);
        R = max(R, two ? Math.hypot(r.x, r.v / w) : r.x);
        for (const [, f] of parts) { const y = f(t); R = max(R, y); lo = min(lo, y); }
      }
      const u = niceStep((R || 1) / 5);
      R = ceil((1.1 * R) / u) * u || 1;
      h.mm = two && R < 0.5;
      const range = two ? [-R, R] : [lo < 0 ? Math.floor((1.1 * lo) / u) * u : 0, R];
      win.label(two
        ? { x: { name: h.mm ? 'time' : 't', unit: 's' }, y: { name: h.mm ? 'moved' : 'x', unit: h.mm ? 'mm' : 'm', times: h.mm ? 1000 : 1, color: '' }, z: { name: h.mm ? 'velocity' : 'v', unit: 'm/s' } }
        : s.kind === 'cycle' ? { x: { name: 'time', unit: 'min' }, y: { name: 'above the room', unit: '°C', times: 1 } } : { x: { name: 'time', unit: 's' }, y: { name: 'speed', unit: 'rad/s', times: 1 } });
      win.flat(!two);
      win.fit({ x: [0, s.long], y: range, z: [-R * w, R * w] }, !h.seen);
      strip.scale(s.kind === 'load' ? 400 : s.most);
      h.seen = true;
      h.lines = parts;
      h.stale = true;
    }
    const seen = win.face(ctx);
    const { X, Y, Z } = win;
    const z = (v) => (two && !seen.front ? Z(v) : 0);
    const place = (t) => { const r = respond(s, t); return [X(t), Y(r.x), z(r.v)]; };
    const now = h.run.draw(0, ctx.t, s.long, place);
    const r = respond(s, now);
    const tap = s.kind === 'impulse';
    const flat = !seen.end;

    // What each event does alone. The pieces belong to the time graph, so they lie on its wall.
    h.pieces.forEach((o, i) => {
      const got = h.lines[i];
      o.visible = !!got && flat;
      if (o.visible && (h.stale || seen.moved)) updateFatLine(o, new Float32Array(Array.from({ length: PTS }, (_, j) => { const t = got[0] + (j / (PTS - 1)) * (s.long - got[0]); return [X(t), Y(got[1](t)), 0]; }).flat()));
    });
    h.stale = false;
    const name = h.lines[0] && (s.kind === 'cycle' ? 'one spell of heating' : s.kind === 'load' ? 'the load alone' : s.x0 ? 'the push alone' : 'the push coming off');
    stage.say(tags.piece, name || '');
    const pick = h.lines[s.kind === 'cycle' ? 0 : 1];
    if (pick) { const t = pick[0] + (s.kind === 'cycle' ? 1.7 * s.on : 0.45 * (s.long - pick[0])); tags.piece.position.set(X(min(t, 0.85 * s.long)), Y(pick[1](min(t, 0.85 * s.long))) - 0.32, 0); }
    stage.show(tags.piece, !!pick && flat && (s.kind === 'load' ? s.load : s.F) > 0);

    // The strip: the force or the switch, with the ball that sets it.
    strip.draw(tap ? [[0, 0], [s.long, 0]] : corners(switches(s), 0, s.long), flat);
    const level = tap || s.kind !== 'load' ? s.F : s.F - s.load;
    h.kick.visible = tap && flat && s.F > 0;
    h.kick.position.set(X(s.delay), strip.base, 0);
    h.kick.setLength(max(0.02, strip.Y(s.F) - strip.base));
    h.ball.visible = flat && s.kind !== 'pulse';
    h.ball.position.set(X(s.delay), strip.Y(level), 0);
    stage.say(strip.name, `${{ impulse: 'tap', step: 'push', pulse: 'push', cycle: 'heating', load: 'drive' }[s.kind]} ${signed(level)} ${two && !h.mm && s.kind !== 'impulse' ? 'N' : UNIT[s.kind]}`);
    strip.name.position.set(X(s.delay) + (s.delay > 0.6 * s.long ? -1.35 : 1.35), strip.Y(level) + (tap ? -0.05 : 0.3), 0);

    // The thing itself, moving now. It is left out where only its numbers are asked about.
    const real = two && h.mm && flat;
    h.body.visible = real;
    h.slab.visible = real;
    const lift = min(1.25, max(-1.25, Y(r.x) - Y(0)));
    h.body.position.set(-6.4, -0.4 + lift, 0);
    if (real) h.spring(-6.4, -3.13, -0.8 + lift); else h.spring(-6.4, -60, -59);
    const pressing = real && (tap ? now >= s.delay && now < s.delay + 0.05 * s.long && s.F > 0 : now >= s.delay && (s.kind !== 'pulse' || now < s.delay + s.duration) && s.F > 0);
    h.hit.visible = pressing;
    h.hit.position.set(-6.4, -1.9 + lift, 0.75);
    h.hit.setLength(1 + 0.4 * min(1, s.F / s.most));

    // A tap is a jump in velocity with none in position.
    const at = tap && two ? respond(s, s.delay) : null;
    h.jump.visible = !!at && !seen.front && s.F > 0;
    if (h.jump.visible) updateFatLine(h.jump, [X(s.delay), Y(at.x), z(at.v - c.kick), X(s.delay), Y(at.x), z(at.v)]);
    const right = seen.right;
    stage.say(tags.jump, h.jump.visible ? `+${signed(Number(c.kick.toPrecision(3)))} m/s at once` : '');
    if (at) tags.jump.position.set(X(s.delay), Y(at.x) - 0.3, z(at.v - c.kick / 2)).addScaledVector(right, seen.end ? 0 : 0.9);
    stage.show(tags.jump, h.jump.visible && now >= s.delay);

    // Where it ends up if nothing else changes.
    const rest = c.still && s.kind !== 'pulse' && s.kind !== 'cycle' ? c.still : null;
    h.still.visible = rest !== null && flat;
    const k = h.mm ? 1000 : 1;
    const unit = two ? (h.mm ? 'mm' : 'm') : s.kind === 'cycle' ? '°C' : 'rad/s';
    if (rest !== null) updateFatLine(h.still, [X(s.delay), Y(rest), 0, X(s.long), Y(rest), 0]);
    stage.say(tags.still, rest === null ? '' : `settles at ${signed(Number((rest * k).toPrecision(3)))} ${unit}`);
    tags.still.position.set(X(0.86 * s.long), Y(rest ?? 0) + 0.27, 0);
    stage.show(tags.still, rest !== null && flat);

    const step = niceStep((win.goal.y[1] - win.goal.y[0]) / 60) * k;
    stage.say(tags.now, `${steady(r.x * k, step)} ${unit}`);
    const up = r.v >= 0 ? 0.4 : -0.4;
    tags.now.position.set(X(now), Y(r.x) + up, z(r.v)).addScaledVector(right, 0.62);
    stage.show(tags.now, true);
    stage.say(h.hint, tap ? 'Drag the tap' : s.kind === 'load' ? 'Drag the load' : 'Drag when it comes on');
    h.hint.position.copy(h.ball.position).add(new THREE.Vector3(0, 0.62, 0)).addScaledVector(right, 0.3);
    stage.show(h.hint, h.offered && h.ball.visible && !ctx.blind);
    return [...(h.ball.visible ? [{ object: h.ball, r: 0.16 }] : []), ...(real ? [{ object: h.body, r: 0.5 }] : [])];
  },
  law: (s) => ({
    impulse: [String.raw`mx''+cx'+kx=\textcolor{#f0ac5f}{J\,\delta(t-d)}`, String.raw`x=\textcolor{#5cd0b3}{J\,h(t-d)\,u(t-d)},\quad \Delta v=\tfrac Jm`],
    step: [String.raw`mx''+cx'+kx=\textcolor{#f0ac5f}{F\,u(t-d)}`, String.raw`x=x_\text{free}(t)+\textcolor{#5cd0b3}{F\,S(t-d)\,u(t-d)}`],
    pulse: [String.raw`mx''+cx'+kx=\textcolor{#f0ac5f}{F\,[u(t-d)-u(t-d-T)]}`, String.raw`x=\textcolor{#5cd0b3}{F\,S(t-d)u(t-d)-F\,S(t-d-T)u(t-d-T)}`],
    cycle: [String.raw`y'+ay=\textcolor{#f0ac5f}{p\,w(t-d)},\ w\text{ on, off, on}\dots`, String.raw`Y=\dfrac{p\,e^{-ds}}{s(s+a)}\cdot\dfrac{1-e^{-Ts}}{1-e^{-Ps}}`],
    load: [String.raw`\omega'+a\omega=\textcolor{#f0ac5f}{p-q\,u(t-d)}`, String.raw`\omega=\tfrac pa(1-e^{-at})-\textcolor{#5cd0b3}{\tfrac qa(1-e^{-a(t-d)})u(t-d)}`],
  })[s.kind],
  liveRows(s, c) {
    const n = (v, d = 3) => signed(Number(v.toPrecision(d)));
    if (second(s)) {
      const mm = max(abs(s.x0), c.still, c.kick / c.wn) < 0.5;
      const u = (v) => (mm ? `${n(v * 1000)} mm` : `${n(v)} m`);
      return (s.x0 || s.v0 ? term('left from the start', u(c.free)) + term('from the push', u(c.x - c.free), CSS.teal) : '') + total('x', u(c.x)) + term('velocity', `${steady(c.v, max(abs(s.x0) * c.wn, c.kick, c.still * c.wn) / 50)} m/s`, CSS.green) + (c.kick ? term('jump J/m', `${n(c.kick)} m/s`, CSS.gold) : term('settles at F/k', u(c.still))) + term('time since', `${n(max(0, s.t - s.delay))} s`, CSS.gold);
    }
    const u = s.kind === 'cycle' ? '°C' : 'rad/s';
    return term('drive now', `${n(c.input)}`, CSS.gold) + term('loss a y', n(-s.a * c.y + 0)) + total(s.kind === 'cycle' ? 'y′' : 'ω′', n(c.v)) + term(s.kind === 'cycle' ? 'above the room' : 'speed', `${n(c.y)} ${u}`, CSS.yellow) + (s.kind === 'cycle' ? term('settles between', `${n(c.low)} and ${n(c.high)} ${u}`) : term('settles at', `${n(c.still)} ${u}`));
  },
  coach: (s) => ({
    impulse: { title: 'A tap changes the speed, not the place', body: 'The hammer is gone before the machine has moved. What it leaves is a speed of J/m, and from then on the motion is free. That ringing is the impulse response.' },
    step: s.x0 ? { title: 'The old motion keeps its own clock', body: 'Moving the push later does not hold the machine still. The free swing runs from t = 0, and the push adds its own piece from the moment it lands.' }
      : { title: 'The force is instant. The motion is not', body: 'The push arrives all at once, but the machine leaves gently. It then overshoots the place where it will settle.' },
    pulse: { title: 'On is a step, off is another', body: 'Letting go is the same step again, taken away and started later. Between the two the answers overlap.' },
    cycle: { title: 'One answer, repeated', body: 'Each spell of heating leaves the same hump, one period later than the last. Add the humps and the temperature climbs to a steady rise and fall.' },
    load: { title: 'The load brings its own time constant', body: 'The motor climbs toward p/a. The load takes q off the drive, and the speed sinks to a new balance at the same rate a. It never jumps.' },
  })[s.kind],
});

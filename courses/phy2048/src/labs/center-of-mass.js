/**
 * Shows that the center of mass is the mass-weighted average, and that a burst in flight does not
 * move it off the parabola the body was already on.
 *
 * Point masses use the weighted sum. A rod and a hoop are checked by summing x dm. The burst is
 * checked by averaging the fragment positions, which have to land on the parabola.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { centerOfMass } from '@flux/subjects/mechanics/momentum.js';
import { v } from '@flux/subjects/mechanics/vectors.js';
import { arc, createLines } from '@flux/shells/scene/bodies.js';
import { WHITE, PURPLE, createAim, createRuler, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip, steel } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { paint, v3 } from '../scene/bodies.js';
import { defineScene, markClock, shortUnit, watchSpeed } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, atan2, cbrt, cos, hypot, max, min, round, sin } = Math;
const INK = 0xb58bc8;
const KINDS = [['points', 'Two masses'], ['rod', 'A rod with a mass on its end'], ['hoop', 'A hoop'], ['burst', 'A shell in flight']];

const scenarios = [
  { id: 'unequal', short: 'Two masses', name: 'A light mass and a heavy one', kind: 'points', m1: 2, x1: 0, y1: 0, m2: 6, x2: 4, y2: 1, L: 2, mrod: 3, mend: 1, pivot: 1, R: 1, m: 2, speed: 8, ang: 50, t: 1.2, u: 3 },
  { id: 'rod', short: 'Rod', name: 'A uniform rod with a mass at one end', kind: 'rod', m1: 2, x1: 0, y1: 0, m2: 6, x2: 4, y2: 1, L: 2, mrod: 3, mend: 1, pivot: 1, R: 1, m: 2, speed: 8, ang: 50, t: 1.2, u: 3 },
  { id: 'burst', short: 'Shell', name: 'Three fragments of a shell', kind: 'burst', m1: 2, x1: 0, y1: 0, m2: 6, x2: 4, y2: 1, L: 2, mrod: 3, mend: 1, pivot: 1, R: 1, m: 2, speed: 8, ang: 50, t: 1.2, u: 3 },
  { id: 'hoop', short: 'Hoop', name: 'A uniform hoop', kind: 'hoop', m1: 2, x1: 0, y1: 0, m2: 6, x2: 4, y2: 1, L: 2, mrod: 3, mend: 1, pivot: 1, R: 1, m: 2, speed: 8, ang: 50, t: 1.2, u: 3 },
];

function pointsOf(state) {
  return centerOfMass([
    { mass: state.m1, r: v(state.x1, state.y1, 0) },
    { mass: state.m2, r: v(state.x2, state.y2, 0) },
  ]).r;
}

function rodClosed(state) {
  const total = state.mrod + state.mend;
  return { x: (state.mrod * state.L / 2 + state.mend * state.L) / total, y: 0 };
}

/** Midpoint sum of x dm along the rod. Exact for a uniform rod, since x is linear. */
function rodQuad(state) {
  const n = 8000;
  const dx = state.L / n;
  let moment = state.mend * state.L;
  const lambda = state.mrod / state.L;
  for (let i = 0; i < n; i += 1) moment += lambda * ((i + 0.5) * dx) * dx;
  return { x: moment / (state.mrod + state.mend), y: 0 };
}

/** Sum of cos and sin over equal steps of a full circle. The pairs cancel. */
function hoopQuad(state) {
  const n = 7200;
  let sx = 0;
  let sy = 0;
  for (let i = 0; i < n; i += 1) {
    const th = ((i + 0.5) / n) * Math.PI * 2;
    sx += Math.cos(th);
    sy += Math.sin(th);
  }
  return { x: state.R * sx / n, y: state.R * sy / n };
}

function burstClosed(state) {
  const th = state.ang * Math.PI / 180;
  return {
    x: state.speed * Math.cos(th) * state.t,
    y: state.speed * Math.sin(th) * state.t - 0.5 * G * state.t * state.t,
  };
}

/** The shell bursts at the top of its path. */
const burstAt = (state) => (state.speed * Math.sin(state.ang * Math.PI / 180)) / G;

/**
 * Three equal fragments. After the burst their velocities relative to the center of mass are (u, 0),
 * (−u/2, u/2) and (−u/2, −u/2), which add to nothing.
 */
function fragments(state) {
  const th = state.ang * Math.PI / 180;
  const vx = state.speed * Math.cos(th);
  const vy = state.speed * Math.sin(th);
  const u = state.u;
  const since = Math.max(0, state.t - burstAt(state));
  const rel = [[u, 0], [-u / 2, u / 2], [-u / 2, -u / 2]];
  return rel.map(([rx, ry]) => ({
    x: vx * state.t + rx * since,
    y: vy * state.t - 0.5 * G * state.t * state.t + ry * since,
  }));
}

function burstAverage(state) {
  const parts = fragments(state);
  const x = parts.reduce((s, p) => s + p.x, 0) / parts.length;
  const y = parts.reduce((s, p) => s + p.y, 0) / parts.length;
  return { x, y };
}

function answer(state, which) {
  if (state.kind === 'rod') return which === 'quad' ? rodQuad(state) : rodClosed(state);
  if (state.kind === 'hoop') return which === 'quad' ? hoopQuad(state) : { x: 0, y: 0 };
  if (state.kind === 'burst') return which === 'quad' ? burstAverage(state) : burstClosed(state);
  if (which === 'quad') {
    const total = state.m1 + state.m2;
    return {
      x: (state.m1 * state.x1 + state.m2 * state.x2) / total,
      y: (state.m1 * state.y1 + state.m2 * state.y2) / total,
    };
  }
  const r = pointsOf(state);
  return { x: r.x, y: r.y };
}

const moving = (s) => s.kind === 'burst' || s.kind === 'hoop';
const mark = markClock({ key: 't', end: (s) => (s.kind === 'burst' ? max(2.7 * burstAt(s), s.run.mark || 0) : 3) });
const time = {
  ...mark,
  pace(s) { mark.pace(s); s.run.speed = s.kind === 'burst' ? watchSpeed(mark.end(s), 4, 6) : 1; if (s.kind === 'hoop') s.run.mark = 3; },
  begin(s) { if (moving(s)) mark.begin(s); else s.run.playing = false; },
  tick: (dt, s) => (moving(s) ? mark.tick(dt, s) : false),
};

const BAR = 0.55;
const N = 80;

function build(ctx) {
  const stage = createStage(ctx);
  const ball = (color) => stage.add(new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), paint(color)));
  const balls = [ball(0x3f8fb5), ball(0xb98436), ball(0x5fa06a)];
  const cm = stage.bead(0.11, INK);
  const wedge = stage.add(new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.62, 4), steel()));
  wedge.rotation.y = PI / 4;
  const plank = stage.add(new THREE.Group());
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1, 0.13, 0.3), steel());
  const load = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.4), paint(0xb98436));
  plank.add(beam, load);
  const hoop = stage.add(new THREE.Mesh(new THREE.TorusGeometry(1, 0.055, 16, 90), steel()));
  const lines = (color, o = {}) => createLines(stage, { color, width: 2.4, opacity: 0.8, ...o });
  return {
    stage, balls, hold: balls.map((o) => grip(o, 1.35)), cm, wedge, push: grip(wedge, 0.6), plank, beam, load, hoop,
    win: createWindow(stage, { x: { name: 'x', unit: 'm', at: [-3.4, 3.75], n: 6 }, y: { name: 'y', unit: 'm', at: [-3.0, 3.2], n: 5 } }),
    ruler: createRuler(stage, { x: [-3, 3], y: -1.75, name: 'x', unit: 'm' }),
    rod: lines(M.white, { opacity: 0.6, most: 2 }), arms: [lines(M.blue, { width: 3.4, answer: true, most: 1 }), lines(M.gold, { width: 3.4, answer: true, most: 1 })],
    ground: lines(M.white, { width: 4, most: 2 }), pathA: lines(INK, { answer: true, most: N + 4 }), pathB: lines(M.white, { width: 1.6, opacity: 0.55, answer: true, most: 240 }),
    dots: [stage.bead(0.09, M.gold, false), stage.bead(0.09, M.blue, false)],
    pulls: [stage.force(M.blue, CSS.blue, 7), stage.force(M.blue, CSS.blue, 7)], aim: createAim(stage, { color: M.white, css: WHITE, rank: 8 }),
    tags: {
      cm: stage.tag('', { cls: 'part', color: PURPLE, rank: 9, answer: true }), m: [0, 1].map((i) => stage.tag('', { cls: 'part', color: [CSS.blue, CSS.gold][i], rank: 8, given: true })),
      arms: [0, 1].map((i) => stage.tag('', { cls: 'part', color: [CSS.blue, CSS.gold][i], rank: 5, answer: true })),
      say: stage.tag('', { cls: 'live', rank: 9, answer: true }), hint: stage.tag('', { cls: 'hint', rank: 10 }),
    },
    offered: true, unit: 'm', kind: '',
  };
}

export default defineScene({
  id: 'center-of-mass', exam: 'u5', title: 'Center of mass', scenarios,
  hint: 'The center of mass is the average place of the mass. It sits closer to the heavier part, and a burst in flight does not move it.',
  scene: {
    views: { side: { label: 'Side', flat: true, dir: [0, 0, 1], at: [0, -0.05, 0], w: 4.15, h: 4.2 } },
    hand: {
      parts: (h) => [{ grip: h.hold[0], axis: 'xy', key: 1 }, { grip: h.hold[1], axis: 'xy', key: 2 }, { grip: h.push, axis: 'x', key: 'pivot' }, { grip: h.aim.grip, axis: 'xy', key: 'speed' }],
      down(s, h, { key }) { take(s, h); if (key === 'speed') s.t = 0; },
      move(s, h, at, { key }) {
        if (key === 'pivot') {
          const x = max(0, min(s.L, (at + 3) * (s.L / 6)));
          const c = rodClosed(s).x;
          s.pivot = abs(x - c) < 0.025 * s.L ? c : round(x * 100) / 100;
        } else if (key === 'speed') {
          const [x, y] = [at.x - h.win.X(0), at.y - h.win.Y(0)];
          s.speed = min(20, max(1, round((hypot(x, y) / h.unitV) * 10) / 10));
          s.ang = min(75, max(15, round((atan2(y, x) * 180) / PI)));
        } else {
          const snap = (q, lim) => max(-lim, min(lim, round(q * 10) / 10));
          s[`x${key}`] = snap(h.win.inv('x', at.x), 8);
          s[`y${key}`] = snap(h.win.inv('y', at.y), 4);
        }
      },
      up(s, h, { key }) { h.held = false; if (key === 'speed') { s.t = 0; s.run.goal = null; time.pace(s); s.run.playing = true; } },
    },
  },
  choices: [['kind', 'Body', KINDS]],
  sliders: [
    ['m1', 'Mass 1 (kg)', [0.2, 20, 0.1], CSS.blue], ['m2', 'Mass 2 (kg)', [0.2, 20, 0.1], CSS.gold],
    ['x1', 'x₁ (m)', [-8, 8, 0.1], CSS.blue], ['y1', 'y₁ (m)', [-4, 4, 0.1], CSS.blue], ['x2', 'x₂ (m)', [-8, 8, 0.1], CSS.gold], ['y2', 'y₂ (m)', [-4, 4, 0.1], CSS.gold],
    ['pivot', 'Where the support is (m)', (s) => [0, s.L, 0.01]], ['mrod', 'Mass of the rod (kg)', [0.2, 20, 0.1]], ['mend', 'Mass on the end (kg)', [0, 20, 0.1], CSS.gold], ['L', 'Length of the rod (m)', [0.4, 6, 0.1]],
    ['R', 'Radius of the hoop (m)', [0.2, 3, 0.1]],
    ['speed', 'Launch speed (m/s)', [1, 20, 0.1]], ['ang', 'Launch angle (°)', [15, 75, 1]], ['u', 'Speed of the fragments, seen from the center of mass (m/s)', [0, 12, 0.1]], ['t', 'Time (s)', [0, 2.5, 0.05]],
  ],
  hidden: (s, key) => !{ points: ['m1', 'm2', 'x1', 'y1', 'x2', 'y2'], rod: ['pivot', 'mrod', 'mend', 'L'], hoop: ['R'], burst: ['speed', 'ang', 'u', 't'] }[s.kind].includes(key),
  set(s, key, x) {
    s[key] = x;
    if (key === 'L') s.pivot = min(s.pivot, x);
    if (key === 'kind') { s.t = 0; time.pace(s); s.run.goal = null; s.run.playing = moving(s); }
  },
  ...time,
  predictions: [
    {
      id: 'cm-mass',
      scenario: 'unequal',
      ask: 'Double the heavier mass. It sits to the right. What happens to the horizontal position of the center of mass?',
      apply(s) { s.m2 *= 2; },
      watch: [{ id: 'x', label: 'the horizontal position', get: (c) => c.x }],
      mode: 'dir',
      expect: { x: 'bigger' },
      why: 'The center of mass is pulled toward the heavier mass. Doubling that mass moves the average closer to it.',
    },
    {
      id: 'cm-end',
      scenario: 'rod',
      ask: 'Double the mass fixed at the end of the rod. What happens to the center of mass?',
      apply(s) { s.mend *= 2; },
      watch: [{ id: 'x', label: 'the center of mass along the rod', get: (c) => c.x }],
      mode: 'dir',
      expect: { x: 'bigger' },
      why: 'A uniform rod on its own balances at its midpoint. Mass at the end pulls the balance toward that end.',
    },
    {
      id: 'cm-burst',
      scenario: 'burst',
      ask: 'Double the speed of the fragments relative to the center of mass. What happens to where the center of mass is?',
      apply(s) { s.u *= 2; },
      watch: [
        { id: 'x', label: 'its horizontal position', get: (c) => c.x },
        { id: 'y', label: 'its height', get: (c) => c.y },
      ],
      mode: 'dir',
      expect: { x: 'same', y: 'same' },
      why: 'The fragments push each other, not the outside world. Their extra momenta cancel, so the center of mass stays on the parabola.',
    },
    {
      id: 'cm-launch',
      scenario: 'burst',
      ask: 'Double the launch speed of the shell. What happens to the horizontal position of the center of mass?',
      apply(s) { s.speed *= 2; },
      watch: [{ id: 'x', label: 'its horizontal position', get: (c) => c.x, mode: 'factor' }],
      expect: { x: 2 },
      why: String.raw`No horizontal force acts, so $x_{\mathrm{cm}} = (v\cos\theta)\,t$. Twice the launch speed means twice the horizontal position at the same time. The height is not a clean factor, because gravity has been subtracting $\tfrac12 gt^2$ the whole way.`,
    },
  ],
  recompute(state, computed) {
    Object.assign(computed, answer(state, 'closed'));
  },
  second(state) {
    return answer(state, 'quad');
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    const { kind } = s;
    const [points, rod, hoop, burst] = ['points', 'rod', 'hoop', 'burst'].map((k) => k === kind);
    for (const id of ['play', 'slow']) { const b = document.getElementById(`center-of-mass-${id}`); if (b) b.hidden = !moving(s); }
    const graph = points || burst;
    const off = (list) => list.forEach((o) => o.draw());
    off([h.rod, ...h.arms, h.ground, h.pathA, h.pathB]);
    h.balls.forEach((o, i) => { o.visible = burst || (points && i < 2); });
    h.hold.forEach((o, i) => { o.visible = points && i < 2 && !ctx.blind; });
    h.wedge.visible = h.plank.visible = rod;
    h.push.visible = rod && !ctx.blind;
    h.hoop.visible = hoop;
    h.dots.forEach((o) => { o.visible = hoop; });
    h.pulls.forEach((o) => o.hide());
    h.aim.hide();
    for (const o of [...tags.m, ...tags.arms, tags.say]) stage.show(o, false);
    stage.show(tags.hint, false);
    stage.show(tags.cm, true);
    tags.cm.center.set(0.5, 0.5);
    const hint = (text, x, y) => { stage.say(tags.hint, text); tags.hint.position.set(x, y, 0); stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing); };
    if (!rod) h.ruler.hide();

    // Equal scales on the two axes, so a distance looks the same either way.
    const frame = (x, y) => {
      if (h.held) return;
      const k = max((x[1] - x[0]) / 7.15, (y[1] - y[0]) / 6.2, 1e-9);
      const [mx, my] = [(x[0] + x[1]) / 2, (y[0] + y[1]) / 2];
      const u = shortUnit(max(...x.map(abs), ...y.map(abs)), 'm');
      const best = u.times < 1 && u.unit !== 'km' ? { unit: '10³ km', times: 1e-6 } : u.times > 1 ? { unit: 'm', times: 1 } : u;
      if (best.unit !== h.unit) { h.unit = best.unit; win.label({ x: best, y: best }); }
      win.fit({ x: [mx - 3.575 * k, mx + 3.575 * k], y: [my - 3.1 * k, my + 3.1 * k] }, h.kind !== kind);
    };
    h.kind = graph ? h.kind : kind;
    if (graph) {
      if (points) {
        const pad = 0.17 * max(abs(s.x2 - s.x1), abs(s.y2 - s.y1), 1e-9);
        frame([min(s.x1, s.x2) - pad, max(s.x1, s.x2) + pad], [min(s.y1, s.y2) - pad, max(s.y1, s.y2) + pad]);
      } else {
        const end = mark.end(s);
        const spots = [0, 1, 2].map((i) => fragments({ ...s, t: end })[i]);
        const peak = (s.speed * sin((s.ang * PI) / 180)) ** 2 / (2 * G);
        frame([0, max(...spots.map((q) => q.x), c.x) * 1.04], [min(...spots.map((q) => q.y)), peak * 1.25]);
      }
      h.kind = kind;
      win.face(ctx);
    } else win.hide();
    const P = (x, y, z = 0.05) => [win.X(x), win.Y(y), z];
    h.cm.visible = true;

    if (points) {
      const at = [[s.x1, s.y1], [s.x2, s.y2]];
      const m = [s.m1, s.m2];
      h.rod.draw([P(...at[0], 0), P(...at[1], 0)]);
      at.forEach((q, i) => {
        const r = 0.36 * max(0.3, cbrt(m[i] / max(...m)));
        h.balls[i].position.set(...P(...q, 0));
        h.balls[i].scale.setScalar(r);
        stage.say(tags.m[i], `${fmt(m[i], 3)} kg`);
        tags.m[i].position.set(win.X(q[0]), win.Y(q[1]) - r - 0.24, 0);
        stage.show(tags.m[i], true);
        const d = hypot(q[0] - c.x, q[1] - c.y);
        const mid = [(q[0] + c.x) / 2, (q[1] + c.y) / 2];
        h.arms[i].draw([P(...q, 0.02), P(c.x, c.y, 0.02)]);
        stage.say(tags.arms[i], `${fmt(d, 3)} m`);
        const lean = atan2(at[1][1] - at[0][1], at[1][0] - at[0][0]);
        tags.arms[i].position.set(win.X(mid[0]) + 0.3 * sin(lean), win.Y(mid[1]) - 0.28 * abs(cos(lean)), 0);
        stage.show(tags.arms[i], hypot(win.X(q[0]) - win.X(c.x), win.Y(q[1]) - win.Y(c.y)) > r + 0.5);
      });
      const [X, Y] = P(c.x, c.y);
      h.cm.position.set(X, Y, 0.5);
      stage.say(tags.cm, `center of mass (${fmt(c.x, 3)}, ${fmt(c.y, 3)}) m`);
      tags.cm.position.set(max(-1.9, min(2.1, X)), Y + 0.62, 0);
      stage.say(tags.say, `${fmt(s.m1, 3)} × ${fmt(hypot(s.x1 - c.x, s.y1 - c.y), 3)} = ${fmt(s.m2, 3)} × ${fmt(hypot(s.x2 - c.x, s.y2 - c.y), 3)} kg·m`);
      tags.say.position.set(0.2, 3.7, 0);
      stage.show(tags.say, true);
      hint('Drag either mass', 2.4, -2.6);
      return [];
    }
    if (rod) {
      const X = (x) => -3 + (6 * x) / s.L;
      h.ruler.fit(0, s.L);
      const p = X(s.pivot);
      const tip = (c.x - s.pivot) / s.L;
      const turn = ctx.blind || abs(tip) < 1e-6 ? 0 : -max(-0.2, min(0.2, 1.4 * tip));
      const on = (x, up = 0) => [p + (X(x) - p) * cos(turn) - up * sin(turn), BAR + (X(x) - p) * sin(turn) + up * cos(turn)];
      h.wedge.position.set(p, BAR - 0.38, 0);
      h.ground.draw([[-3.9, BAR - 0.7], [3.9, BAR - 0.7]]);
      h.plank.position.set(...on(s.L / 2), 0);
      h.plank.rotation.z = turn;
      h.beam.scale.x = 6;
      const size = min(1.5, max(0.5, cbrt(s.mend / s.mrod) * 1.1));
      h.load.visible = s.mend > 0;
      h.load.scale.setScalar(size);
      h.load.position.set(3, 0.07 + 0.25 * size, 0);
      const K = 1.5 / max(s.mrod, s.mend);
      [[s.L / 2, s.mrod], [s.L, s.mend]].forEach(([x, m], i) => h.pulls[i].set(v3(...on(x), 0.4), v3(0, -1, 0), m * K, `${fmt(m, 3)} kg`, v3(0.42, 0, 0)));
      h.cm.position.set(...on(c.x), 0.6);
      stage.say(tags.cm, `center of mass ${fmt(c.x, 3)} m`);
      tags.cm.position.set(on(c.x)[0], on(c.x)[1] + 0.42, 0);
      stage.say(tags.say, abs(tip) < 1e-6 ? 'It balances: the support is under the center of mass' : `It tips to the ${tip > 0 ? 'right' : 'left'}`);
      tags.say.position.set(0, 2.9, 0);
      stage.show(tags.say, true);
      hint('Slide the support until the rod balances', 0, 2.3);
      return [];
    }
    if (hoop) {
      const r = 0.75 + 0.35 * s.R;
      const floor = -1.4;
      const run = -2.2 + (4.4 * (ctx.blind ? 0 : s.t)) / 3;
      const turn = -(run + 2.2) / r;
      const O = [run, floor + r];
      h.ground.draw([[-4, floor - 0.06], [4, floor - 0.06]]);
      h.hoop.position.set(...O, 0);
      h.hoop.scale.set(r, r, 1);
      const rim = (a, x = run) => [x + r * cos(a), floor + r + r * sin(a)];
      const a0 = PI / 2;
      h.dots.forEach((o, i) => o.position.set(...rim(a0 + turn + i * PI), 0.2));
      h.rod.draw([rim(a0 + turn), rim(a0 + turn + PI)]);
      h.cm.position.set(...O, 0.3);
      h.pathA.draw([[-2.2, O[1], 0.02], [run, O[1], 0.02]]);
      const n = 120;
      h.pathB.draw(Array.from({ length: n + 1 }, (_, i) => { const x = -2.2 + ((run + 2.2) * i) / n; return rim(a0 - (x + 2.2) / r, x); }));
      stage.say(tags.cm, 'center of mass');
      tags.cm.position.set(O[0], O[1] - 0.32, 0);
      stage.say(tags.say, 'Each bit of rim has a match across from it');
      tags.say.position.set(0, 3.4, 0);
      stage.show(tags.say, true);
      return [];
    }
    const t = ctx.blind ? 0 : s.t;
    const th = (s.ang * PI) / 180;
    const tb = burstAt(s);
    const path = (q) => P(s.speed * cos(th) * q, s.speed * sin(th) * q - 0.5 * G * q * q, 0.02);
    const end = mark.end(s);
    h.pathA.draw(...Array.from({ length: 40 }, (_, i) => [path((end * i) / 40), path((end * (i + 0.55)) / 40)]).filter(([, [x, y]]) => x < win.at.x[1] && y > win.at.y[0]));
    const now = fragments({ ...s, t });
    h.pathB.draw(...[0, 1, 2].map((k) => Array.from({ length: 41 }, (_, i) => { const q = min(t, tb) + (max(0, t - tb) * i) / 40; const f = fragments({ ...s, t: q })[k]; return P(f.x, f.y, 0.03); })));
    now.forEach((q, i) => { h.balls[i].position.set(...P(q.x, q.y, 0.1)); h.balls[i].scale.setScalar(t < tb ? 0.2 : 0.15); });
    const C = P(s.speed * cos(th) * t, s.speed * sin(th) * t - 0.5 * G * t * t, 0.4);
    if (t > tb) h.rod.draw([P(now[1].x, now[1].y), C], [C, P(now[0].x, now[0].y)]);
    h.cm.position.set(...C);
    stage.say(tags.cm, 'center of mass');
    tags.cm.position.set(C[0] + 0.5, C[1] + 0.62, 0);
    h.unitV = h.held ? h.unitV : 1.7 / max(6, s.speed);
    h.aim.set(v3(win.X(0), win.Y(0), 0.3), v3(s.speed * h.unitV * cos(th), s.speed * h.unitV * sin(th), 0), `${fmt(s.speed, 3)} m/s`, [-0.45, 0.22, 0]);
    h.aim.hold(!ctx.blind);
    stage.say(tags.say, t < tb ? 'In one piece' : 'The pieces push each other, not the air: their average stays on the curve');
    tags.say.position.set(0.2, 3.7, 0);
    stage.show(tags.say, true);
    hint('Drag the arrow to launch it again', 2.0, 3.1);
    return [];
  },
  law(state) {
    if (state.kind === 'burst') return [String.raw`x_{\mathrm{cm}} = (v\cos\theta)\,t`, String.raw`y_{\mathrm{cm}} = (v\sin\theta)\,t - \tfrac12 gt^2`];
    if (state.kind === 'rod') return [String.raw`x_{\mathrm{cm}} = \dfrac{m_{\mathrm{rod}} L/2 + m_{\mathrm{end}} L}{m_{\mathrm{rod}}+m_{\mathrm{end}}}`];
    if (state.kind === 'hoop') return [String.raw`x_{\mathrm{cm}} = 0`];
    return [String.raw`x_{\mathrm{cm}} = \dfrac{\sum m_i x_i}{\sum m_i}`];
  },
  readoutCells(state, computed) {
    return [
      ['x of the center of mass', `${fmt(computed.x)} m`],
      ['y of the center of mass', `${fmt(computed.y)} m`],
    ];
  },
  coach(state, computed) {
    if (state.kind === 'burst') {
      return {
        title: 'Internal forces cancel',
        body: [
          String.raw`The center of mass is at $(${fmt(computed.x)},\ ${fmt(computed.y)})$ m. That is the parabola of the shell before it burst.`,
          'The fragments fly apart. Their momenta relative to the center of mass add to zero, so they cannot shift it.',
        ],
      };
    }
    if (state.kind === 'hoop') {
      return {
        title: 'The center, not the rim',
        body: [
          'Every bit of a uniform hoop has a match opposite it. The center of mass stays at the center, where there is no material.',
        ],
      };
    }
    if (state.kind === 'rod') {
      return {
        title: 'Not the midpoint, once the end is loaded',
        body: [
          String.raw`A uniform rod balances at $L/2$. The end mass pulls the center of mass out to $${fmt(computed.x)}$ m.`,
        ],
      };
    }
    return {
      title: 'Weight the positions',
      body: [
        String.raw`The center of mass is at $(${fmt(computed.x)},\ ${fmt(computed.y)})$ m. It sits closer to the heavier mass.`,
        'It is not halfway unless the masses are equal.',
      ],
    };
  },
});

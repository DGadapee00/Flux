/**
 * Shows that velocity is the slope of the x–t graph, that acceleration is the slope of the v–t graph,
 * that the chord over a shrinking interval becomes the tangent, and that distance and displacement
 * part company when the velocity changes sign.
 *
 * The acceleration is constant in each of four 1.5 s pieces, so the exact answer is closed form
 * (`piecewiseMotion`). The check steps the same a(t) with the trapezoid rule and gets the same
 * positions, the same velocities and, from ∫|v| dt, the same distance.
 *
 * The body runs beside its own x–t graph, level with the dot, so the graph's height is where it is.
 */
import { piecewiseMotion } from '@flux/subjects/mechanics/kinematics.js';
import { createFlashes } from '@flux/shells/scene/bodies.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { signed } from '@flux/shells/scene/number.js';
import { WHITE, createArea, createLink, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createBody, v3 } from '../scene/bodies.js';
import { defineScene, markClock } from '../scene/lab.js';
import { fmt } from './define.js';

const { abs, max, min, round } = Math;

/** Each piece of the acceleration graph lasts this long, in seconds. */
export const PIECE = 1.5;
const PIECES = 4;
const T = PIECE * PIECES;
const N = 181;
const PINK = '#e07ad0';

const scenarios = [
  { id: 'toss', short: 'Toss', name: 'A ball tossed up from a bridge', body: 'ball', x0: 0, v0: 14.7, a: [-9.81, -9.81, -9.81, -9.81], t0: 1, dt: 1 },
  { id: 'train', short: 'Train', name: 'A train: speed up, cruise, brake', body: 'train', x0: 0, v0: 0, a: [2, 0, 0, -2], t0: 2, dt: 1 },
  { id: 'outback', short: 'Turns twice', name: 'Out, back, and out again', body: 'car', x0: 0, v0: 6, a: [-3, -3, 3, 3], t0: 1, dt: 1 },
];

const clamp = (x, lo, hi) => min(hi, max(lo, x));

/** The state with its times kept inside the 6 s the graphs cover. */
function placed(state) {
  const dt = clamp(state.dt, 0.05, 3);
  const t0 = clamp(state.t0, 0, T - dt);
  return { ...state, dt, t0 };
}

const motionOf = (s) => piecewiseMotion({ x0: s.x0, v0: s.v0, pieces: s.a.map((a) => ({ dt: PIECE, a })) });
const LANE = 3.35;
const X_AT = [0.55, 3.75];
/** A range with room above and below, and zero always in it. */
const room = (values, pad = 0.12) => {
  const [lo, hi] = [min(0, ...values), max(0, ...values)];
  const gap = pad * (hi - lo || 1);
  return [lo < 0 ? lo - gap : lo, hi > 0 ? hi + gap : hi + (hi === lo ? 1 : 0)];
};

function build(ctx) {
  const stage = createStage(ctx);
  const time = { at: [-3.9, 2.3], n: 6 };
  const win = {
    x: createWindow(stage, { x: { ...time, name: '', bare: true }, y: { name: 'x', unit: 'm', at: X_AT, n: 4, color: CSS.blue } }),
    v: createWindow(stage, { x: { ...time, name: '', bare: true }, y: { name: 'v', unit: 'm/s', at: [-1.95, -0.35], n: 3, color: WHITE } }),
    a: createWindow(stage, { x: { ...time, name: 'time', unit: 's' }, y: { name: 'a', unit: 'm/s²', at: [-3.85, -2.8], n: 2, color: PINK } }),
  };
  const ball = stage.bead(0.17, M.blue, false);
  const knots = Array.from({ length: PIECES + 1 }, () => {
    const o = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 14), new THREE.MeshBasicMaterial({ color: M.white })), true);
    o.renderOrder = 8;
    return Object.assign(o, { hold: grip(o, 0.36) });
  });
  const later = stage.bead(0.11, M.gold);
  const line = (color, width, opacity = 1) => createLink(stage, { color, width, opacity });
  const x = createTrace(stage, N, M.blue);
  return {
    stage, win, knots, later, x,
    v: createTrace(stage, N, M.white), a: createTrace(stage, N, M.pink),
    now: grip(x.dot, 0.34), then: grip(later, 0.34),
    lane: createLink(stage, { width: 2, opacity: 0.5, answer: false }),
    flashes: createFlashes(stage, { most: 13, color: M.blue, r: 0.05 }),
    bodies: {
      ball: { place: (px, py) => ball.position.set(px, py, 0), o: ball },
      train: createBody(stage, 'trainTop', 0x4f86a8), car: createBody(stage, 'carTop', 0x4f86a8),
    },
    level: line(M.blue, 1.4, 0.5), cursor: line(M.white, 1.2, 0.45),
    chord: line(M.gold, 3.6), run: line(M.gold, 1.4, 0.7), rise: line(M.gold, 1.4, 0.7), tangent: line(M.white, 2.4, 0.95),
    zero: { v: createLink(stage, { opacity: 0.5, answer: false }), a: createLink(stage, { opacity: 0.5, answer: false }) },
    area: createArea(stage, { n: 60, color: M.gold, opacity: 0.42 }),
    vel: stage.force(M.white, WHITE, 6), acc: stage.force(M.pink, PINK, 5),
    tags: {
      chord: stage.tag('', { cls: 'part', color: CSS.gold, rank: 9, answer: true }),
      tangent: stage.tag('', { cls: 'part', color: WHITE, rank: 8, answer: true }),
      area: stage.tag('', { cls: 'part', color: CSS.gold, rank: 7, answer: true }),
      hint: stage.tag('Drag a corner', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

const LIMIT = 10;
const mark = markClock({ key: 't0', end: (s) => T - clamp(s.dt, 0.05, 3), watch: 7 });
const settle = (s) => Object.assign(s.run, { playing: false, goal: null, mark: null, touched: true });

export default defineScene({
  id: 'kinematics-graphs', exam: 'u1', title: 'Motion graphs', scenarios,
  hint: 'Drag a corner of the velocity graph. The body beside the top graph moves with it.',
  scene: {
    views: { graphs: { label: 'Graphs', flat: true, dir: [0, 0, 1], at: [-0.3, -0.15, 0], w: 4.55, h: 4.6 } },
    hand: {
      parts: (h) => [
        { grip: h.then, axis: 'x', job: 'dt' }, { grip: h.now, axis: 'x', job: 't0' },
        ...h.knots.map((k, i) => ({ grip: k.hold, axis: 'y', job: 'knot', i })),
      ],
      down(s, h) { take(s, h); settle(s); s.t0 = round(s.t0 * 20) / 20; },
      move(s, h, at, { job, i }) {
        const t = (u) => round(h.win.x.inv('x', u) * 20) / 20;
        if (job === 't0') s.t0 = clamp(t(at), 0, T - s.dt);
        else if (job === 'dt') s.dt = clamp(t(at) - s.t0, 0.05, min(3, T - s.t0));
        else {
          const v = motionOf(s).knots.map((k) => k.v);
          const [lo, hi] = h.win.v.goal.y;
          v[i] = clamp(round(h.win.v.inv('y', at) * 2) / 2, Math.ceil(lo * 2) / 2, Math.floor(hi * 2) / 2);
          // The corner's neighbours stay where they are, as far as the slopes allow.
          s.v0 = clamp(v[0], -LIMIT, 20);
          for (const k of [i - 1, i]) if (k >= 0 && k < PIECES) s.a[k] = clamp(Number(((v[k + 1] - v[k]) / PIECE).toPrecision(6)), -LIMIT, LIMIT);
        }
      },
      up(s, h) { h.held = false; },
    },
  },
  sliders: [
    ['t0', 'Time of interest (s)', (s) => [0, Number((T - s.dt).toFixed(2)), 0.05]],
    ['dt', 'Interval Δt (s)', [0.05, 3, 0.05], CSS.gold],
    ['v0', 'Starting velocity (m/s)', [-10, 20, 0.5]],
    ...Array.from({ length: PIECES }, (_, i) => [`a${i}`, `Acceleration, ${(i * PIECE).toFixed(1)} to ${((i + 1) * PIECE).toFixed(1)} s (m/s²)`, [-LIMIT, LIMIT, 0.5], PINK]),
  ],
  get: (s, key) => (key in s ? s[key] : s.a[key[1]]),
  set(s, key, x) {
    if (key === 't0' || key === 'dt') settle(s);
    if (key in s) s[key] = x; else s.a[key[1]] = x;
  },
  note: 'Drag a white corner to change the motion. Drag the blue or the gold dot through time.',
  ...mark,
  predictions: [
    {
      id: 'kg-top',
      scenario: 'toss',
      ask: 'The ball is at the top of its flight, where its velocity is zero for an instant. Is its acceleration zero too?',
      apply(s) { s.t0 = 1.5; },
      watch: [{ id: 'zero', label: 'the acceleration is zero', get: (c) => Math.abs(c.aNow) < 1e-9, mode: 'bool' }],
      expect: { zero: false },
      why: String.raw`Gravity pulls on the ball the whole time. At the top the velocity is changing from up to down, at $-9.81\ \mathrm{m/s^2}$, so it is zero only for an instant. A velocity of zero says nothing about the acceleration.`,
    },
    {
      id: 'kg-double',
      scenario: 'train',
      ask: 'Double the first acceleration, from $2$ to $4\\ \\mathrm{m/s^2}$. The train starts from rest. What happens at the end of the first 1.5 s?',
      apply(s) { s.a[0] = 4; },
      watch: [
        { id: 'v1', label: 'the speed at 1.5 s', get: (c) => c.v1, mode: 'factor' },
        { id: 'x1', label: 'the distance covered by 1.5 s', get: (c) => c.x1, mode: 'factor' },
      ],
      expect: { v1: 2, x1: 2 },
      why: String.raw`From rest, $v = at$ and $x = \tfrac12 a t^2$. Both are proportional to $a$, so doubling the acceleration doubles the speed and doubles the distance in the same time.`,
    },
    {
      id: 'kg-chord',
      scenario: 'toss',
      ask: 'Shrink the interval from 1 s to 0.1 s, starting at 1 s. How far is the chord\'s slope from the velocity at 1 s?',
      apply(s) { s.dt = 0.1; },
      watch: [{ id: 'gap', label: 'the gap between the two', get: (c) => Math.abs(c.vAvg - c.vInst) }],
      mode: 'dir',
      expect: { gap: 'smaller' },
      why: String.raw`The slope of the chord is the average velocity over the interval. As the interval shrinks it settles on the velocity at its start, which is the slope of the tangent.`,
    },
  ],
  recompute(state, computed) {
    const s = placed(state);
    const m = motionOf(s);
    const tb = s.t0 + s.dt;
    const p = m.at(s.t0);
    const q = m.at(tb);
    computed.motion = m;
    computed.view = s;
    computed.x = p.x;
    computed.vInst = p.v;
    computed.aNow = p.a;
    computed.vAvg = (q.x - p.x) / s.dt;
    computed.aAvg = (q.v - p.v) / s.dt;
    computed.displacement = m.displacement;
    computed.distance = m.distance;
    computed.xEnd = m.knots[m.knots.length - 1].x;
    computed.vEnd = m.knots[m.knots.length - 1].v;
    computed.x1 = m.knots[1].x - s.x0;
    computed.v1 = m.knots[1].v - s.v0;
    computed.turns = m.turns;
  },
  second(state) {
    // The same a(t), stepped with the trapezoid rule instead of the closed forms.
    const s = placed(state);
    const N = 20000;
    const at = (target) => {
      let x = s.x0;
      let v = s.v0;
      let path = 0;
      let t = 0;
      for (let i = 0; i < PIECES && t < target - 1e-12; i += 1) {
        const span = Math.min(PIECE, target - t);
        const h = span / N;
        for (let k = 0; k < N; k += 1) {
          const vNext = v + s.a[i] * h;
          x += 0.5 * (v + vNext) * h;
          path += Math.abs(0.5 * (v + vNext)) * h;
          v = vNext;
        }
        t += span;
      }
      return { x, v, path };
    };
    const whole = at(T);
    const p = at(s.t0);
    const q = at(s.t0 + s.dt);
    return {
      x: p.x,
      vInst: p.v,
      vAvg: (q.x - p.x) / s.dt,
      aAvg: (q.v - p.v) / s.dt,
      displacement: whole.x - s.x0,
      distance: whole.path,
      xEnd: whole.x,
      vEnd: whole.v,
    };
  },
  init: build,
  syncViews(state, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags } = h;
    const s = c.view;
    const m = c.motion;
    const t = ctx.blind ? 0 : s.t0;
    const tb = min(T, t + s.dt);
    const [p, q] = [m.at(t), m.at(tb)];
    const ts = Array.from({ length: N }, (_, i) => (T * i) / (N - 1));
    const all = ts.map((u) => ({ t: u, ...m.at(min(u, T - 1e-9)) }));
    if (!h.held) {
      win.x.fit({ x: [0, T], y: room(all.map((r) => r.x)) });
      win.v.fit({ x: [0, T], y: room(all.map((r) => r.v), 0.18) });
      win.a.fit({ x: [0, T], y: room(s.a, 0.2) });
    }
    for (const w of Object.values(win)) w.face(ctx);
    const X = win.x.X;
    const at = (k, u, v, z = 0) => [X(u), clamp(win[k].Y(v), ...win[k].at.y), z];
    const u = (t / T) * (N - 1);
    for (const k of ['x', 'v', 'a']) h[k].draw(all.map((r) => at(k, r.t, r[k], 0.03)), u);
    for (const k of ['v', 'a']) h.zero[k].set(at(k, 0, 0), at(k, T, 0));

    // The body stands level with the dot on its own graph.
    const y = at('x', 0, p.x)[1];
    h.lane.set([LANE, X_AT[0], -0.1], [LANE, X_AT[1], -0.1]);
    const up = p.v > 0 || (p.v === 0 && p.a >= 0);
    for (const [k, b] of Object.entries(h.bodies)) {
      b.o.visible = k === (state.body || 'ball');
      b.place(LANE, y, s.v0 < 0 ? -Math.PI / 2 : Math.PI / 2, k === 'train' ? 1.05 : 0.72);
    }
    h.flashes.draw((w) => { const r = m.at(w); return [LANE - 0.34 + (r.v < 0 ? -0.13 : 0), at('x', 0, r.x)[1], 0]; }, T, 0.5, t);
    h.level.set(at('x', t, p.x), [LANE, y, 0]);
    const [vTop, aTop] = [max(...all.map((r) => abs(r.v)), 1e-9), max(...s.a.map(abs), 1e-9)];
    const body = v3(LANE, y, 0);
    h.vel.set(body.clone().add(v3(0.3, 0, 0)), v3(0, up ? 1 : -1, 0), (1.05 * abs(p.v)) / vTop, 'v', v3(0.2, 0, 0));
    h.acc.set(body.clone().add(v3(0.55, 0, 0)), v3(0, p.a < 0 ? -1 : 1, 0), (0.75 * abs(p.a)) / aTop, 'a', v3(0.2, 0, 0));

    // The chord over the interval, its run and rise, and the tangent at its start.
    const [P, Q] = [at('x', t, p.x, 0.05), at('x', tb, q.x, 0.05)];
    h.later.position.set(...Q);
    h.chord.set(P, Q);
    h.run.set(P, [Q[0], P[1], 0.04]);
    h.rise.set([Q[0], P[1], 0.04], Q);
    const slope = v3(X(1) - X(0), win.x.Y(p.v) - win.x.Y(0), 0).normalize().multiplyScalar(1);
    h.tangent.set([P[0] - slope.x, P[1] - slope.y, 0.05], [P[0] + slope.x, P[1] + slope.y, 0.05]);
    // Each slope is written on the side of the curve that is empty.
    const right = P[0] < 0.2;
    stage.say(tags.chord, `chord ${signed(round(c.vAvg * 100) / 100)} m/s`);
    tags.chord.position.set(right ? Q[0] + 1.05 : P[0] - 1.05, clamp((P[1] + Q[1]) / 2 + (right ? 0 : -0.3), X_AT[0] + 0.15, X_AT[1] - 0.15), 0);
    stage.say(tags.tangent, `tangent ${signed(round(p.v * 100) / 100)} m/s`);
    tags.tangent.position.set(clamp(P[0] + (right ? -0.15 : 0.3), -2.9, 1.4), clamp(P[1] + (p.v >= 0 && !right ? 0.55 : p.v >= 0 ? -0.75 : 0.75), X_AT[0] + 0.15, X_AT[1] + 0.35), 0);

    // The same metres as area under the velocity.
    h.area.draw((f) => { const w = t + f * (tb - t); return [X(w), at('v', 0, 0)[1], at('v', 0, m.at(w).v)[1], 0.01]; });
    stage.say(tags.area, `area ${signed(round((q.x - p.x) * 100) / 100)} m`);
    tags.area.position.set(clamp(right ? X(tb) + 0.75 : X(t) - 0.75, -3.1, 1.6), at('v', 0, (m.at((t + tb) / 2).v || 0) * 0.5)[1], 0);
    h.cursor.set([X(t), win.a.at.y[0], 0], [X(t), X_AT[1], 0]);

    h.knots.forEach((k, i) => {
      k.position.set(...at('v', i * PIECE, m.knots[i].v, 0.06));
      k.visible = !ctx.blind;
    });
    tags.hint.position.set(X(2 * PIECE) + 0.95, at('v', 0, m.knots[2].v)[1] + 0.28, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !state.run.playing);
    return [{ object: h.bodies[state.body || 'ball'].o, r: 0.25 }];
  },
  law: () => [
    String.raw`v = \dfrac{dx}{dt}, \qquad a = \dfrac{dv}{dt}`,
    String.raw`\Delta x = \int v\,dt, \qquad \text{distance} = \int |v|\,dt`,
  ],
  readoutCells(state, computed) {
    const turns = computed.turns.length ? `turns at ${computed.turns.map((t) => `${fmt(t, 3)} s`).join(', ')}` : 'never turns back';
    return [
      ['Slope of the chord (average velocity)', `${fmt(computed.vAvg)} m/s`],
      ['Velocity at the start of the interval', `${fmt(computed.vInst)} m/s`],
      ['Acceleration there', `${fmt(computed.aNow)} m/s²`],
      ['Displacement over the 6 s', `${fmt(computed.displacement)} m`],
      ['Distance travelled over the 6 s', `${fmt(computed.distance)} m`, computed.distance - Math.abs(computed.displacement) > 1e-9 ? 'warn' : ''],
      ['Direction', turns],
    ];
  },
  coach(state, computed) {
    if (computed.turns.length) {
      return {
        title: 'The velocity changes sign, so the two totals part',
        body: String.raw`Displacement is the net area under $v(t)$, with the part below zero counted negative. Distance counts every part as positive. The velocity crosses zero at ${computed.turns.map((t) => `$${fmt(t, 3)}$ s`).join(' and ')}, and the object turns around there.`,
      };
    }
    return {
      title: 'Slope up a level, area down a level',
      body: String.raw`The velocity is the slope of the position graph. The acceleration is the slope of the velocity graph. Going the other way, the area under $a(t)$ is the change in velocity, and the area under $v(t)$ is the change in position. The gold chord is the average over the interval you set. Shrink the interval and it becomes the tangent.`,
    };
  },
});

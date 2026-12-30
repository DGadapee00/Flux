/**
 * Shows that a particle's angular momentum depends on the origin, and that on a
 * straight line past the origin it stays constant and equals momentum times the
 * miss distance.
 *
 * The closed form is the z component of r × p. With no force, the check is the
 * area swept, 2m ΔA / Δt. With a force, the check is the vector cross product.
 */
import { particleAngularMomentum } from '@flux/subjects/mechanics/momentum.js';
import { v } from '@flux/subjects/mechanics/vectors.js';
import { arc, createLines } from '@flux/shells/scene/bodies.js';
import { clock } from '@flux/shells/scene/clock.js';
import { PURPLE, WHITE, createAim, take } from '@flux/shells/scene/parts.js';
import { CSS, M, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createFace, v3 } from '../scene/bodies.js';
import { defineScene, shortUnit, watchSpeed } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, atan2, cos, hypot, max, min, round, sign, sin, sqrt } = Math;
const SLICES = 8;

const base = { m: 2, x: 4, y: 1, vx: 3, vy: 0, ax: 0, ay: 0, t: 0 };
const scenarios = [
  { ...base, id: 'miss', short: 'Misses', name: 'A particle misses the origin' },
  { ...base, id: 'through', short: 'Through the origin', name: 'The velocity points along the position, so L is zero', x: 4, y: 1, vx: 4, vy: 1 },
  { ...base, id: 'meteor', short: 'A meteor', name: 'A meteor 25 km east and 25 km north, falling at 2.0 km/s', m: 15, x: 25000, y: 25000, vx: 0, vy: -2000, ax: 0, ay: -2, ground: true },
];

function now(state) {
  return {
    x: state.x,
    y: state.y,
    vx: state.vx,
    vy: state.vy,
  };
}

function closed(state) {
  const p = now(state);
  const Lz = state.m * (p.x * p.vy - p.y * p.vx);
  const tau = state.m * (p.x * state.ay - p.y * state.ax);
  const miss = Math.hypot(p.vx, p.vy) > 0
    ? Math.abs(p.x * p.vy - p.y * p.vx) / Math.hypot(p.vx, p.vy)
    : 0;
  return { Lz, tau, miss };
}

function swept(state) {
  const T = 0.4;
  const n = 4000;
  const dt = T / n;
  let area = 0;
  let x = state.x;
  let y = state.y;
  const vx = state.vx;
  const vy = state.vy;
  for (let i = 0; i < n; i += 1) {
    area += 0.5 * (x * vy - y * vx) * dt;
    x += vx * dt;
    y += vy * dt;
  }
  return (2 * state.m * area) / T;
}

function stepped(state) {
  const exact = closed(state);
  if (state.ax === 0 && state.ay === 0) return { ...exact, Lz: swept(state) };
  const L = particleAngularMomentum(state.m, v(state.x, state.y, 0), v(state.vx, state.vy, 0));
  return { ...exact, Lz: L.z };
}

/**
 * The setup names one instant, time zero. With no force the run is even about the closest point, so the body comes
 * past the origin. With a force it starts at that instant, and a falling body stops at the ground.
 */
function span(s) {
  const V = hypot(s.vx, s.vy);
  const A = hypot(s.ax, s.ay);
  const r = hypot(s.x, s.y);
  if (!(V > 0) && !(A > 0)) return [0, 1];
  if (A > 0) {
    if (s.ground && s.y > 0 && s.vy <= 0 && s.ay < 0) return [0, (-s.vy - sqrt(s.vy * s.vy - 2 * s.ay * s.y)) / s.ay];
    return [0, (1.2 * max(r, 1e-6)) / (V + sqrt((A * r) / 2))];
  }
  const near = -(s.x * s.vx + s.y * s.vy) / (V * V);
  const half = max(abs(near), (1.1 * max(abs(s.x * s.vy - s.y * s.vx) / V, 0.2 * r, 1e-6)) / V);
  return [near - half, near + half];
}
const path = (s) => (q) => [s.x + s.vx * q + 0.5 * s.ax * q * q, s.y + s.vy * q + 0.5 * s.ay * q * q];
const time = clock({ end: (s) => { const [a, b] = span(s); return b - a; } });
const pace = (s) => { s.run.speed = watchSpeed(time.end(s), 5, 6); };
const metres = (x) => (x >= 1500 ? `${fmt(x / 1000, 3)} km` : `${fmt(x, 3)} m`);

const VIEW = { x: [-3.4, 2.5], y: [-0.55, 3.35] };
/** Where the origin sits and how big a metre is, so that the whole run fits. */
function frame(s) {
  const at = path(s);
  const [a, b] = span(s);
  const pts = [[0, 0], [s.x, s.y], ...Array.from({ length: 9 }, (_, i) => at(a + ((b - a) * i) / 8))];
  const [x0, x1] = [min(...pts.map((p) => p[0])), max(...pts.map((p) => p[0]))];
  const [y0, y1] = [min(...pts.map((p) => p[1])), max(...pts.map((p) => p[1]))];
  const K = min((VIEW.x[1] - VIEW.x[0]) / max(x1 - x0, 1e-9), (VIEW.y[1] - VIEW.y[0]) / max(y1 - y0, 1e-9), 1.6 / max(1e-9, hypot(s.x, s.y) / 4));
  return { K, O: [(VIEW.x[0] + VIEW.x[1]) / 2 - (K * (x0 + x1)) / 2, (VIEW.y[0] + VIEW.y[1]) / 2 - (K * (y0 + y1)) / 2] };
}

function build(ctx) {
  const stage = createStage(ctx);
  const origin = stage.bead(0.1, M.teal, false);
  return {
    stage, origin, hold: grip(origin, 0.5), body: stage.bead(0.15, M.yellow, false),
    aim: createAim(stage, { color: M.white, css: WHITE, rank: 9 }), force: stage.force(M.purple, PURPLE, 8),
    axes: createLines(stage, { width: 1.5, opacity: 0.4, most: 4 }), track: createLines(stage, { width: 1.8, opacity: 0.45, most: 80 }), ground: createLines(stage, { width: 3, opacity: 0.7, most: 2 }),
    reach: createLines(stage, { width: 2, opacity: 0.8, most: 2 }), miss: createLines(stage, { color: M.teal, width: 3, opacity: 1, answer: true, most: 6 }),
    swept: Array.from({ length: SLICES }, (_, i) => createFace(stage, { n: 14, color: M.teal, opacity: i % 2 ? 0.2 : 0.42 })),
    sense: createLines(stage, { color: M.teal, width: 3, opacity: 1, answer: true, most: 30 }),
    win: createWindow(stage, { x: { name: 'time', unit: 's', at: [-2.75, 3.55] }, y: { name: 'L', unit: 'kg·m²/s', at: [-3.15, -1.75], n: 3, color: CSS.teal, secret: true } }),
    line: createLines(stage, { color: M.teal, width: 3.4, opacity: 1, answer: true, most: 2 }), rest: createLines(stage, { color: M.teal, width: 1.8, opacity: 0.4, answer: true, most: 2 }), zero: createLines(stage, { width: 1.3, opacity: 0.5, most: 2 }), dot: stage.bead(0.1, M.teal),
    tags: {
      o: stage.tag('origin', { cls: 'part', color: CSS.teal, rank: 7 }), miss: stage.tag('', { cls: 'part', color: CSS.teal, rank: 8, answer: true }), r: stage.tag('r', { cls: 'part', rank: 5 }),
      sense: stage.tag('', { cls: 'part', color: CSS.teal, rank: 6, answer: true }), same: stage.tag('', { cls: 'part', color: CSS.teal, rank: 5, answer: true }), rate: stage.tag('', { cls: 'part', rank: 7, answer: true }),
      hint: stage.tag('Drag the origin, or the tip of the velocity', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'particle-l', exam: 'u7', title: 'Angular momentum of a particle', scenarios,
  hint: 'L is r × p about the origin you chose. A straight miss keeps it constant.',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, 0, 0], w: 4.1, h: 4.15 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'xy', key: 'origin' }, { grip: h.aim.grip, axis: 'xy', key: 'v' }],
      down(s, h) { take(s, h); h.keep = { ...h.fit, P: [h.fit.O[0] + h.fit.K * s.x, h.fit.O[1] + h.fit.K * s.y], Kv: h.Kv }; h.fit = h.keep; h.ref = null; },
      move(s, h, at, { key }) {
        const { K, P, Kv } = h.keep;
        if (key === 'origin') {
          const q = [min(3.6, max(-3.8, at.x)), min(3.5, max(-0.7, at.y))];
          s.x = Number(((P[0] - q[0]) / K).toPrecision(3)); s.y = Number(((P[1] - q[1]) / K).toPrecision(3));
          h.fit = { ...h.keep, O: [P[0] - K * s.x, P[1] - K * s.y] };
        } else {
          // The arrow changes by as much as the hand moves, wherever the body was caught.
          h.ref ??= [at.x - Kv * s.vx, at.y - Kv * s.vy];
          s.vx = Number(((at.x - h.ref[0]) / Kv).toPrecision(2)); s.vy = Number(((at.y - h.ref[1]) / Kv).toPrecision(2));
        }
      },
      up(s, h) { h.held = false; pace(s); s.t = 0; s.run.playing = true; },
    },
  },
  sliders: [
    ['m', 'Mass (kg)', [0.1, 20, 0.1], CSS.yellow],
    ['x', 'Position x (m)', (s) => { const X = s.ground ? 40000 : 8; return [-X, X, X / 80]; }], ['y', 'Position y (m)', (s) => { const X = s.ground ? 40000 : 8; return [-X, X, X / 80]; }],
    ['vx', 'Velocity x (m/s)', (s) => { const X = s.ground ? 4000 : 10; return [-X, X, X / 100]; }], ['vy', 'Velocity y (m/s)', (s) => { const X = s.ground ? 4000 : 10; return [-X, X, X / 100]; }],
    ['ax', 'Acceleration x (m/s²)', [-10, 10, 0.1], PURPLE], ['ay', 'Acceleration y (m/s²)', [-10, 10, 0.1], PURPLE],
  ],
  set(s, key, x) { s[key] = x; pace(s); s.t = min(s.t, time.end(s)); },
  ...time,
  pace,
  predictions: [
    {
      id: 'pl-speed',
      scenario: 'miss',
      ask: 'Double both velocity components. What happens to the angular momentum?',
      apply(s) { s.vx *= 2; s.vy *= 2; },
      watch: [{ id: 'Lz', label: 'the angular momentum', get: (c) => c.Lz, mode: 'factor' }],
      expect: { Lz: 2 },
      why: String.raw`$L = m(xv_y - yv_x)$. Doubling the velocity doubles the momentum, and $L$ follows.`,
    },
    {
      id: 'pl-origin',
      scenario: 'miss',
      ask: 'Point the velocity along the position, so the particle is heading straight away from the origin. What happens to the angular momentum?',
      apply(s) { s.vx = s.x; s.vy = s.y; },
      watch: [{ id: 'Lz', label: 'the angular momentum', get: (c) => c.Lz }],
      mode: 'dir',
      expect: { Lz: 'smaller' },
      why: String.raw`Then $\vec r$ and $\vec v$ are parallel, so the cross product is zero. The same particle, about an origin on its line, has no angular momentum.`,
    },
    {
      id: 'pl-mass',
      scenario: 'miss',
      ask: 'Double the mass, and keep the path. What happens to the angular momentum?',
      apply(s) { s.m *= 2; },
      watch: [{ id: 'Lz', label: 'the angular momentum', get: (c) => c.Lz, mode: 'factor' }],
      expect: { Lz: 2 },
      why: String.raw`Angular momentum is $m$ times $xv_y - yv_x$. Twice the mass, twice $L$, on the same path.`,
    },
  ],
  recompute(state, computed) {
    Object.assign(computed, closed(state));
  },
  second(state) {
    return stepped(state);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    if (!h.held) h.fit = frame(s);
    const { K, O } = h.fit;
    const at = path(s);
    const [a, b] = span(s);
    // While something is held, and in practice, the body stands at the instant the setup names.
    const still = h.held || ctx.blind;
    const q = still ? 0 : min(b, a + max(0, s.t));
    const from = still ? 0 : a;
    const S = ([x, y], z = 0.1) => [O[0] + K * x, O[1] + K * y, z];
    const P = S(at(q));
    const vel = [s.vx + s.ax * q, s.vy + s.ay * q];
    const V = hypot(...vel);
    if (!h.held) h.Kv = 1.15 / max(1e-9, hypot(s.vx, s.vy), hypot(s.vx + s.ax * b, s.vy + s.ay * b));
    h.origin.position.set(...O, 0.3);
    h.hold.visible = !ctx.blind;
    h.body.position.set(P[0], P[1], 0.3);
    h.axes.draw([[-3.8, O[1]], [3.7, O[1]]], [[O[0], -0.85], [O[0], 3.6]]);
    h.ground.draw(...(s.ground ? [[[-3.8, O[1] - 0.02], [3.7, O[1] - 0.02]]] : []));
    const inside = (p) => p[0] > -3.95 && p[0] < 3.95 && p[1] > -0.95 && p[1] < 3.8;
    const far = 0.12 * (b - a);
    const steps = Array.from({ length: 41 }, (_, i) => S(at(a - far + ((b - a + 2 * far) * i) / 40), 0.05));
    h.track.draw(...steps.slice(1).map((p, i) => [steps[i], p]).filter(([p, r]) => inside(p) && inside(r)));
    h.reach.draw([[...O, 0.12], [P[0], P[1], 0.12]]);
    tags.r.position.set((O[0] + P[0]) / 2 - 0.18, (O[1] + P[1]) / 2 + 0.2, 0);
    const side = [P[0] + vel[0] * h.Kv > 3 ? -0.55 : 0.35, vel[1] * h.Kv < -0.5 ? -0.25 : 0.3, 0];
    h.aim.set(v3(P[0], P[1], 0.32), v3(vel[0] * h.Kv, vel[1] * h.Kv, 0), `v ${metres(V)}/s`, side);
    h.aim.hold(!ctx.blind);
    const F = s.m * hypot(s.ax, s.ay);
    if (F > 0) h.force.set(v3(P[0] + 0.24 * sign(s.ay || 0), P[1] - 0.24 * sign(s.ax || 0), 0.28), v3(s.ax, s.ay, 0).normalize(), 0.7, `F ${fmt(F, 3)} N`, v3(-0.6, -0.1, 0)); else h.force.hide();

    // The lever arm: from the origin square to the line of the velocity.
    const L = s.m * (at(q)[0] * vel[1] - at(q)[1] * vel[0]);
    const u = V > 0 ? [vel[0] / V, vel[1] / V] : [1, 0];
    const along = -(at(q)[0] * u[0] + at(q)[1] * u[1]);
    const foot = [P[0] + K * along * u[0], P[1] + K * along * u[1]];
    const gap = hypot(foot[0] - O[0], foot[1] - O[1]);
    const dash = inside(foot) && abs(K * along) > 0.05 ? [[[...foot, 0.1], [P[0], P[1], 0.1]]] : [];
    h.miss.draw(...(gap > 0.06 && V > 0 ? [[[...O, 0.2], [...foot, 0.2]]] : []), ...(gap > 0.06 && s.ground ? dash : []));
    stage.say(tags.miss, `b = ${metres(gap / K)}`);
    tags.miss.position.set((O[0] + foot[0]) / 2 + (abs(foot[1] - O[1]) > abs(foot[0] - O[0]) ? -0.62 : 0), (O[1] + foot[1]) / 2 + (abs(foot[1] - O[1]) > abs(foot[0] - O[0]) ? 0 : -0.22), 0);
    stage.show(tags.miss, gap > 0.06);

    // Equal times: each shaded slice lasts as long as the next.
    const dt = (b - a) / SLICES;
    h.swept.forEach((face, i) => {
      const [t0, t1] = [from + i * dt, min(q, from + (i + 1) * dt)];
      face.o.visible = t1 > t0 && !still;
      if (face.o.visible) face.draw([[...O, 0.02], ...Array.from({ length: 13 }, (_, k) => S(at(t0 + ((t1 - t0) * k) / 12), 0.02))]);
    });
    const big = max(abs(c.Lz), abs(c.Lz + c.tau * b), 0.2 * s.m * hypot(s.x, s.y) * hypot(s.vx, s.vy), 1e-12);
    const some = abs(L) > 1e-6 * big;
    const turn = sign(L);
    const [q0, q1] = [PI / 2 - turn * 0.9, PI / 2 + turn * 0.9].map((x) => x + PI);
    const tip = [O[0] + 0.34 * cos(q1), O[1] + 0.34 * sin(q1)];
    const way = q1 + (turn * PI) / 2;
    h.sense.draw(...(some ? [arc(...O, 0.34, q0, q1, 16).map(([x, y]) => [x, y, 0.3]), ...[2.6, -2.6].map((k) => [[...tip, 0.3], [tip[0] + 0.14 * cos(way + k), tip[1] + 0.14 * sin(way + k), 0.3]])] : []));
    tags.o.position.set(O[0] + (O[0] > 2.8 ? -0.6 : 0.62), O[1] - 0.24, 0);
    stage.say(tags.sense, some ? (L > 0 ? 'L out of the page' : 'L into the page') : 'L = 0');
    tags.sense.position.set(O[0] + (O[0] > 2 ? -1.1 : O[0] < -2.4 ? 1.1 : 0), O[1] - 0.58, 0);
    stage.say(tags.same, 'equal areas in equal times');
    tags.same.position.set(0, 3.72, 0);
    stage.show(tags.same, !still && !(F > 0) && some && q - a > 2 * dt);

    const { unit, times } = shortUnit(big, 'kg·m²/s');
    if (h.unit !== unit) { h.unit = unit; win.label({ y: { unit: times === 1 ? unit : `10${{ 3: '³', 6: '⁶', 9: '⁹', 12: '¹²' }[round(-Math.log10(times))] || '⁻³'} kg·m²/s`, times } }); }
    const [Q0, Q1] = [c.Lz + c.tau * a, c.Lz + c.tau * b];
    const [lo, hi] = [min(0, Q0, Q1), max(0, Q0, Q1)];
    win.fit({ x: [0, 1.03 * (b - a)], y: [lo < 0 ? 1.3 * lo - 0.02 * big : -0.25 * big, hi > 0 ? 1.3 * hi : 0.25 * big] });
    win.face(ctx);
    const put = (x, z = 0.05) => [win.X(x - a), min(win.at.y[1], max(win.at.y[0], win.Y(c.Lz + c.tau * x))), z];
    h.line.draw(...(still ? [[put(a), put(b)]] : [[put(a), put(q)]]));
    h.rest.draw([put(q), put(b)]);
    h.zero.draw([[win.at.x[0], win.Y(0), 0.02], [win.at.x[1], win.Y(0), 0.02]]);
    h.dot.position.set(...put(q, 0.08));
    stage.say(tags.rate, F > 0 && abs(c.tau) > 1e-9 * big ? `slope = torque = ${fmt(c.tau, 3)} N·m` : 'no torque, so L stays');
    tags.rate.position.set(1.6, -1.45, 0);
    tags.hint.position.set(-0.2, 3.95, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [{ object: h.body, r: 0.16 }];
  },
  law: () => [String.raw`L_z = m(xv_y - yv_x)`, String.raw`\tau_z = m(xa_y - ya_x)`],
  readoutCells(_state, computed) {
    return [
      ['Angular momentum', `${fmt(computed.Lz)} kg·m²/s`],
      ['Torque', `${fmt(computed.tau)} N·m`],
      ['Miss distance', `${fmt(computed.miss)} m`],
    ];
  },
  coach(state, computed) {
    return {
      title: 'The origin is part of the answer',
      body: [
        String.raw`$L_z = ${fmt(computed.Lz)}$ kg·m²/s about this origin. The miss distance is ${fmt(computed.miss)} m.`,
        state.scenarioId === 'meteor'
          ? 'Both the angular momentum and the torque point into the page, so the angular momentum grows. The 25 km position is where the observer looks, at that instant.'
          : 'Move the origin onto the particle’s line and the angular momentum drops to zero. The particle did not change. The reference point did.',
        Math.abs(state.ay) + Math.abs(state.ax) > 0
          ? 'A force changes L. The torque about this origin is the rate of that change.'
          : 'With no force, L is constant, and the area swept per second is L/(2m).',
      ],
    };
  },
});

/**
 * Shows that a simple pendulum’s period is independent of amplitude only at small angles,
 * and that a rod about one end is a physical pendulum.
 *
 * The closed form at small angle is T₀ = 2π√(L/g). The check is the exact period from the
 * arithmetic–geometric mean, against an RK4 of θ̈ = −(g/L) sin θ.
 *
 * Numbers: OpenStax University Physics Vol. 1 §15.4, "Measuring Acceleration due to Gravity
 * by the Period of a Pendulum" (75.000 cm, T = 1.7357 s, g = 9.8281 m/s²).
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import {
  agm, angularPeriodFromCrossings, gravityFromPendulum, pendulumPeriod, pendulumPeriodExact,
  physicalPendulumPeriod,
} from '@flux/subjects/mechanics/oscillation.js';
import { inertiaRodEnd } from '@flux/subjects/mechanics/rotation.js';
import { arc, createLines } from '@flux/shells/scene/bodies.js';
import { clock } from '@flux/shells/scene/clock.js';
import { take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip, iron, steel } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { paint } from '../scene/bodies.js';
import { defineScene } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, atan2, cos, max, min, round, sin } = Math;
const DEG = PI / 180;
const base = { L: 0.75, theta: 5 * DEG, Tmeas: 1.7357, kind: 'simple', t: 0 };
const scenarios = [
  { ...base, id: 'gravity', short: 'Small swing', name: '75.000 cm, a small angle' },
  { ...base, id: 'large', short: 'Large swing', name: 'The same length, 60°', theta: 60 * DEG },
  { ...base, id: 'rod', short: 'A rod', name: 'A rod about one end', L: 1.49, theta: 8 * DEG, Tmeas: 2, kind: 'rod' },
];
const isRod = (s) => s.kind === 'rod';

function closed(state) {
  const T0 = pendulumPeriod(state.L, G);
  const I = inertiaRodEnd(1, state.L);
  const Trod = physicalPendulumPeriod(I, 1, state.L / 2, G);
  const small = isRod(state) ? Trod : T0;
  return {
    T0,
    Texact: small / agm(1, cos(state.theta / 2)),
    Trod,
    gMeas: gravityFromPendulum(state.L, state.Tmeas),
    omega: (2 * PI) / small,
  };
}

const STEPS = 400;
/** A quarter swing, worked out step by step from α = −(g/ℓ) sin θ, where ℓ is 2L/3 for the rod. The rest follows by symmetry. */
function quarter(s) {
  const key = [s.kind, s.L, s.theta].join();
  if (quarter.key === key) return quarter.last;
  const w2 = isRod(s) ? (3 * G) / (2 * s.L) : G / s.L;
  const dt = closed(s).Texact / 4 / STEPS;
  const f = (q) => -w2 * sin(q);
  const list = [s.theta];
  let [q, w] = [s.theta, 0];
  for (let i = 0; i < STEPS; i += 1) {
    const [a1, b1] = [w, f(q)];
    const [a2, b2] = [w + 0.5 * dt * b1, f(q + 0.5 * dt * a1)];
    const [a3, b3] = [w + 0.5 * dt * b2, f(q + 0.5 * dt * a2)];
    const [a4, b4] = [w + dt * b3, f(q + dt * a3)];
    q += (dt / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
    w += (dt / 6) * (b1 + 2 * b2 + 2 * b3 + b4);
    list.push(q);
  }
  quarter.key = key;
  quarter.last = list;
  return list;
}
function angle(s, T, t) {
  const list = quarter(s);
  const u = (((t / T) % 1) + 1) % 1;
  const f = 4 * (u > 0.5 ? 1 - u : u);
  const at = (g) => { const i = min(STEPS - 1, Math.floor(g * STEPS)); return list[i] + (g * STEPS - i) * (list[i + 1] - list[i]); };
  return f <= 1 ? at(f) : -at(2 - f);
}

const SWINGS = 6;
const time = clock({ end: (s) => SWINGS * closed(s).Texact, watch: 11 });
const PIVOT = [-1.55, 3.7];
const N = 300;

function build(ctx) {
  const stage = createStage(ctx);
  const add = (g, m) => stage.add(new THREE.Mesh(g, m));
  const mount = add(new THREE.BoxGeometry(1.5, 0.14, 0.5), iron());
  mount.position.set(PIVOT[0], PIVOT[1] + 0.08, 0);
  const bob = add(new THREE.SphereGeometry(0.17, 32, 20), steel());
  const rod = add(new THREE.BoxGeometry(0.16, 1, 0.16), paint(0xa9835a));
  const line = (color, o = {}) => createLines(stage, { color, width: 3.2, opacity: 1, answer: true, most: N, ...o });
  const hold = new THREE.Group();
  stage.add(hold);
  return {
    stage, bob, rod, hold, grip: grip(hold, 0.42), string: createLines(stage, { width: 2.2, opacity: 0.9, most: 2 }), ghost: line(M.gold, { width: 1.8, opacity: 0.6, most: 40 }), mark: createLines(stage, { width: 1.3, opacity: 0.5, most: 50 }),
    win: createWindow(stage, { x: { name: 'time', unit: 's', at: [-2.9, 3.4], n: 7, secret: true }, y: { name: 'angle', unit: '°', times: 1 / DEG, at: [-3.35, -1.0], n: 4 } }),
    top: createWindow(stage, { x: { name: 'release angle', unit: '°', times: 1 / DEG, at: [1.85, 3.6], step: 30 }, y: { name: 'period', unit: 's', at: [1.15, 3.2], n: 4, secret: true } }),
    past: line(M.yellow), ahead: line(M.yellow, { width: 1.8, opacity: 0.4 }), other: line(M.gold, { width: 1.8, opacity: 0.7 }), dot: stage.bead(0.09, M.yellow), curve: line(M.yellow, { most: 90 }), flat: line(M.gold, { width: 1.8, opacity: 0.8, most: 4 }), here: stage.bead(0.09, M.yellow),
    tags: {
      angle: stage.tag('', { cls: 'part', rank: 8, given: true }), L: stage.tag('', { cls: 'part', rank: 7, given: true }), ghost: stage.tag('', { cls: 'part', color: CSS.gold, rank: 6, answer: true }), T: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }),
      hint: stage.tag('Pull the bob aside and let go', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'pendulum', exam: 'u11', title: 'Pendulum', scenarios,
  hint: 'At a small angle the period depends on the length. A large angle makes the period longer. The mass does not enter.',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, 0.05, 0], w: 4, h: 4.05 } },
    hand: {
      parts: (h) => [{ grip: h.grip, axis: 'xy', key: 'theta' }],
      down(s, h) { take(s, h); s.t = 0; },
      move(s, h, at) { const q = abs(atan2(at.x - PIVOT[0], PIVOT[1] - at.y)); s.theta = min(80, max(2, round(q / DEG))) * DEG; h.flip = at.x < PIVOT[0] ? -1 : 1; },
      up(s, h) { h.held = false; h.flip = 1; s.t = 0; time.pace(s); s.run.playing = true; },
    },
  },
  choices: [['kind', 'Pendulum', [['simple', 'A bob on a string'], ['rod', 'A rod about one end']]]],
  get: (s, key) => (key === 'theta' ? s.theta / DEG : s[key]),
  sliders: [
    ['L', 'Length (m)', [0.2, 2, 0.01]],
    ['theta', 'Release angle (°)', [2, 80, 1], CSS.yellow],
    ['Tmeas', 'A period you measured (s)', [0.8, 3, 0.0001]],
  ],
  hidden: (s, key) => key === 'Tmeas' && isRod(s),
  set(s, key, x) { s[key] = key === 'theta' ? x * DEG : x; time.pace(s); s.t = min(s.t, time.end(s)); },
  ...time,
  predictions: [
    {
      id: 'pend-length',
      scenario: 'gravity',
      ask: 'Double the length and keep the angle small. What happens to the small-angle period?',
      apply(s) { s.L *= 2; },
      watch: [{ id: 'T0', label: 'the small-angle period', get: (c) => c.T0 }],
      mode: 'factor',
      factors: [2, 1.414, 1, 0.5],
      expect: { T0: 1.414 },
      why: 'T₀ = 2π√(L/g). Twice the length multiplies the period by √2.',
    },
    {
      id: 'pend-angle',
      scenario: 'gravity',
      ask: 'Open the same pendulum to 60° from 5°. What happens to the exact period?',
      apply(s) { s.theta = 60 * DEG; },
      watch: [{ id: 'Texact', label: 'the exact period', get: (c) => c.Texact }],
      mode: 'dir',
      expect: { Texact: 'bigger' },
      why: 'The small-angle period has no amplitude in it. Past a few degrees the exact period grows. At 60° it is several percent longer.',
    },
  ],
  recompute(state, computed) {
    state.L = Math.max(state.L, 0.05);
    state.theta = Math.min(Math.max(state.theta, 0.01), 1.4);
    state.Tmeas = Math.max(state.Tmeas, 0.05);
    Object.assign(computed, closed(state));
  },
  second(state) {
    // A rod about its end swings like a simple pendulum two thirds as long.
    const reach = isRod(state) ? (2 * state.L) / 3 : state.L;
    const measured = angularPeriodFromCrossings(G / reach, state.theta);
    const Texact = pendulumPeriodExact(reach, state.theta, G);
    if (!(Math.abs(measured - Texact) <= 1e-4 * Math.max(1, Texact))) return { Texact: NaN };
    return {
      T0: 2 * Math.PI * Math.sqrt(state.L / G),
      Texact,
      Trod: 2 * Math.PI * Math.sqrt((2 * state.L) / (3 * G)),
      gMeas: (4 * Math.PI * Math.PI * state.L) / (state.Tmeas * state.Tmeas),
      omega: Math.sqrt(G / reach),
    };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win, top } = h;
    const rod = isRod(s);
    if (!h.held) h.fit = min(2.05, 2.95 / s.L, 2.3 / (s.L * sin(s.theta)));
    const R = h.fit * s.L;
    const t = h.held || ctx.blind ? 0 : min(s.t, time.end(s));
    const q = angle(s, c.Texact, t) * (h.held ? h.flip || 1 : 1);
    const end = (a, r = R) => [PIVOT[0] + r * sin(a), PIVOT[1] - r * cos(a)];
    const [x, y] = end(q);
    h.bob.visible = !rod; h.rod.visible = rod;
    h.bob.position.set(x, y, 0);
    const [mx, my] = end(q, R / 2);
    h.rod.position.set(mx, my, 0); h.rod.rotation.z = q; h.rod.scale.y = R;
    h.string.draw(...(rod ? [] : [[[...PIVOT, 0], [x, y, 0]]]));
    h.hold.position.set(x, y, 0.3);
    h.grip.visible = !ctx.blind;
    // The faint one swings at 2π√(L/g), with no angle in it.
    const g = s.theta * cos((2 * PI * t) / c.T0);
    const [gx, gy] = end(g);
    h.ghost.draw([[...PIVOT, 0.1], [gx, gy, 0.1]], arc(gx, gy, 0.17, 0, 2 * PI, 24).map((p) => [...p, 0.1]));
    h.mark.draw(...Array.from({ length: 12 }, (_, i) => [[PIVOT[0], PIVOT[1] - (R + 0.25) * (i / 12)], [PIVOT[0], PIVOT[1] - (R + 0.25) * ((i + 0.5) / 12)]]), arc(...PIVOT, R, -PI / 2 - s.theta, -PI / 2 + s.theta, 30));
    stage.say(tags.angle, `let go at ${fmt(s.theta / DEG, 3)}°`);
    tags.angle.position.set(PIVOT[0], PIVOT[1] - R - 0.45, 0);
    stage.say(tags.L, `${fmt(s.L, 3)} m`);
    const [lx, ly] = end(-s.theta, 0.55 * R);
    tags.L.position.set(min(lx, PIVOT[0]) - 0.5, ly, 0);
    stage.say(tags.ghost, rod ? 'a bob on a string this long' : '2π√(L/g)');

    const last = time.end(s);
    const wide = 1.15 * DEG * [5, 10, 20, 40, 80].find((q) => q * DEG >= s.theta - 1e-9);
    win.fit({ x: [0, last], y: [-wide, wide] });
    win.face(ctx);
    const path = (f, a, b) => Array.from({ length: N + 1 }, (_, i) => { const u = a + ((b - a) * i) / N; return [win.X(u), win.Y(f(u)), 0.05]; });
    const real = (u) => angle(s, c.Texact, u);
    h.ahead.draw(path(real, 0, last)); h.past.draw(t > 0 ? path(real, 0, t) : []);
    h.other.draw(path((u) => s.theta * cos((2 * PI * u) / c.T0), 0, last));
    h.dot.position.set(win.X(t), win.Y(real(t)), 0.1);
    tags.ghost.position.set(2.6, win.at.y[1] + 0.3, 0);

    const small = rod ? c.Trod : c.T0;
    const long = (a) => small / agm(1, cos(a / 2));
    if (!h.held) top.fit({ x: [0, 90 * DEG], y: rod ? [0.75 * small, 1.35 * small] : [0.9 * small, 1.22 * small] });
    top.face(ctx);
    h.curve.draw(Array.from({ length: 61 }, (_, i) => { const a = (90 * DEG * i) / 60; return [top.X(a), top.Y(long(a)), 0.05]; }));
    h.flat.draw([[top.X(0), top.Y(c.T0), 0.04], [top.X(90 * DEG), top.Y(c.T0), 0.04]]);
    h.here.position.set(top.X(s.theta), top.Y(c.Texact), 0.1);
    stage.say(tags.T, `one swing: ${fmt(c.Texact)} s`);
    tags.T.position.set(-0.9, win.at.y[1] + 0.3, 0);
    tags.hint.position.set(-1.0, 4.02, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law() {
    return [
      String.raw`T_0 = 2\pi\sqrt{L/g}`,
      String.raw`g = 4\pi^{2} L / T^{2}`,
    ];
  },
  readoutCells(state, computed) {
    const rod = isRod(state);
    return [
      ['Small-angle period', `${fmt(rod ? computed.Trod : computed.T0)} s`],
      ['Period at this angle', `${fmt(computed.Texact)} s`],
      rod ? ['Simple pendulum this long', `${fmt(computed.T0)} s`] : ['g from the measured period', `${fmt(computed.gMeas)} m/s²`],
      ['Release', `${fmt(state.theta / DEG)}°`],
      ['Length', `${fmt(state.L)} m`],
    ];
  },
  coach(state, computed) {
    if (isRod(state)) {
      return {
        title: 'A rod is not a simple pendulum',
        body: [
          String.raw`About one end, a uniform rod has $T = 2\pi\sqrt{2L/3g} = ${fmt(computed.Trod)}$ s. That is shorter than a simple pendulum of the same length, $${fmt(computed.T0)}$ s. Most of the rod's mass sits closer to the pivot than its far end does.`,
        ],
      };
    }
    return {
      title: 'Small angles hide the amplitude',
      body: [
        String.raw`The small-angle period is $${fmt(computed.T0)}$ s. At this release the period is $${fmt(computed.Texact)}$ s. The faint pendulum keeps the small-angle period, so the two drift apart when the swing is wide.`,
        String.raw`A measured period of $${fmt(state.Tmeas)}$ s would mean $g = ${fmt(computed.gMeas)}$ m/s².`,
      ],
    };
  },
});

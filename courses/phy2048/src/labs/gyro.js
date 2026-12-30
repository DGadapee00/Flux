/**
 * Shows that a spinning wheel on a pivot precesses at Ω = mgr / (Iω),
 * slower when the spin is faster.
 *
 * The closed form is that rate. The check turns the angular-momentum vector
 * by dL = τ dt and reads the angle it swept.
 */
import { inertiaDisk, precessionRate } from '@flux/subjects/mechanics/rotation.js';
import { G } from '@flux/subjects/mechanics/constants.js';
import { arc, createLines } from '@flux/shells/scene/bodies.js';
import { clock } from '@flux/shells/scene/clock.js';
import { take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip, iron, steel } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { paint, v3 } from '../scene/bodies.js';
import { defineScene, watchSpeed } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, ceil, cos, max, min, round, sin } = Math;

const base = { m: 0.3, R: 0.05, d: 0.05, rev: 20, g: 9.8, t: 0 };
const scenarios = [
  { ...base, id: 'book', short: '20 rev/s', name: 'A 0.30 kg disk, 20 rev/s, pivot 5.0 cm from the center' },
  { ...base, id: 'fast', short: 'Twice as fast', name: 'The same gyroscope, spun twice as fast', rev: 40 },
  { ...base, id: 'earth', short: 'g = 9.81', name: 'The same disk, with g = 9.81 m/s²', g: G },
];

function closed(state) {
  const I = inertiaDisk(state.m, state.R);
  const omega = state.rev * 2 * Math.PI;
  const pre = precessionRate({ mass: state.m, r: state.d, I, omega, g: state.g });
  return { I, omega, omegaP: pre.omegaP, period: pre.period, L: pre.L };
}

function stepped(state) {
  const exact = closed(state);
  const tau = state.m * state.g * state.d;
  const T = 0.25;
  const n = 6000;
  const dphi = (tau / exact.L) * (T / n);
  let Lx = exact.L;
  let Ly = 0;
  for (let i = 0; i < n; i += 1) {
    const c = Math.cos(dphi);
    const s = Math.sin(dphi);
    const nx = Lx * c - Ly * s;
    const ny = Lx * s + Ly * c;
    Lx = nx;
    Ly = ny;
  }
  const omegaP = Math.atan2(Ly, Lx) / T;
  return { ...exact, omegaP, period: (2 * Math.PI) / Math.abs(omegaP) };
}

/** One turn of the axle round the pivot. */
const time = clock({ end: (s) => closed(s).period });
const pace = (s) => { s.run.speed = watchSpeed(time.end(s), 6, 8); };

const AT = [-1.75, 1.15];
const LEAN = 0.42;
const EYE = [-2.05, -2.15];
const RING = 0.95;

function build(ctx) {
  const stage = createStage(ctx);
  const world = stage.add(new THREE.Group());
  world.position.set(...AT, 0);
  world.rotation.x = LEAN;
  const turn = new THREE.Group();
  world.add(turn);
  const cyl = (r, l, m, r2 = r) => new THREE.Mesh(new THREE.CylinderGeometry(r2, r, l, 48), m);
  const post = cyl(0.3, 1.35, iron(), 0.045);
  post.position.y = -0.72;
  const foot = cyl(0.62, 0.07, iron());
  foot.position.y = -1.4;
  const spin = new THREE.Group();
  const disk = cyl(1, 0.14, paint(0x5c7886));
  disk.rotation.z = PI / 2;
  const marks = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.75, 0.09), paint(0xe0a458)); m.position.set(0, 0.42 * cos((i * 2 * PI) / 3), 0.42 * sin((i * 2 * PI) / 3)); m.rotation.x = (i * 2 * PI) / 3; return m; });
  spin.add(disk, ...marks);
  const axle = cyl(0.045, 1, steel());
  axle.rotation.z = PI / 2;
  turn.add(axle, spin);
  world.add(post, foot);
  const dot = stage.bead(0.13, M.yellow, false);
  const line = (color, width, o = {}) => createLines(stage, { color, width, opacity: 1, answer: true, most: 90, ...o });
  return {
    stage, world, turn, spin, axle, dot, hold: grip(dot, 0.5),
    L: stage.force(M.teal, CSS.teal, 9), tau: stage.force(M.gold, CSS.gold, 8), W: stage.force(M.blue, CSS.blue, 7),
    ring: line(M.teal, 1.8, { opacity: 0.5 }), trail: line(M.teal, 3.4),
    eye: createLines(stage, { width: 1.5, opacity: 0.4, most: 80 }), now: stage.force(M.teal, CSS.teal, 6), next: stage.force(M.teal, CSS.teal, 5), step: stage.force(M.gold, CSS.gold, 6), sweep: line(M.white, 2),
    win: createWindow(stage, { x: { name: 'spin', unit: 'rev/s', at: [1.35, 3.8], n: 4 }, y: { name: 'Ω', unit: 'rad/s', at: [-2.9, 3.0], n: 6, secret: true } }),
    curve: line(M.white, 3.2, { most: 130 }), drop: createLines(stage, { width: 1.4, opacity: 0.45, most: 40, answer: true }),
    tags: {
      slow: stage.tag('', { cls: 'part', rank: 5 }), above: stage.tag('from above', { cls: 'part', rank: 5 }), d: stage.tag('', { cls: 'part', rank: 6, given: true }), phi: stage.tag('', { cls: 'part', rank: 7, answer: true }),
      Om: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }), hint: stage.tag('Drag the dot to change the spin', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'gyro', exam: 'u7', title: 'Gyroscope', scenarios,
  hint: 'The wheel precesses because gravity torques it. A faster spin precesses more slowly.',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, 0.05, 0], w: 4.1, h: 4.1 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'x', key: 'rev' }],
      down(s, h) { take(s, h); },
      move(s, h, x) { s.rev = min(h.most, max(2, round(h.win.inv('x', x)))); },
      up(s, h) { h.held = false; pace(s); s.t = 0; s.run.playing = true; },
    },
  },
  sliders: [
    ['rev', 'Spin (rev/s)', [2, 60, 1], CSS.teal],
    ['d', 'Pivot to center (m)', [0.02, 0.4, 0.01]],
    ['m', 'Mass of the disk (kg)', [0.1, 2, 0.01], CSS.blue],
    ['R', 'Radius of the disk (m)', [0.02, 0.3, 0.01]],
    ['g', 'g (m/s²)', [1.6, 12, 0.01]],
  ],
  set(s, key, x) { s[key] = x; pace(s); s.t = min(s.t, time.end(s)); },
  ...time,
  pace,
  predictions: [
    {
      id: 'gyro-spin',
      scenario: 'book',
      ask: 'Double the spin of the disk. What happens to the precession rate?',
      apply(s) { s.rev *= 2; },
      watch: [{ id: 'omegaP', label: 'the precession rate', get: (c) => c.omegaP, mode: 'factor' }],
      expect: { omegaP: 0.5 },
      why: String.raw`$\Omega = mgr/(I\omega)$. The torque did not change. Doubling $\omega$ doubles $L$, so the precession rate is cut in half.`,
    },
    {
      id: 'gyro-mass',
      scenario: 'book',
      ask: 'Double the mass, and keep the spin in revolutions per second and the radii. What happens to the precession rate?',
      apply(s) { s.m *= 2; },
      watch: [{ id: 'omegaP', label: 'the precession rate', get: (c) => c.omegaP, mode: 'factor' }],
      expect: { omegaP: 1 },
      why: String.raw`The torque is $mgr$, so it doubles. A disk's $I$ also doubles with the mass, and $L = I\omega$ doubles. The ratio $\tau/L$ is unchanged.`,
    },
    {
      id: 'gyro-arm',
      scenario: 'book',
      ask: 'Double the distance from the pivot to the center of the disk. What happens to the precession rate?',
      apply(s) { s.d *= 2; },
      watch: [{ id: 'omegaP', label: 'the precession rate', get: (c) => c.omegaP, mode: 'factor' }],
      expect: { omegaP: 2 },
      why: String.raw`The torque is $mgr$. A longer lever arm doubles the torque. $I$ and $\omega$ stay as they were, so $\Omega$ doubles.`,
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
    const still = ctx.blind || h.held;
    const t = still ? 0 : min(c.period, max(0, s.t));
    // The picture opens with the axle a little toward the reader, and one full turn brings it back.
    const phi = -0.35 + c.omegaP * t;
    const arm = min(1.55, max(0.75, 1.0 * (s.d / 0.05) ** 0.4));
    const r = min(1.05, max(0.45, 0.8 * (s.R / 0.05) ** 0.4));
    h.turn.rotation.y = phi;
    h.axle.scale.y = arm + 0.3;
    h.axle.position.x = (arm + 0.3) / 2;
    h.spin.position.x = arm;
    h.spin.scale.set(1, r, r);
    // The spin is drawn at about one turn for every second of watching.
    const slow = max(1, ceil((s.rev * c.period) / 8));
    h.spin.rotation.x = (c.omega * t) / slow;
    const at = ([x, y, z]) => v3(x, y, z).applyMatrix4(h.world.matrixWorld);
    h.world.updateMatrixWorld();
    const out = (q, k, y = 0) => [k * cos(q), y, -k * sin(q)];
    const [P, hub] = [at([0, 0, 0]), at(out(phi, arm))];
    // L points out along the axle. Its tip goes round on the pale ring.
    const long = arm + 1.05;
    const from = at(out(phi, arm + 0.1));
    const to = at(out(phi, long));
    const side = to.x > AT[0] ? 0.42 : -0.42;
    h.L.set(from, to.clone().sub(from).normalize(), to.distanceTo(from), `L ${fmt(c.L, 3)}`, v3(side, 0.16, 0));
    const push = at([long * cos(phi) - 0.75 * sin(phi), 0, -long * sin(phi) - 0.75 * cos(phi)]);
    h.tau.set(to, push.clone().sub(to).normalize(), push.distanceTo(to), `τ ${fmt(s.m * s.g * s.d, 3)} N·m`, v3(0, push.y > to.y ? 0.26 : -0.26, 0));
    h.W.set(hub.clone().add(v3(0, 0, r + 0.1)), v3(0, -1, 0), 0.95, `mg ${fmt(s.m * s.g, 3)} N`, v3(0.62, -0.2, 0));
    const circle = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => at(out(a + ((b - a) * i) / n, long)).toArray());
    h.ring.draw(circle(0, 2 * PI, 80));
    h.trail.draw(...(t > 0 ? [circle(-0.35, phi, 80)] : []));
    stage.say(tags.slow, `the spin is drawn ${slow} times slower`);
    tags.slow.position.set(AT[0], -0.72, 0);
    stage.show(tags.slow, slow > 1 && !ctx.blind);
    stage.say(tags.d, `pivot to center ${fmt(s.d, 3)} m`);
    tags.d.position.set(AT[0], 3.3, 0);

    // From above: a short time later L has turned, and the change is τ dt, square to L.
    h.eye.draw(arc(...EYE, RING, 0, 2 * PI, 60));
    const a = phi;
    const b = phi + 0.42;
    const dir = (q) => v3(cos(q), sin(q), 0);
    const E = v3(...EYE, 0.1);
    h.now.set(E, dir(a), RING, 'L', dir(a).multiplyScalar(0.42).add(v3(0, 0, 0)));
    h.next.set(E, dir(b), RING, '', null);
    h.next.arrow.visible = true;
    const [A, B] = [dir(a).multiplyScalar(RING).add(E), dir(b).multiplyScalar(RING).add(E)];
    h.step.set(A, B.clone().sub(A).normalize(), B.distanceTo(A), 'dL = τ dt', dir((a + b) / 2).multiplyScalar(0.55));
    h.sweep.draw(...(phi + 0.35 > 0.05 ? [arc(...EYE, 0.3, -0.35, phi, 40)] : []));
    stage.say(tags.phi, `turned ${fmt((c.omegaP * t * 180) / PI, 3)}°`);
    tags.phi.position.set(EYE[0], EYE[1] - 1.32, 0);
    tags.above.position.set(-3.45, -1.1, 0);

    h.most = max(60, 1.5 * s.rev);
    const rate = (n) => (c.omegaP * s.rev) / n;
    if (!h.held) win.fit({ x: [0, h.most], y: [0, max(4 * c.omegaP, rate(12))] });
    win.face(ctx);
    const top = win.range.y[1];
    const n0 = max(2, rate(1) / top);
    const put = (n) => [win.X(n), min(win.at.y[1], win.Y(rate(n))), 0.05];
    h.curve.draw(Array.from({ length: 101 }, (_, i) => put(n0 * (h.most / n0) ** (i / 100))));
    const D = put(s.rev);
    h.dot.position.set(D[0], ctx.blind ? win.at.y[0] : D[1], 0.12);
    h.hold.visible = !ctx.blind;
    h.drop.draw([[D[0], win.at.y[0]], D], [[win.at.x[0], D[1]], D]);
    stage.say(tags.Om, `Ω = ${fmt(c.omegaP, 3)} rad/s`);
    tags.Om.position.set(D[0] > 2.3 ? D[0] - 0.35 : D[0] + 0.8, D[0] > 2.3 ? D[1] - 0.36 : min(2.8, D[1] + 0.4), 0);
    tags.hint.position.set(1.9, 3.92, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law: () => [String.raw`\Omega = \dfrac{mgr}{I\omega}`, String.raw`I = \tfrac12 mR^2`],
  readoutCells(_state, computed) {
    return [
      ['Precession rate', `${fmt(computed.omegaP)} rad/s`],
      ['Precession period', `${fmt(computed.period)} s`],
      ['Spin', `${fmt(computed.omega)} rad/s`],
      ['Angular momentum', `${fmt(computed.L)} kg·m²/s`],
    ];
  },
  coach(state, computed) {
    return {
      title: 'Faster spin, slower precession',
      body: [
        String.raw`$\Omega = ${fmt(computed.omegaP)}$ rad/s, so one turn of the precession takes ${fmt(computed.period)} s.`,
        String.raw`The disk spins $${fmt(computed.omega / computed.omegaP, 3)}$ times as fast as the axle goes round. ${computed.omega < 10 * computed.omegaP ? 'That is too close for this formula, which needs a spin far faster than the precession.' : ''}`,
        'The torque is the weight times the distance from the pivot to the center. The pivot force itself has no torque about the pivot.',
      ],
    };
  },
});

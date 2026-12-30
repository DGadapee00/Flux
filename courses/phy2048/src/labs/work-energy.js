/**
 * Shows that the works of all the forces on a body add up to its change of kinetic energy, that the
 * normal force does no work because it is at right angles to the motion, and that the stopping
 * distance grows as the square of the speed.
 *
 * A block moves along a ramp: pushed up it, shoved up it and left to stop, or sliding down it. Each
 * force's work is F·d·cos(angle) over the distance travelled, and their sum gives the final kinetic
 * energy. The check finds the acceleration from Newton's second law and the final speed from
 * v² = v0² + 2ad, with no work in it.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { kineticEnergy, work } from '@flux/subjects/mechanics/energy.js';
import { arc, createBlock, createLines, scaleFor, sizeOf } from '@flux/shells/scene/bodies.js';
import { clock } from '@flux/shells/scene/clock.js';
import { WHITE, createAim, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createPerson, v3 } from '../scene/bodies.js';
import { createBars } from '../scene/charts.js';
import { defineScene, watchSpeed } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, atan2, cos, hypot, max, min, round, sin, sqrt } = Math;
const DEG = PI / 180;

const scenarios = [
  { id: 'push', short: 'Push', name: 'Pushing a 50 kg crate 3 m up a 10° ramp', mode: 'push', m: 50, theta: 10, F: 300, phi: 0, mu: 0.3, d: 3, v0: 0 },
  { id: 'shove', short: 'Shove', name: 'A 2 kg box shoved up a 20° ramp at 4 m/s', mode: 'shove', m: 2, theta: 20, F: 0, phi: 0, mu: 0.2, d: 1, v0: 4 },
  { id: 'slide', short: 'Slide', name: 'A 2 kg box sliding 2 m down a 30° ramp', mode: 'slide', m: 2, theta: 30, F: 0, phi: 0, mu: 0.2, d: 2, v0: 0 },
];

/** The works over the trip, the distance, and the final kinetic energy. */
function trip(s) {
  const th = s.theta * DEG;
  const push = s.mode === 'push' ? s.F : 0;
  const N = Math.max(0, s.m * G * Math.cos(th) - push * Math.sin(s.phi * DEG));
  const up = s.mode === 'slide' ? -1 : 1;
  const K0 = kineticEnergy(s.m, s.v0);
  // Shoved and left alone, it goes until gravity and friction have taken all of K0.
  const D = s.mode === 'shove' ? K0 / (s.m * G * Math.sin(th) + s.mu * N) : s.d;
  const WF = work(push, D, s.phi);
  const Wg = -s.m * G * Math.sin(th) * up * D;
  const WN = work(N, D, 90);
  const Wf = -s.mu * N * D;
  const Wnet = WF + Wg + WN + Wf;
  // Shoved and left alone, it ends at rest; the sum would leave rounding dust.
  const Kf = s.mode === 'shove' ? 0 : Math.max(0, K0 + Wnet);
  return { N, D, K0, WF, Wg, WN: Math.abs(WN) < 1e-9 ? 0 : WN, Wf, Wnet, Kf, vf: Math.sqrt((2 * Kf) / s.m), stalls: K0 + Wnet < -1e-9 };
}

/** The foot of the ramp, and the bars' zero line. */
const FOOT = [-3.55, 0.95];
const BASE = -3.35;
const TALL = 2.75;

/** The trip in time: how far along at t, how long it lasts, and where it gives out if the push is too weak. */
function motion(s) {
  const r = trip(s);
  const a = r.D > 0 ? r.Wnet / (s.m * r.D) : 0;
  if (s.v0 < 1e-9 && a <= 1e-9) return { T: 2.5, far: 0, a: 0, at: () => 0, D: r.D };
  const far = r.stalls ? (s.v0 * s.v0) / (-2 * a) : r.D;
  const end = sqrt(max(0, s.v0 * s.v0 + 2 * a * far));
  const T = (2 * far) / (s.v0 + end);
  return { T, far, a, D: r.D, at: (t) => min(far, s.v0 * t + 0.5 * a * t * t) };
}
const time = clock({ end: (s) => motion(s).T });

function build(ctx) {
  const stage = createStage(ctx);
  const f = (color, css, rank) => stage.force(color, css, rank);
  const knob = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), new THREE.MeshBasicMaterial({ color: M.white })));
  const hill = new THREE.Shape([[0, 0], [1, 0], [1, 1]].map(([x, y]) => new THREE.Vector2(x, y)));
  return {
    stage, knob, tilt: grip(knob, 0.5),
    ground: stage.add(new THREE.Mesh(new THREE.ShapeGeometry(hill), new THREE.MeshBasicMaterial({ color: M.blueE, transparent: true, opacity: 0.16, side: THREE.DoubleSide }))),
    slope: createLines(stage, { width: 4, opacity: 0.85 }), base: createLines(stage, { width: 1.8, opacity: 0.5 }),
    marks: createLines(stage, { width: 2, opacity: 0.8, most: 8 }),
    crate: createBlock(stage, { w: 0.86, h: 0.7 }), person: createPerson(stage, { pose: 'push' }),
    push: createAim(stage, { color: M.gold, css: CSS.gold, rank: 9 }), start: createAim(stage, { color: M.white, css: WHITE, rank: 8 }),
    W: f(M.blue, CSS.blue, 8), N: f(M.green, CSS.green, 7), f: f(M.red, CSS.red, 7),
    bars: createBars(stage, [['K at the start', M.white, WHITE], ['push', M.gold, CSS.gold], ['gravity', M.blue, CSS.blue], ['normal', M.green, CSS.green], ['friction', M.red, CSS.red], ['K now', M.white, WHITE]]),
    tags: {
      angle: stage.tag('', { rank: 6, given: true }), d: stage.tag('', { cls: 'part', rank: 6, given: true }),
      title: stage.tag('work done so far (J)', { cls: 'part', rank: 5 }),
      stall: stage.tag('', { cls: 'live', rank: 9, answer: true }),
      hint: stage.tag('', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'work-energy', exam: 'u4', title: 'Work and energy', scenarios,
  hint: 'Each force does work along the motion. The bars step from the energy at the start to the energy at the end.',
  scene: {
    views: { side: { label: 'Side', flat: true, dir: [0, 0, 1], at: [-0.05, 0.1, 0], w: 4.1, h: 4.3 } },
    hand: {
      parts: (h) => [{ grip: h.push.grip, axis: 'xy', key: 'F' }, { grip: h.start.grip, axis: 'xy', key: 'v0' }, { grip: h.tilt, axis: 'xy', key: 'theta' }],
      down(s, h) { take(s, h); s.t = 0; },
      move(s, h, at, { key }) {
        const th = s.theta * DEG;
        if (key === 'theta') s.theta = min(45, max(0, round(atan2(at.y - FOOT[1], at.x - FOOT[0]) / DEG)));
        else if (key === 'v0') s.v0 = min(15, max(0.2, round(((at.x - h.from[0]) * cos(th) + (at.y - h.from[1]) * sin(th)) / h.speedK * 10) / 10));
        else {
          const [x, y] = [at.x - h.from[0], at.y - h.from[1]];
          s.F = min(800, max(0, round((hypot(x, y) / h.K) / 5) * 5));
          s.phi = min(60, max(0, round((atan2(y, x) - th) / DEG)));
        }
      },
      up(s, h) { h.held = false; this.go(s); },
      go(s) { s.t = 0; s.run.speed = watchSpeed(time.end(s), 3, 7); s.run.playing = true; },
    },
  },
  sliders: [
    ['m', 'Mass (kg)', [0.5, 100, 0.5], CSS.blue],
    ['theta', 'Angle of the ramp (°)', [0, 45, 1]],
    ['F', 'Push (N)', [0, 800, 5], CSS.gold],
    ['phi', 'Angle of the push above the ramp (°)', [0, 60, 1], CSS.gold],
    ['mu', 'Coefficient of kinetic friction', [0, 1, 0.01], CSS.red],
    ['d', 'Distance (m)', [0.1, 10, 0.1]],
    ['v0', 'Starting speed (m/s)', [0, 15, 0.1]],
  ],
  hidden: (s, key) => (s.mode === 'shove' ? ['F', 'phi', 'd'] : s.mode === 'slide' ? ['F', 'phi'] : []).includes(key),
  set(s, key, x) { s[key] = x; s.t = min(s.t, time.end(s)); s.run.speed = watchSpeed(time.end(s), 3, 7); },
  note: 'Each bar starts where the last one ended.',
  ...time,
  pace(s) { s.run.speed = watchSpeed(time.end(s), 3, 7); },
  predictions: [
    {
      id: 'we-speed',
      scenario: 'shove',
      ask: String.raw`Shove the box twice as fast, $8\ \mathrm{m/s}$ instead of $4$. What happens to its kinetic energy at the start and to how far it slides before it stops?`,
      apply(s) { s.v0 *= 2; },
      watch: [
        { id: 'K0', label: 'the kinetic energy at the start', get: (c) => c.K0, mode: 'factor' },
        { id: 'D', label: 'how far it slides', get: (c) => c.D, mode: 'factor' },
      ],
      expect: { K0: 4, D: 4 },
      why: String.raw`$K = \tfrac12mv^2$, so twice the speed is four times the energy. Gravity and friction take it away at a fixed rate per meter, so it takes four times the distance to remove it.`,
    },
    {
      id: 'we-normal',
      scenario: 'push',
      ask: String.raw`Push the crate at $30^\circ$ above the ramp instead of along it. Part of the push now presses less on the ramp. Does the normal force now do some work on the crate?`,
      apply(s) { s.phi = 30; },
      watch: [{ id: 'WN', label: 'the normal force does work', get: (c) => Math.abs(c.WN) > 1e-9, mode: 'bool' }],
      expect: { WN: false },
      why: String.raw`The normal force changes size, but it stays at $90^\circ$ to the ramp and so to the motion. Its work is $Nd\cos90^\circ = 0$. The smaller normal force does cut friction's work.`,
    },
    {
      id: 'we-mass',
      scenario: 'slide',
      ask: String.raw`A box twice as heavy, $4\ \mathrm{kg}$, slides the same $2\ \mathrm{m}$ down the same ramp. What happens to the work friction does and to the box's final speed?`,
      apply(s) { s.m *= 2; },
      watch: [
        { id: 'Wf', label: 'the work done by friction', get: (c) => c.Wf, mode: 'factor' },
        { id: 'vf', label: 'the final speed', get: (c) => c.vf, mode: 'factor' },
      ],
      expect: { Wf: 2, vf: 1 },
      why: String.raw`Gravity and friction both do twice the work on twice the mass, so the box gains twice the kinetic energy. But $\tfrac12mv^2$ with twice $m$ needs the same $v$: the speed does not change.`,
    },
  ],
  recompute(state, computed) {
    Object.assign(computed, trip(state));
    computed.dK = computed.Kf - computed.K0;
  },
  second(state) {
    // Newton's second law along the motion, then v² = v0² + 2ad.
    const th = state.theta * DEG;
    const push = state.mode === 'push' ? state.F : 0;
    const N = Math.max(0, state.m * G * Math.cos(th) - push * Math.sin(state.phi * DEG));
    const along = state.mode === 'slide' ? -1 : 1;
    const a = (push * Math.cos(state.phi * DEG) - along * state.m * G * Math.sin(th) - state.mu * N) / state.m;
    const D = state.mode === 'shove' ? (state.v0 * state.v0) / (-2 * a) : state.d;
    const v2 = state.v0 * state.v0 + 2 * a * D;
    return { D, vf: Math.sqrt(Math.max(0, v2)), N };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags } = h;
    const th = s.theta * DEG;
    const go = motion(s);
    const t = ctx.blind ? 0 : min(go.T, max(0, s.t));
    const long = min(7.1 / cos(th), 2.85 / max(sin(th), 0.01));
    const d = [cos(th), sin(th)];
    const n = [-sin(th), cos(th)];
    const on = (q, up = 0) => [FOOT[0] + q * d[0] + up * n[0], FOOT[1] + q * d[1] + up * n[1]];
    const top = on(long);
    h.slope.draw([FOOT, top]);
    h.base.draw([FOOT, [top[0], FOOT[1]]], s.theta > 3 ? arc(...FOOT, 1.3, 0, th) : []);
    h.ground.position.set(...FOOT, -0.3);
    h.ground.scale.set(top[0] - FOOT[0], top[1] - FOOT[1] || 0.001, 1);
    h.knob.position.set(...top, 0.05);
    h.knob.visible = h.tilt.visible = !ctx.blind;
    stage.say(tags.angle, `θ = ${fmt(s.theta, 3)}°`);
    tags.angle.position.set(FOOT[0] + 1.75 * cos(th / 2), FOOT[1] + 1.75 * sin(th / 2) - (s.theta < 14 ? 0.52 : 0), 0);
    stage.show(tags.angle, s.theta > 0);

    // The trip is drawn from one mark to the other, whatever its length in metres.
    const lo = s.mode === 'push' ? 2.1 : 1.0;
    const hi = long - 0.75;
    const up = s.mode !== 'slide';
    const along = (x) => (up ? lo + ((hi - lo) * x) / go.D : hi - ((hi - lo) * x) / go.D);
    const x = go.at(t);
    const q = along(x);
    const size = s.mode === 'push' ? 1 : sizeOf(s.m, 2) * 0.85;
    const mid = on(q, 0.36 * size + 0.03);
    h.crate.place(...mid, th, size);
    h.person.o.visible = s.mode === 'push';
    if (s.mode === 'push') h.person.place(...on(q - 0.83, 0.03), th, 1.02);
    h.marks.draw([on(lo, 0), on(lo, -0.2)], [on(hi, 0), on(hi, -0.2)], [on(lo, -0.1), on(hi, -0.1)]);
    stage.say(tags.d, `d = ${fmt(go.D, 3)} m`);
    tags.d.position.set(...on(0.5 * (lo + hi), -0.38), 0);

    const F = s.mode === 'push' ? s.F : 0;
    const K = h.held ? h.K : scaleFor([F, c.N, s.m * G], 1.3);
    Object.assign(h, { K, from: mid });
    const C = v3(...mid, 0.4);
    const side = (angle, size_, text, g, off) => g.set(C, v3(cos(angle), sin(angle), 0), size_ * K, text, off);
    side(-PI / 2, s.m * G, `mg ${fmt(s.m * G, 3)} N`, h.W, v3(0.75, -0.2, 0));
    side(th + PI / 2, c.N, `N ${fmt(c.N, 3)} N`, h.N, v3(-0.72, 0.1, 0));
    const drag = s.mu * c.N;
    h.f.set(v3(...on(q + (up ? -0.35 : 0.35) * size, 0.05), 0.42), v3(up ? -d[0] : d[0], up ? -d[1] : d[1], 0), drag * K, `f ${fmt(drag, 3)} N`, v3(up ? -0.45 : 0.55, up ? -0.5 : -0.42, 0));
    if (s.mode === 'push') {
      const a = th + s.phi * DEG;
      h.push.set(C, v3(F * K * cos(a), F * K * sin(a), 0), `${fmt(F, 3)} N${s.phi ? ` at ${fmt(s.phi, 2)}°` : ''}`, [0.2, 0.36, 0]);
      h.push.hold(!ctx.blind);
    } else h.push.hide();
    if (s.mode === 'shove') {
      const from = on(lo, 0.36 * size + 0.03);
      h.speedK = h.held ? h.speedK : 1.7 / max(4, s.v0);
      h.from = from;
      h.start.set(v3(...on(lo, 0.95), 0.3), v3(s.v0 * h.speedK * d[0], s.v0 * h.speedK * d[1], 0), `${fmt(s.v0, 3)} m/s`, [0.1, 0.32, 0]);
      h.start.hold(!ctx.blind);
      h.from = on(lo, 0.95);
    } else h.start.hide();

    // The works so far. Each one starts at the level the last one reached, from K at the start to K now.
    const share = go.D > 0 ? x / go.D : 0;
    const works = [c.WF, c.Wg, c.WN, c.Wf];
    const levels = [c.K0];
    for (const w of works) levels.push(levels.at(-1) + w * share);
    const ends = [c.K0];
    for (const w of works) ends.push(ends.at(-1) + w);
    const k = TALL / max(1e-9, max(0, ...ends) - min(0, ...ends));
    const y = BASE - min(0, ...ends) * k;
    const X = (i) => -3.05 + i * 1.22;
    h.bars.draw([
      { x: X(0), from: 0, to: c.K0, text: fmt(c.K0, 3) },
      ...works.map((w, i) => ({ x: X(i + 1), from: levels[i], to: levels[i + 1], text: `${w * share > 0 ? '+' : ''}${fmt(w * share, 3)}`, off: i === 0 && s.mode !== 'push' })),
      { x: X(5), from: 0, to: max(0, levels.at(-1)), text: fmt(max(0, levels.at(-1)), 3) },
    ], { y, k, x: [-3.7, 3.7], under: BASE - 0.3, join: true });
    tags.title.position.set(-2.55, BASE + TALL + 0.62, 0);
    stage.say(tags.stall, go.far === 0 ? 'The push is too weak to move it' : 'It stops before the end');
    tags.stall.position.set(1.4, BASE + TALL + 0.62, 0);
    stage.show(tags.stall, !!c.stalls);
    stage.say(tags.hint, s.mode === 'push' ? 'Drag the push' : s.mode === 'shove' ? 'Drag the arrow to shove harder' : 'Drag the top of the ramp');
    tags.hint.position.set(...(s.mode === 'slide' ? [top[0] - 1.6, top[1] + 0.42] : [mid[0] + 1.9, mid[1] + 1.3]), 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law: () => [
    String.raw`W = Fd\cos\phi`,
    String.raw`W_{\text{net}} = \Delta K = \tfrac12mv_f^2 - \tfrac12mv_0^2`,
  ],
  readoutCells(state, computed) {
    return [
      ['Net work', `${fmt(computed.Wnet)} J`],
      ['Final speed', computed.stalls ? 'it stops before the end' : `${fmt(computed.vf)} m/s`, computed.stalls ? 'warn' : ''],
      ['Work by the push', `${fmt(computed.WF)} J`],
      ['Work by gravity', `${fmt(computed.Wg)} J`],
      ['Work by the normal force', `${fmt(computed.WN)} J`],
      ['Work by friction', `${fmt(computed.Wf)} J`],
      ['Distance travelled', `${fmt(computed.D)} m`],
    ];
  },
  coach(state, computed) {
    return {
      title: 'The works add up to ΔK',
      body: [
        String.raw`Each force does work $W = Fd\cos\phi$, where $\phi$ is the angle between the force and the motion. A force along the motion does positive work, one against it negative work, and one across it none. The normal force is always across the ramp, so its work is zero.`,
        String.raw`The work–energy theorem: the works add to the change in kinetic energy. Here $W_{\text{net}} = ${fmt(computed.Wnet, 4)}$ J, and $K$ goes from $${fmt(computed.K0, 4)}$ to $${fmt(computed.Kf, 4)}$ J.`,
        String.raw`<b>What the model leaves out.</b> The block is a point, so none of the work goes into turning it, and the friction coefficient is one fixed number. The heat friction makes is counted only as lost kinetic energy. Chapter 8 follows where it goes, as thermal energy.`,
      ],
    };
  },
});

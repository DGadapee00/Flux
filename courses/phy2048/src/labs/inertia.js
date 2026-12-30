/**
 * Shows that I depends on how far the mass sits from the axis, and that the parallel-axis
 * theorem shifts a known center moment out to a new axis.
 *
 * The closed form is the table: rod, ring, disk, sphere, and a rod with a sphere on the end.
 * The check integrates r² dm.
 */
import {
  diskInertiaIntegral, hoopInertiaIntegral, rodInertiaIntegral, sphereInertiaIntegral,
} from '@flux/subjects/mechanics/inertia.js';
import {
  inertiaDisk, inertiaHoop, inertiaRodCenter, inertiaRodEnd, inertiaSphere, parallelAxisMass,
} from '@flux/subjects/mechanics/rotation.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { clock } from '@flux/shells/scene/clock.js';
import { PURPLE, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip, smooth, steel } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createFace, paint } from '../scene/bodies.js';
import { defineScene } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, ceil, cos, max, min, round, sin, sqrt } = Math;
const SHAPES = [['rod', 'Rod'], ['disc', 'Disk'], ['ring', 'Ring'], ['sphere', 'Solid sphere'], ['pair', 'Rod with a ball on its end']];
const AXES = [['far', 'At the bare end of the rod'], ['near', 'At the ball end of the rod']];

const base = { shape: 'rod', axis: 'center', d: 0, m: 3, L: 2, R: 0.4, mRod: 2, mSphere: 1 };
const scenarios = [
  { ...base, id: 'center', short: 'Rod, middle', name: 'A rod about its center' },
  { ...base, id: 'end', short: 'Rod, end', name: 'The same rod about one end', axis: 'end' },
  { ...base, id: 'disc', short: 'Disk', name: 'A disk about its center', shape: 'disc', m: 2, R: 0.4 },
  { ...base, id: 'ring', short: 'Ring', name: 'A ring of that mass and radius', shape: 'ring', m: 2, R: 0.4 },
  { ...base, id: 'sphere', short: 'Sphere', name: 'A solid sphere', shape: 'sphere', m: 1, R: 0.2 },
  { ...base, id: 'far', short: 'Rod + ball, far', name: 'Rod and sphere, axis at the far end of the rod', shape: 'pair', axis: 'far', L: 0.5, R: 0.2 },
  { ...base, id: 'near', short: 'Rod + ball, near', name: 'Rod and sphere, axis at the sphere', shape: 'pair', axis: 'near', L: 0.5, R: 0.2 },
  { ...base, id: 'edge', short: 'Disk, edge', name: 'The disk about its edge', shape: 'disc', axis: 'free', d: 0.4, m: 2, R: 0.4 },
];

function pair(state, which) {
  const d = which === 'far' ? state.L + state.R : state.R;
  return inertiaRodEnd(state.mRod, state.L) + parallelAxisMass(inertiaSphere(state.mSphere, state.R), state.mSphere, d);
}

/** How far the axis is from the middle of a single body. */
const shift = (state) => (state.axis === 'free' ? state.d : state.shape === 'rod' && state.axis === 'end' ? state.L / 2 : 0);

function closed(state) {
  const d = shift(state);
  const Icm = state.shape === 'rod' ? inertiaRodCenter(state.m, state.L) : 0;
  const Iend = state.shape === 'rod' ? inertiaRodEnd(state.m, state.L) : 0;
  const Ifar = state.shape === 'pair' ? pair(state, 'far') : 0;
  const Inear = state.shape === 'pair' ? pair(state, 'near') : 0;
  let I = Icm;
  if (state.shape === 'rod') I = Icm + state.m * d * d;
  if (state.shape === 'disc') I = inertiaDisk(state.m, state.R) + state.m * d * d;
  if (state.shape === 'ring') I = inertiaHoop(state.m, state.R) + state.m * d * d;
  if (state.shape === 'sphere') I = inertiaSphere(state.m, state.R) + state.m * d * d;
  if (state.shape === 'pair') I = state.axis === 'near' ? Inear : Ifar;
  return { I, Icm, Iend, Ifar, Inear };
}

/** r² dm added up over a disk whose middle is d from the axis, ring by ring and step by step round. */
function diskAbout(m, R, d) {
  const [n, k] = [1500, 24];
  let sum = 0;
  for (let i = 0; i < n; i += 1) {
    const r = ((i + 0.5) * R) / n;
    const dm = (m * 2 * r) / (n * R * k);
    for (let j = 0; j < k; j += 1) {
      const a = ((j + 0.5) * 2 * Math.PI) / k;
      sum += dm * ((d + r * Math.cos(a)) ** 2 + (r * Math.sin(a)) ** 2);
    }
  }
  return sum;
}
function hoopAbout(m, R, d) {
  const k = 360;
  let sum = 0;
  for (let j = 0; j < k; j += 1) { const a = ((j + 0.5) * 2 * Math.PI) / k; sum += (m / k) * ((d + R * Math.cos(a)) ** 2 + (R * Math.sin(a)) ** 2); }
  return sum;
}
/** A sphere as a pile of thin disks, each ½ dm a² about its own middle and dm d² more about the axis. */
function sphereAbout(m, R, d) {
  const n = 2000;
  let sum = 0;
  for (let i = 0; i < n; i += 1) {
    const z = -R + ((i + 0.5) * 2 * R) / n;
    const a2 = R * R - z * z;
    sum += ((m * 1.5 * a2) / (n * R * R)) * (0.5 * a2 + d * d);
  }
  return sum;
}

function stepped(state) {
  const blank = closed(state);
  if (state.shape === 'rod') {
    const Icm = rodInertiaIntegral(state.m, -state.L / 2, state.L / 2, 0);
    const Iend = rodInertiaIntegral(state.m, -state.L / 2, state.L / 2, state.L / 2);
    return { ...blank, Icm, Iend, I: rodInertiaIntegral(state.m, -state.L / 2, state.L / 2, shift(state)) };
  }
  if (state.shape === 'disc') return { ...blank, I: shift(state) ? diskAbout(state.m, state.R, shift(state)) : diskInertiaIntegral(state.m, state.R) };
  if (state.shape === 'ring') return { ...blank, I: shift(state) ? hoopAbout(state.m, state.R, shift(state)) : hoopInertiaIntegral(state.m, state.R) };
  if (state.shape === 'sphere') return { ...blank, I: shift(state) ? sphereAbout(state.m, state.R, shift(state)) : sphereInertiaIntegral(state.m, state.R) };
  const rod = rodInertiaIntegral(state.mRod, 0, state.L, 0);
  const sphere = sphereInertiaIntegral(state.mSphere, state.R);
  const Ifar = rod + sphere + state.mSphere * (state.L + state.R) ** 2;
  const Inear = rod + sphere + state.mSphere * state.R ** 2;
  return { ...blank, Ifar, Inear, I: state.axis === 'near' ? Inear : Ifar };
}

const single = (s) => s.shape !== 'pair';
const long = (s) => (s.shape === 'rod' ? s.L : s.shape === 'pair' ? s.L + 2 * s.R : 2 * s.R);
/** Where the middle of the picture's body is from the axis, along the line of the graph. */
const middle = (s) => (single(s) ? shift(s) : s.axis === 'near' ? -s.L / 2 : s.L / 2);

const BINS = 32;
/** The body cut into slices across the line of the graph: each slice's share of I, r² dm added over the slice. */
function slices(s, at, [lo, hi]) {
  const out = new Array(BINS).fill(0);
  const add = (x, y2, dm) => { const i = Math.floor(((x - lo) / (hi - lo)) * BINS); if (i >= 0 && i < BINS) out[i] += dm * (x * x + y2); };
  const rod = (m, L, mid) => { for (let i = 0; i < 1600; i += 1) add(mid - L / 2 + ((i + 0.5) * L) / 1600, 0, m / 1600); };
  // For a slab of a disk or a ball at u from its middle, y² and z² average to known shares of its half-height squared.
  const round_ = (m, R, mid, ball) => {
    for (let i = 0; i < 1600; i += 1) {
      const u = -R + ((i + 0.5) * 2 * R) / 1600;
      const h2 = R * R - u * u;
      add(mid + u, ball ? h2 / 4 : h2 / 3, ball ? (m * 0.75 * h2 * 2) / (R * R * 1600) : (m * 4 * sqrt(h2)) / (PI * R * 1600));
    }
  };
  if (s.shape === 'rod') rod(s.m, s.L, at);
  if (s.shape === 'disc') round_(s.m, s.R, at, false);
  if (s.shape === 'sphere') round_(s.m, s.R, at, true);
  if (s.shape === 'ring') for (let i = 0; i < 1600; i += 1) { const a = ((i + 0.5) * 2 * PI) / 1600; add(at + s.R * cos(a), (s.R * sin(a)) ** 2, s.m / 1600); }
  if (s.shape === 'pair') {
    const way = s.axis === 'near' ? -1 : 1;
    rod(s.mRod, s.L, (way * s.L) / 2);
    round_(s.mSphere, s.R, way > 0 ? s.L + s.R : s.R, true);
  }
  return out;
}

/** The same twist for any body of this mass and size. It turns, then settles where it began, so its slices line up again. */
const SPIN = 4;
const REST = 0.9;
const time = clock({ end: () => SPIN + REST, watch: SPIN + REST });
function turned(s, c, t) {
  const m = single(s) ? s.m : s.mRod + s.mSphere;
  const share = c.I / (m * long(s) ** 2);
  const at = (q) => min(0.05 / share, 1.6) * q * q;
  if (t <= SPIN) return at(t);
  const last = at(SPIN);
  return last + (ceil(last / (2 * PI)) * 2 * PI - last) * smooth(t, SPIN, SPIN + REST);
}

const Y = 2.15;
const LOW = -3.0;

function build(ctx) {
  const stage = createStage(ctx);
  const table = stage.add(new THREE.Group());
  table.position.set(0, Y, 0);
  table.rotation.x = 0.5;
  const spin = new THREE.Group();
  const body = new THREE.Group();
  spin.add(body);
  const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 24), paint(0xb58bc8));
  table.add(spin, spindle);
  const blue = () => paint(0x5c8fa6);
  const parts = {
    rod: new THREE.Mesh(new THREE.BoxGeometry(1, 0.17, 0.22), blue()),
    disc: new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.16, 72), blue()),
    ring: new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 18, 100), blue()),
    sphere: new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), blue()),
    ball: new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), paint(0xb98436)),
    dot: new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 24), steel()),
  };
  parts.ring.rotation.x = PI / 2;
  body.add(...Object.values(parts));
  return {
    stage, spin, body, parts, hold: grip(body, 0.95),
    win: createWindow(stage, { x: { name: 'distance from the axis', unit: 'm', at: [-3.7, 3.7], n: 6 }, y: { name: 'each slice’s share of I', unit: '', at: [LOW, 0.1], n: 4, bare: true } }),
    bars: Array.from({ length: BINS }, () => createFace(stage, { color: M.teal, opacity: 0.6 })),
    axis: createLines(stage, { color: 0xb58bc8, width: 2, opacity: 0.8, most: 40 }), square: createLines(stage, { width: 1.6, opacity: 0.5, answer: true, most: 70 }),
    tags: {
      axis: stage.tag('axis', { cls: 'part', color: PURPLE, rank: 6 }), I: stage.tag('', { cls: 'live', rank: 9, answer: true }), share: stage.tag('', { cls: 'part', color: CSS.teal, rank: 7, answer: true }),
      d: stage.tag('', { cls: 'part', rank: 6, given: true }), hint: stage.tag('Drag the body along to move it off the axis', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'inertia', exam: 'u6', title: 'Moment of inertia', scenarios,
  hint: 'Each slice counts by its distance from the axis, squared. Slide the body along and the far slices take over.',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, -0.05, 0], w: 4.1, h: 4.2 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'x', key: 'd' }],
      down(s, h) { take(s, h); s.t = 0; },
      move(s, h, x) { this.off(s, h.win.inv('x', x)); },
      /** Put a single body's middle d from the axis. Near its middle or its end it clicks into place. */
      off(s, at) {
        if (!single(s)) { s.axis = at < 0 ? 'near' : 'far'; return; }
        const most = long(s) / 2;
        const d = max(-most, min(most, at));
        const near = (q) => abs(d - q) < 0.04 * long(s);
        if (near(0)) Object.assign(s, { axis: 'center', d: 0 });
        else if (s.shape === 'rod' && near(most)) Object.assign(s, { axis: 'end', d: most });
        else Object.assign(s, { axis: 'free', d: near(most) ? most : near(-most) ? -most : round(d * 100) / 100 });
      },
      up(s, h) { h.held = false; s.t = 0; s.run.playing = true; },
    },
  },
  choices: [['shape', 'Body', SHAPES], ['axis', 'Axis', AXES]],
  sliders: [
    ['d', 'From the middle of the body to the axis (m)', (s) => [0, long(s) / 2, 0.01], PURPLE],
    ['m', 'Mass (kg)', [0.2, 20, 0.1]], ['mRod', 'Mass of the rod (kg)', [0.2, 10, 0.1]], ['mSphere', 'Mass of the ball (kg)', [0.2, 10, 0.1]],
    ['L', 'Length of the rod (m)', [0.2, 3, 0.05]], ['R', 'Radius (m)', [0.05, 1.2, 0.01]],
  ],
  hidden: (s, key) => (single(s) ? ['axis', 'mRod', 'mSphere', s.shape === 'rod' ? 'R' : 'L'] : ['m', 'd']).includes(key),
  get: (s, key) => (key === 'd' ? abs(shift(s)) : s[key]),
  set(s, key, x) {
    if (key === 'd') { Object.assign(s, x > 0 ? { axis: 'free', d: x } : { axis: 'center', d: 0 }); return; }
    const at = single(s) ? shift(s) / long(s) : 0;
    s[key] = x;
    if (key === 'shape') { Object.assign(s, { axis: x === 'pair' ? 'far' : 'center', d: 0, t: 0 }); s.run.playing = true; }
    if (s.axis === 'free') s.d = at * long(s);
  },
  note: 'Play gives every body the same twist for its mass and size.',
  ...time,
  predictions: [
    {
      id: 'inertia-ring',
      scenario: 'disc',
      ask: 'Replace the disk with a ring of the same mass and radius. What happens to the moment of inertia?',
      apply(s) { s.shape = 'ring'; },
      watch: [{ id: 'I', label: 'the moment of inertia', get: (c) => c.I, mode: 'factor' }],
      expect: { I: 2 },
      why: String.raw`A disk is $\frac12 mR^2$. A thin ring is $mR^2$. The mass moved out to the rim, so the moment doubles.`,
    },
    {
      id: 'inertia-end',
      scenario: 'center',
      ask: 'Move the axis from the center of the rod to one end. What happens to the moment of inertia?',
      apply(s) { s.axis = 'end'; },
      watch: [{ id: 'I', label: 'the moment of inertia', get: (c) => c.I, mode: 'factor' }],
      expect: { I: 4 },
      why: String.raw`About the center, $I = \frac{1}{12}mL^2$. About the end, add $m(L/2)^2$, which makes $\frac13 mL^2$. That is four times the center moment.`,
    },
    {
      id: 'inertia-radius',
      scenario: 'disc',
      ask: 'Double the radius of the disk, at the same mass. What happens to the moment of inertia?',
      apply(s) { s.R *= 2; },
      watch: [{ id: 'I', label: 'the moment of inertia', get: (c) => c.I, mode: 'factor' }],
      expect: { I: 4 },
      why: String.raw`$I = \frac12 mR^2$. The mass is fixed, and the square of the radius becomes four times as large.`,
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
    const { stage, tags, win, parts } = h;
    const S = long(s);
    const reach = (single(s) ? 1 : 1.04) * S;
    if (!h.held) win.fit({ x: [-reach * 1.04, reach * 1.04], y: [0, 1] });
    win.face(ctx);
    const k = 3.7 / (win.range.x[1] || 1);
    const at = middle(s);
    h.spin.rotation.y = ctx.blind || h.held ? 0 : turned(s, c, s.t);
    h.body.position.x = at * k;
    h.hold.visible = !ctx.blind;
    for (const [name, o] of Object.entries(parts)) o.visible = name === s.shape || (!single(s) && (name === 'rod' || name === 'ball')) || (name === 'dot' && s.shape !== 'sphere');
    parts.rod.scale.x = s.L * k;
    for (const name of ['disc', 'ring', 'sphere', 'ball']) parts[name].scale.set(s.R * k, name === 'disc' ? 1 : s.R * k, name === 'disc' || name === 'sphere' || name === 'ball' ? s.R * k : 1);
    parts.ring.scale.set(s.R * k, s.R * k, 1.6);
    parts.ball.position.x = (s.axis === 'near' ? -at + s.R : -at + s.L + s.R) * k;
    parts.dot.position.set(0, s.shape === 'ring' ? 0 : 0.1, 0);

    const range = win.range.x;
    const list = slices(s, at, range);
    // The tallest slice the body can have anywhere it can be put sets the scale, so that sliding it shows the growth.
    const far = single(s) ? slices(s, S / 2, range) : slices({ ...s, axis: 'far' }, 0, range);
    const top = max(1e-30, ...far) * 1.08;
    const Yv = (q) => LOW + min(1, q / top) * (win.at.y[1] - LOW);
    const w = 7.4 / BINS;
    list.forEach((q, i) => {
      const x0 = win.at.x[0] + i * w;
      const on = q > 1e-6 * top;
      h.bars[i].o.visible = on;
      if (on) h.bars[i].draw([[x0 + 0.02, LOW, 0.03], [x0 + w - 0.02, LOW, 0.03], [x0 + w - 0.02, Yv(q), 0.03], [x0 + 0.02, Yv(q), 0.03]]);
    });
    // For a rod the slices are equal, so their tops lie on x².
    const flat = s.shape === 'rod' ? (s.m / s.L) * ((range[1] - range[0]) / BINS) : 0;
    h.square.draw(flat ? Array.from({ length: 61 }, (_, i) => { const x = range[0] + ((range[1] - range[0]) * i) / 60; return [win.X(x), flat * x * x, x]; }).filter(([, q]) => q <= top).map(([x, q]) => [x, Yv(q), 0.05]) : []);
    h.axis.draw(...Array.from({ length: 24 }, (_, i) => [[0, LOW + (i * (Y - 1.2 - LOW)) / 24, 0.06], [0, LOW + ((i + 0.55) * (Y - 1.2 - LOW)) / 24, 0.06]]));
    tags.axis.position.set(0.36, Y + 1.32, 0);
    const mass = single(s) ? s.m : s.mRod + s.mSphere;
    const size = s.shape === 'rod' ? s.L : s.R;
    stage.say(tags.I, `I = ${fmt(c.I, 3)} kg·m²`);
    tags.I.position.set(-2.2, 3.75, 0);
    stage.say(tags.share, single(s) ? `= ${fmt(c.I / (mass * size * size), 3)} m${s.shape === 'rod' ? 'L' : 'R'}²` : 'all the slices added');
    tags.share.position.set(-2.2, 3.42, 0);
    const d = shift(s);
    stage.say(tags.d, `d = ${fmt(abs(d), 3)} m`);
    tags.d.position.set((at < 0 ? -1 : 1) * max(0.55, abs(at * k) / 2), Y - 0.95, 0);
    stage.show(tags.d, single(s) && abs(d) * k > 0.4);
    tags.hint.position.set(1.7, 3.75, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law(state) {
    if (state.shape === 'rod') return [String.raw`I_{\mathrm{cm}} = \tfrac{1}{12}mL^2`, String.raw`I_{\mathrm{end}} = I_{\mathrm{cm}} + m(L/2)^2`];
    if (state.shape === 'ring') return [String.raw`I = mR^2`, String.raw`I_{\mathrm{off}} = I_{\mathrm{cm}} + md^2`];
    if (state.shape === 'sphere') return [String.raw`I = \tfrac25 mR^2`, String.raw`I_{\mathrm{off}} = I_{\mathrm{cm}} + md^2`];
    if (state.shape === 'pair') return [String.raw`I = \tfrac13 m_{\mathrm{rod}} L^2 + \tfrac25 mR^2 + md^2`];
    return [String.raw`I = \tfrac12 mR^2`, String.raw`I_{\mathrm{off}} = I_{\mathrm{cm}} + md^2`];
  },
  readoutCells(state, computed) {
    const rows = [['Moment of inertia', `${fmt(computed.I)} kg·m²`]];
    if (state.shape === 'rod') {
      rows.push(['About the center', `${fmt(computed.Icm)} kg·m²`], ['About one end', `${fmt(computed.Iend)} kg·m²`]);
    }
    if (state.shape === 'pair') {
      rows.push(['Far axis', `${fmt(computed.Ifar)} kg·m²`], ['Near axis', `${fmt(computed.Inear)} kg·m²`]);
    }
    return rows;
  },
  coach(state, computed) {
    return {
      title: 'Distance from the axis, squared',
      body: [
        String.raw`This axis gives $I = ${fmt(computed.I)}$ kg·m².`,
        'Each bit of mass contributes mr². Moving it farther from the axis costs the square of that distance. A ring beats a disk, and a disk beats a solid sphere, at the same mass and outer radius.',
        state.shape === 'pair'
          ? 'The rod is taken about one end. The sphere is a center moment plus m times the square of the distance from the sphere’s center to the axis.'
          : 'The parallel-axis theorem adds md² when the axis moves a distance d from the center. It does not subtract.',
      ],
    };
  },
});

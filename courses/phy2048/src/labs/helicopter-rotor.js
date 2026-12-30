/**
 * Application lab: the blades of a rescue helicopter.
 * Shows that the stored rotational energy is ½Iω², with each blade a thin rod about one end,
 * and how that energy compares with the helicopter's translational kinetic energy.
 *
 * Numbers from OpenStax University Physics Vol. 1 §10.4, "Calculating Helicopter Energies":
 * four blades of 4.00 m and 50.0 kg, 300 rpm, a 1000 kg helicopter at 20.0 m/s.
 * The book prints I = 1067 kg·m², K_rot = 5.26×10⁵ J, K_trans = 2.00×10⁵ J, ratio 0.380.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { rodInertiaIntegral } from '@flux/subjects/mechanics/inertia.js';
import { inertiaRodEnd, rotationalKE } from '@flux/subjects/mechanics/rotation.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { WHITE, createLink, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createBody, paint, v3 } from '../scene/bodies.js';
import { createBars } from '../scene/charts.js';
import { defineScene, onPhone } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, max, min, round, sin } = Math;

const base = { n: 4, mBlade: 50, L: 4, rpm: 300, mHeli: 1000, v: 20 };
const scenarios = [
  { ...base, id: 'book', short: 'In flight', name: 'A rescue helicopter: 300 rpm, flying at 20 m/s' },
  { ...base, id: 'fast', short: 'Twice the spin', name: 'The same helicopter, blades at 600 rpm', rpm: 600 },
  { ...base, id: 'hover', short: 'Hovering', name: 'Hovering: the same spin, no flight speed', v: 0 },
];

function closed(state) {
  const I = state.n * inertiaRodEnd(state.mBlade, state.L);
  const omega = state.rpm * 2 * Math.PI / 60;
  const Krot = rotationalKE(I, omega);
  const Ktrans = 0.5 * state.mHeli * state.v * state.v;
  return { I, omega, Krot, Ktrans, ratio: Krot > 0 ? Ktrans / Krot : 0 };
}

function stepped(state) {
  const one = rodInertiaIntegral(state.mBlade, 0, state.L, 0);
  const I = state.n * one;
  const omega = state.rpm * 2 * Math.PI / 60;
  const Krot = 0.5 * I * omega * omega;
  const Ktrans = 0.5 * state.mHeli * state.v * state.v;
  return { I, omega, Krot, Ktrans, ratio: Krot > 0 ? Ktrans / Krot : 0 };
}

const BLADE = 0.36;
const MAST = [0.15, 2.72];
const LOW = -3.15;
/** Turns of the drawing for one of the rotor, so that the eye can follow it. */
const SLOW = 8;

function build(ctx) {
  const stage = createStage(ctx);
  const head = stage.add(new THREE.Group());
  head.position.set(...MAST, 0.1);
  head.rotation.x = 0.3;
  const spin = new THREE.Group();
  head.add(spin, new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 24), paint(0x2c2f33)));
  const blades = Array.from({ length: 6 }, () => {
    const arm = new THREE.Group();
    const o = new THREE.Mesh(new THREE.BoxGeometry(1, 0.035, 0.17), paint(0xb9b2a9));
    o.position.x = 0.5;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.04, 0.175), paint(0xc4553d));
    tip.position.x = 0.955;
    arm.add(o, tip);
    spin.add(arm);
    return arm;
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 72), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false }));
  disc.rotation.x = PI / 2;
  spin.add(disc);
  const knob = stage.bead(0.12, M.white);
  return {
    stage, spin, blades, disc, body: createBody(stage, 'heliSide', 0x4f86a8), knob, hold: grip(knob, 0.45),
    air: createLines(stage, { width: 2, opacity: 0.4, most: 30 }), v: stage.force(M.white, WHITE, 8),
    win: createWindow(stage, { x: { name: 'rotor speed', unit: 'rpm', at: [-3.2, 0.95], n: 5 }, y: { name: 'energy', unit: 'kJ', times: 1e-3, at: [LOW, -0.35], n: 5, secret: true } }),
    curve: stage.strand(90, () => 1, { width: 3.6, color: 0xb58bc8 }), level: createLink(stage, { width: 2, opacity: 0.8 }), drop: createLink(stage, { width: 1.4, opacity: 0.6 }),
    bars: createBars(stage, [['spin', 0xb58bc8, '#b58bc8'], ['flight', M.white, WHITE]], { w: 0.7 }),
    tags: {
      v: stage.tag('', { rank: 8, given: true }), L: stage.tag('', { cls: 'part', rank: 6, given: true }), now: stage.tag('', { cls: 'part', color: '#b58bc8', rank: 8, answer: true }),
      flight: stage.tag('flight ½mv²', { cls: 'part', rank: 6, answer: true }), up: stage.tag('', { cls: 'live', rank: 9, answer: true }),
      kj: stage.tag('energy (kJ)', { cls: 'part', rank: 6, x: 2.75, y: 0.08 }), hint: stage.tag('Drag the dot to change the spin', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'helicopter-rotor', exam: 'u6', title: 'Helicopter rotor', app: true, scenarios,
  hint: 'The blades hold energy because they turn. Compare it with the energy of the whole machine in flight.',
  scene: {
    views: { side: { label: 'Side', flat: true, dir: [0, 0, 1], at: [0, -0.05, 0], w: 4.1, h: 4.15 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'x', key: 'rpm' }],
      down(s, h) { const { playing } = s.run; take(s, h); s.run.playing = playing; },
      move(s, h, x) { s.rpm = min(800, max(20, round(h.win.inv('x', x) / 10) * 10)); },
      up(s, h) { h.held = false; },
    },
  },
  sliders: [
    ['rpm', 'Rotor speed (rpm)', [20, 800, 10], '#b58bc8'],
    ['n', 'Blades', [2, 6, 1]],
    ['L', 'Length of a blade (m)', [1, 8, 0.1]],
    ['mBlade', 'Mass of one blade (kg)', [10, 80, 1]],
    ['v', 'Flight speed (m/s)', [0, 60, 1]],
    ['mHeli', 'Mass of the helicopter (kg)', [400, 2000, 50]],
  ],
  end: () => Infinity,
  tick(dt, s) {
    if (!s.run.playing) return false;
    const q = dt * s.run.rate;
    s.t += q;
    s.run.turn = (s.run.turn || 0) + (q * s.rpm * 2 * PI) / 60 / SLOW;
    s.run.road = (s.run.road || 0) + q * s.v * 0.08;
    return true;
  },
  predictions: [
    {
      id: 'heli-rpm',
      scenario: 'book',
      ask: 'Double the rotation rate, and keep the flight speed. What happens to the rotational kinetic energy?',
      apply(s) { s.rpm *= 2; },
      watch: [{ id: 'Krot', label: 'the rotational kinetic energy', get: (c) => c.Krot, mode: 'factor' }],
      expect: { Krot: 4 },
      why: String.raw`$K = \frac12 I\omega^2$. Doubling the rotation rate doubles $\omega$, and the energy follows the square.`,
    },
    {
      id: 'heli-speed',
      scenario: 'book',
      ask: 'Double the flight speed, and keep the blades spinning as they were. What happens to the translational kinetic energy?',
      apply(s) { s.v *= 2; },
      watch: [{ id: 'Ktrans', label: 'the translational kinetic energy', get: (c) => c.Ktrans, mode: 'factor' }],
      expect: { Ktrans: 4 },
      why: String.raw`Translational kinetic energy is $\frac12 mv^2$. It does not know about the blades. Twice the speed means four times the energy.`,
    },
    {
      id: 'heli-length',
      scenario: 'book',
      ask: 'Double the length of each blade, at the same mass and spin. What happens to the rotational kinetic energy?',
      apply(s) { s.L *= 2; },
      watch: [{ id: 'Krot', label: 'the rotational kinetic energy', get: (c) => c.Krot, mode: 'factor' }],
      expect: { Krot: 4 },
      why: String.raw`A blade about one end has $I = \frac13 mL^2$. Doubling $L$ multiplies $I$ by four, and $K$ follows $I$ at the same $\omega$.`,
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
    const len = s.L * BLADE;
    const n = round(s.n);
    h.blades.forEach((b, i) => { b.visible = i < n; b.rotation.y = (i * 2 * PI) / n; b.scale.set(len, 1, 1); });
    h.spin.rotation.y = 0.35 + (s.run.turn || 0);
    h.disc.scale.setScalar(len);
    const bob = 0.03 * sin(1.3 * s.t);
    h.body.place(MAST[0] - 0.1, 1.05 + bob, s.v > 0 ? -0.05 : 0, 3.1);
    h.spin.parent.position.set(MAST[0] + (s.v > 0 ? 0.0 : -0.1), MAST[1] - 0.06 + bob, 0.1);
    // Streaks of air run past in step with the flight speed.
    const road = s.run.road || 0;
    h.air.draw(...Array.from({ length: 11 }, (_, i) => { const w = 8; const x = (((((i * 2.93) % w) - road) % w) + w) % w - 4; const y = 0.75 + ((i * 1.37) % 2.9); const l = min(0.6, 0.012 * s.v); return [[max(-4, x), y, -1], [min(4, x + l), y, -1]]; }).filter(([a, b]) => b[0] - a[0] > 0.02));
    h.v.arrow.visible = false;
    stage.show(h.v.label, false);
    stage.say(tags.v, s.v > 0 ? `v = ${fmt(s.v, 3)} m/s` : 'hovering');
    tags.v.position.set(3.0, 1.75, 0);
    stage.say(tags.L, `${n} blades of ${fmt(s.L, 3)} m`);
    tags.L.position.set(-2.7, 3.75, 0);

    if (!h.held) {
      const most = max(400, 1.5 * s.rpm);
      win.fit({ x: [0, most], y: [0, 1.12 * max(c.Ktrans, c.Krot * (most / s.rpm) ** 2 * 0.55)] });
    }
    win.face(ctx);
    const top = win.range.x[1];
    const K = (rpm) => c.Krot * (rpm / s.rpm) ** 2;
    const cap = min(top, s.rpm * Math.sqrt(win.range.y[1] / max(1e-9, c.Krot)));
    h.curve.draw((_, f) => [win.X(f * cap), win.Y(K(f * cap)), 0.04]);
    h.knob.position.set(win.X(s.rpm), min(win.at.y[1], win.Y(c.Krot)), 0.07);
    h.hold.visible = !ctx.blind;
    h.drop.set([win.X(s.rpm), LOW, 0.03], [win.X(s.rpm), min(win.at.y[1], win.Y(c.Krot)), 0.03]);
    stage.say(tags.now, 'spin ½Iω²');
    tags.now.position.set(max(-2.4, win.X(s.rpm) - 0.62), min(win.at.y[1], win.Y(c.Krot)) + 0.16, 0);
    const y = min(win.at.y[1], win.Y(c.Ktrans));
    h.level.set([win.at.x[0], y, 0.03], [win.at.x[1], y, 0.03]);
    tags.flight.position.set(win.at.x[0] + 0.62, y + 0.18, 0);
    stage.show(tags.flight, s.v > 0);
    h.bars.draw([{ x: 2.2, from: 0, to: c.Krot, text: fmt(c.Krot / 1000, 3) }, { x: 3.3, from: 0, to: c.Ktrans, text: fmt(c.Ktrans / 1000, 3) }], { y: LOW, k: 2.5 / max(1e-9, c.Krot, c.Ktrans), x: [1.6, 3.95], under: LOW - 0.28 });
    stage.say(tags.up, `The spin alone could lift the machine ${fmt(c.Krot / (s.mHeli * G), 3)} m`);
    tags.up.position.set(0, onPhone() ? 0.72 : 0.52, 0);
    tags.hint.position.set(-0.5, -4.05, 0);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law: () => [
    String.raw`I = n\cdot\tfrac13 m L^2`,
    String.raw`K = \tfrac12 I\omega^2`,
  ],
  readoutCells(_state, computed) {
    return [
      ['Rotational energy', `${fmt(computed.Krot)} J`],
      ['Translational energy', `${fmt(computed.Ktrans)} J`],
      ['Moment of the blades', `${fmt(computed.I)} kg·m²`],
      ['Angular speed', `${fmt(computed.omega)} rad/s`],
      ['Flight energy / blade energy', fmt(computed.ratio)],
    ];
  },
  coach(state, computed) {
    return {
      title: computed.Krot > computed.Ktrans ? 'Most of the kinetic energy is in the blades' : 'Most of the kinetic energy is in the flight',
      body: [
        String.raw`At this spin the ${Math.round(state.n)} blades hold $${fmt(computed.Krot)}$ J. The flight holds $${fmt(computed.Ktrans)}$ J. The ratio of flight to spin is $${fmt(computed.ratio)}$.`,
        state.scenarioId === 'book'
          ? 'A turn is 2π radians and a minute is 60 s, so 300 rpm is 10π rad/s. The formula needs rad/s.'
          : 'The translational energy uses the whole helicopter mass. The rotational energy uses only the blades, each as a thin rod about one end.',
        String.raw`<b>What the model leaves out.</b> A blade is not a rigid rod, and the hub and the hinges have mass of their own. The 1000 kg already includes the blades, so their translational share is inside the flight energy and is not added again. Air loads the rotor, and the engine replaces the energy the air takes.`,
      ],
    };
  },
});

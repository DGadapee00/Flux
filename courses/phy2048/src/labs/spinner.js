/**
 * Shows that with no outside torque, L = Iω stays fixed, so a smaller moment
 * spins faster, and the kinetic energy rises. The extra energy is the work
 * done pulling the mass inward.
 *
 * The closed form is ω2 = I1 ω1 / I2. The check builds I from the pieces
 * (a rod, two point masses, or two flywheels) instead of from the stored L.
 */
import {
  angularMomentum, inertiaPoint, inertiaRodCenter, rotationalKE, spinAfter,
} from '@flux/subjects/mechanics/rotation.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { clock } from '@flux/shells/scene/clock.js';
import { WHITE, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip, iron, smooth, steel } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { paint, v3 } from '../scene/bodies.js';
import { createBars } from '../scene/charts.js';
import { defineScene, watchSpeed } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, cbrt, cos, max, min, round, sin, sqrt } = Math;

const KINDS = [['arms', 'Two masses on a stool'], ['tuck', 'A rod that shortens'], ['couple', 'A second flywheel drops on'], ['arm', 'A rod with a mass at the end']];
const base = { kind: 'arms', m: 4, r: 0.6, r0: 0.6, Iseat: 0, w0: 2, len: 1.8, len0: 1.8, mRod: 80, factor: 3, I0: 1, rpm0: 600, mArm: 2, mTip: 1, mRock: 0, omega: Math.PI / 10, t: 0 };
const scenarios = [
  { ...base, id: 'out', short: 'Arms out', name: 'Masses held out' },
  { ...base, id: 'in', short: 'Pulled in', name: 'The same masses, pulled in', r: 0.3 },
  { ...base, id: 'tuck', short: 'A tuck', name: 'A gymnast tucks: 1.8 m down to 0.9 m, from 1 rev/s', kind: 'tuck', mRod: 80, len: 0.9, len0: 1.8, w0: 2 * Math.PI },
  { ...base, id: 'fly', short: 'Wheels', name: 'A second flywheel, three times the moment, drops on at 600 rev/min', kind: 'couple', factor: 3, rpm0: 600 },
  { ...base, id: 'arm', short: 'Robot arm', name: 'A robot arm and its forceps, spinning at 0.1π rad/s', kind: 'arm', mArm: 2, mTip: 1, mRock: 0, len: 1, omega: 0.1 * Math.PI },
];

function pieces(state) {
  if (state.kind === 'tuck') {
    const I0 = inertiaRodCenter(state.mRod, state.len0);
    const I = inertiaRodCenter(state.mRod, state.len);
    return { I0, I, omega0: state.w0 };
  }
  if (state.kind === 'couple') {
    const I0 = state.I0;
    const I = state.I0 * (1 + state.factor);
    return { I0, I, omega0: state.rpm0 * 2 * Math.PI / 60 };
  }
  if (state.kind === 'arm') {
    const I = (state.mArm * state.len * state.len) / 3 + inertiaPoint(state.mTip, state.len) + inertiaPoint(state.mRock, state.len);
    return { I0: I, I, omega0: state.omega };
  }
  const I0 = state.Iseat + 2 * inertiaPoint(state.m, state.r0);
  const I = state.Iseat + 2 * inertiaPoint(state.m, state.r);
  return { I0, I, omega0: state.w0 };
}

function closed(state) {
  const part = pieces(state);
  const hold = state.kind === 'arm';
  const omega = hold ? state.omega : spinAfter(part.I0, part.omega0, part.I);
  const L = angularMomentum(part.I, omega);
  const K = rotationalKE(part.I, omega);
  const K0 = rotationalKE(part.I0, part.omega0);
  return { I: part.I, I0: part.I0, omega, L, K, K0, gained: K - K0 };
}

function stepped(state) {
  const part = pieces(state);
  let I0;
  let I;
  if (state.kind === 'tuck') {
    I0 = state.mRod * state.len0 * state.len0 / 12;
    I = state.mRod * state.len * state.len / 12;
  } else if (state.kind === 'couple') {
    I0 = state.I0;
    I = state.I0 + state.factor * state.I0;
  } else if (state.kind === 'arm') {
    I = state.mArm * state.len * state.len / 3 + state.mTip * state.len * state.len + state.mRock * state.len * state.len;
    I0 = I;
  } else {
    I0 = state.Iseat + 2 * state.m * state.r0 * state.r0;
    I = state.Iseat + 2 * state.m * state.r * state.r;
  }
  const omega0 = state.kind === 'couple' ? state.rpm0 * Math.PI / 30 : state.kind === 'arm' ? state.omega : state.w0;
  const omega = state.kind === 'arm' ? state.omega : (I0 * omega0) / I;
  const L = I * omega;
  const K = 0.5 * I * omega * omega;
  const K0 = 0.5 * I0 * omega0 * omega0;
  return { I, I0, omega, L, K, K0, gained: K - K0 };
}

/** The run is about two turns long. The change happens in the middle of it. */
const time = clock({ end: (s) => { const { omega0 } = pieces(s); const { omega } = closed(s); return 14 / max(1e-6, (abs(omega0) + abs(omega)) / 2); } });
const pace = (s) => { s.run.speed = watchSpeed(time.end(s), 6, 6); };
const change = (f) => smooth(f, 0.3, 0.6);
const part = (s, f) => (f < 0.3 ? 0 : f > 0.6 ? 1 : (f - 0.3) / 0.3);

const AT = [-1.75, 1.3];
const LEAN = 0.38;
const BIG = 1.3;
const BASE = -3.05;
/** Scene units for a metre: the weights a person holds, and the two rods. */
const REACH = 1.3 * BIG;
const rodSize = (s) => (s.kind === 'tuck' ? min(1.8, 3.6 / max(s.len, s.len0)) : min(1.6, 1.9 / s.len));

function build(ctx) {
  const stage = createStage(ctx);
  const skin = paint(0xd9b48f);
  const cloth = paint(0x4f86a8);
  const dark = paint(0x39424b);
  const cyl = (r, l, m) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 40), m);
  const ball = (r, m) => new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), m);
  const pill = (r, l, m) => new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 6, 16), m);
  const put = (o, x, y, z = 0) => { o.position.set(x, y, z); return o; };
  const held = (tilt) => { const g = stage.add(new THREE.Group()); g.position.set(...AT, 0); g.rotation.x = tilt; if (tilt) g.scale.setScalar(BIG); const turn = new THREE.Group(); g.add(turn); return { g, turn }; };

  // A person on a stool that turns, with a weight in each hand.
  const stool = held(LEAN);
  const arms = [-1, 1].map((side) => { const limb = cyl(0.055, 1, cloth); limb.rotation.z = PI / 2; const w = ball(1, paint(0xe0a458)); stool.turn.add(limb, w); return { side, limb, w }; });
  stool.turn.add(put(ball(0.17, skin), 0, 1.0), put(pill(0.2, 0.42, cloth), 0, 0.42), put(ball(0.035, dark), -0.06, 1.03, 0.16), put(ball(0.035, dark), 0.06, 1.03, 0.16), put(cyl(0.42, 0.09, iron()), 0, -0.02));
  for (const x of [-0.12, 0.12]) { const thigh = pill(0.095, 0.34, dark); thigh.rotation.x = PI / 2; stool.turn.add(put(thigh, x, 0.12, 0.24), put(pill(0.08, 0.36, dark), x, -0.16, 0.46)); }
  stool.g.add(put(cyl(0.07, 0.85, steel()), 0, -0.48), put(cyl(0.55, 0.07, iron()), 0, -0.93));

  // A gymnast seen from the side. The hips and knees fold.
  const body = held(0);
  const trunk = new THREE.Group();
  trunk.add(put(ball(0.13, skin), 0.62, 0), Object.assign(put(pill(0.115, 0.3, cloth), 0.27, 0), {}));
  trunk.children[1].rotation.z = PI / 2;
  const hip = new THREE.Group();
  const knee = new THREE.Group();
  const bone = (l, r, m) => { const o = pill(r, l, m); o.rotation.z = PI / 2; return put(o, -l / 2, 0); };
  hip.add(bone(0.5, 0.085, dark), knee);
  knee.position.x = -0.52;
  knee.add(bone(0.5, 0.07, dark));
  trunk.add(hip);
  const rodLine = cyl(0.035, 1, new THREE.MeshBasicMaterial({ color: M.teal, transparent: true, opacity: 0.55 }));
  rodLine.rotation.z = PI / 2;
  body.turn.add(trunk, rodLine);

  // Two flywheels on one shaft.
  const shaft = held(LEAN);
  shaft.g.add(put(cyl(0.05, 2.7, steel()), 0, 0.25));
  const wheel = (color) => { const g = new THREE.Group(); const marks = [0, 1, 2, 3].map((i) => { const m = ball(0.09, paint(0xe8e2da)); m.position.set(0.8 * cos((i * PI) / 2), 0.09, 0.8 * sin((i * PI) / 2)); return m; }); g.add(cyl(1, 0.18, paint(color)), ...marks); shaft.g.add(g); return g; };
  const one = wheel(0x5c7886);
  const two = wheel(0x9a6b4f);

  // A rod that turns about one end, with a mass at the other.
  const arm = held(0);
  const rod = new THREE.Mesh(new THREE.BoxGeometry(1, 0.15, 0.13), paint(0x5c7886));
  const tip = ball(1, paint(0xe0a458));
  arm.turn.add(rod, tip);
  arm.g.add(put(Object.assign(cyl(0.11, 0.3, iron()), {}), 0, 0, 0.02));
  arm.g.children[1].rotation.x = PI / 2;

  const knob = stage.bead(0.1, M.yellow, false);
  return {
    stage, stool, arms, body, trunk, hip, knee, rodLine, shaft, one, two, arm, rod, tip, knob, hold: grip(knob, 0.5),
    win: createWindow(stage, { x: { name: 'time', unit: 's', at: [1.3, 3.8], n: 3 }, y: { name: 'ω', unit: 'rad/s', at: [0.55, 3.1], n: 4, secret: true } }),
    line: createLines(stage, { width: 3.4, opacity: 1, answer: true, most: 90 }), rest: createLines(stage, { width: 1.8, opacity: 0.4, answer: true, most: 90 }), other: createLines(stage, { color: M.gold, width: 3, opacity: 1, answer: true, most: 90 }), dot: stage.bead(0.1, M.white),
    span: createLines(stage, { width: 1.6, opacity: 0.6, most: 6 }),
    bars: createBars(stage, [['L at first', M.teal, CSS.teal], ['L now', M.teal, CSS.teal], ['K at first', M.white, WHITE], ['K now', M.white, WHITE]], { w: 0.95 }),
    tags: {
      size: stage.tag('', { cls: 'part', rank: 8, given: true }), I: stage.tag('', { cls: 'part', rank: 7, answer: true }), mass: stage.tag('', { cls: 'part', color: CSS.gold, rank: 6, given: true }),
      two: stage.tag('second wheel', { cls: 'part', color: CSS.gold, rank: 5 }), L: stage.tag('angular momentum (kg·m²/s)', { cls: 'part', rank: 6, x: -2.45, y: -0.72 }), K: stage.tag('kinetic energy (J)', { cls: 'part', rank: 6, x: 1.75, y: -0.72 }),
      hint: stage.tag('', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'spinner', exam: 'u7', title: 'Spinning stool', scenarios,
  hint: 'No outside torque: L stays fixed. Pull the mass in and the spin rises. So does the kinetic energy.',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, 0.05, 0], w: 4.1, h: 4.05 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'x', key: 'size' }],
      down(s, h) { take(s, h); h.kept = rodSize(s); h.ref = null; },
      // The hand moves the size by as much as it moves, wherever the turning body was caught.
      move(s, h, x) {
        h.ref ??= x - { arms: REACH * s.r, tuck: (h.kept * s.len) / 2, couple: 0.95 * BIG * s.factor ** 0.25, arm: h.kept * s.len }[s.kind];
        const d = max(0, x - h.ref);
        if (s.kind === 'arms') s.r = min(1.2, max(0.1, round((d / REACH) * 20) / 20));
        else if (s.kind === 'tuck') s.len = min(s.len0, max(0.3, round(((2 * d) / h.kept) * 10) / 10));
        else if (s.kind === 'couple') s.factor = min(6, max(0.5, round(2 * (d / (0.95 * BIG)) ** 4) / 2));
        else s.len = min(2 / h.kept, max(0.4, round((d / h.kept) * 20) / 20));
      },
      up(s, h) { h.held = false; pace(s); s.t = 0; s.run.playing = true; },
    },
  },
  choices: [['kind', 'System', KINDS]],
  sliders: [
    ['m', 'Mass of one hand weight (kg)', [0.5, 20, 0.1], CSS.gold], ['r0', 'Radius at first (m)', [0.2, 1.2, 0.05]], ['r', 'Radius after the pull (m)', [0.1, 1.2, 0.05]], ['w0', 'Spin at first (rad/s)', [0.2, 12, 0.1]],
    ['mRod', 'Mass (kg)', [20, 120, 1]], ['len0', 'Length at first (m)', [0.6, 2.4, 0.1]],
    ['rpm0', 'Spin at first (rev/min)', [60, 900, 10]], ['factor', 'Moment of the second wheel, in units of the first', [0.5, 6, 0.5], CSS.gold],
    ['mArm', 'Mass of the arm (kg)', [0.5, 8, 0.1]], ['mTip', 'Mass at the end (kg)', [0, 6, 0.1], CSS.gold], ['mRock', 'Extra mass at the end (kg)', [0, 6, 0.1], CSS.gold],
    ['len', 'Length (m)', [0.3, 2.4, 0.05]], ['omega', 'Spin (rad/s)', [0.1, 12, 0.01]],
  ],
  hidden: (s, key) => key !== 'kind' && !({ arms: ['m', 'r0', 'r', 'w0'], tuck: ['mRod', 'len0', 'len', 'w0'], couple: ['rpm0', 'factor'], arm: ['mArm', 'mTip', 'mRock', 'len', 'omega'] })[s.kind].includes(key),
  set(s, key, x) { s[key] = x; pace(s); s.t = min(s.t, time.end(s)); },
  ...time,
  pace,
  predictions: [
    {
      id: 'spin-in',
      scenario: 'out',
      ask: 'Pull the masses in to half the radius. The seat itself has no moment. What happens to the angular velocity?',
      apply(s) { s.r = s.r0 / 2; },
      watch: [{ id: 'omega', label: 'the angular velocity', get: (c) => c.omega, mode: 'factor' }],
      expect: { omega: 4 },
      why: String.raw`Two point masses have $I = 2mr^2$. Halving $r$ divides $I$ by four. $L = I\omega$ is fixed, so $\omega$ becomes four times as large.`,
    },
    {
      id: 'spin-k',
      scenario: 'out',
      ask: 'Same pull, in to half the radius. What happens to the kinetic energy?',
      apply(s) { s.r = s.r0 / 2; },
      watch: [{ id: 'K', label: 'the kinetic energy', get: (c) => c.K, mode: 'factor' }],
      expect: { K: 4 },
      why: String.raw`$K = L^2/(2I)$. $L$ is fixed and $I$ falls by four, so $K$ rises by four. The person does that work pulling inward.`,
    },
    {
      id: 'spin-rate',
      scenario: 'out',
      ask: 'Double the starting spin, and leave the masses where they are. What happens to the kinetic energy?',
      apply(s) { s.w0 *= 2; },
      watch: [{ id: 'K', label: 'the kinetic energy', get: (c) => c.K, mode: 'factor' }],
      expect: { K: 4 },
      why: String.raw`$K = \frac12 I\omega^2$. The moment did not change, and the energy follows the square of the spin.`,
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
    const { kind } = s;
    const T = time.end(s);
    // Held, the picture shows where the change ends. In practice it shows where it starts.
    const f = h.held ? 1 : ctx.blind ? 0 : min(1, max(0, s.t / T));
    const { I0, I, omega0 } = pieces(s);
    const couple = kind === 'couple';
    const moment = (g) => {
      const u = change(g);
      if (kind === 'arms') return s.Iseat + 2 * inertiaPoint(s.m, s.r0 + (s.r - s.r0) * u);
      if (kind === 'tuck') return inertiaRodCenter(s.mRod, s.len0 + (s.len - s.len0) * u);
      return I;
    };
    // The second wheel is dragged round by a steady friction, so both spins change evenly until they meet.
    const W = (g) => (couple ? omega0 + (c.omega - omega0) * part(s, g) : (I0 * omega0) / (kind === 'arm' ? I0 : moment(g)));
    const W2 = (g) => c.omega * part(s, g);
    const turned = (fn) => { const n = 120; let sum = 0; for (let i = 0; i < n; i += 1) sum += fn((f * (i + 0.5)) / n); return (sum * f * T) / n; };
    const angle = h.held ? 0 : turned(W);
    h.stool.g.visible = kind === 'arms'; h.body.g.visible = kind === 'tuck'; h.shaft.g.visible = couple; h.arm.g.visible = kind === 'arm';
    const u = change(f);
    let grab = null;
    if (kind === 'arms') {
      const r = s.r0 + (s.r - s.r0) * u;
      h.stool.turn.rotation.y = angle;
      const size = min(0.3, 0.1 * cbrt(s.m));
      for (const { side, limb, w } of h.arms) {
        const x = (REACH / BIG) * r;
        const reach = max(0.05, x - 0.18);
        limb.scale.y = reach; limb.position.set(side * (0.18 + reach / 2), 0.62, 0.05);
        w.scale.setScalar(size); w.position.set(side * x, 0.62, 0.05);
      }
      grab = [AT[0] + REACH * r * cos(angle), AT[1] + BIG * 0.62 * cos(LEAN) + REACH * r * sin(angle) * sin(LEAN)];
      stage.say(tags.size, `r = ${fmt(r, 3)} m`);
      stage.say(tags.mass, `${fmt(s.m, 3)} kg in each hand`);
      tags.size.position.set(AT[0], AT[1] + 2.0, 0);
      tags.mass.position.set(AT[0], AT[1] - 1.72, 0);
    } else if (kind === 'tuck') {
      const len = s.len0 + (s.len - s.len0) * u;
      const K = h.held ? h.kept : rodSize(s);
      const fold = min(1.9, 2.35 * (1 - len / max(s.len0, s.len)));
      h.hip.rotation.z = fold * 1.95; h.knee.rotation.z = -fold * 2.2;
      h.body.turn.rotation.z = angle;
      h.trunk.scale.setScalar((K * max(s.len, s.len0)) / 1.86);
      // The figure turns about its own middle: head, trunk, thighs and shins, weighted.
      const [a1, a2] = [PI + h.hip.rotation.z, PI + h.hip.rotation.z + h.knee.rotation.z];
      const mid = [0, 1].map((i) => { const [p, q] = [i ? sin(a1) : cos(a1), i ? sin(a2) : cos(a2)]; return 0.08 * (i ? 0 : 0.62) + 0.5 * (i ? 0 : 0.27) + 0.24 * 0.26 * p + 0.18 * (0.52 * p + 0.26 * q); });
      h.trunk.position.set(-mid[0] * h.trunk.scale.x, -mid[1] * h.trunk.scale.x, 0);
      h.rodLine.scale.y = K * len;
      grab = [AT[0] + ((K * len) / 2) * cos(angle), AT[1] + ((K * len) / 2) * sin(angle)];
      stage.say(tags.size, `length ${fmt(len, 3)} m`);
      stage.say(tags.mass, `${fmt(s.mRod, 3)} kg`);
      tags.size.position.set(AT[0], AT[1] + 2.0, 0);
      tags.mass.position.set(AT[0], AT[1] - 1.85, 0);
    } else if (couple) {
      const R1 = 0.95;
      const R2 = R1 * s.factor ** 0.25;
      h.one.scale.set(R1, 1, R1); h.two.scale.set(R2, 1, R2);
      h.one.position.y = -0.25;
      h.two.position.y = -0.07 + 0.95 * (1 - smooth(f, 0.12, 0.3));
      h.one.rotation.y = angle; h.two.rotation.y = h.held ? 0 : turned(W2);
      grab = [AT[0] + BIG * R2, AT[1] + BIG * h.two.position.y * cos(LEAN)];
      stage.say(tags.size, `second wheel: ${fmt(s.factor, 3)} times the moment`);
      stage.say(tags.mass, '');
      tags.size.position.set(AT[0], AT[1] + 2.1, 0);
    } else {
      const K = h.held ? h.kept : rodSize(s);
      const L = K * s.len;
      h.arm.turn.rotation.z = angle;
      h.rod.scale.x = L; h.rod.position.x = L / 2;
      const m = s.mTip + s.mRock;
      h.tip.visible = m > 0; h.tip.scale.setScalar(0.13 + 0.09 * cbrt(m)); h.tip.position.set(L, 0, 0.05);
      grab = [AT[0] + L * cos(angle), AT[1] + L * sin(angle)];
      stage.say(tags.size, `arm ${fmt(s.len, 3)} m, ${fmt(s.mArm, 3)} kg`);
      stage.say(tags.mass, `${fmt(m, 3)} kg at the end`);
      tags.size.position.set(AT[0], AT[1] + 2.15, 0);
      tags.mass.position.set(AT[0], AT[1] - 1.85, 0);
    }
    stage.show(tags.mass, !couple);
    h.knob.visible = h.hold.visible = !ctx.blind;
    // The knob marks the end of the arm, the rod or the wheel where it can be held.
    h.knob.position.set(...grab, 1.2);

    const w = W(f);
    const most = max(abs(omega0), abs(c.omega), 1e-9);
    win.fit({ x: [0, 1.04 * T], y: [0, 1.18 * most] });
    win.face(ctx);
    const put = (g, fn, z = 0.05) => [win.X(g * T), min(win.at.y[1], win.Y(fn(g))), z];
    const curve = (a, b, fn) => Array.from({ length: 61 }, (_, i) => put(a + ((b - a) * i) / 60, fn));
    const g = h.held ? 1 : f;
    h.line.draw(curve(0, g, W)); h.rest.draw(curve(g, 1, W));
    h.other.draw(...(couple ? [curve(0, g, W2)] : []));
    h.dot.position.set(...put(g, W, 0.09));
    stage.show(tags.two, couple && f > 0.45);
    tags.two.position.set(win.X(0.72 * T), win.Y(c.omega) - 0.28, 0);

    const L = kind === 'arm' ? c.L : I0 * omega0;
    const K0 = rotationalKE(I0, omega0);
    const Know = couple ? rotationalKE(I0, W(f)) + rotationalKE(s.factor * I0, W2(f)) : rotationalKE(moment(f), w);
    const top = max(K0, c.K, 1e-12);
    const tall = 1.55;
    h.bars.draw([
      { x: -3.1, from: 0, to: tall * 0.72, text: fmt(L, 3) }, { x: -1.75, from: 0, to: tall * 0.72, text: fmt(L, 3) },
      { x: 1.1, from: 0, to: (tall * K0) / top, text: fmt(K0, 3) }, { x: 2.45, from: 0, to: (tall * Know) / top, text: fmt(Know, 3) },
    ], { y: BASE, k: 1, x: [-3.75, 3.1], under: BASE - 0.28 });
    stage.say(tags.I, `I = ${fmt(couple ? (f < 0.3 ? I0 : I) : moment(f), 3)} kg·m²`);
    tags.I.position.set(0.35 + 2.2, 3.62, 0);
    stage.say(tags.hint, { arms: 'Drag a weight in or out', tuck: 'Drag the end to tuck or stretch', couple: 'Drag the second wheel wider', arm: 'Drag the end of the arm' }[kind]);
    tags.hint.position.set(AT[0], 3.95, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law(state) {
    if (state.kind === 'couple') return [String.raw`I_1\omega_1 = I_2\omega_2`, String.raw`K = \tfrac12 I\omega^2`];
    if (state.kind === 'arm') return [String.raw`I = \tfrac13 mL^2 + m_{\mathrm{end}} L^2`, String.raw`L = I\omega`];
    return [String.raw`I_1\omega_1 = I_2\omega_2`, String.raw`K_2 / K_1 = I_1 / I_2`];
  },
  readoutCells(state, computed) {
    const rows = [
      ['Angular velocity', `${fmt(computed.omega)} rad/s`],
      ['Angular momentum', `${fmt(computed.L)} kg·m²/s`],
      ['Moment now', `${fmt(computed.I)} kg·m²`],
      ['Kinetic energy', `${fmt(computed.K)} J`],
    ];
    if (state.kind !== 'arm') rows.push(['Energy gained', `${fmt(computed.gained)} J`]);
    return rows;
  },
  coach(state, computed) {
    const story = state.kind === 'couple'
      ? String.raw`The friction that brings the two wheels to one spin takes $${fmt((-100 * computed.gained) / computed.K0, 3)}$% of the kinetic energy. The angular momentum is all still there.`
      : state.kind === 'tuck'
        ? 'The tuck shortens the body, so its moment falls and the spin rises. The moment is that of a rod about its center, mL²/12, not about the bar.'
        : state.kind === 'arm'
          ? String.raw`The rod gives $\tfrac13 mL^2$ and the mass at its end gives $mL^2$. Together the moment is $${fmt(computed.I)}$ kg·m², so $L = ${fmt(computed.L)}$ kg·m²/s.`
          : 'Pulling the masses in does work. That work is the rise in kinetic energy. Angular momentum did not supply it.';
    return {
      title: state.kind === 'couple' ? 'Same L, less energy' : state.kind === 'arm' ? 'L is the moment times the spin' : computed.gained < 0 ? 'Spin down, and the energy falls' : 'Spin up, and the energy rises',
      body: [
        String.raw`$\omega = ${fmt(computed.omega)}$ rad/s and $K = ${fmt(computed.K)}$ J.`,
        story,
      ],
    };
  },
});

/**
 * Shows that a rocket’s change of velocity grows with the logarithm of the mass ratio, not with the
 * mass burned, and that gravity subtracts g times the burn time.
 *
 * Δv = ve ln(m0/mf) − g tb, with tb = (m0 − mf)/ṁ. The check integrates m dv/dt = ṁ ve − mg
 * with the midpoint rule. One scenario is the book’s spacecraft thruster (§9.7). It cannot lift
 * its own weight. A second scenario is an illustrative lifter, not a book number.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { rocketDeltaV } from '@flux/subjects/mechanics/momentum.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { clock } from '@flux/shells/scene/clock.js';
import { WHITE, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip, iron, steel } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createFace, paint, v3 } from '../scene/bodies.js';
import { defineScene, watchSpeed } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, log, max, min, round, sin } = Math;
const GRAV = [['0', 'Off: far from any planet'], ['1', 'On: fired straight up']];
const PINK = '#e58ac0';

const scenarios = [
  { id: 'coast', short: 'In space', name: 'Far from any planet: ve 250 m/s, 200 kg/s, 20 000 kg down to 14 000 kg', m0: 20000, mf: 14000, ve: 250, mdot: 200, gOn: 0, v0: 0 },
  { id: 'gravity', short: 'On a pad', name: 'The same thruster, fired upward against gravity', m0: 20000, mf: 14000, ve: 250, mdot: 200, gOn: 1, v0: 0 },
  { id: 'lifter', short: 'A lifter', name: 'A lifter: ve 2800 m/s', m0: 20000, mf: 8000, ve: 2800, mdot: 200, gOn: 1, v0: 0 },
];

function ready(state) {
  const m0 = Math.max(state.m0, 1);
  const mf = Math.min(Math.max(state.mf, 1), m0 * 0.98);
  const mdot = Math.max(state.mdot, 0.1);
  const g = state.gOn ? G : 0;
  return { m0, mf, ve: state.ve, mdot, g, v0: state.v0 || 0 };
}

function closed(state) {
  const s = ready(state);
  const r = rocketDeltaV(s);
  const thrust = s.mdot * s.ve;
  return {
    dv: r.dv,
    tb: r.tb,
    speed: r.speed,
    burned: r.burned,
    ratio: r.ratio,
    thrust,
    a0: thrust / s.m0 - s.g,
    weight: s.m0 * G,
    per: r.dv / r.burned,
  };
}

/** Midpoint steps of dv/dt = ve ṁ / m − g, with m falling at a steady rate. */
function stepped(state) {
  const s = ready(state);
  const burned = s.m0 - s.mf;
  const tb = burned / s.mdot;
  const n = 8000;
  const dt = tb / n;
  let m = s.m0;
  let speed = s.v0;
  for (let i = 0; i < n; i += 1) {
    const mid = m - 0.5 * s.mdot * dt;
    speed += (s.mdot * s.ve / mid - s.g) * dt;
    m -= s.mdot * dt;
  }
  const thrust = s.mdot * s.ve;
  return {
    dv: speed - s.v0,
    tb,
    speed,
    burned,
    ratio: s.m0 / s.mf,
    thrust,
    a0: thrust / s.m0 - s.g,
    weight: s.m0 * G,
    per: (speed - s.v0) / burned,
  };
}

/** Mass, speed, acceleration and distance at time t of the burn. */
function flight(state) {
  const s = ready(state);
  const T = (s.m0 - s.mf) / s.mdot;
  const mass = (t) => s.m0 - s.mdot * t;
  return {
    ...s, T, mass,
    speed: (t, g = s.g) => s.v0 + s.ve * log(s.m0 / mass(t)) - g * t,
    a: (t) => (s.mdot * s.ve) / mass(t) - s.g,
    x: (t) => s.v0 * t + s.ve * (t - (mass(t) / s.mdot) * log(s.m0 / mass(t))) - 0.5 * s.g * t * t,
  };
}
const base = clock({ end: (s) => flight(s).T });
const time = { ...base, pace(s) { s.run.speed = watchSpeed(base.end(s), 5, 7); } };

/** The rocket in the picture: its middle line, its floor, how wide it is and how tall its tank reads. */
const AT = -2.45;
const BOTTOM = -1.7;
const WIDE = 0.46;
const TALL = 3.5;
const N = 120;

function build(ctx) {
  const stage = createStage(ctx);
  const body = stage.add(new THREE.Group());
  const nose = new THREE.Mesh(new THREE.ConeGeometry(WIDE, 0.85, 40), steel());
  nose.position.y = BOTTOM + TALL + 0.44;
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.36, 0.42, 36, 1, true), iron());
  bell.material.side = THREE.DoubleSide;
  bell.position.y = BOTTOM - 0.22;
  const fin = (x) => { const o = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.6, 0.05), paint(0x8d5148)); o.position.set(x, BOTTOM + 0.28, 0); return o; };
  body.add(nose, bell, fin(-WIDE - 0.13), fin(WIDE + 0.13));
  body.position.x = AT;
  const flame = [0xf3b34c, 0xffe9a8].map((color, i) => { const o = stage.add(new THREE.Mesh(new THREE.ConeGeometry(0.27 - 0.1 * i, 1, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75 }))); o.rotation.x = PI; return o; });
  const knob = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), new THREE.MeshBasicMaterial({ color: M.white })));
  const star = new THREE.SphereGeometry(0.028, 10, 8);
  const win = (y, name, unit, at) => createWindow(stage, { x: { name: 'time', unit: 's', at: [0.15, 3.85], n: 4 }, y: { name, unit, at, n: 4 } });
  return {
    stage, flame, knob, hold: grip(knob, 0.45),
    stars: Array.from({ length: 34 }, (_, i) => { const o = stage.add(new THREE.Mesh(star, new THREE.MeshBasicMaterial({ color: 0x9aa4ad }))); const r = (k) => (sin((i + 1) * k) * 43758.5453) % 1; o.userData = { x: -3.95 + 2.95 * abs(r(12.9898)), y: 7.6 * abs(r(78.233)) }; return o; }),
    dry: createFace(stage, { color: 0xb9b2a9, opacity: 0.85, answer: false }), fuel: createFace(stage, { color: 0xd08a3c, opacity: 0.85, answer: false }), hull: createLines(stage, { width: 2.4, opacity: 0.8, most: 6 }),
    speed: win(0, 'speed', 'm/s', [0.65, 3.35]), acc: win(0, 'acceleration', 'm/s²', [-3.15, -1.08]),
    v: createLines(stage, { width: 3.4, opacity: 1, answer: true, most: N + 2 }), vAhead: createLines(stage, { width: 1.8, opacity: 0.45, answer: true, most: N + 2 }), free: createLines(stage, { color: M.blue, width: 1.8, opacity: 0.75, answer: true, most: 50 }),
    a: createLines(stage, { color: 0xe58ac0, width: 3.4, opacity: 1, answer: true, most: N + 2 }), aAhead: createLines(stage, { color: 0xe58ac0, width: 1.8, opacity: 0.45, answer: true, most: N + 2 }), zero: createLines(stage, { width: 1.4, opacity: 0.5, most: 2 }),
    dots: [stage.bead(0.11, M.white), stage.bead(0.11, 0xe58ac0)],
    F: stage.force(M.gold, CSS.gold, 8), W: stage.force(M.blue, CSS.blue, 7),
    tags: {
      dry: stage.tag('', { cls: 'part', rank: 8, given: true }), fuel: stage.tag('', { cls: 'part', color: CSS.gold, rank: 7, answer: true }),
      now: stage.tag('', { cls: 'live', rank: 9, answer: true }), free: stage.tag('without gravity', { cls: 'part', color: CSS.blue, rank: 5, answer: true }), end: stage.tag('', { rank: 8, answer: true }),
      hint: stage.tag('Drag the line to carry more or less fuel', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'rocket', exam: 'u5', title: 'Rocket', scenarios,
  hint: 'The rocket gains speed by throwing mass out behind it. The gain follows the mass ratio, through a logarithm.',
  scene: {
    views: { side: { label: 'Side', flat: true, dir: [0, 0, 1], at: [0, -0.05, 0], w: 4.15, h: 4.2 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'y', key: 'mf' }],
      down(s, h) { take(s, h); s.t = 0; },
      move(s, h, y) { s.mf = max(200, min(0.98 * s.m0, round((s.m0 * (BOTTOM + TALL - y)) / TALL / 100) * 100)); },
      up(s, h) { h.held = false; s.t = 0; time.pace(s); s.run.playing = true; },
    },
  },
  choices: [['gOn', 'Gravity', GRAV]],
  sliders: [
    ['m0', 'Starting mass (kg)', [500, 30000, 100], CSS.gold],
    ['mf', 'Mass at burnout (kg)', [200, 29000, 100]],
    ['ve', 'Exhaust speed (m/s)', [50, 4000, 10]],
    ['mdot', 'Burn rate (kg/s)', [1, 400, 1]],
  ],
  get: (s, key) => (key === 'gOn' ? String(s.gOn ? 1 : 0) : s[key]),
  set(s, key, x) { const share = s.t / time.end(s); s[key] = Number(x); s.t = share * time.end(s); time.pace(s); },
  ...time,
  predictions: [
    {
      id: 'rocket-ve',
      scenario: 'coast',
      ask: 'Double the exhaust speed, still coasting. What happens to the change of velocity?',
      apply(s) { s.ve *= 2; },
      watch: [{ id: 'dv', label: 'the change of velocity', get: (c) => c.dv, mode: 'factor' }],
      expect: { dv: 2 },
      why: String.raw`With no gravity, $\Delta v = v_e \ln(m_0/m_f)$. The mass ratio did not change, so twice the exhaust speed means twice $\Delta v$.`,
    },
    {
      id: 'rocket-fuel',
      scenario: 'coast',
      ask: 'Double the propellant and keep the payload. What happens to Δv, and to Δv per kilogram burned?',
      apply(s) { s.m0 = s.mf + 2 * (s.m0 - s.mf); },
      watch: [
        { id: 'dv', label: 'the change of velocity', get: (c) => c.dv },
        { id: 'per', label: 'Δv per kilogram burned', get: (c) => c.per },
      ],
      mode: 'dir',
      expect: { dv: 'bigger', per: 'smaller' },
      why: String.raw`$\Delta v$ grows as $\ln(m_0/m_f)$, so more propellant does add speed, but less than in proportion. Each extra kilogram is thrown from a rocket that is already heavier, and it buys less $\Delta v$ than the kilogram before it.`,
    },
    {
      id: 'rocket-gravity',
      scenario: 'coast',
      ask: 'Fire the same thruster straight up, with gravity on. What happens to the change of velocity?',
      apply(s) { s.gOn = 1; },
      watch: [{ id: 'dv', label: 'the change of velocity', get: (c) => c.dv, mode: 'dir', signed: true }],
      expect: { dv: 'smaller' },
      why: String.raw`Gravity subtracts $g t_b$ from the coasting result. This thruster’s thrust is less than the rocket’s weight, so the velocity change points downward.`,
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
    const { stage, tags, speed, acc } = h;
    const f = flight(s);
    const t = ctx.blind ? 0 : min(f.T, max(0, s.t));
    const burning = !ctx.blind && t < f.T * (1 - 1e-9);
    const m = f.mass(t);
    const v = f.speed(t);

    // The hull holds the starting mass. The fuel drains from its top, and what is left at the end sits above it.
    const Y = (kg) => BOTTOM + (TALL * kg) / f.m0;
    const [l, r] = [AT - WIDE, AT + WIDE];
    const box = (a, b) => [[l, a, 0.3], [r, a, 0.3], [r, b, 0.3], [l, b, 0.3]];
    h.fuel.draw(box(BOTTOM, Y(m - f.mf)));
    h.dry.draw(box(Y(f.m0 - f.mf), BOTTOM + TALL));
    h.hull.draw([[l, BOTTOM, 0.35], [r, BOTTOM, 0.35], [r, BOTTOM + TALL, 0.35], [l, BOTTOM + TALL, 0.35], [l, BOTTOM, 0.35]], [[l, Y(f.m0 - f.mf), 0.35], [r + 0.2, Y(f.m0 - f.mf), 0.35]]);
    h.knob.position.set(r + 0.28, Y(f.m0 - f.mf), 0.4);
    h.knob.visible = h.hold.visible = !ctx.blind;
    stage.say(tags.dry, `${fmt(f.mf, 3)} kg left at the end`);
    tags.dry.center.set(0, 0.5);
    tags.dry.position.set(-3.95, 2.95, 0);
    stage.say(tags.fuel, `fuel ${fmt(m - f.mf, 3)} kg`);
    tags.fuel.center.set(0, 0.5);
    tags.fuel.position.set(-3.95, BOTTOM - 1.6, 0);
    const push = min(1.25, 0.65 + 0.12 * log(max(1, f.ve / 250)) * 2);
    h.flame.forEach((o, i) => { o.visible = burning; const L = push * (1 - 0.4 * i) * (1 + 0.08 * sin(s.t * 1.7 + i) * (s.run.playing ? 1 : 0)); o.scale.set(1, L, 1); o.position.set(AT, BOTTOM - 0.42 - L / 2, 0.1 + 0.05 * i); });
    const far = max(abs(f.x(f.T)), 1e-9);
    const slide = (26 * f.x(t)) / far;
    for (const o of h.stars) { const y = (((o.userData.y - slide) % 7.6) + 7.6) % 7.6; o.position.set(o.userData.x, y - 3.85, -0.6); }
    const thrust = f.mdot * f.ve;
    const K = 1.7 / max(thrust, f.g ? f.m0 * f.g : 0);
    h.F.set(v3(r + 0.6, BOTTOM + 0.9, 0.4), v3(0, 1, 0), burning ? thrust * K : 0, `thrust ${fmt(thrust / 1000, 3)} kN`, v3());
    h.F.label.center.set(0, 0.5);
    h.F.label.position.set(r + 0.42, BOTTOM + 1.15 + thrust * K, 0);
    h.W.set(v3(r + 0.6, BOTTOM + 0.75, 0.4), v3(0, -1, 0), f.g ? m * f.g * K : 0, `weight ${fmt((m * f.g) / 1000, 3)} kN`, v3());
    h.W.label.center.set(0, 0.5);
    h.W.label.position.set(r + 0.42, BOTTOM + 0.5 - m * f.g * K, 0);

    const at = (i) => (f.T * i) / N;
    const vs = Array.from({ length: N + 1 }, (_, i) => f.speed(at(i)));
    const as = [f.a(0), f.a(f.T)];
    const free = f.g ? f.speed(f.T, 0) : -Infinity;
    if (!h.held) {
      const span = (list) => { const [lo, hi] = [min(0, ...list), max(0, ...list)]; const p = 0.12 * max(hi - lo, 1e-9); return [lo < 0 ? lo - p : 0, hi > 0 ? hi + p : p]; };
      speed.fit({ x: [0, 1.06 * f.T], y: span(f.g ? [...vs, free] : vs) });
      acc.fit({ x: [0, 1.06 * f.T], y: span(as) });
    }
    speed.face(ctx); acc.face(ctx);
    const line = (w, g, a, b) => Array.from({ length: N + 1 }, (_, i) => { const q = a + ((b - a) * i) / N; return [min(w.at.x[1], w.X(q)), min(w.at.y[1], max(w.at.y[0], w.Y(g(q)))), 0.04]; });
    h.v.draw(line(speed, f.speed, 0, t)); h.vAhead.draw(line(speed, f.speed, t, f.T));
    h.a.draw(line(acc, f.a, 0, t)); h.aAhead.draw(line(acc, f.a, t, f.T));
    h.free.draw(...(f.g ? Array.from({ length: 40 }, (_, i) => line(speed, (q) => f.speed(q, 0), (f.T * i) / 40, (f.T * (i + 0.55)) / 40).filter((_q, k) => k % N === 0)) : []));
    tags.free.center.set(1, 0.5);
    tags.free.position.set(speed.X(0.86 * f.T) - 0.12, speed.Y(f.speed(0.86 * f.T, 0)) + 0.16, 0);
    stage.show(tags.free, !!f.g);
    h.zero.draw(...[speed, acc].map((w) => [[w.at.x[0], w.Y(0), 0.02], [w.at.x[1], w.Y(0), 0.02]]));
    h.dots[0].position.set(speed.X(t), speed.Y(v), 0.08);
    h.dots[1].position.set(acc.X(t), acc.Y(f.a(t)), 0.08);
    stage.say(tags.now, `${fmt(v, 3)} m/s`);
    tags.now.position.set(max(1.0, speed.X(t) - 0.55), min(3.5, speed.Y(v) + (v < 0 ? -0.24 : 0.26)), 0);
    stage.say(tags.end, f.g && f.a(0) < 0 ? 'The thrust is less than the weight, so it falls' : `burned ${fmt((100 * (f.m0 - m)) / f.m0, 3)}% of the mass`);
    tags.end.position.set(2.0, 3.98, 0);
    tags.hint.position.set(-2.3, 3.6, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law: () => [
    String.raw`\Delta v = v_e \ln\dfrac{m_0}{m_f} - g\,t_b`,
    String.raw`t_b = (m_0 - m_f)/\dot m`,
  ],
  readoutCells(_state, computed) {
    return [
      ['Change of velocity', `${fmt(computed.dv)} m/s`],
      ['Speed at burnout', `${fmt(computed.speed)} m/s`],
      ['Burn time', `${fmt(computed.tb)} s`],
      ['Thrust', `${fmt(computed.thrust)} N`],
      ['Weight at the start', `${fmt(computed.weight)} N`],
      ['Acceleration at ignition', `${fmt(computed.a0)} m/s²`],
      ['Mass ratio', fmt(computed.ratio, 3)],
      ['Propellant burned', `${fmt(computed.burned)} kg`],
    ];
  },
  coach(state, computed) {
    const lifts = computed.thrust > computed.weight;
    return {
      title: !state.gOn ? 'Every push adds speed' : lifts ? 'Thrust beats the weight' : 'Thrust loses to the weight',
      body: [
        String.raw`The mass ratio is $${fmt(computed.ratio, 3)}$, so the burn adds $${fmt(state.ve * Math.log(computed.ratio))}$ m/s with no gravity.${state.gOn ? ` Gravity over the burn subtracts $${fmt(G * computed.tb)}$ m/s.` : ''}`,
        !state.gOn
          ? String.raw`Far from any planet the thrust, $${fmt(computed.thrust)}$ N, is the whole force. On Earth the rocket would weigh $${fmt(state.m0 * G)}$ N${state.m0 * G > computed.thrust ? ', and this thrust could not lift it' : ''}.`
          : lifts
          ? 'The thrust arrow is longer than the weight. Drag and a nozzle that spreads the exhaust speed are left out.'
          : String.raw`This thruster pushes with $${fmt(computed.thrust)}$ N. The rocket weighs $${fmt(computed.weight)}$ N at the start, so it cannot lift itself. It is made for space, where the thrust is the whole force.`,
        'Doubling the propellant does not double Δv. The gain is a logarithm of the mass ratio.',
      ],
    };
  },
});

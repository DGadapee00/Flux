/**
 * Shows that α = τ/I, and that putting the same mass farther from the axis lowers α.
 *
 * τ = r F sin φ and the tabulated I are the closed form. The check integrates ω and θ
 * at constant α, and checks the work τθ against the change in ½Iω².
 */
import {
  angularAcceleration, constAlpha, inertiaDisk, inertiaHoop, inertiaPoint, inertiaRodEnd, rotationalKE, torqueMag,
} from '@flux/subjects/mechanics/rotation.js';
import { arc, createLines } from '@flux/shells/scene/bodies.js';
import { WHITE, createAim, createArea, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, iron, steel } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { paint, v3 } from '../scene/bodies.js';
import { createBars } from '../scene/charts.js';
import { defineScene, markClock, watchSpeed } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, atan2, ceil, cos, hypot, max, min, round, sign, sin } = Math;
const PINK = '#e58ac0';
const SHAPES = [['disk', 'Disk'], ['ring', 'Ring'], ['rod', 'Rod about one end']];

const base = { shape: 'disk', m: 2, R: 0.4, L: 1.2, F: 8, phi: 90, w0: 0, t: 1, rider: 0, riderAt: 0.3 };
const W0 = 10000 * 2 * Math.PI / 60;
const A_STOP = -W0 / 30;

const scenarios = [
  { ...base, id: 'disk', short: 'Disk', name: 'A disk, force at the rim' },
  { ...base, id: 'ring', short: 'Ring', name: 'A ring of the same mass and radius', shape: 'ring' },
  { ...base, id: 'rod', short: 'Rod', name: 'A rod, pivoted at one end', shape: 'rod', m: 3, L: 2, F: 6 },
  { ...base, id: 'reel', short: 'Reel', name: 'Fishing reel: α = 110 rad/s² for 2.00 s, radius 4.50 cm', m: 2, R: 0.045, F: 4.95, t: 2 },
  { ...base, id: 'centrifuge', short: 'Centrifuge', name: 'Centrifuge: 10 000 rpm, radius 20 cm, slowing for 29 s', m: 2, R: 0.2, F: A_STOP * 0.2, w0: W0, t: 29 },
  { ...base, id: 'merry', short: 'Merry-go-round', name: 'Merry-go-round: 50 kg, radius 1.50 m, push 250 N', m: 50, R: 1.5, F: 250 },
  { ...base, id: 'child', short: 'With a child', name: 'The same merry-go-round with an 18 kg child at 1.25 m', m: 50, R: 1.5, F: 250, rider: 18, riderAt: 1.25 },
];

function geometry(state) {
  const rod = state.shape === 'rod';
  const radius = rod ? state.L : state.R;
  const body = rod
    ? inertiaRodEnd(state.m, state.L)
    : state.shape === 'ring'
      ? inertiaHoop(state.m, state.R)
      : inertiaDisk(state.m, state.R);
  const Ibare = body;
  const I = body + inertiaPoint(state.rider || 0, state.riderAt || 0);
  const tau = torqueMag(radius, state.F, state.phi);
  const alpha = angularAcceleration(tau, I);
  const alphaBare = angularAcceleration(tau, Ibare);
  return { rod, radius, I, Ibare, tau, alpha, alphaBare };
}

function closed(state) {
  const g = geometry(state);
  const spun = constAlpha({ theta0: 0, omega0: state.w0, alpha: g.alpha, t: state.t });
  const at = g.radius * g.alpha;
  const ac = g.radius * spun.omega * spun.omega;
  const K = rotationalKE(g.I, spun.omega);
  const tStop = g.alpha !== 0 && state.w0 * g.alpha < 0 ? -state.w0 / g.alpha : 0;
  return {
    I: g.I,
    tau: g.tau,
    alpha: g.alpha,
    alphaBare: g.alphaBare,
    theta: spun.theta,
    omega: spun.omega,
    at,
    ac,
    a: Math.hypot(at, ac),
    W: g.tau * spun.theta,
    K,
    revs: spun.theta / (2 * Math.PI),
    tStop,
  };
}

/** Midpoint step of constant α. The work is τ times the midpoint ω. */
function stepped(state) {
  const g = geometry(state);
  const n = 8000;
  const dt = state.t > 0 ? state.t / n : 0;
  let theta = 0;
  let omega = state.w0;
  let W = 0;
  for (let i = 0; i < n; i += 1) {
    const mid = omega + 0.5 * g.alpha * dt;
    theta += mid * dt;
    omega += g.alpha * dt;
    W += g.tau * mid * dt;
  }
  const at = g.radius * g.alpha;
  const ac = g.radius * omega * omega;
  const tStop = g.alpha !== 0 && state.w0 * g.alpha < 0 ? -state.w0 / g.alpha : 0;
  return {
    I: g.I, tau: g.tau, alpha: g.alpha, alphaBare: g.alphaBare, theta, omega, at, ac,
    a: Math.hypot(at, ac), W, K: rotationalKE(g.I, omega), revs: theta / (2 * Math.PI), tStop,
  };
}

/** The run stops first at the time the setup names, then carries on for half as long again, or until it stops turning. */
const mark = markClock({
  key: 't',
  end: (s) => {
    const { alpha } = geometry(s);
    const named = s.run.mark || s.t || 1;
    return max(named, min(1.5 * named, s.w0 * alpha < 0 ? -s.w0 / alpha : Infinity));
  },
});
const pace = (s) => { s.run.speed = watchSpeed(mark.end(s), 4, 7); };
const time = { ...mark, pace(s) { mark.pace(s); pace(s); } };

const HUB = [-2.38, 1.75];
const RIM = 1.35;
const LOW = -3.15;

function build(ctx) {
  const stage = createStage(ctx);
  const wheel = (parts) => { const g = stage.add(new THREE.Group()); g.position.set(...HUB, 0); g.add(...parts); return g; };
  const across = (m) => { m.rotation.x = PI / 2; return m; };
  const plate = across(new THREE.Mesh(new THREE.CylinderGeometry(RIM, RIM, 0.14, 72), paint(0x5c7886)));
  const holes = [0, 1, 2, 3, 4].map((i) => { const o = across(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.16, 28), paint(0x1b2024))); o.position.set(1.08 * cos((i * 2 * PI) / 5), 1.08 * sin((i * 2 * PI) / 5), 0); return o; });
  const spokes = [0, 1, 2].map((i) => { const o = new THREE.Mesh(new THREE.BoxGeometry(2 * RIM - 0.1, 0.035, 0.035), steel()); o.rotation.z = (i * PI) / 3; return o; });
  const bar = new THREE.Mesh(new THREE.BoxGeometry(RIM + 0.1, 0.16, 0.14), paint(0x5c7886));
  bar.position.x = RIM / 2;
  const win = (name, unit, at, color) => createWindow(stage, { x: { name: 'time', unit: 's', at: [0.65, 3.85], n: 4 }, y: { name, unit, at, n: 4, color, secret: true } });
  return {
    stage,
    disk: wheel([plate, ...holes]), ring: wheel([new THREE.Mesh(new THREE.TorusGeometry(RIM - 0.07, 0.08, 18, 90), paint(0x5c7886)), ...spokes]), rod: wheel([bar]),
    hub: stage.add(across(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.34, 28), iron()))), rider: stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 28, 20), paint(0xb8573f))), spot: stage.bead(0.075, M.white, false),
    push: createAim(stage, { color: M.gold, css: CSS.gold, rank: 9 }), v: stage.force(M.white, WHITE, 7), ac: stage.force(0xe58ac0, PINK, 6), at: stage.force(0xe58ac0, PINK, 6),
    arm: createLines(stage, { color: M.teal, width: 2.6, opacity: 0.95, answer: true, most: 2 }), dash: createLines(stage, { width: 1.4, opacity: 0.5, answer: true, most: 40 }), reach: createLines(stage, { width: 1.8, opacity: 0.6, most: 30 }),
    omega: win('ω', 'rad/s', [1.05, 3.3], WHITE), theta: win('θ', 'rad', [LOW, -0.85], CSS.green),
    lineW: createLines(stage, { width: 3.4, opacity: 1, answer: true, most: 4 }), restW: createLines(stage, { width: 1.8, opacity: 0.4, answer: true, most: 4 }), area: createArea(stage, { n: 60, color: M.green, opacity: 0.3 }),
    lineT: createLines(stage, { color: M.green, width: 3.4, opacity: 1, answer: true, most: 90 }), restT: createLines(stage, { color: M.green, width: 1.8, opacity: 0.4, answer: true, most: 90 }), zero: createLines(stage, { width: 1.3, opacity: 0.5, most: 4 }),
    dots: [stage.bead(0.1, M.white), stage.bead(0.1, M.green)],
    bars: createBars(stage, [['K at the start', M.white, WHITE], ['work τθ', M.gold, CSS.gold], ['K now', M.white, WHITE]], { w: 0.6 }),
    tags: {
      r: stage.tag('', { cls: 'part', rank: 6, given: true }), phi: stage.tag('', { rank: 7, given: true }), arm: stage.tag('', { cls: 'part', color: CSS.teal, rank: 7, answer: true }),
      slow: stage.tag('', { cls: 'part', rank: 4 }), area: stage.tag('', { cls: 'part', color: CSS.green, rank: 7, answer: true }), energy: stage.tag('energy (J)', { cls: 'part', rank: 6, x: -2.25, y: -0.62 }),
      rider: stage.tag('', { cls: 'part', rank: 6, given: true }), hint: stage.tag('Drag the push: harder, or at an angle', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'rotor', exam: 'u6', title: 'Rotor', scenarios,
  hint: 'A push off the axis twists the body. The same mass farther out turns more slowly.',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, 0, 0], w: 4.1, h: 4.15 } },
    hand: {
      parts: (h) => [{ grip: h.push.grip, axis: 'xy', key: 'F' }],
      down(s, h) { take(s, h); s.run.mark = s.run.mark || mark.end(s); s.t = 0; },
      // A rod is held where it had turned to, so the push is read against the rod as it lies.
      move(s, h, at) {
        const { lean } = h;
        const [dx, dy] = [at.x - HUB[0] - RIM * cos(lean), at.y - HUB[1] - RIM * sin(lean)];
        const [x, y] = [dx * cos(lean) + dy * sin(lean), dy * cos(lean) - dx * sin(lean)];
        const back = y < 0 ? -1 : 1;
        const F = hypot(x, y) / h.K;
        s.F = back * Number(F.toPrecision(2));
        s.phi = min(165, max(15, round((atan2(abs(y), x) * 180) / PI)));
      },
      up(s, h) { h.held = false; s.t = 0; pace(s); s.run.goal = s.run.mark; s.run.playing = true; },
    },
  },
  choices: [['shape', 'Body', SHAPES]],
  sliders: [
    ['F', 'Push (N)', [-80, 400, 0.5], CSS.gold],
    ['phi', 'Angle φ between the push and the radius (°)', [15, 165, 1], CSS.gold],
    ['m', 'Mass (kg)', [0.2, 80, 0.1]],
    ['R', 'Radius (m)', [0.04, 6, 0.01]], ['L', 'Length of the rod (m)', [0.2, 4, 0.05]],
    ['rider', 'Mass of a rider (kg)', [0, 60, 1], CSS.red], ['riderAt', 'Where the rider sits (m from the axis)', (s) => [0, s.R, 0.01], CSS.red],
    ['w0', 'Starting ω (rad/s)', [-20, 1200, 0.1]],
    ['t', 'Time (s)', [0, 40, 0.05]],
  ],
  hidden: (s, key) => (s.shape === 'rod' ? ['R', 'rider', 'riderAt'] : ['L']).includes(key) || (key === 'riderAt' && !s.rider),
  set(s, key, x) {
    s[key] = x;
    if (key === 't') s.run.mark = x;
    if (key === 'shape' && x === 'rod') s.rider = 0;
    if (key === 'R') s.riderAt = min(s.riderAt, x);
    pace(s);
  },
  ...time,
  predictions: [
    {
      id: 'rotor-out',
      scenario: 'disk',
      ask: 'Replace the disk with a ring of the same mass and radius. What happens to the angular acceleration?',
      apply(s) { s.shape = 'ring'; },
      watch: [{ id: 'alpha', label: 'the angular acceleration', get: (c) => c.alpha }],
      mode: 'dir',
      expect: { alpha: 'smaller' },
      why: String.raw`A ring has $I = mR^2$. A disk has half of that, because its mass is not all at the rim. The torque did not change, so $\alpha = \tau/I$ falls.`,
    },
    {
      id: 'rotor-force',
      scenario: 'disk',
      ask: 'Double the force, at the same angle. What happens to the torque and to the angular acceleration?',
      apply(s) { s.F *= 2; },
      watch: [
        { id: 'tau', label: 'the torque', get: (c) => c.tau, mode: 'factor' },
        { id: 'alpha', label: 'the angular acceleration', get: (c) => c.alpha, mode: 'factor' },
      ],
      expect: { tau: 2, alpha: 2 },
      why: String.raw`$\tau = rF\sin\phi$, so the torque doubles with the force. $I$ does not change, and $\alpha$ doubles with the torque.`,
    },
    {
      id: 'rotor-radius',
      scenario: 'disk',
      ask: 'Double the radius. Keep the same force. What happens to the angular acceleration?',
      apply(s) { s.R *= 2; },
      watch: [{ id: 'alpha', label: 'the angular acceleration', get: (c) => c.alpha, mode: 'factor' }],
      expect: { alpha: 0.5 },
      why: String.raw`The torque is $RF$, so it doubles. The disk's moment is $\frac12 mR^2$, so it becomes four times as large. $\alpha = \tau/I$ is cut in half.`,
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
    const { stage, tags, omega, theta } = h;
    const end = mark.end(s);
    const t = ctx.blind ? 0 : max(0, s.t);
    const g = geometry(s);
    const W = (q) => s.w0 + g.alpha * q;
    const turn = (q) => s.w0 * q + 0.5 * g.alpha * q * q;
    const back = s.w0 * g.alpha < 0 ? min(end, -s.w0 / g.alpha) : end;
    const most = max(abs(turn(end)), abs(turn(back)), 1e-9);
    // A body that turns thousands of times is drawn slower, so that the eye can follow it.
    const slow = max(1, ceil(most / (2 * PI) / 6));
    const { rod } = g;
    const a = rod && h.held ? h.lean : turn(t) / slow;
    h.lean = rod ? a : 0;
    for (const k of ['disk', 'ring', 'rod']) { h[k].visible = s.shape === k; h[k].rotation.z = a; }
    h.hub.position.set(...HUB, 0.05);
    const on = (q, r = RIM) => [HUB[0] + r * cos(q), HUB[1] + r * sin(q)];
    // A wheel is pushed at a fixed place on its rim. A rod is pushed at its tip, so the push goes round with it.
    const { lean } = h;
    const P = on(lean);
    // A backward push has the same angle with the radius, on the other side of it.
    const phi = ((s.F < 0 ? -1 : 1) * s.phi * PI) / 180;
    if (!h.held) h.K = 1.25 / max(1e-9, abs(s.F));
    const F = [abs(s.F) * h.K * cos(lean + phi), abs(s.F) * h.K * sin(lean + phi)];
    h.push.set(v3(...P, 0.4), v3(...F, 0), `${fmt(abs(s.F), 3)} N`, [0.3, F[1] < 0 ? -0.24 : 0.24, 0]);
    h.push.hold(!ctx.blind);
    const tilted = abs(s.phi - 90) > 0.5;
    const r = RIM * cos(phi);
    const foot = [P[0] - r * cos(lean + phi), P[1] - r * sin(lean + phi)];
    h.arm.draw(...(tilted ? [[[...HUB, 0.3], [...foot, 0.3]]] : []));
    const past = [foot[0] - 0.35 * cos(lean + phi) * sign(cos(phi)), foot[1] - 0.35 * sin(lean + phi) * sign(cos(phi))];
    h.dash.draw(...(tilted ? Array.from({ length: 16 }, (_, i) => [[P[0] + ((past[0] - P[0]) * i) / 16, P[1] + ((past[1] - P[1]) * i) / 16, 0.25], [P[0] + ((past[0] - P[0]) * (i + 0.5)) / 16, P[1] + ((past[1] - P[1]) * (i + 0.5)) / 16, 0.25]]) : []));
    h.reach.draw([[...HUB, 0.28], [...on(lean, RIM + 0.5), 0.28]], arc(...P, 0.36, lean, lean + phi, 16).map(([x, y]) => [x, y, 0.3]));
    stage.say(tags.arm, `lever arm ${fmt(g.radius * abs(sin(phi)), 3)} m`);
    tags.arm.position.set(HUB[0] - 0.1, HUB[1] - RIM - 0.52, 0);
    stage.show(tags.arm, tilted);
    stage.say(tags.phi, `φ = ${fmt(s.phi, 3)}°`);
    tags.phi.position.set(P[0] + 0.78 * cos(lean + 0.25), P[1] + 0.78 * sin(lean) - 0.05, 0);
    stage.say(tags.r, `r = ${fmt(g.radius, 3)} m`);
    // The radius is named on the side the lever arm leaves free.
    const free = (tilted && sin(phi) * cos(phi) > 0 ? -1 : 1) * (rod ? 0.2 + 0.24 * abs(sin(lean)) : 0.2);
    tags.r.position.set(HUB[0] + 0.55 * cos(lean) + free * sin(lean), HUB[1] + 0.55 * sin(lean) - free * cos(lean), 0.5);
    h.rider.visible = !rod && s.rider > 0;
    if (h.rider.visible) {
      const q = on(a + 2.4, (RIM * s.riderAt) / s.R);
      h.rider.position.set(...q, 0.16);
      stage.say(tags.rider, `${fmt(s.rider, 3)} kg`);
      tags.rider.position.set(q[0], q[1] + 0.32, 0);
    }
    stage.show(tags.rider, h.rider.visible);
    stage.say(tags.slow, `drawn ${slow} times slower`);
    tags.slow.position.set(HUB[0], HUB[1] + RIM + 0.72, 0);
    stage.show(tags.slow, slow > 1 && !ctx.blind);

    // One spot on the rim: its speed along the rim, and the two parts of its acceleration.
    const q = rod ? a : a + PI / 2;
    const S = on(q);
    const w = W(t);
    const ac = g.radius * w * w;
    const top = max(abs(g.radius * W(0)), abs(g.radius * W(end)), 1e-9);
    const big = max(hypot(c.at, g.radius * W(0) ** 2), hypot(c.at, g.radius * W(end) ** 2), 1e-9);
    h.spot.position.set(...S, 0.3);
    h.spot.visible = !rod;
    const along = v3(-sin(q), cos(q), 0);
    const show = !h.held && t > 0;
    const vDir = along.clone().multiplyScalar(sign(w) || 1);
    const vLen = (0.95 * abs(g.radius * w)) / top;
    const beside = vDir.clone().multiplyScalar(0.3).add(v3(cos(q) * 0.25, sin(q) * 0.2, 0));
    beside.x = max(beside.x, -3.4 - S[0] - vDir.x * vLen);
    if (show && !rod) h.v.set(v3(...S, 0.45), vDir, vLen, `v ${fmt(abs(g.radius * w), 3)} m/s`, beside); else h.v.hide();
    if (show) h.ac.set(v3(...S, 0.42), v3(-cos(q), -sin(q), 0), (0.85 * ac) / big, `${fmt(ac, 3)} m/s²`, rod ? v3(0.7 * sin(q), -0.35 * cos(q), 0) : v3(-0.42 * cos(q), -0.2 * sin(q), 0)); else h.ac.hide();
    if (show && !rod) h.at.set(v3(...S, 0.4), along.clone().multiplyScalar(sign(c.at) || 1), (0.85 * abs(c.at)) / big, `${fmt(abs(c.at), 3)} m/s²`, v3(cos(q) * 0.25, sin(q) * 0.25 - 0.1, 0)); else h.at.hide();

    const fit = (win, list) => { const [lo, hi] = [min(0, ...list), max(0, ...list)]; const pad = 0.12 * max(hi - lo, 1e-9); win.fit({ x: [0, 1.05 * end], y: [lo < 0 ? lo - pad : 0, hi > 0 ? hi + pad : pad] }); };
    if (!h.held) { fit(omega, [W(0), W(end)]); fit(theta, [turn(end), turn(back)]); }
    omega.face(ctx); theta.face(ctx);
    const put = (win, f, x, z = 0.04) => [min(win.at.x[1], win.X(x)), min(win.at.y[1], max(win.at.y[0], win.Y(f(x)))), z];
    const now = min(t, end);
    h.lineW.draw([put(omega, W, 0), put(omega, W, now)]);
    h.restW.draw([put(omega, W, now), put(omega, W, end)]);
    h.area.draw((f) => { const [x, y] = put(omega, W, f * now); return [x, omega.Y(0), y, 0.02]; });
    const curve = (x0, x1) => Array.from({ length: 81 }, (_, i) => put(theta, turn, x0 + ((x1 - x0) * i) / 80));
    h.lineT.draw(curve(0, now)); h.restT.draw(curve(now, end));
    h.zero.draw(...[omega, theta].map((win) => [[win.at.x[0], win.Y(0), 0.02], [win.at.x[1], win.Y(0), 0.02]]));
    h.dots[0].position.set(...put(omega, W, now, 0.08)); h.dots[1].position.set(...put(theta, turn, now, 0.08));
    stage.say(tags.area, `area = θ = ${fmt(turn(now), 3)} rad`);
    tags.area.position.set(2.25, 3.62, 0);

    const K0 = rotationalKE(g.I, s.w0);
    const K = rotationalKE(g.I, w);
    const Kend = max(K0, rotationalKE(g.I, W(end)));
    const [E0, E1, E2] = [K0, K0 + g.tau * turn(now), K];
    const k = 1.8 / max(1e-12, Kend);
    const nil = (e) => (abs(e) < 1e-9 * Kend ? 0 : e);
    h.bars.draw([
      { x: -3.35, from: 0, to: E0, text: fmt(E0, 3) }, { x: -2.25, from: E0, to: E1, text: `${E1 - E0 > 1e-9 * Kend ? '+' : ''}${fmt(nil(E1 - E0), 3)}` }, { x: -1.15, from: 0, to: E2, text: fmt(nil(E2), 3) },
    ], { y: LOW + 0.1, k, x: [-3.85, -0.65], under: LOW - 0.2, join: true });
    tags.hint.position.set(-2.1, 3.95, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law(state) {
    if (state.shape === 'rod') return [String.raw`\tau = LF\sin\phi`, String.raw`I = \tfrac13 mL^2`, String.raw`\alpha = \tau/I`];
    if (state.shape === 'ring') return [String.raw`\tau = RF\sin\phi`, String.raw`I = mR^2`, String.raw`\alpha = \tau/I`];
    return [String.raw`\tau = RF\sin\phi`, String.raw`I = \tfrac12 mR^2`, String.raw`\alpha = \tau/I`];
  },
  readoutCells(_state, computed) {
    return [
      ['Angular acceleration', `${fmt(computed.alpha)} rad/s²`],
      ['Angular velocity', `${fmt(computed.omega)} rad/s`],
      ['Torque', `${fmt(computed.tau)} N·m`],
      ['Moment of inertia', `${fmt(computed.I)} kg·m²`],
      ['Angle turned', `${fmt(computed.theta)} rad`],
      ['Revolutions', fmt(computed.revs)],
      ['Tangential acceleration', `${fmt(computed.at)} m/s²`],
      ['Centripetal acceleration', `${fmt(computed.ac)} m/s²`],
      ['Time to stop', `${fmt(computed.tStop)} s`],
    ];
  },
  coach(state, computed) {
    const far = state.shape === 'ring'
      ? 'Every bit of this ring sits at the rim, so I is twice a disk of the same mass and radius.'
      : 'A disk keeps mass in close to the axis. A ring of the same mass and radius has twice the moment, and half the angular acceleration, under the same torque.';
    return {
      title: 'Mass farther out resists more',
      body: [
        String.raw`The torque is $${fmt(computed.tau)}$ N·m and $I = ${fmt(computed.I)}$ kg·m², so $\alpha = ${fmt(computed.alpha)}$ rad/s².`,
        far,
        state.scenarioId === 'reel'
          ? 'These are the reel’s α, time, and radius from the example. The 2 kg is a disk that produces that α under a tangent force. The reel’s own mass is not given.'
          : 'Work by the torque equals the gain in rotational kinetic energy. The angle and the angular velocity follow the same rules as x and v, in radians.',
      ],
    };
  },
});

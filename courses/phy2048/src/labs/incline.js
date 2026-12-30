/**
 * Shows that whether a block slides depends on tan θ against μs and not on its mass, and that once it
 * slides its acceleration a = g(sin θ ∓ μk cos θ) is the same for a light block and a heavy one.
 *
 * The closed form resolves the weight along and across the plane (`incline`). The check works in
 * horizontal and vertical axes instead: it adds the weight, the normal force and friction as x–y
 * vectors and projects the sum on the plane. It also checks that the work of the net force over 1 m
 * equals the kinetic energy gained.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { incline } from '@flux/subjects/mechanics/dynamics.js';
import { arc, createBlock, createFlashes, createLines, flashEvery, put, sizeOf } from '@flux/shells/scene/bodies.js';
import { clock } from '@flux/shells/scene/clock.js';
import { PURPLE, createLink, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createPerson, paint, v3 } from '../scene/bodies.js';
import { defineScene, watchSpeed } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, atan, atan2, cos, max, min, round, sin, sqrt } = Math;
const DEG = PI / 180;

const scenarios = [
  { id: 'snowboard', short: 'Snowboard', name: 'A snowboarder on a 13° slope, μk = 0.20', body: 'rider', m: 60, theta: 13, mu: 0.2, motion: 'down' },
  { id: 'shove', short: 'Shoved up', name: 'A crate shoved up a 30° ramp, μk = 0.10', body: 'crate', m: 20, theta: 30, mu: 0.1, motion: 'up' },
  { id: 'rest', short: 'Set down', name: 'A box set down on a 25° ramp, μs = 0.30', body: 'crate', m: 2, theta: 25, mu: 0.3, motion: 'rest' },
];

/** The foot of the slope, its length, and the stretch the block runs, which stands for 10 m. */
const FOOT = [3.3, -2.75];
const LONG = 6.7;
const RUN = [1.1, 5.5];
const METRES = 10;

const solve = (s) => incline({ mass: s.m, thetaDeg: s.theta, mu: s.mu, g: G, motion: s.motion });
/** The run: metres down the slope at time t, how long it lasts, and the starting speed (downhill positive). */
function ride(s) {
  const { aDown: a, holds } = solve(s);
  if (s.motion === 'rest' && holds) return { T: 2.5, v0: 0, a: 0, at: () => METRES * 0.4 };
  if (s.motion === 'up') {
    if (a < 0.05) return { T: 4, v0: -2, a, at: (t) => METRES - 2 * t };
    const v0 = -sqrt(2 * a * 0.9 * METRES);
    return { T: -v0 / a, v0, a, at: (t) => METRES + v0 * t + 0.5 * a * t * t };
  }
  if (abs(a) < 0.02) return { T: 5, v0: 2, a, at: (t) => 2 * t };
  const v0 = a > 0 ? 0 : sqrt(-2 * a * METRES);
  return { T: a > 0 ? sqrt((2 * METRES) / a) : -v0 / a, v0, a, at: (t) => v0 * t + 0.5 * a * t * t };
}
const time = clock({ end: (s) => ride(s).T });

function build(ctx) {
  const stage = createStage(ctx);
  const knob = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), new THREE.MeshBasicMaterial({ color: M.white })));
  const rider = createPerson(stage);
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.045, 0.3), paint(0xc0503f));
  board.position.y = 0.02;
  rider.o.add(board);
  const f = (color, css, rank) => stage.force(color, css, rank);
  const hill = new THREE.Shape([[0, 0], [1, 0], [1, 1]].map(([x, y]) => new THREE.Vector2(x, y)));
  const ground = stage.add(new THREE.Mesh(new THREE.ShapeGeometry(hill), new THREE.MeshBasicMaterial({ color: M.blueE, transparent: true, opacity: 0.16, side: THREE.DoubleSide })));
  return {
    stage, knob, tilt: grip(knob, 0.5), ground,
    bodies: { rider, crate: createBlock(stage, { w: 0.8, h: 0.62 }) },
    slope: createLines(stage, { width: 4, opacity: 0.85 }), base: createLines(stage, { width: 1.8, opacity: 0.5 }),
    slip: createLines(stage, { color: M.red, width: 1.8, opacity: 0.6, answer: true, most: 40 }),
    parts: createLines(stage, { color: M.blue, width: 1.8, opacity: 0.75, answer: true }),
    bar: createLink(stage, { color: M.red, width: 13, opacity: 0.26 }),
    flashes: createFlashes(stage, { most: 30, color: M.white, r: 0.05 }),
    W: f(M.blue, CSS.blue, 8), N: f(M.green, CSS.green, 8), f: f(M.red, CSS.red, 9), ma: f(M.purple, PURPLE, 7),
    tags: {
      angle: stage.tag('', { rank: 7, given: true }),
      slip: stage.tag('', { cls: 'part', color: CSS.red, rank: 5, answer: true }),
      along: stage.tag('', { cls: 'part', color: CSS.blue, rank: 6, answer: true }), into: stage.tag('', { cls: 'part', color: CSS.blue, rank: 6, answer: true }),
      verdict: stage.tag('', { cls: 'live', rank: 9, answer: true }),
      hint: stage.tag('Drag the top of the slope', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'incline', exam: 'u3', title: 'Incline', scenarios,
  hint: 'Lift the top of the slope. The red line is the angle where the slope beats friction.',
  scene: {
    views: { side: { label: 'Side', flat: true, dir: [0, 0, 1], at: [-0.1, -0.75, 0], w: 3.9, h: 3.5 } },
    hand: {
      parts: (h) => [{ grip: h.tilt, axis: 'xy' }],
      down(s, h) { take(s, h); s.t = 0; },
      move(s, h, at) { s.theta = min(60, max(0, round(atan2(at.y - FOOT[1], FOOT[0] - at.x) / DEG))); },
      up(s, h) { h.held = false; this.go(s); },
      go(s) { s.t = 0; s.run.speed = watchSpeed(time.end(s), 2.5, 7); s.run.playing = true; },
    },
  },
  sliders: [
    ['theta', 'Angle of the slope (°)', [0, 60, 1]],
    ['mu', 'Coefficient of friction (μs at rest, μk sliding)', [0, 1.2, 0.01], CSS.red],
    ['m', 'Mass (kg)', [0.5, 150, 0.5], CSS.blue],
  ],
  set(s, key, x) { s[key] = x; s.t = min(s.t, time.end(s)); s.run.speed = watchSpeed(time.end(s), 2.5, 7); },
  switches: [['parts', 'Parts of the weight']],
  note: 'The slope on the picture stands for 10 m. White marks are equal times apart.',
  ...time,
  pace(s) { s.run.speed = watchSpeed(time.end(s), 2.5, 7); },
  predictions: [
    {
      id: 'incline-mass',
      scenario: 'snowboard',
      ask: String.raw`A snowboarder twice as heavy, $120\ \mathrm{kg}$, rides the same slope on the same snow. What happens to the acceleration and to the friction?`,
      apply(s) { s.m *= 2; },
      watch: [
        { id: 'a', label: 'the acceleration down the slope', get: (c) => c.a, mode: 'factor' },
        { id: 'f', label: 'the friction force', get: (c) => c.f, mode: 'factor' },
      ],
      expect: { a: 1, f: 2 },
      why: String.raw`Twice the mass doubles the downhill pull $mg\sin\theta$ and doubles the normal force, so it doubles the friction $\mu_k mg\cos\theta$ too. Every force doubles, the mass doubles, and $a = g(\sin\theta - \mu_k\cos\theta)$ is unchanged.`,
    },
    {
      id: 'incline-steep',
      scenario: 'snowboard',
      ask: String.raw`The slope steepens from $13^\circ$ to $30^\circ$. What happens to the acceleration and to the normal force?`,
      apply(s) { s.theta = 30; },
      watch: [
        { id: 'a', label: 'the acceleration down the slope', get: (c) => c.a },
        { id: 'N', label: 'the normal force', get: (c) => c.N },
      ],
      mode: 'dir',
      expect: { a: 'bigger', N: 'smaller' },
      why: String.raw`A steeper slope puts more of the weight along the plane, $mg\sin\theta$, and less into it, $mg\cos\theta$. Less normal force means less friction too. Both changes speed the rider up.`,
    },
    {
      id: 'incline-hold',
      scenario: 'rest',
      ask: String.raw`The box slides off a $25^\circ$ ramp with $\mu_s = 0.30$. Put a box five times as heavy there. Does it stay put?`,
      apply(s) { s.m *= 5; },
      watch: [{ id: 'holds', label: 'it stays put', get: (c) => c.holds, mode: 'bool' }],
      expect: { holds: false },
      why: String.raw`The friction it can call on, $\mu_s mg\cos\theta$, grows with the mass, and so does the pull down the slope, $mg\sin\theta$. The mass cancels: the box holds only when $\mu_s \ge \tan\theta$, and $\tan25^\circ = 0.47$ is more than 0.30.`,
    },
  ],
  recompute(state, computed) {
    const b = incline({ mass: state.m, thetaDeg: state.theta, mu: state.mu, g: G, motion: state.motion });
    computed.a = b.aDown;
    computed.N = b.N;
    computed.f = b.f;
    computed.holds = b.holds;
    computed.W = state.m * G;
    computed.tan = Math.tan(state.theta * DEG);
    computed.v1 = Math.sqrt(2 * Math.abs(b.aDown) * 1);
  },
  second(state) {
    // In x (horizontal, downhill positive) and y (up). Downhill unit vector d, outward normal n.
    const th = state.theta * DEG;
    const d = { x: Math.cos(th), y: -Math.sin(th) };
    const n = { x: Math.sin(th), y: Math.cos(th) };
    const W = { x: 0, y: -state.m * G };
    const Nmag = -(W.x * n.x + W.y * n.y);
    const pull = W.x * d.x + W.y * d.y;
    let fSigned;
    let holds = false;
    if (state.motion === 'rest') {
      holds = state.mu * Nmag + 1e-9 >= pull;
      fSigned = holds ? -pull : -state.mu * Nmag;
    } else {
      fSigned = (state.motion === 'up' ? 1 : -1) * state.mu * Nmag;
    }
    const net = {
      x: W.x + Nmag * n.x + fSigned * d.x,
      y: W.y + Nmag * n.y + fSigned * d.y,
    };
    const a = (net.x * d.x + net.y * d.y) / state.m;
    // Work–energy over 1 m: the net force along the plane times 1 m is ½ m v².
    const v1 = Math.sqrt((2 * Math.abs(net.x * d.x + net.y * d.y) * 1) / state.m);
    return { a, N: Nmag, f: Math.abs(fSigned), holds, v1 };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags } = h;
    const th = s.theta * DEG;
    const go = ride(s);
    const t = ctx.blind ? 0 : min(go.T, max(0, s.t));
    const d = [cos(th), -sin(th)];
    const n = [sin(th), cos(th)];
    const top = [FOOT[0] - LONG * d[0], FOOT[1] - LONG * d[1]];
    const on = (q, up = 0) => [top[0] + q * d[0] + up * n[0], top[1] + q * d[1] + up * n[1]];
    h.slope.draw([top, FOOT]);
    h.base.draw([[top[0], FOOT[1]], FOOT], arc(...FOOT, 1.35, PI - th, PI));
    h.ground.position.set(top[0], FOOT[1], -0.3);
    h.ground.scale.set(FOOT[0] - top[0], top[1] - FOOT[1] || 0.001, 1);
    h.ground.scale.x *= -1;
    h.ground.position.x = FOOT[0];
    h.knob.position.set(...top, 0.05);
    stage.say(tags.angle, `θ = ${fmt(s.theta, 3)}°`);
    tags.angle.position.set(FOOT[0] - 1.95 * cos(th / 2), FOOT[1] + (s.theta < 12 ? -0.3 : 1.95 * sin(th / 2)), 0);

    // The slope whose tangent is μ. Steeper than this, the pull down the slope beats the most friction can give.
    const edge = atan(s.mu);
    const far = (q) => [FOOT[0] - q * cos(edge), FOOT[1] + q * sin(edge)];
    h.slip.draw(...Array.from({ length: 16 }, (_, i) => [far(1.5 + i * 0.33), far(1.5 + i * 0.33 + 0.18)]));
    stage.say(tags.slip, `tan⁻¹ μ = ${fmt(edge / DEG, 3)}°`);
    const over = s.theta < edge / DEG;
    tags.slip.position.set(far(LONG)[0] + (over ? 0.7 : 0.8), far(LONG)[1] + (over ? 0.28 : -0.3), 0);
    stage.show(tags.slip, abs(edge / DEG - s.theta) > 2 && s.mu > 0.02);

    const at = (q) => RUN[0] + ((RUN[1] - RUN[0]) * q) / METRES;
    const q = at(go.at(t));
    const kind = s.body || 'crate';
    const size = kind === 'crate' ? sizeOf(s.m, s.motion === 'rest' ? 2 : 20) : 1;
    for (const [k, b] of Object.entries(h.bodies)) {
      b.o.visible = k === kind;
      if (k === 'crate') b.place(...on(q, 0.31 * size + 0.03), -th, size);
      else b.place(...on(q, 0.03), -th, 1.15);
    }
    const moving = !(s.motion === 'rest' && c.holds);
    h.flashes.draw((u) => (moving ? [...on(at(go.at(u)), 0.03), 0] : null), go.T, flashEvery(go.T, 8), t);

    // Weight sets the scale, so a heavier block shows the same picture with bigger numbers.
    const F = 1.75 / c.W;
    const mid = on(q, kind === 'crate' ? 0.31 * size : 0.62);
    const C = v3(...mid, 0.4);
    put(h.W, C, -PI / 2, c.W, F, `mg ${fmt(c.W, 3)} N`, v3(-0.72, 0.3, 0));
    put(h.N, C, PI / 2 - th, c.N, F, `N ${fmt(c.N, 3)} N`, v3(0.75, 0.2, 0));
    const pullsUp = s.motion !== 'up';
    const foot = on(q + (pullsUp ? -1 : 1) * 0.42 * size, 0.05);
    const away = pullsUp ? PI - th : -th;
    put(h.f, v3(...foot, 0.42), away, c.f, F, `friction ${fmt(c.f, 3)} N`, v3(pullsUp ? -0.35 : 0.75, pullsUp ? -0.32 : 0.2, 0));
    const most = s.mu * c.N * F;
    if (s.motion === 'rest' && most > 0.02) h.bar.set([...foot, 0.36], [foot[0] - most * d[0], foot[1] - most * d[1], 0.36]); else h.bar.hide();
    const net = c.holds && s.motion === 'rest' ? 0 : s.m * c.a;
    const ghost = on(q + 0.55, kind === 'crate' ? 1.05 * size : 1.2);
    put(h.ma, v3(...ghost, 0.4), net >= 0 ? -th : PI - th, abs(net), F, `ma ${fmt(abs(net), 3)} N`, v3(0.45, 0.28, 0));

    // The weight's two parts: down the slope and into it.
    const show = s.show.parts !== false && s.theta > 1;
    const a = c.W * sin(th) * F;
    const p = [mid[0] + a * d[0], mid[1] + a * d[1], 0.38];
    h.parts.o.visible = show;
    if (show) h.parts.draw([[...mid, 0.38], p, [mid[0], mid[1] - 1.75, 0.38]]);
    stage.say(tags.along, `mg sin θ ${fmt(c.W * sin(th), 3)}`);
    stage.say(tags.into, `mg cos θ ${fmt(c.N, 3)}`);
    tags.along.position.set(mid[0] + 0.5 * a * d[0] + 0.85, mid[1] + 0.5 * a * d[1] + 0.12, 0);
    tags.into.position.set(mid[0] + 0.8 + 0.25 * a, mid[1] - 1.75 + 0.36, 0);
    stage.show(tags.along, show); stage.show(tags.into, show);
    stage.say(tags.verdict, s.motion === 'rest' ? (c.holds ? 'It stays put' : 'It slides: friction is at its limit') : '');
    tags.verdict.position.set(-1.6, 2.7, 0);
    stage.show(tags.verdict, s.motion === 'rest');
    tags.hint.position.set(top[0] + 1.0, top[1] + 0.5, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law(state) {
    if (state.motion === 'rest') return [String.raw`\text{holds when } \mu_s \ge \tan\theta`, String.raw`N = mg\cos\theta`];
    if (state.motion === 'up') return [String.raw`a_{\text{down}} = g(\sin\theta + \mu_k\cos\theta)`, String.raw`N = mg\cos\theta`];
    return [String.raw`a = g(\sin\theta - \mu_k\cos\theta)`, String.raw`N = mg\cos\theta`];
  },
  readoutCells(state, computed) {
    const status = state.motion === 'rest'
      ? (computed.holds ? 'It stays put' : 'It slides: μs is below tan θ')
      : (state.motion === 'up' ? 'Sliding up, slowing' : (computed.a >= 0 ? 'Sliding down' : 'Sliding down, slowing'));
    return [
      ['Acceleration down the slope', `${fmt(computed.a)} m/s²`],
      ['Status', status, state.motion === 'rest' ? (computed.holds ? 'ok' : 'warn') : ''],
      ['Normal force', `${fmt(computed.N)} N, less than mg = ${fmt(computed.W)} N`],
      ['Friction', `${fmt(computed.f)} N`],
      ['tan θ, to compare with μs', fmt(computed.tan, 3)],
    ];
  },
  coach(state, computed) {
    const body = [
      String.raw`The weight splits into $mg\sin\theta$ down the slope and $mg\cos\theta$ into it. The slope pushes back with $N = mg\cos\theta = ${fmt(computed.N, 4)}$ N, so $N$ is less than the weight. Friction is at most $\mu N$ and acts along the slope.`,
    ];
    if (state.motion === 'rest') {
      body.push(String.raw`At rest, static friction matches the pull down the slope as long as it can. It can when $\mu_s mg\cos\theta \ge mg\sin\theta$. The mass cancels: the box holds when $\mu_s \ge \tan\theta$, here $${fmt(state.mu, 3)}$ against $${fmt(computed.tan, 3)}$.`);
    } else {
      body.push(String.raw`Sliding, friction is $\mu_k N$ against the motion. Newton's second law along the slope gives $a = g(\sin\theta ${state.motion === 'up' ? '+' : '-'} \mu_k\cos\theta)$${state.motion === 'up' ? ', downhill, while it slides up' : ''}. The mass cancels, so a heavy rider and a light one accelerate alike.`);
    }
    body.push(String.raw`<b>What the model leaves out.</b> A coefficient of friction is not one number: it changes with the surface, the temperature and the speed. Air drag on a fast rider is left out. The block is a point that does not tip.`);
    return { title: 'Along the plane, and into it', body };
  },
});

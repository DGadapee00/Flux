/**
 * Shows that a body rolling without slipping has a = g sinθ / (1 + I/(mR²)),
 * so the mass and the radius cancel and a sphere beats a disk beats a hoop.
 * The contact point is instantaneously at rest. Static friction is whatever
 * enforces v = ωR, and it is not μN unless the wheel is on the verge of slipping.
 *
 * The closed form is Newton's laws. The check is the energy result for the
 * speed after a distance along the plane, and a stepped slide when friction is kinetic.
 */
import {
  inertiaDisk, inertiaHoop, inertiaSphere, rollingIncline, rollingSlip,
} from '@flux/subjects/mechanics/rotation.js';
import { G } from '@flux/subjects/mechanics/constants.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { clock } from '@flux/shells/scene/clock.js';
import { WHITE, createArea, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip, iron } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createRoller, paint, v3 } from '../scene/bodies.js';
import { defineScene, watchSpeed } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, atan2, cos, floor, max, min, round, sin, sqrt, tan } = Math;
const DEG = PI / 180;
const SHAPES = [['sphere', 'Solid sphere'], ['disk', 'Disk or solid cylinder'], ['hoop', 'Thin hoop']];
const MODES = [['roll', 'Rolls without slipping'], ['slip', 'Slips, kinetic friction']];

const base = { shape: 'disk', mode: 'roll', m: 2, R: 0.2, theta: 30, s: 1.5, mu: 0.1, t: 0 };
const scenarios = [
  { ...base, id: 'disk', short: 'Disk', name: 'A disk rolls, 30°' },
  { ...base, id: 'sphere', short: 'Sphere', name: 'A solid sphere on the same hill', shape: 'sphere' },
  { ...base, id: 'hoop', short: 'Hoop', name: 'A thin hoop on the same hill', shape: 'hoop' },
  { ...base, id: 'slip', short: 'Slips', name: 'The disk slips, μk = 0.10', mode: 'slip', mu: 0.1 },
];

function moment(state) {
  if (state.shape === 'hoop') return inertiaHoop(state.m, state.R);
  if (state.shape === 'sphere') return inertiaSphere(state.m, state.R);
  return inertiaDisk(state.m, state.R);
}

function closed(state) {
  const I = moment(state);
  const roll = rollingIncline({ mass: state.m, radius: state.R, I, thetaDeg: state.theta, g: G });
  const slip = rollingSlip({ mass: state.m, radius: state.R, I, thetaDeg: state.theta, mu: state.mu, g: G });
  const slipping = state.mode === 'slip';
  const a = slipping ? slip.a : roll.a;
  const alpha = slipping ? slip.alpha : roll.alpha;
  const s = Math.max(state.s, 0);
  const v = a > 0 ? Math.sqrt(2 * a * s) : 0;
  const t = a > 1e-9 ? v / a : 0;
  const omega = slipping ? alpha * t : v / state.R;
  return {
    I, a, alpha, v, omega, f: slipping ? slip.f : roll.f, muMin: roll.muMin, k: roll.k, N: roll.N,
  };
}

function stepped(state) {
  const exact = closed(state);
  const n = 8000;
  const s = Math.max(state.s, 0);
  if (!(exact.a > 1e-9) || !(s > 0)) return exact;
  const dt = Math.sqrt((2 * s) / exact.a) / n;
  let x = 0;
  let v = 0;
  let th = 0;
  let w = 0;
  for (let i = 0; i < n; i += 1) {
    x += v * dt + 0.5 * exact.a * dt * dt;
    v += exact.a * dt;
    th += w * dt + 0.5 * exact.alpha * dt * dt;
    w += exact.alpha * dt;
  }
  return { ...exact, v, omega: w };
}

const time = clock({ end: (s) => { const { a, v } = closed(s); return a > 1e-6 ? v / a : 2; } });
const pace = (s) => { s.run.speed = watchSpeed(time.end(s), 3, 6); };
/** A body can slip only where rolling would ask for more friction than there is. */
const legal = (s) => { if (s.mode === 'slip') s.mu = min(s.mu, floor(100 * closed(s).muMin - 0.5) / 100); };

const FOOT = [2.75, -0.5];
const FAR = 30;
const LANES = [['sphere', 1.25, 0x9a6b4f], ['disk', 0, 0x5c7886], ['hoop', -1.25, 0x7a8f5c]];
/** The hill is drawn as long as the picture allows. The body rolls the whole of it. */
const hill = (th) => min(6, 3.55 / sin(th));

function build(ctx) {
  const stage = createStage(ctx);
  const lane = LANES.map(([kind, z, color]) => { const o = createRoller(stage, { color }); o.shape(kind); return { kind, z, o, tag: stage.tag(kind, { cls: 'part', rank: 7 }) }; });
  const deck = stage.add(new THREE.Mesh(new THREE.BoxGeometry(1, 0.08, 4), paint(0x3a4148)));
  const flag = stage.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 4), paint(0xc9c3bd)));
  const knob = stage.bead(0.11, M.white, false);
  const line = (color, answer = true) => createLines(stage, { color, width: 3.2, opacity: 1, answer, most: 4 });
  const pale = (color) => createLines(stage, { color, width: 1.7, opacity: 0.4, answer: true, most: 4 });
  return {
    stage, lane, deck, flag, knob, tilt: grip(knob, 0.5),
    body: createRoller(stage), hub: stage.bead(0.05, M.white, false), spot: stage.bead(0.075, M.yellow, false),
    ground: createLines(stage, { width: 3.4, opacity: 0.85, most: 6 }), level: createLines(stage, { width: 1.6, opacity: 0.45, most: 40 }),
    trail: stage.strand(260, () => 0.8, { width: 2.2, color: M.yellow }),
    top: stage.force(M.white, WHITE, 6), mid: stage.force(M.white, WHITE, 8), low: stage.force(M.red, CSS.red, 7), f: stage.force(M.red, CSS.red, 9),
    win: createWindow(stage, { x: { name: 'time', unit: 's', at: [-3.2, 3.55] }, y: { name: 'speed', unit: 'm/s', at: [-3.15, -1.55], n: 3, secret: true } }),
    v: line(M.white), vRest: pale(M.white), w: line(M.gold), wRest: pale(M.gold), gap: createArea(stage, { n: 40, color: M.red, opacity: 0.28 }),
    dots: [stage.bead(0.09, M.gold), stage.bead(0.09, M.white)],
    tags: {
      theta: stage.tag('', { rank: 8, given: true }), rest: stage.tag('contact at rest', { cls: 'part', rank: 5, answer: true }),
      v: stage.tag('', { cls: 'part', rank: 6, answer: true }), w: stage.tag('', { cls: 'part', color: CSS.gold, rank: 6, answer: true }),
      race: stage.tag('the three shapes, let go together', { cls: 'part', rank: 6 }), hint: stage.tag('Lift the top of the hill', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'rolling', exam: 'u7', title: 'Rolling', scenarios,
  hint: 'Without slipping, only the shape sets the acceleration. A sphere beats a disk, and a disk beats a hoop.',
  scene: {
    views: {
      hill: { label: 'The hill', flat: true, dir: [0, 0, 1], at: [0, 0.05, 0], w: 4.1, h: 4.15 },
      race: { label: 'The race', dir: [0.5, 0.42, 1], at: [FAR, 0.7, 0], w: 4.3, h: 3.2 },
    },
    hand: {
      parts: (h) => [{ grip: h.tilt, axis: 'xy', key: 'theta' }],
      down(s, h) { take(s, h); s.t = 0; },
      move(s, h, at) { s.theta = min(60, max(10, round(atan2(at.y - FOOT[1], FOOT[0] - at.x) / DEG))); legal(s); },
      up(s, h) { h.held = false; pace(s); s.t = 0; s.run.playing = true; },
    },
  },
  choices: [['shape', 'Body', SHAPES], ['mode', 'Contact', MODES]],
  sliders: [
    ['theta', 'Slope (°)', [10, 60, 1]],
    ['s', 'Distance along the hill (m)', [0.1, 10, 0.05]],
    ['mu', 'Coefficient of kinetic friction', (s) => [0, max(0.01, floor(100 * closed(s).muMin - 0.5) / 100), 0.01], CSS.red],
    ['m', 'Mass (kg)', [0.2, 20, 0.1], CSS.blue],
    ['R', 'Radius (m)', [0.05, 1, 0.01]],
  ],
  hidden: (s, key) => key === 'mu' && s.mode !== 'slip',
  set(s, key, x) { s[key] = x; legal(s); pace(s); s.t = min(s.t, time.end(s)); },
  ...time,
  pace,
  predictions: [
    {
      id: 'roll-shape',
      scenario: 'disk',
      ask: 'Replace the disk with a solid sphere, same mass, radius, and hill. What happens to the acceleration?',
      apply(s) { s.shape = 'sphere'; },
      watch: [{ id: 'a', label: 'the acceleration', get: (c) => c.a }],
      mode: 'dir',
      expect: { a: 'bigger' },
      why: String.raw`A sphere has $I = \frac25 mR^2$, a disk $\frac12 mR^2$. Less of the energy goes into spinning, so the sphere's center speeds up faster.`,
    },
    {
      id: 'roll-radius',
      scenario: 'disk',
      ask: 'Double the radius, and keep the mass and the hill. What happens to the acceleration?',
      apply(s) { s.R *= 2; },
      watch: [{ id: 'a', label: 'the acceleration', get: (c) => c.a, mode: 'factor' }],
      expect: { a: 1 },
      why: String.raw`$a = g\sin\theta / (1 + I/(mR^2))$. For a given shape, $I$ grows as $R^2$, so the radius cancels.`,
    },
    {
      id: 'roll-hoop',
      scenario: 'disk',
      ask: 'Replace the disk with a thin hoop of the same mass and radius. What happens to the acceleration?',
      apply(s) { s.shape = 'hoop'; },
      watch: [{ id: 'a', label: 'the acceleration', get: (c) => c.a }],
      mode: 'dir',
      expect: { a: 'smaller' },
      why: String.raw`A hoop has $I = mR^2$, twice a disk. More of the drop goes into spinning, so the center accelerates less.`,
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
    const T = time.end(s);
    const t = ctx.blind ? 0 : min(T, max(0, s.t));
    const th = s.theta * DEG;
    const slip = s.mode === 'slip';
    const len = hill(th);
    const [ux, uy] = [cos(th), -sin(th)];
    const [nx, ny] = [sin(th), cos(th)];
    // The picture keeps the size of the wheel against the hill where it can. Drawn arc and drawn distance always match.
    const r = min(0.72, max(0.3, (s.R / s.s) * (len - 1)));
    const head = [FOOT[0] - len * ux, FOOT[1] - len * uy];
    const run = len - 1.5 * r - 0.25;
    const gone = run * (t / T) ** 2;
    const grow = c.v > 0 ? (c.alpha * s.R) / c.a : 1;
    const turn = -(gone * grow) / r;
    const on = (d) => [head[0] + (0.25 + 0.5 * r + d) * ux, head[1] + (0.25 + 0.5 * r + d) * uy];
    const middle = (d) => { const [x, y] = on(d); return [x + r * nx, y + r * ny]; };
    const [P, C] = [on(gone), middle(gone)];
    h.body.shape(s.shape);
    h.body.place(...C, turn, r);
    h.hub.position.set(...C, 0.62 * r + 0.15);
    // One spot on the rim, and the path it has drawn. It starts where it touches the hill.
    const rim = (d) => { const q = -(d * grow) / r - PI / 2 - th; const [x, y] = middle(d); return [x + r * cos(q), y + r * sin(q)]; };
    h.spot.position.set(...rim(gone), 0.5);
    h.trail.draw((_, f) => [...rim(gone * f), 0.35]);
    h.ground.draw([head, FOOT, [3.9, FOOT[1]]]);
    h.level.draw(...Array.from({ length: 20 }, (_, i) => [[FOOT[0] - (i * 0.16 + 0.05), FOOT[1]], [FOOT[0] - (i * 0.16 + 0.13), FOOT[1]]]));
    h.knob.position.set(...head, 0.2);
    h.knob.visible = h.tilt.visible = !ctx.blind;
    stage.say(tags.theta, `${fmt(s.theta, 3)}°`);
    tags.theta.position.set(FOOT[0] - 1.5, FOOT[1] + 0.75 * tan(th / 2) + 0.12, 0);

    const v = c.a * t;
    const wR = c.alpha * s.R * t;
    const K = 0.95 / max(1e-9, c.v);
    const down = v3(ux, uy, 0);
    const z = r + 0.2;
    const live = !h.held && t > 0;
    if (live) {
      h.top.set(v3(C[0] + r * nx, C[1] + r * ny, z), down, (v + wR) * K, `${fmt(v + wR, 3)} m/s`, v3(0.35 * nx + 0.3, 0.3 * ny, 0));
      h.mid.set(v3(...C, z), down, v * K, `v ${fmt(v, 3)} m/s`, v3(0.7 * ux + 0.2 * nx, 0.7 * uy + 0.25 * ny, 0));
      h.low.set(v3(...P, z), down, (v - wR) * K, `slides ${fmt(v - wR, 3)} m/s`, v3(0.3 * ux - 0.4 * nx, 0.3 * uy - 0.35 * ny, 0));
    } else for (const k of ['top', 'mid', 'low']) h[k].hide();
    h.f.set(v3(P[0] - 0.03 * nx, P[1] - 0.03 * ny, z), v3(-ux, -uy, 0), 0.55 + 0.5 * min(1, c.f / (0.5 * s.m * G)), `f ${fmt(c.f, 3)} N`, v3(-0.42 * nx, -0.36 * ny, 0));
    tags.rest.position.set(P[0] + 1.0 * ux - 0.55 * nx, P[1] + 1.0 * uy - 0.4 * ny, 0);
    stage.show(tags.rest, !slip && live);

    win.fit({ x: [0, 1.04 * T], y: [0, 1.25 * max(1e-9, c.v)] });
    win.face(ctx);
    const put = (a, q, z0 = 0.04) => [win.X(q), min(win.at.y[1], win.Y(a * q)), z0];
    const aw = c.alpha * s.R;
    h.w.draw([put(aw, 0), put(aw, t)]); h.wRest.draw([put(aw, t), put(aw, T)]);
    h.v.draw([put(c.a, 0, 0.05), put(c.a, t, 0.05)]); h.vRest.draw([put(c.a, t, 0.05), put(c.a, T, 0.05)]);
    h.gap.draw((f) => { const [x, y] = put(c.a, f * t); return [x, put(aw, f * t)[1], y, 0.02]; });
    h.dots[0].position.set(...put(aw, t, 0.08)); h.dots[1].position.set(...put(c.a, t, 0.09));
    h.dots[0].scale.setScalar(slip ? 1 : 1.35);
    stage.say(tags.v, slip ? 'v' : 'v = ωR, one line');
    tags.v.position.set(win.X(0.7 * T), put(c.a, 0.7 * T)[1] + 0.3, 0);
    stage.say(tags.w, 'ωR');
    tags.w.position.set(win.X(0.9 * T), put(aw, 0.9 * T)[1] + 0.24, 0);
    stage.show(tags.w, slip);
    tags.hint.position.set(max(-2.2, head[0] + 1.5), head[1] + (s.theta > 48 ? -0.1 : 0.62), 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);

    // The race: three lanes on one hill, each body at the place its own acceleration has brought it to.
    const [L3, R3] = [min(6.4, 3.4 / sin(th)), 0.42];
    const from = [FAR - (L3 / 2) * ux, 0.6 - (L3 / 2) * uy];
    h.deck.scale.x = L3 + 1.2;
    h.deck.position.set(from[0] + (L3 / 2) * ux - 0.04 * nx, from[1] + (L3 / 2) * uy - 0.04 * ny, 0);
    h.deck.rotation.z = -th;
    h.flag.position.set(from[0] + L3 * ux, from[1] + L3 * uy, 0);
    h.flag.rotation.z = -th;
    const pull = (shape) => { const roll = closed({ ...s, shape, mode: 'roll' }); return !slip || s.mu >= roll.muMin ? roll : closed({ ...s, shape, mode: 'slip' }); };
    // It stops as the first one reaches the line, so that the gaps can be read.
    const first = min(...h.lane.map(({ kind }) => { const { a, v: q } = pull(kind); return q / a; }));
    for (const { kind, z: at, o, tag } of h.lane) {
      const q = pull(kind);
      const far = min(1, (0.5 * q.a * min(t, first) ** 2) / s.s);
      const [x, y] = [from[0] + L3 * far * ux + R3 * nx, from[1] + L3 * far * uy + R3 * ny];
      o.place(x, y, -(L3 * far * ((q.alpha * s.R) / q.a)) / R3, R3, at);
      stage.say(tag, far >= 1 - 1e-9 ? `${kind}, at the line` : kind);
      tag.position.set(x, y + 0.72, at);
    }
    tags.race.position.set(FAR, 3.25, 0);
    return [{ object: h.body.o, r: 0.5 * r }];
  },
  law(state) {
    if (state.mode === 'slip') return [String.raw`a = g(\sin\theta - \mu\cos\theta)`, String.raw`\alpha = \mu mg\cos\theta\, R / I`];
    return [String.raw`a = \dfrac{g\sin\theta}{1 + I/(mR^2)}`, String.raw`v = \omega R`];
  },
  readoutCells(state, computed) {
    const rows = [
      ['Acceleration', `${fmt(computed.a)} m/s²`],
      ['Speed after this distance', `${fmt(computed.v)} m/s`],
      ['Angular acceleration', `${fmt(computed.alpha)} rad/s²`],
      ['Friction', `${fmt(computed.f)} N`],
      ['μ needed to keep rolling', fmt(computed.muMin)],
    ];
    if (state.mode === 'roll') rows.push(['Angular speed', `${fmt(computed.omega)} rad/s`]);
    return rows;
  },
  coach(state, computed) {
    const shape = state.shape === 'hoop' ? 'hoop' : state.shape === 'sphere' ? 'sphere' : 'disk';
    return {
      title: state.mode === 'slip' ? 'Kinetic friction both slows and spins' : 'The shape sets the pace',
      body: [
        state.mode === 'slip'
          ? String.raw`The center accelerates at $${fmt(computed.a)}$ m/s², the same formula as a block that slides. Friction $${fmt(computed.f)}$ N also torques the body, but $v$ is not $\omega R$. Every shape shares this center acceleration. The shape still sets the spin, through $I$.`
          : String.raw`This ${shape} has $k = I/(mR^2) = ${fmt(computed.k)}$. The acceleration is $${fmt(computed.a)}$ m/s². Static friction is $${fmt(computed.f)}$ N, which is $\mu N$ only if $\mu$ is exactly ${fmt(computed.muMin)}. Down the plane the sphere leads, then the disk, then the hoop. Doubling the radius does not change the acceleration.`,
      ],
    };
  },
});

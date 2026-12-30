/**
 * Shows that the work of a conservative force depends only on where the path starts and ends, and
 * that the work of friction, or of a swirling force, depends on the path taken.
 *
 * A body goes from A to B by one of three paths: a straight line, two legs with a corner, or a
 * half-circle. A fourth path goes out by the half-circle and back by the straight line. Four forces
 * act, one at a time: gravity, a spring anchored at the origin, kinetic friction, and a swirl
 * F = c(−y, x), which circles the origin. The closed forms are −mgΔy, ½k(r_A² − r_B²), −μmg·L, and
 * c∫(x dy − y dx), done leg by leg. The check integrates F · dr along each leg by Simpson's rule.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { workAlongPath } from '@flux/subjects/mechanics/energy.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { clock } from '@flux/shells/scene/clock.js';
import { WHITE, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { v3 } from '../scene/bodies.js';
import { defineScene } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, atan2, cos, hypot, max, min, round, sin } = Math;
/** Where A is. B can be dragged. */
const A = { x: -3.5, y: -2 };

const PATHS = [
  ['straight', 'Straight from A to B'],
  ['corner', 'Up, then across'],
  ['arc', 'A half-circle below the line'],
  ['round', 'Out by the half-circle, back by the line'],
];
const SHORT = { straight: 'straight', corner: 'corner', arc: 'half-circle', round: 'round trip' };

const start = { path: 'straight', m: 2, k: 20, mu: 0.3, c: 5, bx: 3, by: 1.5 };
const scenarios = [
  { id: 'gravity', short: 'Gravity', name: 'Gravity on a 2 kg body', field: 'gravity', ...start },
  { id: 'spring', short: 'Spring', name: 'A spring of 20 N/m', field: 'spring', ...start },
  { id: 'friction', short: 'Friction', name: 'Friction on a 2 kg body sliding on a floor, μ = 0.3', field: 'friction', ...start },
  { id: 'swirl', short: 'Swirl', name: 'A swirl of 5 N/m', field: 'swirl', ...start },
];
const INK = { gravity: [M.blue, CSS.blue], spring: [M.gold, CSS.gold], friction: [M.red, CSS.red], swirl: [M.teal, CSS.teal] };
const SEEN = { gravity: 'Seen from the side', spring: 'The spring is fixed at the origin', friction: 'A floor, seen from above', swirl: 'The swirl circles the origin' };

/** A path as legs: a line from a to b, or an arc about the center from angle t0 to t1. */
function legs(s, path) {
  const B = { x: s.bx, y: s.by };
  const CORNER = { x: A.x, y: B.y };
  const c = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
  const [t0, tb] = [atan2(A.y - c.y, A.x - c.x), atan2(B.y - c.y, B.x - c.x)];
  const line = (a, b) => ({ kind: 'line', a, b });
  const arc = { kind: 'arc', c, R: hypot(B.x - A.x, B.y - A.y) / 2, t0, t1: tb + (tb < t0 ? 2 * PI : 0) };
  if (path === 'corner') return [line(A, CORNER), line(CORNER, B)];
  if (path === 'arc') return [arc];
  if (path === 'round') return [arc, line(B, A)];
  return [line(A, B)];
}

/** The arc runs counterclockwise from A, under the line, to B. */
function arcPoint(leg, u) {
  const t = leg.t0 + (leg.t1 - leg.t0) * u;
  return { x: leg.c.x + leg.R * cos(t), y: leg.c.y + leg.R * sin(t) };
}

function legPoint(leg, u) {
  if (leg.kind === 'arc') return arcPoint(leg, u);
  return { x: leg.a.x + (leg.b.x - leg.a.x) * u, y: leg.a.y + (leg.b.y - leg.a.y) * u };
}

const legEnds = (leg) => [legPoint(leg, 0), legPoint(leg, 1)];
const legLength = (leg) => (leg.kind === 'arc' ? leg.R * (leg.t1 - leg.t0) : hypot(leg.b.x - leg.a.x, leg.b.y - leg.a.y));

/** The work of the chosen force along one leg, in closed form. */
function legWork(s, leg) {
  const [p, q] = legEnds(leg);
  if (s.field === 'gravity') return -s.m * G * (q.y - p.y);
  if (s.field === 'spring') return 0.5 * s.k * (p.x * p.x + p.y * p.y - q.x * q.x - q.y * q.y);
  if (s.field === 'friction') return -s.mu * s.m * G * legLength(leg);
  // The swirl: W = c ∫ (x dy − y dx). On a line that is x0·y1 − y0·x1; on the arc it is
  // R[cx(sin t1 − sin t0) − cy(cos t1 − cos t0)] + R²(t1 − t0).
  if (leg.kind === 'line') return s.c * (p.x * q.y - p.y * q.x);
  const { R, c } = leg;
  return s.c * (R * (c.x * (sin(leg.t1) - sin(leg.t0)) - c.y * (cos(leg.t1) - cos(leg.t0))) + R * R * (leg.t1 - leg.t0));
}

const pathWork = (s, path) => legs(s, path).reduce((sum, leg) => sum + legWork(s, leg), 0);
const pathLength = (s, path) => legs(s, path).reduce((sum, leg) => sum + legLength(leg), 0);

/** The first part of a leg, up to the share u of it. */
const partOf = (leg, u) => (leg.kind === 'arc' ? { ...leg, t1: leg.t0 + (leg.t1 - leg.t0) * u } : { ...leg, b: legPoint(leg, u) });
/** Where the body is after the share `f` of a path, which way it is going, and the work done so far. */
function along(s, path, f) {
  const list = legs(s, path);
  let left = f * pathLength(s, path);
  let W = 0;
  for (const [i, leg] of list.entries()) {
    const L = legLength(leg);
    if (left <= L || i === list.length - 1) {
      const u = min(1, left / (L || 1));
      const [p, q] = [legPoint(leg, max(0, min(u, 0.999))), legPoint(leg, min(1, max(0, min(u, 0.999)) + 0.001))];
      const l = hypot(q.x - p.x, q.y - p.y) || 1;
      return { ...legPoint(leg, u), t: { x: (q.x - p.x) / l, y: (q.y - p.y) / l }, W: W + legWork(s, partOf(leg, u)) };
    }
    left -= L;
    W += legWork(s, leg);
  }
  return null;
}

/** The force itself, for the integral and the arrows. */
function force(s, x, y, t) {
  if (s.field === 'gravity') return { x: 0, y: -s.m * G };
  if (s.field === 'spring') return { x: -s.k * x, y: -s.k * y };
  if (s.field === 'friction') return { x: -s.mu * s.m * G * t.x, y: -s.mu * s.m * G * t.y };
  return { x: -s.c * y, y: s.c * x };
}


const LATTICE = [];
for (let i = 0; i < 8; i += 1) for (let j = 0; j < 5; j += 1) LATTICE.push({ x: -4.4 + i * 1.2, y: -3.3 + j * 1.2 });
/** Metres to the picture. */
const Q = 0.74;
const place = (p, z = 0) => [0.35 + p.x * Q, 2.45 + p.y * Q, z];
const N = 241;
const FAR = 61;

/** The clock counts the share of the path travelled. */
const time = clock({ end: () => 1 });

function build(ctx) {
  const stage = createStage(ctx);
  const knob = (color) => stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), new THREE.MeshBasicMaterial({ color })));
  const [a, b] = [knob(M.white), knob(M.white)];
  const trace = createTrace(stage, N, M.white);
  trace.dot.traverse((o) => o.layers.set(0));
  const picks = PATHS.slice(0, 3).map(() => grip(stage.add(new THREE.Group()), 0.42));
  return {
    stage, a, b, hold: grip(b, 0.42), trace, picks, points: [], scrub: grip(trace.dot, 0.32),
    ghosts: createLines(stage, { width: 2, opacity: 0.4, most: 3 * FAR }),
    field: Object.fromEntries(Object.entries(INK).map(([k, [color]]) => [k, createLines(stage, { color, width: 2, opacity: 0.5, most: 140 })])),
    coil: createLines(stage, { color: M.gold, width: 2.2, opacity: 0.85, most: 60 }),
    push: Object.fromEntries(Object.entries(INK).map(([k, [color, css]]) => [k, stage.force(color, css, 8)])),
    others: PATHS.slice(0, 3).map(() => ({ line: stage.strand(FAR, () => 0.5, { width: 2, color: M.white }), dot: stage.bead(0.07, M.grey), here: stage.bead(0.08, M.grey), end: stage.tag('', { cls: 'part', rank: 5, answer: true }) })),
    win: createWindow(stage, { x: { name: 'share of the path', unit: '%', times: 100, at: [-3.0, 2.75], n: 4 }, y: { name: 'work so far', unit: 'J', at: [-3.2, -1.15], n: 4 } }),
    curve: { past: stage.strand(N, () => 1, { width: 4.2 }), ahead: stage.strand(N, () => 0.34, { width: 2.2 }), dot: stage.bead(0.12) },
    tags: {
      A: stage.tag('A', { rank: 7, given: true }), B: stage.tag('B', { rank: 7, given: true }), O: stage.tag('origin', { cls: 'part', rank: 4, given: true }),
      seen: stage.tag('', { cls: 'part', rank: 5, given: true }), hint: stage.tag('Drag B, or press another path', { cls: 'hint', rank: 10 }),
      now: stage.tag('', { color: CSS.yellow, rank: 9, answer: true }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'work-path', exam: 'u4', title: 'Work along a path', scenarios,
  hint: 'Three ways from A to B. Watch the work each one has done so far, and where the three curves end.',
  scene: {
    views: { path: { label: 'Paths', flat: true, dir: [0, 0, 1], at: [-0.1, 0, 0], w: 3.9, h: 4.2 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'xy', key: 'B' }, { grip: h.scrub, track: (q) => ({ points: q.points, i: q.i }), key: 't' }, ...h.picks.map((g, i) => ({ grip: g, axis: 'xy', key: 'pick', i }))],
      down(s, h, { key, i }) {
        take(s, h);
        if (key === 'pick') { s.path = PATHS[i][0]; s.t = 0; }
        if (key === 'B') s.t = 1;
      },
      move(s, h, at, { key }) {
        if (key === 't') s.t = at / (N - 1);
        if (key !== 'B') return;
        s.bx = min(3.6, max(-1.5, round(((at.x - 0.35) / Q) * 10) / 10));
        s.by = min(2, max(-1.4, round(((at.y - 2.45) / Q) * 10) / 10));
      },
      up(s, h, { key }) { h.held = false; if (key !== 't') { s.t = 0; s.run.playing = true; } },
    },
  },
  choices: [['path', 'Path', PATHS]],
  sliders: [
    ['m', 'Mass (kg)', [0.1, 10, 0.1], CSS.blue],
    ['k', 'Spring constant k (N/m)', [1, 100, 1], CSS.gold],
    ['mu', 'Coefficient of kinetic friction', [0, 1, 0.01], CSS.red],
    ['c', 'Swirl strength c (N/m)', [-20, 20, 0.5], CSS.teal],
  ],
  hidden: (s, key) => key !== 'path' && !{ gravity: ['m'], spring: ['k'], friction: ['m', 'mu'], swirl: ['c'] }[s.field].includes(key),
  set(s, key, x) { s[key] = x; if (key === 'path') { s.t = 0; s.run.playing = true; } },
  ...time,
  pace(s) { s.run.speed = 1 / 6; },
  predictions: [
    {
      id: 'wp-spring-arc',
      scenario: 'spring',
      ask: 'Take the body from A to B by the half-circle instead of the straight line. What happens to the work the spring does?',
      apply(s) { s.path = 'arc'; },
      watch: [{ id: 'W', label: 'the work done by the spring', get: (c) => c.W, signed: true }],
      mode: 'dir',
      expect: { W: 'same' },
      why: String.raw`The spring force is conservative. Its work is $\tfrac12k(r_A^2 - r_B^2)$, which depends only on how far A and B are from the anchor. The longer path changes nothing.`,
    },
    {
      id: 'wp-friction-arc',
      scenario: 'friction',
      ask: 'Slide the body from A to B by the half-circle instead of the straight line. What happens to the energy friction takes?',
      apply(s) { s.path = 'arc'; },
      watch: [{ id: 'loss', label: 'the energy friction takes', get: (c) => -c.W }],
      mode: 'dir',
      expect: { loss: 'bigger' },
      why: String.raw`Friction points against the motion at every step, so its work is $-\mu mg$ times the length of the path. The half-circle is $\pi/2$ times as long as the line, so friction takes $\pi/2$ times as much.`,
    },
    {
      id: 'wp-gravity-round',
      scenario: 'gravity',
      ask: 'Take the body out to B by the half-circle and back to A by the line. Does gravity do any net work on the round trip?',
      apply(s) { s.path = 'round'; },
      watch: [{ id: 'net', label: 'gravity does net work', get: (c) => Math.abs(c.W) > 1e-6, mode: 'bool' }],
      expect: { net: false },
      why: String.raw`Gravity's work is $-mg\,\Delta y$. A round trip ends at the height it began, so $\Delta y = 0$. What gravity took on the way up it gave back on the way down.`,
    },
    {
      id: 'wp-swirl-round',
      scenario: 'swirl',
      ask: 'Now the swirl. Take the same round trip: out by the half-circle, back by the line. Does the swirl do any net work?',
      apply(s) { s.path = 'round'; },
      watch: [{ id: 'net', label: 'the swirl does net work', get: (c) => Math.abs(c.W) > 1e-6, mode: 'bool' }],
      expect: { net: true },
      why: String.raw`The round trip goes counterclockwise, the way the swirl points, so it pushes the body forward the whole way. Its work is $c$ times twice the area enclosed, $c\pi R^2$. A force whose work round a closed path is not zero is not conservative: no potential energy can describe it.`,
    },
  ],
  recompute(state, computed) {
    computed.W = pathWork(state, state.path);
    computed.L = pathLength(state, state.path);
    computed.Wstraight = pathWork(state, 'straight');
    computed.Wcorner = pathWork(state, 'corner');
    computed.Warc = pathWork(state, 'arc');
  },
  second(state) {
    // F · dr integrated numerically, leg by leg, so the corner's kink falls between legs.
    const along = (path) => legs(state, path).reduce((sum, leg) => sum + workAlongPath((x, y, t) => force(state, x, y, t), (u) => legPoint(leg, u), 2000), 0);
    return { W: along(state.path), Wstraight: along('straight'), Wcorner: along('corner'), Warc: along('arc') };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    const u = ctx.blind ? 0 : min(1, max(0, s.t));
    const B = { x: s.bx, y: s.by };
    h.a.position.set(...place(A, 0.05));
    h.b.position.set(...place(B, 0.05));
    h.hold.visible = !ctx.blind;
    tags.A.position.set(...place({ x: A.x - 0.45, y: A.y }));
    tags.B.position.set(...place({ x: B.x + 0.45, y: B.y + 0.15 }));
    const ids = PATHS.slice(0, 3).map(([id]) => id);
    h.ghosts.draw(...ids.filter((id) => id !== s.path).map((id) => Array.from({ length: FAR }, (_, i) => place(along(s, id, i / (FAR - 1)), -0.05))));
    h.points = Array.from({ length: N }, (_, i) => place(along(s, s.path, i / (N - 1)), 0.05));
    h.i = u * (N - 1);
    h.trace.draw(h.points, h.i);
    h.picks.forEach((g, i) => {
      g.visible = !ctx.blind && ids[i] !== s.path;
      g.parent.position.set(...place(along(s, ids[i], ids[i] === 'corner' ? 0.75 : 0.45)));
    });

    // The field on a lattice. Friction has none: its force depends on which way the body moves.
    const [color] = INK[s.field];
    const big = max(1e-9, ...LATTICE.map((p) => { const f = force(s, p.x, p.y, { x: 1, y: 0 }); return hypot(f.x, f.y); }));
    for (const [k, line] of Object.entries(h.field)) {
      if (k !== s.field || k === 'friction') { line.draw(); continue; }
      line.draw(...LATTICE.flatMap((p) => {
        const f = force(s, p.x, p.y, { x: 1, y: 0 });
        const l = (0.72 * hypot(f.x, f.y)) / big;
        if (l < 0.06) return [];
        const [x, y] = [f.x / hypot(f.x, f.y), f.y / hypot(f.x, f.y)];
        const [a, b] = [place({ x: p.x - (x * l) / 2, y: p.y - (y * l) / 2 }, -0.2), place({ x: p.x + (x * l) / 2, y: p.y + (y * l) / 2 }, -0.2)];
        const w = 0.11 * min(1, l / 0.4);
        return [[a, b], [[b[0] - w * (x + 0.6 * y), b[1] - w * (y - 0.6 * x), -0.2], b, [b[0] - w * (x - 0.6 * y), b[1] - w * (y + 0.6 * x), -0.2]]];
      }));
    }
    const here = along(s, s.path, u);
    const at = place(here, 0.1);
    const f = force(s, here.x, here.y, here.t);
    const size = hypot(f.x, f.y);
    for (const [k, arrow] of Object.entries(h.push)) {
      if (k !== s.field) arrow.hide();
      else arrow.set(v3(...at), v3(f.x / (size || 1), f.y / (size || 1), 0), s.field === 'spring' || s.field === 'swirl' ? (1.25 * size) / big : 0.95, `${fmt(size, 3)} N`, v3(0.55, -0.12, 0));
    }
    const o = place({ x: 0, y: 0 });
    const L = hypot(at[0] - o[0], at[1] - o[1]);
    const [ex, ey] = L > 1e-6 ? [(at[0] - o[0]) / L, (at[1] - o[1]) / L] : [1, 0];
    h.coil.draw(...(s.field === 'spring' ? [Array.from({ length: 49 }, (_, i) => { const w = i < 3 || i > 45 ? 0 : 0.1 * sin((i * PI) / 2); return [o[0] + ((ex * L * i) / 48) - ey * w, o[1] + ((ey * L * i) / 48) + ex * w, 0.02]; })] : []));
    stage.show(tags.O, s.field === 'spring' || s.field === 'swirl');
    tags.O.position.set(o[0] + 0.35, o[1] - 0.22, 0);
    stage.say(tags.seen, SEEN[s.field]);
    tags.seen.position.set(-2.2, 4.0, 0);

    // The work so far on each path, against the share of the path travelled.
    const works = (id, n) => Array.from({ length: n }, (_, i) => along(s, id, i / (n - 1)).W);
    const mine = works(s.path, N);
    const rest = ids.map((id) => works(id, FAR));
    const all = [0, ...mine, ...rest.flat()];
    const span = max(1e-6, max(...all) - min(...all));
    win.fit({ x: [0, 1], y: [min(...all) - 0.08 * span, max(...all) + 0.08 * span] });
    win.face(ctx);
    h.others.forEach((q, i) => {
      const on = ids[i] !== s.path;
      q.line.line.visible = q.dot.visible = q.here.visible = on;
      stage.show(q.end, on);
      if (!on) return;
      q.line.draw((j, e) => [win.X(e), win.Y(rest[i][j]), 0.01]);
      const w = along(s, ids[i], u);
      q.dot.position.set(win.X(u), win.Y(w.W), 0.03);
      q.here.position.set(...place(w, 0.04));
      const same = [c.Wcorner, c.Warc].every((w) => abs(w - c.Wstraight) < 0.01 * span);
      stage.show(q.end, !same || i === ids.findIndex((id) => id !== s.path));
      stage.say(q.end, same ? 'all three' : SHORT[ids[i]]);
      q.end.center.set(0, 0.5);
      q.end.position.set(win.X(1) + 0.12, win.Y(rest[i].at(-1)), 0);
    });
    const Y = (e) => { const j = min(N - 2, Math.floor(e * (N - 1))); return mine[j] + (e * (N - 1) - j) * (mine[j + 1] - mine[j]); };
    h.curve.past.draw((_, e) => [win.X(e * u), win.Y(Y(e * u)), 0.03]);
    h.curve.ahead.draw((_, e) => [win.X(u + e * (1 - u)), win.Y(Y(u + e * (1 - u))), 0.02]);
    h.curve.dot.position.set(win.X(u), win.Y(here.W), 0.05);
    stage.say(tags.now, `${fmt(here.W, 3)} J`);
    tags.now.position.set(win.X(u) + 0.1, win.Y(here.W) + 0.32, 0);
    tags.hint.position.set(1.7, 4.0, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law: () => [
    String.raw`W = \int_A^B \vec F\cdot d\vec r`,
    String.raw`\text{conservative: } W_{A\to B} = U_A - U_B,\qquad \oint \vec F\cdot d\vec r = 0`,
  ],
  readoutCells(state, computed) {
    return [
      ['Work along this path', `${fmt(computed.W)} J`],
      ['Length of the path', `${fmt(computed.L)} m`],
      ['Straight from A to B', `${fmt(computed.Wstraight)} J`],
      ['Up, then across', `${fmt(computed.Wcorner)} J`],
      ['Half-circle', `${fmt(computed.Warc)} J`],
    ];
  },
  coach(state, computed) {
    const same = Math.abs(computed.Wstraight - computed.Warc) < 1e-6 * Math.max(1, Math.abs(computed.Warc)) && Math.abs(computed.Wcorner - computed.Warc) < 1e-6 * Math.max(1, Math.abs(computed.Warc));
    return {
      title: same ? 'Three paths, one answer' : 'The work depends on the path',
      body: [
        String.raw`The work of a force along a path adds up $\vec F\cdot d\vec r$ over every small step. Only the part of the force along the step counts. The three gray paths all join A to B.`,
        same
          ? String.raw`All three paths give $${fmt(computed.W, 4)}$ J. That is what makes a force conservative: its work depends only on the ends. So a potential energy can be defined, with $W_{A\to B} = U_A - U_B$.`
          : String.raw`The straight line gives $${fmt(computed.Wstraight, 4)}$ J and the half-circle $${fmt(computed.Warc, 4)}$ J. A force whose work depends on the path is not conservative, and has no potential energy.`,
        String.raw`<b>What the model leaves out.</b> For friction, read the picture as a level floor seen from above; friction has one fixed size, $\mu mg$. The swirl is a made-up field: a stirred fluid pushes this way, but its push also depends on how fast the body moves.`,
      ],
    };
  },
});

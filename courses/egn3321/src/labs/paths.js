/**
 * Shows stored energy as a landscape over a board. A puck lies on the board, tied by a spring to a nail in its middle.
 * Each place has one height, so the work of the weight and the spring between two places is a drop in height and
 * no route can change it. Friction is not on the map: it stands on the route as a red wall that grows with every
 * metre. Pull the two yellow dots to draw another route. The second picture lays the route out straight.
 *
 * compute() reads heights at the two ends and the length of the route. verify() adds up F · dr along the route
 * from the forces, and never uses a height.
 */
import { boardField, lengthOf, routeRun, workOf } from '@flux/subjects/mechanics/board.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { clock, runOn } from '@flux/shells/scene/clock.js';
import { createLandscape } from '@flux/shells/scene/landscape.js';
import { signed, steady } from '@flux/shells/scene/number.js';
import { CSS, M, THREE, createStage, grip, iron, steel } from '@flux/shells/scene/stage.js';
import { createWindow, roundTicks } from '@flux/shells/scene/window.js';
import { defineScene, term, total } from '../scene/lab.js';
import { createArea, createLink, take } from '@flux/shells/scene/parts.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { fig } from '../ui/format.js';

const { abs, max, min, round } = Math;
const N = 240;
const FAR = 30;
const [WIDE, TALL] = [1.2, 0.9]; // half the board, in metres
const base = { mass: 1.2, k: 20, rest: 0.4, tilt: 30, mu: 0, ax: -0.9, ay: 0.4, bx: 0.8, by: -0.3, px: -0.35, py: 0.7, qx: 0.6, qy: 0.6, one: false, loop: false, t: 0 };
const scenarios = [
  { id: 'smooth', short: 'No friction', name: 'A puck on a tilted board, tied by a spring', ...base },
  { id: 'rough', short: 'With friction', name: 'The same board, and the puck drags', ...base, mu: 0.25 },
  { id: 'loop', short: 'There and back', name: 'Round a loop, back to the start', ...base, mu: 0.25, loop: true, bx: -0.9, by: 0.4, px: 0.5, py: 0.75, qx: 0.5, qy: -0.5 },
  { id: 'weight', short: 'Weight only', name: 'No spring: only the tilt', ...base, k: 0, mu: 0.25 },
];
const fieldOf = (s) => boardField({ mass: s.mass, k: s.k, rest: s.rest, tilt: s.tilt, mu: s.mu });
const routeOf = (s) => [[s.ax, s.ay], [s.px, s.py], ...(s.one ? [] : [[s.qx, s.qy]]), s.loop ? [s.ax, s.ay] : [s.bx, s.by]];
const straightOf = (s) => [[s.ax, s.ay], s.loop ? [s.ax, s.ay] : [s.bx, s.by]];
const end = (s) => max(lengthOf(routeOf(s)), 1e-6);
const time = clock({ end });
const pace = (s) => { s.run.speed = end(s) / 7; };

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, {
    x: { name: 'across the board', unit: 'm', at: [-3.9, 3.9] },
    y: { name: 'energy', unit: 'J', color: CSS.blue, at: [-1.9, 1.9], n: 4 },
    z: { name: 'up the board', unit: 'm', at: [2.925, -2.925], n: 4 },
  });
  const flat = createWindow(stage, { x: { name: 'distance along the route', unit: 'm', at: [FAR - 4.5, FAR + 4.5] }, y: { name: 'energy', unit: 'J', at: [-2.7, 2.7] } });
  const dot = (r, color, answer = false) => { const o = stage.add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color })), answer); o.renderOrder = 8; return o; };
  const ends = [dot(0.1, M.white), dot(0.1, M.white)];
  const knots = [dot(0.12, M.yellow), dot(0.12, M.yellow)];
  const nail = stage.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 20), iron()));
  const puck = stage.add(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 36), steel()));
  const trace = createTrace(stage, N + 1, M.yellow);
  trace.dot.visible = false;
  const tag = (rank, more = {}) => stage.tag('', { cls: 'part', rank, ...more });
  return {
    stage, win, flat, ends, knots, nail, puck, trace,
    land: createLandscape(stage, win, { nx: 60, nz: 45, answer: true }),
    wall: createArea(stage, { n: N, color: M.red, opacity: 0.4 }), rim: createLines(stage, { color: M.red, width: 2, opacity: 0.8, answer: true, most: N + 1 }),
    direct: createLines(stage, { width: 1.8, opacity: 0.55, answer: true, most: 100 }),
    floor: createLines(stage, { color: M.yellow, width: 2, opacity: 0.55 }),
    spring: createLines(stage, { color: M.gold, width: 1.8, opacity: 0.85 }), drop: createLink(stage, { width: 1.2, opacity: 0.4 }),
    // The route laid out straight.
    own: createTrace(stage, N + 1, M.blue), other: createLines(stage, { width: 2, opacity: 0.6, answer: true, most: 120 }), same: createLines(stage, { color: M.blue, width: 1.6, opacity: 0.6, answer: true }),
    lost: createArea(stage, { n: N, color: M.red, opacity: 0.4 }), spare: createLines(stage, { color: M.red, width: 1.8, opacity: 0.6, answer: true, most: 120 }),
    grips: { a: grip(ends[0], 0.4), b: grip(ends[1], 0.4), p: grip(knots[0], 0.45), q: grip(knots[1], 0.45), puck: grip(puck, 0.4) },
    tags: {
      a: tag(8, { given: true }), b: tag(8, { given: true }), nail: tag(4, { given: true }), now: tag(9, { answer: true, color: CSS.blue }), lost: tag(9, { answer: true, color: CSS.red }), direct: tag(5, { answer: true }),
      own: tag(9, { answer: true, color: CSS.blue }), other: tag(6, { answer: true }), same: tag(7, { answer: true, color: CSS.blue }), ownLost: tag(8, { answer: true, color: CSS.red }), otherLost: tag(7, { answer: true, color: CSS.red }),
      hint: stage.tag('Pull a yellow dot', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}
const J = (E) => `${signed(E)} J`;
/** Nothing to draw. */
const GONE = [];

export default defineScene({
  id: 'paths', exam: 'u3', title: 'Paths', hint: 'Pull a yellow dot to draw another route.', gapLimit: 1e-6, scenarios,
  scene: {
    views: {
      space: { label: '3D', dir: [0.42, 0.62, 0.86], at: [0, -0.35, 0.1], w: 5.9, h: 4.3 },
      above: { label: 'Map', flat: true, dir: [0, 1, 0.001], at: [-0.1, 0, 0.2], w: 5, h: 4 },
      along: { label: 'Along the route', flat: true, dir: [0, 0, 1], at: [FAR - 0.1, -0.2, 0], w: 5.6, h: 3.9 },
    },
    hand: {
      parts: (h) => [
        { grip: h.grips.p, axis: 'xz', key: 'p' }, { grip: h.grips.q, axis: 'xz', key: 'q' }, { grip: h.grips.a, axis: 'xz', key: 'a' }, { grip: h.grips.b, axis: 'xz', key: 'b' },
        { grip: h.grips.puck, track: (o) => ({ points: o.path, i: o.now }) }, { grip: h.own.dot, axis: 'x', scrub: true },
      ],
      down(s, h, { key }) { take(s, h); h.drew = !!key; },
      move(s, h, at, { key, scrub }) {
        if (key) {
          const pin = (v, m) => round(min(m, max(-m, v)) * 100) / 100;
          s[`${key}x`] = pin(h.win.inv('x', at.x), WIDE);
          s[`${key}y`] = pin(h.win.inv('z', at.z), TALL);
          s.t = end(s);
        } else s.t = scrub ? min(end(s), max(0, h.flat.inv('x', at))) : (at / N) * end(s);
      },
      up(s, h) { h.held = false; if (h.drew) { pace(s); runOn(s); } h.drew = false; },
    },
  },
  sliders: [
    ['tilt', 'Tilt of the board β (°)', [0, 90, 1]], ['mu', 'Friction μₖ', [0, 0.6, 0.01], CSS.red], ['mass', 'Mass (kg)', [0.2, 3, 0.1], CSS.blue],
    ['k', 'Spring k (N/m)', [0, 60, 1], CSS.gold], ['rest', 'Relaxed length of the spring (m)', [0, 1, 0.05], CSS.gold],
  ],
  hidden: (s, key) => key === 'rest' && !s.k,
  note: 'Height is stored energy. The red wall is what friction has taken so far.',
  ...time,
  pace,
  sweep: () => ({ key: 'mass', lo: 0.2, hi: 3 }),
  compute(s) {
    const f = fieldOf(s);
    const r = routeRun(f, routeOf(s), 2);
    const [A, B] = straightOf(s);
    const t = min(max(s.t, 0), r.length);
    const [x, y] = r.at(t);
    const straight = lengthOf([A, B]);
    const [VA, VB] = [f.V(...A), f.V(...B)];
    return {
      t, tEnd: r.length, x, y, V: f.V(x, y), VA, VB, length: r.length, straight, drag: f.friction, normal: f.normal, lost: f.friction * t,
      weight: f.weight(...A) - f.weight(...B), spring: f.spring(...A) - f.spring(...B), work: VA - VB,
      friction: -f.friction * r.length, frictionStraight: -f.friction * straight, all: VA - VB - f.friction * r.length, allStraight: VA - VB - f.friction * straight,
      hand: VB - VA + f.friction * r.length,
    };
  },
  verify(s, c) {
    const f = fieldOf(s);
    const [own, other] = [workOf(f, routeOf(s)), workOf(f, straightOf(s))];
    const size = abs(c.VA) + abs(c.VB) + abs(c.friction) + 1;
    return max(abs(own.kept - c.work), s.loop ? 0 : abs(other.kept - c.work), abs(own.friction - c.friction), abs(other.friction - c.frictionStraight), abs(c.weight + c.spring - c.work)) / size;
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, flat, tags } = h;
    const f = fieldOf(s);
    const route = routeOf(s);
    const r = routeRun(f, route, N);
    const t = ctx.blind ? 0 : c.t;
    const i = min(N, round((t / r.length) * N));
    h.now = i;

    // The board and its heights. Taller than the routes need, so that the shape shows.
    const key = [s.mass, s.k, s.rest, s.tilt].join();
    if (key !== h.key) {
      h.key = key;
      const all = Array.from({ length: 25 * 19 }, (_, n) => f.V(-WIDE + ((n % 25) / 24) * 2 * WIDE, -TALL + (Math.floor(n / 25) / 18) * 2 * TALL));
      h.span = [min(...all), max(...all)];
    }
    const tops = r.V.map((V, n) => V + f.friction * r.s[n]);
    const lone = c.V + f.friction * t;
    const roof = max(h.span[1], ...tops, h.span[0] + 1);
    const depth = roof - h.span[0];
    win.fit({ x: [-WIDE, WIDE], z: [-TALL, TALL], y: h.held && h.drew ? [win.goal.y[0], max(win.goal.y[1], roof)] : [h.span[0] - 0.02 * depth, roof] }, !h.seen);
    const seen = win.face(ctx);
    const { X, Y, Z } = win;
    const levels = roundTicks(h.span[0], h.span[1], 12).list;
    h.land.draw([key, ...win.goal.y].join(), (x, y) => f.V(x, y), levels, seen.moved);
    h.land.skin.visible = h.land.lines.visible = true;
    const low = win.at.y[0];
    const up = ctx.blind ? () => low + 0.03 : (V) => Y(V) + 0.03;
    const places = r.s.map((u) => r.at(u));
    const spots = places.map(([x, y], n) => [X(x), up(r.V[n]), Z(y)]);
    h.path = spots.map((p) => new THREE.Vector3(...p));
    h.trace.draw(spots, i);
    h.trace.dot.visible = false;
    const floor = route.map(([x, y]) => [X(x), low + 0.01, Z(y)]);
    h.floor.draw(floor);
    h.floor.o.material.opacity = ctx.blind ? 0.9 : 0.2;
    const height = (n) => Y(r.V[n] + f.friction * r.s[n]) + 0.03;
    h.wall.draw((q) => { const n = round(q * i); const [x, y, z] = spots[n]; return [x, y, f.friction ? height(n) : y, z]; });
    h.wall.mesh.visible = f.friction > 0;
    h.rim.draw(f.friction && i > 0 ? spots.slice(0, i + 1).map(([x, , z], n) => [x, height(n), z]) : GONE);
    const [A, B] = straightOf(s);
    const cut = Array.from({ length: 61 }, (_, n) => [0, 1].map((j) => A[j] + (n / 60) * (B[j] - A[j])));
    h.direct.draw(s.loop ? GONE : cut.filter((_, n) => n % 2 === 0).map(([x, y]) => [X(x), Y(f.V(x, y)) + 0.03, Z(y)]));

    // The puck, its spring, the ends and the two dots to pull.
    const [px, py] = r.at(t);
    const here = [X(px), up(f.V(px, py)), Z(py)];
    h.puck.position.set(here[0], here[1] + 0.05, here[2]);
    h.nail.position.set(X(0), (low + max(low + 0.1, here[1])) / 2 + 0.15, Z(0));
    h.nail.scale.y = max(0.2, here[1] - low + 0.3);
    h.nail.visible = s.k > 0;
    const tie = [X(0), here[1] + 0.06, Z(0)];
    const L = Math.hypot(here[0] - tie[0], here[2] - tie[2]) || 1;
    const side = [-(here[2] - tie[2]) / L, (here[0] - tie[0]) / L];
    h.spring.draw(s.k ? Array.from({ length: 27 }, (_, n) => { const q = n / 26; const w = n < 2 || n > 24 ? 0 : n % 2 ? 0.08 : -0.08; return [tie[0] + q * (here[0] - tie[0]) + w * side[0], tie[1], tie[2] + q * (here[2] - tie[2]) + w * side[1]]; }) : GONE);
    h.drop.set(here, [here[0], low, here[2]]);
    h.drop.o.visible = !seen.above;
    const put = (o, x, y) => o.position.set(X(x), up(f.V(x, y)) + 0.02, Z(y));
    put(h.ends[0], s.ax, s.ay);
    put(h.ends[1], s.bx, s.by);
    put(h.knots[0], s.px, s.py);
    put(h.knots[1], s.qx, s.qy);
    h.ends[1].visible = !s.loop;
    h.knots[1].visible = !s.one;
    for (const [k, o] of [['a', h.ends[0]], ['b', h.ends[1]], ['p', h.knots[0]], ['q', h.knots[1]]]) h.grips[k].visible = !ctx.blind && o.visible;
    const lift = seen.above ? [0, 0, -0.32] : [0, 0.36, 0];
    const near = (o, at, by = lift) => o.position.set(at.x + by[0], at.y + by[1], at.z + by[2]);
    stage.say(tags.a, s.loop ? 'start and end' : `A ${ctx.blind ? '' : J(c.VA)}`.trim());
    near(tags.a, h.ends[0].position);
    stage.say(tags.b, `B ${ctx.blind ? '' : J(c.VB)}`.trim());
    near(tags.b, h.ends[1].position);
    stage.show(tags.b, !s.loop);
    stage.show(tags.a, true);
    stage.say(tags.nail, 'nail');
    tags.nail.position.set(X(0) + 0.35, low, Z(0) + 0.2);
    stage.show(tags.nail, s.k > 0 && ctx.blind);
    const scale = depth / 4;
    const right = seen.above ? [0.75, 0, 0] : [0.7, 0.05, 0];
    stage.say(tags.now, `${steady(c.V, scale)} J`);
    near(tags.now, h.puck.position, right);
    stage.show(tags.now, t > 0.04 * r.length && t < 0.97 * r.length);
    stage.say(tags.lost, `${steady(c.lost, scale)} J to friction`);
    tags.lost.position.set(here[0] + (seen.above ? 0.9 : 1.15), Y(lone) + (seen.above ? 0 : 0.2), here[2] + (seen.above ? 0.36 : 0));
    stage.show(tags.lost, f.friction > 0 && t > 0.12 * r.length);
    stage.say(tags.direct, 'straight');
    const m = cut[30];
    tags.direct.position.set(X(m[0]), Y(f.V(...m)) + (seen.above ? 0 : -0.22), Z(m[1]) + 0.25);
    stage.show(tags.direct, !s.loop && c.length > 1.1 * c.straight);
    near(tags.hint, h.knots[0].position, seen.above ? [0.2, 0, -0.62] : [0, 0.8, 0]);
    stage.show(tags.hint, h.offered && !ctx.blind);

    drawAlong(s, c, ctx, { f, r, i, t, cut, scale });
    h.seen = true;
    return [{ object: h.puck, r: 0.12 }];
  },
  law: () => [String.raw`\textcolor{#58c4dd}{U_{A\to B}=V_A-V_B}`, String.raw`\textcolor{#fc6255}{U_f=-\mu_k\,mg\cos\beta\;\ell}`],
  liveRows: (s, c) => term('weight’s work', J(c.weight), CSS.blue) + (s.k ? term('spring’s work', J(c.spring), CSS.gold) : '') + term('the two together', J(c.work)) + term('length of the route', `${fig(c.length)} m`) + term('friction’s work', J(c.friction), CSS.red) + (s.loop ? '' : term('friction, straight', J(c.frictionStraight), CSS.red)) + total('all the work', J(c.all)),
  coach(s, c) {
    if (s.loop) return { title: 'Back at the same height', body: `The loop ends where it began, so the weight and the spring give back all they took. Friction does not. It takes ${fig(-c.friction)} J over ${fig(c.length)} m, whichever way you go round.` };
    if (!c.drag) return { title: 'Only the two ends count', body: `A is at ${J(c.VA)} and B at ${J(c.VB)}. The weight and the spring do ${J(c.work)} on every route you can draw between them.` };
    return { title: 'A longer route costs more', body: `Friction takes ${fig(c.drag)} J for each metre: ${fig(-c.friction)} J on this route against ${fig(-c.frictionStraight)} J on the straight one. The weight and the spring do ${J(c.work)} on both.` };
  },
});

/** Your route and the straight one, each laid out by distance. They start and end at the same two heights. */
function drawAlong(s, c, ctx, { f, r, i, t, cut, scale }) {
  const h = ctx.handle;
  const { stage, flat, tags } = h;
  const long = max(r.length, c.straight);
  const other = cut.map((p, n) => [(n / 60) * c.straight, f.V(...p)]);
  const tops = [...r.V.map((V, n) => V + f.friction * r.s[n])];
  const all = [...r.V, ...other.map((o) => o[1]), ...tops, 0];
  const [lo, hi] = [min(...all), max(...all)];
  const pad = 0.12 * (hi - lo || 1);
  flat.fit({ x: [0, 1.06 * long], y: [lo - (lo < 0 ? pad : 0), hi + 1.6 * pad] }, !h.seen);
  flat.face({ ...ctx, camera: LOOK, controls: AIM });
  const [X, Y] = [flat.X, flat.Y];
  h.own.draw(r.s.map((u, n) => [X(u), Y(r.V[n]), 0.05]), i);
  const straight = !s.loop && c.length > 1.02 * c.straight;
  h.other.draw(straight ? other.map(([u, V]) => [X(u), Y(V), 0.03]) : GONE);
  h.spare.draw(straight && f.friction ? other.map(([u, V]) => [X(u), Y(V + f.friction * u), 0.03]) : GONE);
  h.lost.draw((q) => { const n = round(q * i); return [X(r.s[n]), Y(r.V[n]), Y(r.V[n] + f.friction * r.s[n]), 0.02]; });
  h.lost.mesh.visible = f.friction > 0;
  h.same.draw(...Array.from({ length: 24 }, (_, n) => [[X((n / 24) * 1.06 * long), Y(c.VB)], [X(((n + 0.5) / 24) * 1.06 * long), Y(c.VB)]]));
  stage.say(tags.same, s.loop ? `back at ${J(c.VB)}` : `both end at ${J(c.VB)}`);
  tags.same.position.set(X(long) - 0.55, Y(c.VB) - 0.28, 0.1);
  stage.say(tags.own, `${steady(c.V, scale)} J`);
  tags.own.position.set(X(t) + 0.5, Y(c.V) - 0.3, 0.1);
  stage.show(tags.own, t < 0.9 * r.length);
  const show = f.friction > 0;
  stage.say(tags.ownLost, `${steady(c.lost, scale)} J to friction`);
  tags.ownLost.position.set(min(X(t) + 0.5, FAR + 3.6), Y(c.V + f.friction * t) + 0.42, 0.1);
  stage.show(tags.ownLost, show && t > 0.12 * r.length);
  stage.say(tags.other, 'the straight route');
  const m = other[16];
  tags.other.position.set(X(m[0]) - 0.35, Y(m[1]) - 0.42, 0.1);
  stage.show(tags.other, straight);
  stage.say(tags.otherLost, `${fig(-c.frictionStraight)} J on the straight`);
  tags.otherLost.position.set(X(c.straight) + 0.95, Y(c.VB - c.frictionStraight) + 0.05, 0.1);
  stage.show(tags.otherLost, show && straight);
}
// The flat picture is always read from the front, whichever way the board is turned.
const LOOK = new THREE.PerspectiveCamera();
LOOK.position.set(0, 0, 10);
LOOK.updateMatrixWorld();
const AIM = { target: new THREE.Vector3() };

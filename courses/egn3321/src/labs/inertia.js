/**
 * Shows the inertia of a body about every axis at once. The body lies on the floor and the bowl above it is the
 * inertia about each place: IG + m d². Its lowest point stands over the mass centre, whatever the shape. The yellow
 * post is the axis. It walks across the body, or goes where you put it.
 *
 * compute() adds the parts, each with its own md². verify() adds r² dm over thousands of small masses.
 */
import { bodyOf, inertiaAt, inertiaBySum } from '@flux/subjects/mechanics/kinetics-runs.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { clock } from '@flux/shells/scene/clock.js';
import { CSS, M, THREE, createStage, grip, steel } from '@flux/shells/scene/stage.js';
import { createWindow, roundTicks } from '@flux/shells/scene/window.js';
import { WALK, axisTo, half, xAt } from '../scene/axis.js';
import { createBowl } from '../scene/bowl.js';
import { defineScene, term, total } from '../scene/lab.js';
import { createLink, take } from '@flux/shells/scene/parts.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { fig } from '../ui/format.js';

const { PI, abs, cos, max, min, round, sin } = Math;
const N = 160;
const T = WALK;
const FAR = 30;
const base = { ay: 0, t: 0 };
const scenarios = [
  { id: 'rod', short: 'A rod', name: 'A slender rod', kind: 'rod', mass: 6, length: 2, ...base },
  { id: 'hoop', short: 'A hoop', name: 'A hoop', kind: 'hoop', mass: 2, radius: 0.5, ...base },
  { id: 'disk', short: 'A disk', name: 'A solid disk', kind: 'disk', mass: 2, radius: 0.5, ...base },
  { id: 'sphere', short: 'A ball', name: 'A solid ball', kind: 'sphere', mass: 2, radius: 0.5, ...base },
  { id: 'plate', short: 'Plate and disk', name: 'A plate with a disk fixed to it', kind: 'plate', plateM: 5, plateW: 0.6, plateH: 0.4, diskM: 2, diskR: 0.1, diskX: 0.2, ...base },
  { id: 'hole', short: 'With a hole', name: 'A disk with a hole cut in it', kind: 'hole', mass: 12, radius: 0.3, holeR: 0.1, holeX: 0.12, ...base },
];
const KEYS = { rod: ['mass', 'length'], plate: ['plateM', 'plateW', 'plateH', 'diskM', 'diskR', 'diskX'], hole: ['mass', 'radius', 'holeR', 'holeX'] };
const keysOf = (s) => KEYS[s.kind] || ['mass', 'radius'];
const floorOf = (s) => { const w = (s.kind === 'rod' ? 3.25 : 3.6) * half(s); return { x: [-w / 2, w / 2], z: [-0.375 * w, 0.375 * w] }; };
/** The bowl's height in view. The three round bodies share one, so that their bowls compare. */
function topOf(s) {
  const b = bodyOf(['hoop', 'disk', 'sphere'].includes(s.kind) ? { ...s, kind: 'hoop' } : s);
  return 1.1 * (b.IG + b.m * (1.12 * half(s)) ** 2);
}

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, {
    x: { name: 'x', unit: 'm', at: [-3.9, 3.9] }, y: { name: 'I', unit: 'kg·m²', color: CSS.teal, at: [-1.8, 1.9], n: 4 }, z: { name: 'y', unit: 'm', at: [2.925, -2.925], n: 4 },
  });
  const flat = createWindow(stage, { x: { name: 'from the mass centre', unit: 'm', at: [FAR - 4.2, FAR + 4.2] }, y: { name: 'I', unit: 'kg·m²', color: CSS.teal, at: [-2.6, 2.5] } });
  const solid = (g, color = 0x646b72) => { const o = stage.add(new THREE.Mesh(g, steel())); o.material.color.set(color); return o; };
  const dot = (r, color, answer = false) => { const o = stage.add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color })), answer); o.renderOrder = 8; return o; };
  const disk = () => { const g = new THREE.CylinderGeometry(1, 1, 1, 72); return g; };
  const line = (color, width, opacity, answer = true) => createLines(stage, { color, width, opacity, answer, most: 180 });
  const post = (color, width = 4) => createLink(stage, { color, width, opacity: 1 });
  const mark = dot(0.12, M.yellow);
  const tag = (rank, more = {}) => stage.tag('', { cls: 'part', rank, ...more });
  return {
    stage, win, flat, mark, centre: dot(0.1, M.teal, true), tip: dot(0.1, M.yellow, true),
    box: solid(new THREE.BoxGeometry(1, 1, 1)), hoop: solid(new THREE.TorusGeometry(1, 0.045, 14, 90)), disk: solid(disk()), ball: solid(new THREE.SphereGeometry(1, 48, 32)), extra: solid(disk(), 0x8d979d), holed: solid(new THREE.BufferGeometry()),
    bowl: createBowl(stage, win), trace: createTrace(stage, N + 1, M.yellow),
    // The axis stands in two parts: IG in teal, then md² in yellow.
    posts: [post(M.teal), post(M.yellow)], flatPosts: [post(M.teal, 5), post(M.yellow, 5)], level: line(M.teal, 1.8, 0.7), curve: line(M.white, 3, 0.9), spot: dot(0.12, M.yellow, true),
    arm: line(M.yellow, 1.6, 0.8), ring: line(M.teal, 1.8, 0.75), pull: grip(mark, 0.5),
    tags: {
      I: tag(9, { answer: true, color: CSS.yellow }), low: tag(7, { answer: true, color: CSS.teal }), k: tag(6, { answer: true, color: CSS.teal }), d: tag(6, { given: true }),
      own: tag(8, { answer: true, color: CSS.teal }), shift: tag(8, { answer: true, color: CSS.yellow }), hint: stage.tag('Move the axis', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}
const unit = (I) => `${fig(I)} kg·m²`;

export default defineScene({
  id: 'inertia', exam: 'u6', title: 'Inertia', hint: 'Pull the yellow axis anywhere on the body.', gapLimit: 1e-3, scenarios,
  scene: {
    views: {
      space: { label: '3D', dir: [0.42, 0.62, 0.9], at: [0, -0.3, 0.1], w: 5.8, h: 4.3 },
      above: { label: 'The body', flat: true, dir: [0, 1, 0.001], at: [-0.1, 0, 0.2], w: 5, h: 4 },
      along: { label: 'Against distance', flat: true, dir: [0, 0, 1], at: [FAR - 0.1, -0.25, 0], w: 5.3, h: 3.8 },
    },
    hand: {
      parts: (h) => [{ grip: h.pull, axis: 'xz' }],
      down(s, h) { take(s, h); },
      move(s, h, at) {
        const { win } = h;
        const [x, y] = [win.inv('x', at.x), win.inv('z', at.z)];
        const R = half(s);
        // It settles on the body's middle line, so that the plain cases are easy to find.
        const step = R / 50;
        axisTo(s, round(x / step) * step, abs(y) < 0.05 * R ? 0 : round(min(1, max(-1, y / R)) * 50) / 50 * R * (s.kind === 'rod' ? 0.7 : 1));
      },
      up(s, h) { h.held = false; },
    },
  },
  sliders: [
    ['ax', 'Axis, right of the middle (m)', (s) => [-half(s), half(s), half(s) / 100], CSS.yellow], ['ay', 'Axis, above the middle (m)', (s) => [-half(s), half(s), half(s) / 100], CSS.yellow],
    ['mass', 'Mass (kg)', [0.5, 16, 0.5]], ['length', 'Length (m)', [0.5, 3.2, 0.1]], ['radius', 'Radius (m)', [0.2, 0.8, 0.05]],
    ['holeR', 'Radius of the hole (m)', (s) => [0.02, 0.6 * s.radius, 0.01]], ['holeX', 'The hole, right of the middle (m)', (s) => [0, max(0, 0.98 * s.radius - s.holeR), 0.01]],
    ['plateM', 'Plate (kg)', [1, 10, 0.5]], ['plateW', 'Plate width (m)', [0.3, 1, 0.05]], ['plateH', 'Plate height (m)', [0.1, 0.7, 0.05]], ['diskM', 'Disk (kg)', [0, 6, 0.5]], ['diskR', 'Disk radius (m)', [0.02, 0.15, 0.01]], ['diskX', 'The disk, right of the middle (m)', (s) => [0, s.plateW / 2, 0.01]],
  ],
  get: (s, key) => (key === 'ax' ? Number(xAt(s).toFixed(6)) : s[key]),
  set(s, key, v) {
    const x = xAt(s);
    if (key === 'ax') axisTo(s, v, s.ay);
    else { s[key] = v; axisTo(s, x, s.ay); }
  },
  hidden: (s, key) => !['ax', 'ay'].includes(key) && !keysOf(s).includes(key),
  note: 'The teal part of the post is the inertia about the mass centre. The yellow part is md². The teal ring is as far out as all the mass would have to sit: the radius of gyration k.',
  ...clock({ end: () => T, watch: T }),
  sweep: () => ({ key: 'ay', lo: -0.3, hi: 0.3 }),
  compute(s) {
    const b = bodyOf(s);
    const p = [xAt(s), s.ay];
    const q = inertiaAt(b, p);
    const round3 = keysOf(s).length === 2 && s.kind !== 'rod' ? Object.fromEntries(['hoop', 'disk', 'sphere'].map((kind) => [kind, bodyOf({ ...s, kind }).IG])) : {};
    return {
      t: s.t, tEnd: T, x: p[0], y: p[1], I: q.I, IG: b.IG, shift: q.I - b.IG, d: q.d, k: q.k, m: b.m, gx: b.G[0], gy: b.G[1], kG: inertiaAt(b, b.G).k,
      center: b.IG, end: s.kind === 'rod' ? inertiaAt(b, [s.length / 2, 0]).I : null, ...round3, which: 'hoop',
      parallel: q.rows[1]?.shift ?? 0, part: q.rows[1] ? q.rows[1].own + q.rows[1].shift : 0, first: q.rows[0].own + q.rows[0].shift, removed: s.kind === 'hole' ? -b.parts[1].m : 0,
    };
  },
  verify(s, c) {
    const by = inertiaBySum(bodyOf(s), [c.x, c.y], 160);
    // And by the theorem from the mass centre, against the sum of the parts.
    return max(abs(by - c.I), abs(c.IG + c.m * c.d ** 2 - c.I)) / c.I;
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, flat, tags } = h;
    const b = bodyOf(s);
    const top = topOf(s);
    if (!h.held) win.fit({ ...floorOf(s), y: [0, top] }, h.kind !== s.kind);
    const face = win.face(ctx);
    const { X, Y, Z } = win;
    const low = win.at.y[0];
    const U = (win.at.x[1] - win.at.x[0]) / (win.goal.x[1] - win.goal.x[0]);
    const on = ([x, y], up = 0) => [X(x), low + up, Z(y)];

    // The body, lying on the floor.
    const show = { rod: [h.box], hoop: [h.hoop], disk: [h.disk], sphere: [h.ball], plate: [h.box, h.extra], hole: [h.holed] }[s.kind];
    for (const o of [h.box, h.hoop, h.disk, h.ball, h.extra, h.holed]) o.visible = show.includes(o);
    if (s.kind === 'rod') { h.box.scale.set(s.length * U, 0.12, 0.16); h.box.position.set(...on([0, 0], 0.06)); }
    if (s.kind === 'plate') { h.box.scale.set(s.plateW * U, 0.1, s.plateH * U); h.box.position.set(...on([0, 0], 0.05)); h.extra.scale.set(s.diskR * U, 0.12, s.diskR * U); h.extra.position.set(...on([s.diskX, 0], 0.16)); h.extra.visible = s.diskM > 0; }
    if (s.kind === 'hoop') { h.hoop.scale.set(s.radius * U, s.radius * U, 1.4); h.hoop.rotation.x = PI / 2; h.hoop.position.set(...on([0, 0], 0.07)); }
    if (s.kind === 'disk') { h.disk.scale.set(s.radius * U, 0.12, s.radius * U); h.disk.position.set(...on([0, 0], 0.06)); }
    if (s.kind === 'sphere') { h.ball.scale.set(s.radius * U, 0.35, s.radius * U); h.ball.position.set(...on([0, 0], 0)); }
    if (s.kind === 'hole') {
      const key = [s.radius, s.holeR, s.holeX].join();
      if (h.cut !== key) {
        h.cut = key;
        const shape = new THREE.Shape().absarc(0, 0, s.radius, 0, 2 * PI);
        shape.holes.push(new THREE.Path().absarc(s.holeX, 0, s.holeR, 0, 2 * PI, true));
        h.holed.geometry.dispose();
        h.holed.geometry = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 48 });
      }
      h.holed.rotation.x = -PI / 2;
      h.holed.scale.set(U, U, 0.12);
      h.holed.position.set(...on([0, 0], 0));
    }

    h.bowl.draw(b.G, b.IG, b.m, roundTicks(0, top, 6).list);
    h.bowl.skin.visible = !face.above;
    const lift = 0.2;
    const p = [c.x, c.y];
    h.mark.position.set(...on(p, lift));
    h.pull.visible = !ctx.blind;
    h.mark.visible = true;
    h.centre.position.set(...on(b.G, lift));
    h.centre.visible = c.d * U > 0.16;
    h.arm.draw([on(b.G, lift), on(p, lift)]);
    const [x, , z] = on(p);
    if (face.above) for (const o of h.posts) o.hide(); else { h.posts[0].set([x, low, z], [x, Y(b.IG), z]); if (c.shift > 1e-4 * top) h.posts[1].set([x, Y(b.IG), z], [x, Y(c.I), z]); else h.posts[1].hide(); }
    h.tip.position.set(x, Y(c.I), z);
    h.tip.visible = !face.above;
    // Its walk, cut across the bowl.
    const walk = Array.from({ length: N + 1 }, (_, i) => { const u = xAt(s, (i / N) * T); return [X(u), face.above ? low + 0.05 : Y(inertiaAt(b, [u, s.ay]).I), Z(s.ay)]; });
    h.trace.draw(walk, (s.t / T) * N);
    h.trace.dot.visible = false;
    const around = Array.from({ length: 73 }, (_, i) => [c.x + c.k * cos((i * PI) / 36), c.y + c.k * sin((i * PI) / 36)]);
    const seen = ([u, v]) => u >= win.goal.x[0] && u <= win.goal.x[1] && v >= win.goal.z[0] && v <= win.goal.z[1];
    const chains = [[]];
    for (const q of around) if (seen(q)) chains.at(-1).push(on(q, 0.03)); else if (chains.at(-1).length) chains.push([]);
    h.ring.draw(...chains);

    stage.say(tags.I, unit(c.I));
    tags.I.position.set(x + (c.x > 0.6 * half(s) ? -0.95 : 0.95), Y(c.I) + 0.12, z);
    stage.show(tags.I, !face.above);
    stage.say(tags.low, 'mass centre');
    tags.low.position.set(X(b.G[0]), low + (face.above ? lift : 0.02), Z(b.G[1]) + 0.42);
    stage.show(tags.low, c.d * U > 0.9 || face.above);
    stage.say(tags.d, `${fig(c.d)} m`);
    tags.d.position.set((X(b.G[0]) + x) / 2, low + lift, (Z(b.G[1]) + z) / 2 - 0.32);
    stage.show(tags.d, face.above && c.d * U > 0.9 && !ctx.blind);
    stage.say(tags.k, `k ${fig(c.k)} m`);
    const edge = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([u, v]) => [c.x + 1.1 * c.k * u, c.y + 1.1 * c.k * v]).find(seen) || p;
    tags.k.position.set(...on(edge, 0.05));
    stage.show(tags.k, face.above);
    tags.hint.position.set(0, -1.2, 2.4);
    stage.show(tags.hint, h.offered && !ctx.blind);

    // The same numbers against distance from the mass centre.
    const far = half(s) * 1.15;
    flat.fit({ x: [0, far], y: [0, 1.05 * (b.IG + b.m * far * far)] }, h.kind !== s.kind);
    flat.face({ ...ctx, camera: LOOK, controls: AIM });
    const put = (d, I) => [flat.X(d), flat.Y(I), 0.05];
    h.curve.draw(Array.from({ length: 61 }, (_, i) => { const d = (far * i) / 60; return put(d, b.IG + b.m * d * d); }));
    h.level.draw([put(0, b.IG), put(far, b.IG)]);
    const here = min(c.d, far);
    h.flatPosts[0].set(put(here, 0), put(here, b.IG));
    if (c.shift > 1e-4 * top) h.flatPosts[1].set(put(here, b.IG), put(here, b.IG + b.m * here ** 2)); else h.flatPosts[1].hide();
    h.spot.position.set(...put(here, b.IG + b.m * here ** 2));
    const side = here > 0.7 * far ? -1 : 1;
    stage.say(tags.own, `about the mass centre ${fig(b.IG)}`);
    tags.own.position.set(FAR + (here > 0.5 * far ? -2.2 : 2.1), flat.Y(b.IG) - 0.28, 0.1);
    stage.say(tags.shift, `md² ${fig(c.shift)}`);
    tags.shift.position.set(flat.X(here) + 0.85 * side, (flat.Y(b.IG) + flat.Y(b.IG + b.m * here ** 2)) / 2 + 0.1, 0.1);
    stage.show(tags.shift, flat.Y(b.IG + b.m * here ** 2) - flat.Y(b.IG) > 0.9);
    h.kind = s.kind;
    return [];
  },
  law: () => [String.raw`I=\textcolor{#5cd0b3}{I_G}+\textcolor{#f4d345}{md^2}`, String.raw`I=mk^2`],
  liveRows(s, c) {
    const parts = s.kind === 'plate' ? term('the plate’s share', unit(c.first)) + term('the disk’s share', unit(c.part)) : s.kind === 'hole' ? term('with no hole', unit(c.first)) + term('the hole takes away', unit(-c.part)) : '';
    return parts + term('about the mass centre', unit(c.IG), CSS.teal) + term('from it to the axis', `${fig(c.d)} m`) + term('md²', unit(c.shift), CSS.yellow) + term('k', `${fig(c.k)} m`) + total('I', unit(c.I));
  },
  coach(s, c) {
    if (s.kind === 'rod') return { title: 'Four times harder from the end', body: `About its middle the rod has ${unit(c.IG)}. About an end it has ${unit(c.end)}. Nothing about the rod changed. Its mass is further from the axis, and distance counts squared.` };
    if (s.kind === 'plate') return { title: 'The lowest point is the mass centre', body: `Not the middle of the plate. The disk pulls the mass centre ${fig(c.gx)} m to the right, and the bowl goes with it. Parts add, but each must first be moved to the one axis.` };
    if (s.kind === 'hole') return { title: 'A hole is a part with negative mass', body: `It takes away ${fig(c.removed)} kg, with its own inertia and its own md². The mass centre moves ${fig(abs(c.gx))} m away from the hole, and the bowl’s lowest point moves with it.` };
    const say = { hoop: 'All of its mass is at the rim, so I = mR². No body of this mass and radius has more.', disk: 'Half of what the hoop has, ½mR², because most of its mass is nearer the middle.', sphere: 'Two fifths of mR², the least of the three. Much of a ball is close to its axis.' }[s.kind];
    return { title: 'The same bowl, set lower', body: `${say} About its middle it is ${unit(c.IG)}. The three bowls have one shape, because md² depends only on the mass.` };
  },
});
// The flat picture is always read from the front, whichever way the floor is turned.
const LOOK = new THREE.PerspectiveCamera();
LOOK.position.set(0, 0, 10);
LOOK.updateMatrixWorld();
const AIM = { target: new THREE.Vector3() };

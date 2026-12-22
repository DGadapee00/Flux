/**
 * Shows two pucks meet on an air table, with a flash at equal times. The push between them acts along one line,
 * through both centres. Across that line nothing changes. Slide the first puck to aim it, and the line turns.
 * Whatever you choose, the mass centre crosses the table in a straight line at one speed: the push is between
 * the pucks, so it cannot move the pair.
 *
 * compute() uses momentum and restitution along the line. verify() works in the frame of the mass centre, where
 * an impact turns the velocities along the line round and shrinks them by e.
 */
import { byMassCentre, puckRun } from '@flux/subjects/mechanics/pucks.js';
import { clock, runOn } from '@flux/shells/scene/clock.js';
import { steady } from '@flux/shells/scene/number.js';
import { CSS, M, THREE, createStage, grip, iron, steel } from '@flux/shells/scene/stage.js';
import { defineScene, term, total } from '../scene/lab.js';
import { WHITE, createAim, take } from '../scene/parts.js';
import { createFlashes, createLines, flashEvery, put, v3 } from '../scene/bodies.js';
import { fig } from '../ui/format.js';

const { PI, abs, asin, atan2, cbrt, cos, hypot, max, min, round, sin } = Math;
const DEG = PI / 180;
const base = { u2: 0, t: 0, t0: -1 };
const scenarios = [
  { id: 'oblique', short: 'Off centre', name: 'A puck strikes another off centre', ...base, m1: 2, m2: 2, u1: 4, e: 1, theta: 30 },
  { id: 'central', short: 'Head on', name: 'Two pucks meet head on', ...base, m1: 1, m2: 1, u1: 4, e: 0.5, theta: 0 },
  { id: 'stick', short: 'They stick', name: 'Two pucks that lock together', ...base, m1: 1, m2: 3, u1: 8, e: 0, theta: 0 },
];
const spec = (s) => ({ m1: s.m1, m2: s.m2, u1: s.u1, u2: s.u2, e: s.e, theta: s.theta });
/** Time is counted in tenths of a table: at t = ±1 the fastest puck has gone one stretch, 0.3 m. */
const REACH = 0.3;
const fastest = (q) => max(...[q.a0, q.b0, q.a, q.b].map((v) => hypot(...v)), 0.1);
const stretch = (s) => REACH / fastest(puckRun(spec(s)));
const time = clock({ end: () => 1, watch: 5 });

const K = 11; // scene units to a metre
const HIT = [-0.55, 0];
const radius = (m) => 0.42 * min(1.5, max(0.72, cbrt(m / 2)));
/** From the line-of-impact axes to the picture, where the first puck comes in level. */
const turn = (s) => { const [c, n] = [cos(s.theta * DEG), sin(s.theta * DEG)]; return ([x, y]) => [x * c + y * n, -x * n + y * c]; };

function build(ctx) {
  const stage = createStage(ctx);
  const puck = (material) => {
    const o = stage.add(new THREE.Group());
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.3, 56), material);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.93, 0.05, 12, 56), new THREE.MeshStandardMaterial({ color: 0xf1ece4, roughness: 0.5 }));
    disc.rotation.x = PI / 2;
    rim.position.z = 0.16;
    o.add(disc, rim);
    return o;
  };
  const ghost = () => createLines(stage, { width: 1.6, opacity: 0.45, answer: true, most: 60 });
  const start = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), new THREE.MeshBasicMaterial({ color: M.yellow })));
  start.renderOrder = 9;
  const f = (rank) => stage.force(M.white, WHITE, rank);
  const [a, b] = [puck(steel()), puck(iron())];
  return {
    stage, a, b, start, ring: [ghost(), ghost()],
    slide: grip(start, 0.55), holdB: grip(b, 1),
    aim: createAim(stage, { color: M.white, css: WHITE, rank: 9 }),
    line: createLines(stage, { width: 1.8, opacity: 0.6 }), path: createLines(stage, { width: 1.4, opacity: 0.3 }), parts: createLines(stage, { width: 1.6, opacity: 0.55, answer: true }),
    fa: createFlashes(stage, { most: 26, r: 0.05 }), fb: createFlashes(stage, { most: 26, r: 0.05 }), fc: createFlashes(stage, { most: 26, r: 0.045, color: M.yellow }),
    centre: stage.bead(0.09, M.yellow), va: f(9), vb: f(8),
    tags: {
      A: stage.tag('', { cls: 'part', rank: 7, given: true }), B: stage.tag('', { cls: 'part', rank: 7, given: true }),
      line: stage.tag('line of impact', { cls: 'part', rank: 4, given: true }), angle: stage.tag('', { cls: 'part', rank: 5, given: true }),
      centre: stage.tag('', { cls: 'part', color: CSS.yellow, rank: 6, answer: true }), hint: stage.tag('', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}
const kg = (m) => `${fig(m)} kg`;
const num = (v) => fig(v).replace('-', '−');

export default defineScene({
  id: 'impact', exam: 'u4', title: 'Impact', hint: 'Slide the first puck up or down to aim it.', gapLimit: 1e-9, scenarios,
  scene: {
    views: { table: { label: 'The table', flat: true, dir: [0, 0, 1], at: [0, 0, 0], w: 4.9, h: 3.5 } },
    hand: {
      parts: (h) => [{ grip: h.aim.grip, axis: 'x', pull: true }, { grip: h.slide, axis: 'y', slide: true }, { grip: h.holdB, track: (o) => ({ points: o.track, i: o.now }) }],
      down(s, h, { pull, slide }) { take(s, h); h.set = pull || slide; if (h.set) s.t = s.t0; },
      move(s, h, at, { pull, slide }) {
        if (pull) { s.u1 = min(10, max(0.5, round(((at - h.tail) / h.KV) * 4) / 4)); return; }
        if (slide) {
          const reach = radius(s.m1) + radius(s.m2);
          s.theta = round(min(80, max(-80, asin(min(1, max(-1, (at - h.rest) / reach))) / DEG)));
          return;
        }
        s.t = (at / (h.track.length - 1)) * 2 - 1;
      },
      up(s, h) { h.held = false; if (h.set) runOn(s); h.set = false; },
    },
  },
  sliders: [
    ['theta', 'Angle to the line of impact (°)', [-80, 80, 1], CSS.yellow],
    ['u1', 'First puck’s speed (m/s)', [0.5, 10, 0.25]], ['u2', 'Second puck’s speed (m/s)', [-6, 0, 0.5]],
    ['m1', 'First mass (kg)', [0.5, 8, 0.5]], ['m2', 'Second mass (kg)', [0.5, 8, 0.5]], ['e', 'Restitution e', [0, 1, 0.05]],
  ],
  hidden: (s, key) => (key === 'theta' || key === 'e' ? s.scenarioId === 'stick' : key === 'u2' ? s.scenarioId === 'oblique' && !s.u2 : false),
  note: 'White marks are the pucks at equal times. Yellow marks are their mass centre.',
  ...time,
  sweep: () => ({ key: 'theta', lo: -70, hi: 70 }),
  compute(s) {
    const q = puckRun(spec(s));
    const v2 = (v) => v[0] ** 2 + v[1] ** 2;
    const T0 = 0.5 * s.m1 * v2(q.a0) + 0.5 * s.m2 * v2(q.b0);
    const t = min(1, max(s.t0, s.t));
    return {
      t, vn1: q.a[0], vn2: q.b[0], vt1: q.a[1], vt2: q.b[1], un1: q.a0[0], ut1: q.a0[1], speed1: hypot(...q.a), speed2: hypot(...q.b),
      loss: q.loss, T0, J: q.J, vcm: q.vc[0], centre: hypot(...q.vc), p: s.m1 * q.a[0] + s.m2 * q.b[0], hit: s.u1 * cos(s.theta * DEG) > s.u2,
      apart: abs(atan2(q.a[1], q.a[0]) - atan2(q.b[1], q.b[0])) / DEG,
    };
  },
  verify(s, c) {
    const q = byMassCentre(spec(s));
    const v = max(abs(s.u1), abs(s.u2), 1e-9);
    const T1 = 0.5 * s.m1 * (q.a[0] ** 2 + q.a[1] ** 2) + 0.5 * s.m2 * (q.b[0] ** 2 + q.b[1] ** 2);
    return max(abs(q.a[0] - c.vn1), abs(q.b[0] - c.vn2), abs(q.a[1] - c.vt1), abs(q.b[1] - c.vt2)) / v + abs(c.T0 - T1 - c.loss) / max(c.T0, 1e-9);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags } = h;
    const [r1, r2] = [radius(s.m1), radius(s.m2)];
    const q = puckRun({ ...spec(s), r1: r1 / K, r2: r2 / K });
    const R = turn(s);
    // The first puck's path stays level across the middle, so aiming moves the line and not the table.
    const spot = (p) => { const [x, y] = R(p); return [HIT[0] + x * K, HIT[1] + y * K]; };
    const S = stretch(s);
    const t = ctx.blind ? s.t0 : c.t;
    const now = q.at(t * S);
    const [a, b, m] = [spot(now.a), spot(now.b), spot(now.c)];
    for (const [o, p, r] of [[h.a, a, r1], [h.b, b, r2]]) { o.position.set(...p, 0); o.scale.set(r, r, 1); }
    h.track = Array.from({ length: 101 }, (_, i) => v3(...spot(q.at((i / 50 - 1) * S).b), 0.2));
    h.now = round((t + 1) * 50);

    const circle = ([x, y], r) => Array.from({ length: 49 }, (_, i) => [x + r * cos((i * PI) / 24), y + r * sin((i * PI) / 24), 0.02]);
    const touch = q.at(0);
    h.ring[0].draw(t > 0.03 ? circle(spot(touch.a), r1) : [[0, -60], [0, -61]]);
    h.ring[1].draw(t > 0.03 ? circle(spot(touch.b), r2) : [[0, -60], [0, -61]]);
    // The line of impact, through both centres where they touch.
    const n = R([1, 0]);
    const long = 1.9;
    const mid = spot([0, 0]);
    h.line.draw(...Array.from({ length: 17 }, (_, i) => [i - 8.5, i - 8]).map((g) => g.map((u) => [mid[0] + (n[0] * u * long * 2) / 17, mid[1] + (n[1] * u * long * 2) / 17, 0.25])));
    const side = s.theta < 0 ? -1 : 1;
    tags.line.position.set(mid[0] - n[0] * (long + 0.1), mid[1] - n[1] * (long + 0.1) + side * 0.26, 0);

    const dt = flashEvery(2 * S, 20);
    const strobe = (o, k) => o.draw((u) => [...spot(q.at(u - S)[k]), 0.3], 2 * S, dt, (t + 1) * S);
    strobe(h.fa, 'a');
    strobe(h.fb, 'b');
    strobe(h.fc, 'c');
    h.centre.position.set(...m, 0.45);
    stage.say(tags.centre, `mass centre, ${fig(c.centre)} m/s all along`);
    const first = spot(q.at(-S).c);
    tags.centre.position.set(first[0] - 0.35, first[1] - side * 0.42, 0);

    // Velocities. After the hit each one is drawn with its parts along the line and across it.
    const vMax = max(s.u1, abs(s.u2), c.speed1, c.speed2);
    h.KV = 1.35 / 10;
    const long1 = 1.5 / vMax;
    const arrow = (o, p, v, r) => {
      const [x, y] = R(v);
      const size = hypot(x, y);
      if (size < 0.015 * vMax) return o.hide();
      const u = [x / size, y / size];
      return put(o, v3(p[0] + u[0] * r, p[1] + u[1] * r, 0.5), atan2(y, x), size, long1, `${steady(size, vMax)} m/s`, v3(u[0] * 0.35 - u[1] * 0.12, u[1] * 0.35 + 0.28 * (y < -0.05 * size ? -1 : 1), 0));
    };
    const before = t < 0;
    const atStart = t <= s.t0 + 0.02;
    if (atStart) h.va.hide(); else arrow(h.va, a, before ? q.a0 : q.a, r1);
    if (!before && s.e === 0 && abs(s.theta) < 1) h.va.hide(); // locked together: one arrow serves both
    arrow(h.vb, b, before ? q.b0 : q.b, r2);
    const legs = (p, v, r) => {
      const [x, y] = R(v);
      const size = hypot(x, y) || 1;
      const from = [p[0] + (x / size) * r, p[1] + (y / size) * r];
      const along = [from[0] + n[0] * v[0] * long1, from[1] + n[1] * v[0] * long1];
      return [[...from, 0.4], [...along, 0.4], [from[0] + x * long1, from[1] + y * long1, 0.4]];
    };
    h.parts.draw(...(!before && abs(s.theta) > 1 ? [legs(a, q.a, r1), legs(b, q.b, r2)] : [[[0, -60], [0, -61]]]));

    // The aim: the yellow dot slides the puck across its path, and the arrow is its speed.
    const from = spot(q.at(-S).a);
    h.path.draw([[from[0], from[1], 0], [...spot(touch.a), 0]]);
    h.rest = spot(touch.b)[1];
    h.start.position.set(...from, 0.55);
    h.start.visible = h.slide.visible = s.scenarioId !== 'stick';
    h.tail = from[0] + r1;
    if (atStart) { h.aim.set(v3(h.tail, from[1], 0.5), v3(s.u1 * h.KV + 0.3, 0, 0), `${fig(s.u1)} m/s`, [0.15, 0.3, 0]); h.tail += 0.3; h.aim.hold(!ctx.blind); } else h.aim.hide();
    stage.say(tags.A, kg(s.m1));
    stage.say(tags.B, kg(s.m2));
    tags.A.position.set(a[0], a[1] + side * (r1 + 0.24), 0);
    tags.B.position.set(b[0], b[1] - side * (r2 + 0.24), 0);
    stage.say(tags.angle, `${fig(abs(s.theta))}°`);
    tags.angle.position.set(mid[0] - 1.25 * cos((s.theta * DEG) / 2), mid[1] + 1.25 * sin((s.theta * DEG) / 2) + 0.02, 0);
    stage.show(tags.angle, abs(s.theta) > 8);
    stage.show(tags.centre, !ctx.blind && t > 0.1);
    stage.say(tags.hint, h.start.visible ? 'Slide the yellow dot' : 'Pull the arrow');
    tags.hint.position.set(from[0] + 0.5, from[1] - r1 - 0.45, 0);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law: () => [String.raw`m_1u_{1n}+m_2u_{2n}=m_1v_{1n}+m_2v_{2n}`, String.raw`v_{2n}-v_{1n}=e\,(u_{1n}-u_{2n}),\qquad v_t=u_t`],
  liveRows: (s, c) => term('along the line, before', `${num(c.un1)} and ${num(s.u2)} m/s`) + term('along the line, after', `${num(c.vn1)} and ${num(c.vn2)} m/s`)
    + term('across it', `${num(c.ut1)} stays ${num(c.vt1)} m/s`) + term('energy lost', `${fig(c.loss)} of ${fig(c.T0)} J`) + total('mass centre', `${fig(c.centre)} m/s`),
  coach(s, c) {
    if (!c.hit) return { title: 'They never close', body: 'The second puck moves away along the line at least as fast as the first comes in, so nothing happens.' };
    if (s.e === 0 && abs(s.theta) < 1) return { title: 'Together, at the speed of the mass centre', body: `Nothing is left but the motion of the pair: ${fig(c.centre)} m/s. This loses the most energy an impact can, ${fig(c.loss)} J of ${fig(c.T0)} J. The mass centre had this speed all along.` };
    if (abs(s.theta) < 1) return { title: 'Momentum is kept for every e', body: `The total is ${fig(c.p)} kg·m/s before and after. How springy the pucks are only shares it out, and decides the energy lost: ${fig(c.loss)} J.` };
    if (s.m1 === s.m2 && s.e === 1 && !s.u2) return { title: 'A right angle, wherever you aim', body: 'Equal pucks swap their parts along the line. The first keeps only its part across the line and the second gets the part along it. Those two are square to each other at every angle.' };
    return { title: 'Only the part along the line changes', body: `The pucks are smooth, so they push along the line of impact and nowhere else. The first keeps its ${fig(abs(c.ut1))} m/s across the line. The yellow marks stay in line and evenly spaced.` };
  },
});

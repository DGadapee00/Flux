/**
 * Shows that a turning body has one point at rest, and that every speed is ω times the distance from it.
 * The body lies on the floor. Its speed stands above it, so a whole body's speeds make one cone whose tip is the
 * centre. As the body moves the centre moves too, along its own track. Slide the yellow dot along the body, or
 * pull the body along its motion.
 *
 * compute() gets ω from what holds the body, then the centre from one velocity. verify() differentiates the
 * positions of two points in time and finds where the perpendiculars to those velocities meet.
 */
import { barRun, centreOf, fourBarRun, ladderRun, velocityOf, wheelRun } from '@flux/subjects/mechanics/rigid-runs.js';
import { instantCenter } from '@flux/subjects/mechanics/rigid2d.js';
import { clock, runOn } from '@flux/shells/scene/clock.js';
import { signed, steady } from '@flux/shells/scene/number.js';
import { CSS, M, THREE, createStage, grip, iron, steel } from '@flux/shells/scene/stage.js';
import { createWindow, roundTicks } from '@flux/shells/scene/window.js';
import { createCone } from '../scene/cone.js';
import { defineScene, term, total, watchSpeed } from '../scene/lab.js';
import { WHITE, createArea, createLink, ladder, take } from '@flux/shells/scene/parts.js';
import { createLines, v3 } from '@flux/shells/scene/bodies.js';
import { fig } from '../ui/format.js';

const { PI, abs, atan2, hypot, max, min, round } = Math;
const N = 240;
const FAR = 30;
const base = { mark: 1, t: 0, asks: '' }; // asks: a slider that is itself the answer to a problem
const scenarios = [
  { id: 'ladder', short: 'A ladder', name: 'A ladder sliding down a wall', mode: 'ladder', length: 4, theta: 75, foot: 2, ...base },
  { id: 'wheel', short: 'A wheel', name: 'A wheel rolling without slip', mode: 'wheel', radius: 0.4, speed: 2, ...base },
  { id: 'linkage', short: 'A four-bar', name: 'The coupler of a four-bar linkage', mode: 'link', linkTheta: 0, linkOmega: 2, crank: 1, coupler: 2.5, rocker: 2, ground: 3, ...base },
  { id: 'bar', short: 'A free bar', name: 'A bar sliding and turning on ice', mode: 'bar', vx: 1, vy: 0.5, barOmega: 2, bx: 0.4, by: 0.3, ...base },
];
const runOf = (s) => (s.mode === 'ladder' ? ladderRun(s) : s.mode === 'wheel' ? wheelRun({ ...s, turns: 0.6 }) : s.mode === 'link' ? fourBarRun({ ...s, theta: s.linkTheta, omega: s.linkOmega }) : barRun({ ...s, omega: s.barOmega }));
/** The line across the body that the dot slides along. For a wheel it is a whole diameter. */
const lineOf = (s, b) => (s.mode === 'wheel' ? [b.ends[0].map((v, i) => 2 * v - b.ends[1][i]), b.ends[1]] : b.ends);
const between = ([P, Q], f) => P.map((v, i) => v + f * (Q[i] - v));
const end = (s) => runOf(s).T || 1;
const time = clock({ end });
const pace = (s) => { s.run.speed = watchSpeed(end(s), 7, 9); };
/** The floor in view, in metres, always four wide to three deep. */
function floorOf(s) {
  const at = (x, y, w) => ({ x: [x, x + w], z: [y, y + 0.75 * w] });
  if (s.mode === 'ladder') return at(-0.16 * s.length, -0.09 * s.length, 1.5 * s.length);
  if (s.mode === 'wheel') { const w = (1.2 * PI + 2.6) * s.radius; return at(-1.3 * s.radius, -0.2 * w, w); }
  if (s.mode === 'link') return at(-1.7, -1, 7);
  const run = runOf(s);
  const pts = [0, 0.25, 0.5, 0.75, 1].flatMap((f) => { const b = run.at(f * run.T); const c = centreOf(b); return c ? [...b.ends, c] : b.ends; });
  const [lo, hi] = [0, 1].map((k) => [min, max][k]).map((f) => [0, 1].map((i) => f(...pts.map((p) => p[i]))));
  const w = 1.25 * max(hi[0] - lo[0], (hi[1] - lo[1]) / 0.75);
  return at((lo[0] + hi[0] - w) / 2, (lo[1] + hi[1]) / 2 - 0.375 * w, w);
}
/** The greatest speed of the line across the body, over the run. */
function fastest(s) {
  const run = runOf(s);
  let top = 0;
  for (let i = 0; i <= 60; i++) { const b = run.at((i / 60) * run.T); for (const P of lineOf(s, b)) top = max(top, hypot(...velocityOf(b, P))); }
  return top || 1;
}

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, {
    x: { name: 'x', unit: 'm', at: [-3.9, 3.9] }, y: { name: 'speed', unit: 'm/s', color: CSS.teal, at: [-1.8, 1.8], n: 4 }, z: { name: 'y', unit: 'm', at: [2.925, -2.925], n: 4 },
  });
  const flat = createWindow(stage, { x: { name: 'distance along the body', unit: 'm', at: [FAR - 4.3, FAR + 4.3] }, y: { name: 'speed', unit: 'm/s', at: [-2.6, 2.6] } });
  const dot = (r, color, answer = false) => { const o = stage.add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color })), answer); o.renderOrder = 8; return o; };
  const bar = (m = steel()) => stage.add(new THREE.Mesh(new THREE.BoxGeometry(1, 0.1, 0.16), m));
  const wheel = stage.add(new THREE.Group());
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 14, 80), steel());
  wheel.add(rim, ...[0, 1, 2].map((i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(2, 0.03, 0.03), steel()); b.rotation.z = (i * PI) / 3; return b; }));
  const line = (color, width, opacity, answer = true, most = N + 1) => createLines(stage, { color, width, opacity, answer, most });
  const tag = (rank, more = {}) => stage.tag('', { cls: 'part', rank, ...more });
  const mark = dot(0.12, M.yellow);
  const centre = dot(0.11, M.teal, true);
  const joints = [dot(0.09, M.white), dot(0.09, M.white)];
  const given = stage.force(M.white, WHITE, 8);
  given.arrow.traverse((o) => o.layers.set(0));
  return {
    stage, win, flat, wheel, mark, centre, joints, given,
    body: bar(), arms: [bar(iron()), bar(iron())], pins: [dot(0.08, 0x8b8783), dot(0.08, 0x8b8783)],
    cone: createCone(stage, win), wall: createLines(stage, { width: 3, opacity: 0.7 }),
    track: line(M.teal, 1.8, 0.5), path: line(M.yellow, 1.8, 0.45), rays: line(M.white, 1.5, 0.45),
    sheet: createArea(stage, { n: 60, color: M.white, opacity: 0.16 }), edge: line(M.white, 3, 0.9), post: createLink(stage, { color: M.yellow, width: 2.4, opacity: 0.9 }),
    arrows: [stage.force(M.white, WHITE, 8), stage.force(M.white, WHITE, 9)], part: [stage.force(M.blue, CSS.blue, 7), stage.force(M.gold, CSS.gold, 7)],
    own: line(M.white, 3.4, 0.95), low: line(M.teal, 1.8, 0.6), spot: dot(0.12, M.yellow, true), tip: dot(0.09, M.teal, true),
    hold: grip(joints[0], 0.45), slide: grip(mark, 0.42),
    tags: {
      centre: tag(8, { answer: true, color: CSS.teal }), mark: tag(9, { answer: true }), given: tag(8, { given: true }), size: tag(5, { given: true }),
      least: tag(7, { answer: true, color: CSS.teal }), here: tag(9, { answer: true, color: CSS.yellow }), one: tag(5, { answer: true }), two: tag(5, { answer: true }),
      hint: stage.tag('Slide the yellow dot', { cls: 'hint', rank: 10 }),
    },
    offered: true, key: '',
  };
}
/** Nothing to draw. */
const GONE = [];
const names = { ladder: ['the foot', 'the top'], wheel: ['one side', 'the other side'], link: ['the crank’s pin', 'the rocker’s pin'], bar: ['A', 'B'] };

export default defineScene({
  id: 'ic', exam: 'u5', title: 'Centre', hint: 'Slide the yellow dot along the body, or pull the body along.', gapLimit: 1e-5, scenarios,
  scene: {
    views: {
      space: { label: '3D', dir: [0.42, 0.68, 0.86], at: [0, -0.35, 0.1], w: 5.9, h: 4.4 },
      above: { label: 'The motion', flat: true, dir: [0, 1, 0.001], at: [-0.1, 0, 0.2], w: 5, h: 4 },
      along: { label: 'Speed along it', flat: true, dir: [0, 0, 1], at: [FAR - 0.1, -0.2, 0], w: 5.4, h: 3.8 },
    },
    hand: {
      parts: (h) => [{ grip: h.slide, track: (o) => ({ points: o.across, i: o.f }), slide: true }, { grip: h.hold, track: (o) => ({ points: o.way, i: o.now }) }],
      down(s, h) { take(s, h); },
      move(s, h, i, { slide }) { if (slide) s.mark = round(i) / 60; else s.t = (i / N) * end(s); },
      up(s, h) { h.held = false; },
    },
  },
  sliders: [
    ['theta', 'It starts at (° from the floor)', [20, 80, 1]], ['length', 'Length (m)', [1, 8, 0.1]], ['foot', 'The foot moves at (m/s)', [0.5, 4, 0.1], CSS.yellow],
    ['speed', 'The centre moves at (m/s)', [0.5, 6, 0.1], CSS.yellow], ['radius', 'Radius (m)', [0.1, 1, 0.05]],
    ['linkOmega', 'The crank turns at (rad/s)', [0.5, 6, 0.1], CSS.yellow], ['crank', 'Crank (m)', [0.3, 1.4, 0.05]], ['rocker', 'Rocker (m)', [1.5, 3, 0.05]],
    ['barOmega', 'It turns at (rad/s)', [-6, 6, 0.1], CSS.yellow], ['vx', 'A moves across at (m/s)', [-4, 4, 0.1], CSS.blue], ['vy', 'A moves up at (m/s)', [-4, 4, 0.1], CSS.blue],
  ],
  hidden: (s, key) => key === s.asks || !{ ladder: ['theta', 'length', 'foot'], wheel: ['speed', 'radius'], link: ['linkOmega', 'crank', 'rocker'], bar: ['barOmega', 'vx', 'vy'] }[s.mode].includes(key),
  note: 'Height is speed. Teal is the point at rest and the cone that stands on it. The teal line is where the centre goes.',
  ...time,
  pace,
  sweep: () => ({ key: 'mark', lo: 0, hi: 1 }),
  compute(s) {
    const run = runOf(s);
    const t = min(max(s.t, 0), run.T);
    const b = run.at(t);
    const ic = centreOf(b);
    const [P, Q] = lineOf(s, b);
    const X = between([P, Q], s.mark);
    const v = velocityOf(b, X);
    const far = (p) => (ic ? hypot(p[0] - ic[0], p[1] - ic[1]) : null);
    const [v0, v1] = [velocityOf(b, P), velocityOf(b, Q)];
    // The slowest point of the line is the foot of the perpendicular from the centre.
    const L = hypot(Q[0] - P[0], Q[1] - P[1]);
    const foot = ic ? min(1, max(0, ((ic[0] - P[0]) * (Q[0] - P[0]) + (ic[1] - P[1]) * (Q[1] - P[1])) / (L * L))) : 0;
    return {
      t, tEnd: run.T || 1, omega: b.omega, icx: ic ? ic[0] : null, icy: ic ? ic[1] : null, x: X[0], y: X[1], vx: v[0], vy: v[1], here: hypot(...v), away: far(X),
      first: hypot(...v0), speed: hypot(...v1), awayFirst: far(P), awaySpeed: far(Q), long: L, slowest: foot, least: hypot(...velocityOf(b, between([P, Q], foot))), angle: b.theta ?? null, rocker: b.rocker ?? null,
    };
  },
  verify(s, c) {
    const run = runOf(s);
    if (!run.T) return 0;
    const h = 1e-4 * run.T;
    const t = min(run.T - 2 * h, max(2 * h, c.t));
    const [a, m, z] = [t - h, t, t + h].map((u) => run.at(u));
    const now = this.compute({ ...s, t });
    const [P, Q] = lineOf(s, m);
    const [vP, vQ] = [0, 1].map((k) => { const [p, q] = [a, z].map((b) => lineOf(s, b)[k]); return [0, 1].map((i) => (q[i] - p[i]) / (2 * h)); });
    const size = max(hypot(...vP), hypot(...vQ), 1e-9);
    const r = [Q[0] - P[0], Q[1] - P[1]];
    const w = (r[0] * (vQ[1] - vP[1]) - r[1] * (vQ[0] - vP[0])) / (r[0] ** 2 + r[1] ** 2);
    const speeds = max(abs(hypot(...vP) - now.first), abs(hypot(...vQ) - now.speed), abs(w - now.omega) * now.long) / size;
    const p = (q) => ({ x: q[0], y: q[1] });
    // A wheel's diameter passes through its hub, so its two ends move square to one line. Take the hub's own velocity there.
    const meet = s.mode === 'wheel' ? null : instantCenter(p(P), p(vP), p(Q), p(vQ));
    const apart = meet && now.icx !== null && abs(now.omega) > 0.05 * (size / now.long) ? hypot(meet.x - now.icx, meet.y - now.icy) / (now.long + hypot(meet.x - P[0], meet.y - P[1])) : 0;
    return max(speeds, apart);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, flat, tags } = h;
    const run = runOf(s);
    const b = run.at(ctx.blind ? 0 : c.t);
    const top = 1.12 * fastest(s);
    if (!h.held) h.floor = floorOf(s);
    win.fit({ ...h.floor, y: [0, top] }, h.mode !== s.mode);
    const face = win.face(ctx);
    const { X, Y, Z } = win;
    const low = win.at.y[0];
    const at = ([x, y], up = 0) => [X(x), low + up, Z(y)];
    const inside = ([x, y]) => x >= h.floor.x[0] && x <= h.floor.x[1] && y >= h.floor.z[0] && y <= h.floor.z[1];
    const [P, Q] = lineOf(s, b);
    const unit = win.at.x[1] * 2 / (h.floor.x[1] - h.floor.x[0]);

    // What holds the body, and the body.
    const [f0, f1] = [h.floor.x, h.floor.z];
    h.wall.draw(s.mode === 'ladder' ? [at([0, f1[1]], 0.02), at([0, 0], 0.02), at([f0[1], 0], 0.02)] : s.mode === 'wheel' ? [at([f0[0], 0], 0.02), at([f0[1], 0], 0.02)] : GONE);
    const lay = (o, p, q, up = 0.07) => { const [u, v] = [at(p, up), at(q, up)]; o.visible = true; o.position.set((u[0] + v[0]) / 2, u[1], (u[2] + v[2]) / 2); o.scale.x = max(0.01, hypot(v[0] - u[0], v[2] - u[2])); o.rotation.y = -atan2(v[2] - u[2], v[0] - u[0]); };
    h.wheel.visible = s.mode === 'wheel';
    h.body.visible = s.mode !== 'wheel';
    if (s.mode === 'wheel') {
      const r = b.ends[1].map((v, i) => v - b.ends[0][i]);
      h.wheel.position.set(...at(b.ends[0], 0.05));
      h.wheel.rotation.set(-PI / 2, 0, atan2(r[1], r[0]));
      h.wheel.scale.setScalar(s.radius * unit);
    } else lay(h.body, P, Q);
    h.arms.forEach((o, i) => { o.visible = h.pins[i].visible = !!b.pins; if (b.pins) { lay(o, b.pins[i], b.ends[i], 0.04); h.pins[i].position.set(...at(b.pins[i], 0.08)); } });
    const hub = s.mode === 'wheel' ? b.ends[0] : P;
    h.joints[0].position.set(...at(hub, 0.12));
    h.joints[1].position.set(...at(Q, 0.12));
    h.joints[1].visible = s.mode !== 'wheel';

    // The centre, its cone and its track.
    const ic = centreOf(b);
    const seen = ic && inside(ic);
    const w = abs(b.omega);
    if (ic && w * h.floor.x[1] > 0.02 * top) h.cone.draw(ic, w, roundTicks(0, top, 7).list); else h.cone.hide();
    if (face.above) h.cone.skin.visible = false;
    h.centre.visible = !!seen;
    if (seen) h.centre.position.set(...at(ic, 0.06));
    const places = Array.from({ length: N + 1 }, (_, i) => run.at((i / N) * run.T));
    const chain = (pts) => { const out = [[]]; for (const p of pts) if (p && inside(p)) out.at(-1).push(at(p, 0.03)); else if (out.at(-1).length) out.push([]); return out.filter((q) => q.length > 1); };
    const track = chain(places.map(centreOf));
    h.track.draw(...(track.length ? track : [GONE]));
    h.path.draw(...chain(places.map((q) => between(lineOf(s, q), s.mark))), GONE);
    h.way = places.map((q) => v3(...at(s.mode === 'wheel' ? q.ends[0] : lineOf(s, q)[0], 0.12)));
    h.now = round((c.t / c.tEnd) * N);
    const mark = between([P, Q], s.mark);
    h.across = Array.from({ length: 61 }, (_, i) => v3(...at(between([P, Q], i / 60), 0.14)));
    h.f = round(s.mark * 60);
    h.mark.position.set(...at(mark, 0.14));
    h.mark.visible = h.slide.visible = !ctx.blind;
    h.hold.visible = !ctx.blind;

    // Speed stands over the body.
    const speed = (p) => hypot(...velocityOf(b, p));
    const over = (p) => { const [x, , z] = at(p); return [x, Y(speed(p)), z]; };
    h.sheet.draw((q) => { const [x, y, z] = over(between([P, Q], q)); return [x, low, y, z]; });
    h.sheet.mesh.visible = !face.above;
    h.edge.draw(face.above ? GONE : Array.from({ length: 61 }, (_, i) => over(between([P, Q], i / 60))));
    h.post.set(at(mark, 0.1), over(mark));
    if (face.above) h.post.hide();
    h.rays.draw(...(ic ? [P, Q, mark].map((p) => clipped(at, inside, ic, p)) : [GONE]));

    // Velocities lie on the floor, square to the lines from the centre.
    const K = 1.7 / ladder(fastest(s));
    const arrow = (o, p, v, text, from = at(p, 0.13)) => {
      const L = hypot(...v) * K;
      if (L < 0.14) { o.hide(); return; }
      const d = v3(v[0], 0, -v[1]).normalize();
      o.set(v3(...from), d, L, text, v3(0.35 * d.x + (face.above ? 0.25 : 0.1), 0.24, 0.35 * d.z));
    };
    const word = (v) => `${steady(v, fastest(s))} m/s`;
    const vP = velocityOf(b, s.mode === 'wheel' ? hub : P);
    arrow(h.given, s.mode === 'wheel' ? hub : P, vP, '');
    stage.show(h.given.label, false);
    stage.say(tags.given, word(hypot(...vP)));
    const tip = at(s.mode === 'wheel' ? hub : P, 0.13);
    tags.given.position.set(tip[0] + (vP[0] * K || 0) + (vP[0] >= 0 ? 0.42 : -0.42), low + 0.2, tip[2] - (vP[1] * K || 0) + 0.12);
    stage.show(tags.given, !s.asks && (s.mode !== 'wheel' || abs(s.mark - 0.5) > 0.1) && (s.mark > 0.1 || s.mode === 'wheel'));
    arrow(h.arrows[0], s.mode === 'wheel' ? P : Q, velocityOf(b, s.mode === 'wheel' ? P : Q), '');
    if (s.mark > 0.97) h.arrows[0].hide();
    arrow(h.arrows[1], mark, velocityOf(b, mark), word(c.here));
    // The free bar shows how the two parts add: the velocity of A, then the turn about A.
    const parts = s.mode === 'bar';
    const turned = velocityOf(b, mark).map((v, i) => v - b.vA[i]);
    if (parts) {
      const start = at(mark, 0.16);
      arrow(h.part[0], mark, b.vA, 'A’s velocity', start);
      arrow(h.part[1], mark, turned, 'ω × r', [start[0] + b.vA[0] * K, start[1], start[2] - b.vA[1] * K]);
    } else h.part.forEach((o) => o.hide());

    stage.say(tags.centre, 'at rest');
    if (seen) tags.centre.position.set(h.centre.position.x + 0.1, low + (face.above ? 0 : 0.02), h.centre.position.z + (face.above ? 0.34 : 0.4));
    stage.show(tags.centre, !!seen);
    stage.say(tags.mark, `${steady(c.away ?? 0, c.long)} m away`);
    if (ic) { const m = between([ic, mark], inside(ic) ? 0.5 : 0.8); tags.mark.position.set(...at(m, 0.1)); }
    stage.show(tags.mark, !!ic && c.away * unit > 1.4 && inside(between([ic, mark], inside(ic) ? 0.5 : 0.8)));
    stage.say(tags.size, s.mode === 'ladder' ? `${fig(s.length)} m` : s.mode === 'wheel' ? `radius ${fig(s.radius)} m` : s.mode === 'bar' ? `turning at ${fig(abs(s.barOmega))} rad/s` : `crank at ${fig(s.linkOmega)} rad/s`);
    const mid = s.mode === 'link' ? b.pins[0] : between([P, Q], 0.4);
    tags.size.position.set(...at(mid, 0.1));
    tags.size.position.x -= 0.6; tags.size.position.z += 0.32;
    stage.show(tags.size, ctx.blind && !s.asks);
    tags.hint.position.set(0, -1.1, 2.3);
    stage.show(tags.hint, h.offered && !ctx.blind);

    // The same speeds against distance along the body.
    flat.fit({ x: [0, c.long], y: [0, top] }, h.mode !== s.mode);
    flat.face({ ...ctx, camera: LOOK, controls: AIM });
    const spot = (f, v) => [flat.X(f * c.long), flat.Y(v), 0.04];
    h.own.draw(Array.from({ length: 121 }, (_, i) => spot(i / 120, speed(between([P, Q], i / 120)))));
    const least = spot(c.slowest, c.least);
    h.tip.position.set(...least);
    h.low.draw([[least[0], flat.at.y[0], 0.02], least]);
    h.spot.position.set(...spot(s.mark, c.here));
    stage.say(tags.least, c.omega ? (c.least < 1e-6 * top ? 'the centre is here' : 'nearest the centre') : 'every point alike');
    const edge = min(FAR + 3.2, max(FAR - 3.2, least[0]));
    tags.least.position.set(edge, least[1] + (least[1] > 0 ? -0.35 : 0.42), 0.1);
    stage.say(tags.here, word(c.here));
    tags.here.position.set(h.spot.position.x + (s.mark > 0.8 ? -0.7 : 0.7), h.spot.position.y + 0.3, 0.1);
    const [n0, n1] = names[s.mode];
    stage.say(tags.one, n0); stage.say(tags.two, n1);
    tags.one.position.set(FAR - 3.5, flat.at.y[1] + 0.35, 0.1); tags.two.position.set(FAR + 3.5, flat.at.y[1] + 0.35, 0.1);
    h.mode = s.mode;
    return [];
  },
  law: () => [String.raw`v_P=\omega\,\textcolor{#5cd0b3}{r_{P/IC}}`, String.raw`\vec v_B=\textcolor{#58c4dd}{\vec v_A}+\textcolor{#f0ac5f}{\vec\omega\times\vec r_{B/A}}`],
  liveRows(s, c) {
    const [n0, n1] = names[s.mode];
    const row = (n, r, v) => term(n, `${r === null ? '' : `${fig(r)} m × ω = `}${fig(v)} m/s`);
    return term('ω', `${signed(c.omega)} rad/s`) + (c.icx === null ? '' : term('at rest', `(${signed(c.icx)}, ${signed(c.icy)}) m`, CSS.teal)) + row(n0, c.awayFirst, c.first) + row(n1, c.awaySpeed, c.speed) + total('your dot', `${fig(c.here)} m/s`);
  },
  coach(s, c) {
    if (c.icx === null || abs(c.omega) * c.long < 0.01 * c.speed) return { title: 'It is not turning', body: 'Every point has the same velocity at this instant, so no point is at rest and there is no centre to find.' };
    if (s.mode === 'ladder') return { title: 'The corner across from the ladder', body: `The foot moves along the floor and the top along the wall. The lines square to those two motions meet ${fig(c.awayFirst)} m above the foot and ${fig(c.awaySpeed)} m from the top. As the ladder flattens, the centre comes down to the foot, and the top falls faster.` };
    if (s.mode === 'wheel') return { title: 'The point on the ground is at rest', body: `The hub is one radius from it and moves at ${fig(s.speed)} m/s. A point on top is two radii away and moves at twice that. The wheel moves on, so a new point is at rest each instant.` };
    if (s.mode === 'link') return { title: 'Where the two arms would meet', body: `Each pin moves square to its own arm, so the centre lies on both arms’ lines. It can be far off the machine. When the arms are parallel it is nowhere, and the coupler moves without turning.` };
    return { title: 'Two parts, one velocity', body: `Every point has A’s velocity plus a turn about A. The two cancel at one place ${fig(c.awayFirst)} m from A. It need not be on the bar.` };
  },
});

/** The line from the centre to a point, kept to the floor in view. */
function clipped(at, inside, a, b) {
  const pts = Array.from({ length: 41 }, (_, i) => between([a, b], i / 40)).filter(inside);
  return pts.length > 1 ? [at(pts[0], 0.05), at(pts.at(-1), 0.05)] : GONE;
}
// The flat picture is always read from the front, whichever way the floor is turned.
const LOOK = new THREE.PerspectiveCamera();
LOOK.position.set(0, 0, 10);
LOOK.updateMatrixWorld();
const AIM = { target: new THREE.Vector3() };

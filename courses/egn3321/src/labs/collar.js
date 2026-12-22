/**
 * Shows that a body moves under its energy line. The blue curve is the energy the spring and the weight hold at each
 * place. The yellow line is the total. The gap between them is the kinetic energy, so the body turns back where
 * they meet. Friction tips the line down, by the same amount for each metre travelled, whichever way it goes.
 * A road is the same picture: its height is the weight's energy, and the brakes tip the line until it meets the road.
 *
 * compute() uses the closed form of each swing and of each stop. verify() marches Newton's law with RK4, then
 * checks T₁ + ΣU = T₂ on the marched speed.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { slideByMarch, slideRun, stopRun } from '@flux/subjects/mechanics/energy-line.js';
import { FPS_PER_MPH, stepStop } from '@flux/subjects/mechanics/stopping.js';
import { clock, runOn } from '@flux/shells/scene/clock.js';
import { signed, steady } from '@flux/shells/scene/number.js';
import { CSS, M, THREE, createStage, grip, iron, steel } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, term, total, watchSpeed } from '../scene/lab.js';
import { WHITE, createLink, createRuler, ladder, take } from '@flux/shells/scene/parts.js';
import { createLines, put, v3 } from '@flux/shells/scene/bodies.js';
import { fig } from '../ui/format.js';

const { PI, abs, ceil, cos, floor, max, min, round, sin, sqrt, tan } = Math;
const DEG = PI / 180;
const spring = { kind: 'spring', mass: 2, k: 80, theta: 30, mu: 0, x1: 0.5, v1: 0, goal: null, t: 0 };
const road = { kind: 'road', V: 60, react: 2.5, a: 11.2, grade: 0, sight: 570, room: 800, t: 0 };
const scenarios = [
  { id: 'smooth', short: 'Let go', name: 'A collar let go on a smooth rod', ...spring },
  { id: 'rough', short: 'With friction', name: 'The same collar on a rough rod', ...spring, mu: 0.2 },
  { id: 'return', short: 'A shove', name: 'A collar shoved down a rough rod', ...spring, k: 50, theta: 25, mu: 0.2, x1: 0.2, v1: 4 },
  { id: 'level', short: 'On the level', name: 'A block sliding into a spring', ...spring, k: 40, theta: 0, mu: 0.1, x1: 0, v1: 3 },
  { id: 'design60', short: 'Stopping a car', name: 'A car at 60 mph, stopping on a level road', ...road },
  { id: 'down6', short: 'Downhill', name: 'The same stop on a 6% downgrade', ...road, grade: -0.06 },
];
const isRoad = (s) => s.kind === 'road';
const slide = (s) => slideRun(s);
const stop = (s) => stopRun({ Vmph: s.V, t: s.react, a: s.a, grade: s.grade });
/** When the car reaches the object, if it does. */
const crash = (s, q = stop(s)) => (s.sight && (!Number.isFinite(q.total) || q.total > s.sight) ? q.timeAt(s.sight) : null);
const end = (s) => {
  if (isRoad(s)) { const q = stop(s); return crash(s, q) ?? (Number.isFinite(q.T) ? q.T : 20); }
  return slide(s).T || 1;
};
const time = clock({ end });
const pace = (s) => { s.run.speed = isRoad(s) ? watchSpeed(end(s), 4, 7) : watchSpeed(end(s), 5, 8); };

const stored = (s, x) => 0.5 * s.k * x * x - s.mass * G * sin(s.theta * DEG) * x;
/** The stretches the picture must hold, rounded out, with room to pull. */
function reach(s, q = slide(s)) {
  const xs = [0, s.x1, ...q.turns.slice(0, 3).map((o) => o.x), ...(s.goal == null ? [] : [s.goal])];
  const [a, b] = [min(...xs), max(...xs)];
  const u = 0.1;
  return [floor((a - 0.16 * (b - a)) / u) * u, ceil((b + 0.22 * (b - a)) / u) * u];
}

const FEET = { x: -4.3, w: 8.7, y: -0.95 };

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, { x: { name: 'stretch', unit: 'm', at: [-3, 3] }, y: { name: 'energy', unit: 'J', at: [-3.3, -0.3], n: 4 } });
  const ball = (r, color, answer = false) => { const o = stage.add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color })), answer); o.renderOrder = 8; return o; };
  const box = (w, h, d, m) => stage.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m));
  const start = ball(0.12, M.yellow);
  const body = box(0.56, 0.36, 0.4, steel());
  const thing = box(0.2, 0.3, 0.3, iron());
  const tag = (rank, more = {}) => stage.tag('', { cls: 'part', rank, ...more });
  const line = (color, width, opacity, answer = true, most = 160) => createLines(stage, { color, width, opacity, answer, most });
  return {
    stage, win, start, body, thing,
    let: grip(start, 0.55), hold: grip(body, 0.5), push: grip(thing, 0.45),
    rod: line(M.white, 4, 0.85, false), wall: line(M.white, 5, 0.9, false), coil: line(M.gold, 2.6, 0.95, false), marks: line(M.white, 1.8, 0.6, false), dims: line(M.white, 1.6, 0.55),
    curve: line(M.blue, 3.4, 0.95), past: line(M.yellow, 3.6, 1, true, 400), ahead: line(M.yellow, 2, 0.36, true, 400), level: line(M.white, 1.6, 0.35),
    gap: createLink(stage, { width: 5, opacity: 0.95 }), lost: createLink(stage, { color: M.red, width: 5, opacity: 0.95 }), guide: createLink(stage, { width: 1.2, opacity: 0.35 }),
    bead: ball(0.1, M.white, true), top: ball(0.09, M.yellow, true),
    v: stage.force(M.white, WHITE, 8),
    ruler: createRuler(stage, { x: [FEET.x, FEET.x + FEET.w], y: -2.75, name: 'road', unit: 'ft' }),
    tags: {
      start: tag(8, { given: true, color: CSS.yellow }), goal: tag(7, { given: true }), curve: tag(6, { answer: true, color: CSS.blue }), line: tag(6, { answer: true, color: CSS.yellow }),
      gap: tag(9, { answer: true, color: WHITE }), lost: tag(8, { answer: true, color: CSS.red }), react: tag(7, { answer: true }), brake: tag(7, { answer: true }),
      thing: tag(7, { given: true }), verdict: stage.tag('', { cls: 'live', rank: 9, answer: true }), hint: stage.tag('', { cls: 'hint', rank: 10 }),
    },
    offered: true, kind: '',
  };
}
/** Nothing to draw. */
const GONE = [];
const joules = (E) => `${signed(E)} J`;
const feet = (x) => `${fig(x)} ft`;

export default defineScene({
  id: 'collar', exam: 'u3', title: 'Energy line', hint: 'Drag the yellow dot and let go.', gapLimit: 1e-4, scenarios,
  scene: {
    views: { line: { label: 'Energy line', flat: true, dir: [0, 0, 1], at: [0, 0.1, 0], w: 5.6, h: 4.2 } },
    hand: {
      parts: (h) => [
        { grip: h.let, axis: h.kind === 'road' ? 'y' : 'x', start: true }, { grip: h.push, axis: 'x', thing: true },
        { grip: h.hold, track: (o) => o.path && { points: o.path, i: o.now } },
      ],
      down(s, h, { start, thing }) { take(s, h); h.set = start || thing; if (h.set) s.t = 0; },
      move(s, h, at, { start, thing }) {
        if (thing) { s.sight = min(s.room, max(50, round(h.inv(at) / 5) * 5)); return; }
        if (start && isRoad(s)) {
          const V = sqrt(2 * 32.2 * max(0, (at - h.foot) / h.K)) / FPS_PER_MPH;
          const most = [...Array(61).keys()].map((i) => 20 + i).findLast((u) => stop({ ...s, V: u }).total <= 1.02 * s.room) || 20;
          s.V = min(most, max(20, round(V)));
          return;
        }
        if (start) {
          const [lo, hi] = h.win.goal.x;
          const far = 2 * slide(s).balance - lo; // so that the other end of the swing stays in the picture
          s.x1 = round(min(s.v1 ? 0.6 * hi : hi, far, max(lo, h.win.inv('x', at))) * 100) / 100;
          return;
        }
        s.t = (at / (h.path.length - 1)) * end(s);
      },
      up(s, h) { h.held = false; if (h.set) { pace(s); runOn(s); } h.set = false; },
    },
  },
  sliders: [
    ['x1', 'Let go at a stretch of (m)', [-0.8, 0.8, 0.01], CSS.yellow], ['v1', 'Shove down the rod (m/s)', [-6, 6, 0.1]],
    ['mu', 'Friction μₖ', [0, 0.6, 0.01], CSS.red], ['k', 'Spring k (N/m)', [10, 140, 1], CSS.gold], ['theta', 'Slope of the rod θ (°)', [0, 40, 1]], ['mass', 'Mass (kg)', [0.5, 6, 0.1], CSS.blue],
    ['V', 'Speed (mph)', [20, 80, 1], CSS.yellow], ['react', 'Time to react (s)', [0.5, 3.5, 0.1]], ['a', 'Braking on the level (ft/s²)', [5, 25, 0.1], CSS.red],
    ['slope', 'Grade (%, downhill negative)', [-10, 10, 0.5]], ['sight', 'The object is at (ft)', [50, 1200, 5]],
  ],
  get: (s, key) => (key === 'slope' ? Number((s.grade * 100).toFixed(1)) : s[key]),
  set(s, key, v) { if (key === 'slope') s.grade = v / 100; else s[key] = v; },
  hidden: (s, key) => (['V', 'react', 'a', 'slope', 'sight'].includes(key) ? !isRoad(s) || (key === 'sight' && !s.sight) : isRoad(s)),
  note: 'Blue is stored energy, yellow is the total, and the white gap is kinetic energy. Friction takes the red part.',
  ...time,
  pace,
  sweep: () => ({ key: 'mass', lo: 0.5, hi: 6 }),
  compute(s) {
    const T = end(s);
    const t = min(max(s.t, 0), T);
    if (isRoad(s)) {
      const q = stop(s);
      const hit = crash(s, q);
      const p = q.at(t);
      const root = s.sight && q.decel > 0 ? q.decel * (-s.react + sqrt(s.react ** 2 + (2 * s.sight) / q.decel)) : null;
      const ok = Number.isFinite(q.total);
      return {
        t, tEnd: T, x: p.x, vNow: p.v / FPS_PER_MPH, head: p.head, head0: q.at(0).head, v0: q.v, decel: q.decel, reaction: q.reaction, braking: ok ? q.braking : null, total: ok ? q.total : null,
        stops: ok, hits: hit !== null, left: hit === null ? 0 : q.at(hit).v / FPS_PER_MPH, vMax: root === null ? null : root / FPS_PER_MPH, factor: s.a / 32.2,
      };
    }
    const q = slide(s);
    const p = q.at(t);
    const E1 = 0.5 * s.mass * s.v1 ** 2 + stored(s, s.x1);
    const across = q.timeAt(0);
    const turn = q.turns[0];
    return {
      t, tEnd: T, x: p.x, v: p.v, speed: abs(p.v), run: p.run, kinetic: 0.5 * s.mass * p.v ** 2, stored: stored(s, p.x), E1, E: E1 - q.friction * p.run,
      spring: 0.5 * s.k * (s.x1 ** 2 - p.x ** 2), gravity: q.weight * (p.x - s.x1), friction: -q.friction * p.run, fastest: q.friction ? null : sqrt((2 * (E1 - stored(s, q.balance))) / s.mass), pull: q.friction, normal: q.normal, balance: q.balance,
      turn: turn ? turn.x : s.x1, turnRun: turn ? turn.run : 0, atZero: across === null ? null : abs(q.at(across).v), rests: q.rests ? q.at(q.T).x : null, travelled: q.rests ? q.at(q.T).run : null,
    };
  },
  verify(s, c) {
    if (isRoad(s)) {
      const n = c.stops ? stepStop({ Vmph: s.V, t: s.react, a: s.a, grade: s.grade }) : null;
      // Work and energy along the road: the head falls by decel/g for each foot of braking.
      const energy = abs(c.head0 - c.head - ((c.decel / 32.2) * max(0, c.x - c.reaction))) / c.head0;
      return max(n ? abs(n.total - c.total) / c.total : 0, energy);
    }
    const n = slideByMarch(s, c.t, 6000);
    const size = abs(s.v1) + sqrt(s.k / s.mass) * (abs(s.x1) + abs(c.balance)) + 1e-9;
    const works = abs(0.5 * s.mass * (n.v ** 2 - s.v1 ** 2) - (c.spring + c.gravity + c.friction)) / (0.5 * s.mass * size ** 2);
    return max(abs(n.v - c.v) / size, (abs(n.x - c.x) * sqrt(s.k / s.mass)) / size, works);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags } = h;
    if (h.kind !== s.kind) {
      h.kind = s.kind;
      for (const o of [h.curve, h.past, h.ahead, h.level, h.coil, h.wall, h.marks, h.dims, h.rod]) o.draw(GONE);
      for (const o of [h.gap, h.lost, h.guide]) o.hide();
    }
    const t = ctx.blind ? 0 : c.t;
    if (isRoad(s)) drawRoad(s, c, ctx, t); else drawRod(s, c, ctx, t);
    const roads = isRoad(s);
    h.thing.visible = h.push.visible = roads && !!s.sight;
    for (const k of ['react', 'brake', 'thing']) stage.show(tags[k], roads && (k !== 'thing' || !!s.sight));
    stage.show(tags.goal, !roads && s.goal != null);
    stage.show(tags.curve, true);
    stage.say(tags.hint, roads ? 'Lift the yellow dot' : 'Drag the yellow dot');
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [{ object: h.body, r: 0.16 }];
  },
  law: (s) => (isRoad(s)
    ? [String.raw`T_1+\sum U_{1-2}=T_2`, String.raw`\frac{v^2}{2g}=\textcolor{#fc6255}{(f\cos\theta+\sin\theta)}\,d_b`]
    : [String.raw`T_1+\textcolor{#58c4dd}{V_1}-\textcolor{#fc6255}{\mu_kN\,s}=T_2+\textcolor{#58c4dd}{V_2}`, String.raw`\textcolor{#58c4dd}{V}=\tfrac12kx^2-mgx\sin\theta`]),
  liveRows(s, c) {
    if (isRoad(s)) return term('speed now', `${fig(c.vNow)} mph`) + term('slowed by', `${fig(c.decel)} ft/s²`, CSS.red) + term('reacting', feet(c.reaction)) + term('braking', c.stops ? feet(c.braking) : 'never stops') + (c.vMax ? term('speed that would stop in time', `${fig(c.vMax)} mph`) : '') + total('to stop', c.stops ? feet(c.total) : 'never');
    return term('spring’s work', joules(c.spring), CSS.gold) + term('weight’s work', joules(c.gravity), CSS.blue) + term('friction’s work', joules(c.friction), CSS.red) + term('kinetic energy', joules(c.kinetic)) + term('stretch', `${steady(c.x, 1)} m`) + total('speed', `${fig(c.speed)} m/s`);
  },
  coach(s, c) {
    if (isRoad(s)) {
      if (!c.stops) return { title: 'The hill gives more than the brakes take', body: 'The line falls no faster than the road does, so the two never meet.' };
      if (c.hits) return { title: 'The object comes first', body: `The line still stands above the road when the car gets there, and what is left is ${fig(c.left)} mph. On this road the sight line allows ${fig(c.vMax)} mph.` };
      if (s.grade < 0) return { title: 'The road falls away under the line', body: `Downhill the weight works against the brakes. The line and the road close at ${fig(c.decel)} ft/s² in place of ${fig(s.a)}, so the stop is longer.` };
      return { title: 'Twice the speed, four times the height', body: `The line starts ${feet(c.head0)} above the road, the height this speed could lift the car. The brakes bring it down by the same amount each foot. So braking goes as v², and reacting only as v.` };
    }
    if (c.rests !== null && c.turnRun === 0) return { title: 'Friction holds it', body: 'The pull of the spring and the weight here is less than friction can give, so nothing moves.' };
    if (c.pull > 0) return { title: 'The line slopes down both ways', body: `Friction takes ${fig(c.pull)} J for each metre travelled, out or back. The weight and the spring return what they take. It turns at ${signed(c.turn)} m and comes to rest at ${signed(c.rests)} m.` };
    return { title: 'It turns where the line meets the curve', body: `With no friction the line is level, so the collar swings between ${signed(min(s.v1 ? 2 * c.balance - c.turn : s.x1, c.turn))} and ${signed(max(s.v1 ? 2 * c.balance - c.turn : s.x1, c.turn))} m for ever. It is fastest where the curve is lowest, at ${signed(c.balance)} m.` };
  },
});

/** A collar on its rod, over the energy curve on the same scale, so that the collar stands above its own dot. */
function drawRod(s, c, ctx, t) {
  const h = ctx.handle;
  const { stage, win, tags } = h;
  const q = slide(s);
  h.ruler.hide();
  const slope = tan(s.theta * DEG);
  const w = min(7.6, slope ? 3 / slope : 9);
  if (w !== h.w || !h.framed) { win.at.x.splice(0, 2, -w / 2 + 0.25, w / 2 + 0.25); h.w = w; win.label({}); }
  if (!h.held || !h.set || !h.framed) h.room = reach(s, q);
  const E = c.E1;
  const low = stored(s, q.balance);
  const lift = (E - low) * 1.32 || 1;
  if (!h.held || !h.set || !h.framed) h.tall = ctx.blind ? [min(0, low), ladder(1.5 * lift)] : [low - 0.04 * lift, low + lift];
  else h.tall = [min(h.tall[0], low), max(h.tall[1], low + lift)];
  win.fit({ x: h.room, y: h.tall }, !h.framed);
  h.framed = true;
  win.face(ctx);
  h.win.ticks.x.concat(h.win.ticks.y).forEach((o) => { o.visible = true; });
  const { X, Y } = win;
  const mid = 0.25;
  const base = slope ? 2.05 : 1.35;
  const on = (u) => [u, base - (u - mid) * slope];
  const at = (x) => on(X(x));
  const n = [sin(s.theta * DEG), cos(s.theta * DEG)];
  const p = q.at(t);

  // The rod, the wall the spring hangs from, the spring, the collar.
  const wall = win.at.x[0] - 0.62;
  h.rod.draw([on(wall), on(win.at.x[1] + 0.25)]);
  const W = on(wall);
  h.wall.draw([[W[0] - 0.42 * n[0], W[1] - 0.42 * n[1]], [W[0] + 0.42 * n[0], W[1] + 0.42 * n[1]]]);
  const back = X(p.x) - 0.28 * cos(s.theta * DEG);
  const coils = 13;
  h.coil.draw(Array.from({ length: 2 * coils + 3 }, (_, i) => {
    const f = min(1, max(0, (i - 1) / (2 * coils)));
    const [x, y] = on(wall + 0.12 + f * (back - wall - 0.12));
    const side = i <= 1 || i >= 2 * coils + 1 ? 0 : i % 2 ? 0.2 : -0.2;
    return [x + side * n[0], y + side * n[1], 0.12];
  }));
  const here = at(p.x);
  h.body.visible = h.hold.visible = true;
  h.body.position.set(...here, 0);
  h.body.rotation.z = -s.theta * DEG;
  h.body.scale.set(1, 1, 1);
  h.path = Array.from({ length: 201 }, (_, i) => v3(...at(q.at((c.tEnd * i) / 200).x), 0.2));
  h.now = round((t / c.tEnd) * 200);
  const first = at(s.x1);
  const lone = abs(X(p.x) - X(s.x1)) < 0.34;
  const lift0 = 0.52;
  h.start.position.set(first[0] + lift0 * n[0], first[1] + lift0 * n[1], 0.3);
  h.start.visible = true;
  h.let.visible = !ctx.blind;
  const tick = (x, a, b) => { const [u, v] = at(x); return [[u + a * n[0], v + a * n[1]], [u + b * n[0], v + b * n[1]]]; };
  h.marks.draw(tick(s.x1, 0.1, 0.42), ...(s.goal == null ? [] : [tick(s.goal, -0.34, 0.34)]));
  stage.say(tags.start, s.v1 ? `from ${signed(s.x1)} m at ${fig(abs(s.v1))} m/s` : `from ${signed(s.x1)} m`);
  tags.start.position.set(h.start.position.x + (s.v1 ? 1.35 : 0.85), h.start.position.y + (slope ? 0.2 : 0.3), 0);
  if (s.goal != null) { stage.say(tags.goal, `${signed(s.goal)} m`); const [u, v] = at(s.goal); tags.goal.position.set(u + 0.58 * n[0], v + 0.62 * n[1], 0); }
  tags.hint.position.set(h.start.position.x + 0.5, h.start.position.y + 0.85, 0);

  // The energy: blue held, yellow total, white between them, red gone.
  const f = q.friction;
  const top = h.tall[1];
  const pts = Array.from({ length: 121 }, (_, i) => h.room[0] + ((h.room[1] - h.room[0]) * i) / 120).filter((x) => stored(s, x) <= top + 0.02 * lift);
  h.curve.draw(pts.map((x) => [X(x), Y(stored(s, x)), 0.02]));
  const line = [[s.x1, 0], ...q.turns.map((o) => [o.x, o.run])];
  const spot = ([x, run]) => [X(x), Y(E - f * run), 0.04];
  const cut = line.findLastIndex(([, run]) => run <= p.run + 1e-12);
  const now = [p.x, p.run];
  h.past.draw([...line.slice(0, cut + 1), now].map(spot));
  h.ahead.draw([now, ...line.slice(cut + 1)].map(spot));
  h.level.draw(f ? [[X(h.room[0]), Y(E)], [X(h.room[1]), Y(E)]] : GONE);
  const [x, yV, yE] = [X(p.x), Y(stored(s, p.x)), Y(E - f * p.run)];
  h.bead.position.set(x, yV, 0.1);
  h.top.position.set(x, yE, 0.1);
  h.bead.visible = h.top.visible = true;
  if (yE - yV > 0.02) h.gap.set([x, yV, 0.06], [x, yE, 0.06]); else h.gap.hide();
  const gone = Y(E) - yE;
  if (gone > 0.02) h.lost.set([x, yE, 0.05], [x, Y(E), 0.05]); else h.lost.hide();
  h.guide.set([x, max(yE, Y(E)) + 0.05, 0], [here[0], here[1] - 0.2, 0]);
  const left = x > win.at.x[0] + 0.58 * w;
  const side = left ? -1 : 1;
  stage.say(tags.gap, `${steady(c.kinetic, lift)} J`);
  tags.gap.position.set(x + side * 0.55, (yV + yE) / 2, 0.1);
  stage.show(tags.gap, yE - yV > 0.16);
  stage.say(tags.lost, `${steady(f * p.run, lift)} J gone`);
  tags.lost.position.set(x + side * 0.72, gone > 0.34 ? (yE + Y(E)) / 2 : Y(E) + 0.22, 0.1);
  stage.show(tags.lost, gone > 0.06);
  const last = pts.at(-1);
  stage.say(tags.curve, s.theta ? 'spring and weight' : 'spring');
  tags.curve.position.set(min(X(last) + 0.15, win.at.x[1] + 0.1) + (s.theta ? 0.55 : 0.4), Y(stored(s, last)) - 0.55, 0);
  stage.say(tags.line, f ? 'total' : `total ${joules(E)}`);
  const end0 = f ? line[min(1, line.length - 1)] : line[0];
  tags.line.position.set(f ? X(end0[0]) - 0.42 * (end0[0] < s.x1 ? 1 : -1) : X(q.balance) - 0.75, f ? Y(E - f * end0[1]) + 0.05 : Y(E) + 0.24, 0);
  stage.show(tags.line, true);

  const vMax = max(abs(s.v1), abs(c.atZero || 0), sqrt((2 * max(0, E - low)) / s.mass) * 0.9, 1e-6);
  const speed = ctx.blind ? abs(s.v1) : c.speed;
  if (speed > 0.04 * vMax) {
    const d = (ctx.blind ? s.v1 : c.v) > 0 ? 1 : -1;
    const L = (1.25 * speed) / vMax;
    const from = v3(here[0] - 0.42 * n[0], here[1] - 0.42 * n[1], 0.4);
    put(h.v, from, d > 0 ? -s.theta * DEG : PI - s.theta * DEG, L, 1, `${steady(speed, vMax)} m/s`, v3(-0.32 * n[0] + 0.2 * d, -0.3, 0));
  } else h.v.hide();
  stage.say(tags.verdict, c.rests !== null && t >= c.tEnd - 1e-9 ? 'it stays here' : '');
  tags.verdict.position.set(here[0] + 0.2, here[1] - 0.62, 0);
  stage.show(tags.verdict, !!tags.verdict.element.textContent && !lone);
}

/** A car on a road drawn to one scale both ways. The line above it is v²/2g high: how far the speed could lift the car. */
function drawRoad(s, c, ctx, t) {
  const h = ctx.handle;
  const { stage, win, tags } = h;
  h.framed = false;
  const q = stop(s);
  // The rod's window goes out of the picture.
  win.at.x.splice(0, 2, -40, -39);
  h.w = 0;
  win.label({});
  win.face(ctx);
  const span = c.stops ? min(max(s.room, 1.04 * q.total, 1.04 * s.sight), 1.7 * s.room) : max(s.room, 1.04 * s.sight);
  const K = FEET.w / span;
  const th = q.theta * DEG;
  const X = (x) => FEET.x + x * K * cos(th);
  const yRoad = (x) => FEET.y + (s.grade < 0 ? 0 : -0.3) + x * K * sin(th);
  const line = (x) => yRoad(x) + q.headAt(x) * K;
  h.K = K;
  h.foot = yRoad(0);
  h.inv = (u) => (u - FEET.x) / (K * cos(th));
  h.ruler.fit(0, span * cos(th));
  h.rod.draw(GONE); h.wall.draw(GONE); h.coil.draw(GONE); h.guide.hide(); h.level.draw(GONE);
  h.curve.draw(GONE);
  h.marks.draw([[X(0) - 0.35, yRoad(0) - 0.35 * tan(th)], [X(span), yRoad(span)]]);
  const p = q.at(t);
  const x = p.x;
  const far = c.stops ? min(q.total, span) : span;
  const spot = (u) => [X(u), line(u), 0.04];
  const knots = [0, q.reaction, far];
  h.past.draw([...knots.filter((u) => u < x), x].map(spot));
  h.ahead.draw([x, ...knots.filter((u) => u > x)].map(spot));
  const [cx, cy, ty] = [X(x), yRoad(x), line(x)];
  h.body.visible = true;
  h.hold.visible = true;
  h.body.scale.set(0.8, 0.6, 1);
  h.body.position.set(cx - 0.22, cy + 0.12, 0);
  h.body.rotation.z = th;
  h.path = Array.from({ length: 201 }, (_, i) => { const u = q.at((c.tEnd * i) / 200).x; return v3(X(u) - 0.22, yRoad(u) + 0.12, 0.2); });
  h.now = round((t / c.tEnd) * 200);
  h.bead.visible = false;
  h.top.visible = true;
  h.top.position.set(cx, ty, 0.1);
  if (ty - cy > 0.03) h.gap.set([cx, cy, 0.06], [cx, ty, 0.06]); else h.gap.hide();
  h.lost.hide();
  stage.say(tags.gap, `${fig(c.vNow)} mph`);
  tags.gap.position.set(cx + 0.58, (cy + ty) / 2 + 0.1, 0.1);
  stage.show(tags.gap, ty - cy > 0.3 && t > 0.03 * c.tEnd);
  h.v.hide();

  h.start.visible = h.let.visible = !ctx.blind;
  h.start.position.set(X(0), line(0), 0.2);
  stage.say(tags.start, `${fig(s.V)} mph, ${feet(c.head0)} high`);
  tags.start.position.set(X(0) + 0.95, line(0) + 0.3, 0);
  stage.show(tags.start, !ctx.blind);
  tags.hint.position.set(X(0) + 0.95, line(0) + 0.85, 0);
  stage.say(tags.line, 'total');
  const m = (q.reaction + far) / 2;
  tags.line.position.set(X(m) + 0.3, line(m) + 0.32, 0);
  stage.show(tags.line, true);
  stage.say(tags.curve, s.grade ? 'the road: the weight’s energy' : 'the road');
  tags.curve.position.set(X(0.78 * span), yRoad(0.78 * span) - 0.32, 0);

  // The two parts of the stop, measured under the road.
  const under = min(yRoad(0), yRoad(span)) - 0.72;
  const bar = (a, b) => [[[X(a), under], [X(b), under]], [[X(a), under - 0.1], [X(a), under + 0.1]], [[X(b), under - 0.1], [X(b), under + 0.1]]];
  h.dims.draw(...bar(0, q.reaction), ...bar(q.reaction, far));
  stage.say(tags.react, `reacting ${feet(q.reaction)}`);
  tags.react.position.set(X(q.reaction / 2), under - 0.28, 0);
  stage.say(tags.brake, c.stops ? `braking ${feet(q.braking)}` : 'braking for ever');
  tags.brake.position.set(X((q.reaction + far) / 2), under - 0.28, 0);

  h.thing.position.set(X(s.sight) + 0.1, yRoad(s.sight) + 0.15, 0);
  h.thing.material.color.set(M.red);
  stage.say(tags.thing, `object at ${feet(s.sight)}`);
  tags.thing.position.set(X(s.sight) + 0.1, yRoad(s.sight) + 0.55, 0);
  const done = !ctx.blind && t >= c.tEnd - 1e-9;
  stage.say(tags.verdict, done && c.hits ? `hits it at ${fig(c.left)} mph` : '');
  tags.verdict.element.style.color = CSS.red;
  tags.verdict.position.set(X(s.sight) + 0.25, line(s.sight) + 1.05, 0);
  stage.show(tags.verdict, done && c.hits);
}

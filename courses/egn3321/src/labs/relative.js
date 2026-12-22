/**
 * Shows that motion seen from a moving body is a subtraction. Two paths rise through time, which is the
 * height. Ride with A and its path stands upright, while B's path leans by v_B − v_A. From above it is the map.
 * From the side it is position against time. The link that is shortest marks the closest approach.
 *
 * compute() subtracts the vectors and solves r·v = 0 for the closest approach. verify() differentiates the
 * separation numerically and searches the whole run for its least value.
 */
import { closestApproach, relativeNumeric, relativeOf } from '@flux/subjects/mechanics/path.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { clock, runOn } from '@flux/shells/scene/clock.js';
import { steady } from '@flux/shells/scene/number.js';
import { niceStep } from '@flux/shells/scene/run.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, term, total } from '../scene/lab.js';
import { WHITE, createAim, createLink, take } from '@flux/shells/scene/parts.js';
import { fig } from '../ui/format.js';

const { abs, hypot, max, min, round } = Math;
const N = 200;
const still = { aax: 0, aay: 0, abx: 0, aby: 0, t: 0 };
const NAMES = { a: 'A', b: 'B' };
const scenarios = [
  { id: 'ships', short: 'Two ships', name: 'Two ships on crossing courses', ...still, ax: 0, ay: 0, bx: 4000, by: -1000, vax: 6, vay: 2, vbx: -2, vby: 6, T: 900, show: { ride: false }, names: { a: 'ship A', b: 'ship B' } },
  { id: 'chase', short: 'Overtaking', name: 'A car pulls out and passes a truck', ...still, ax: -40, ay: 0, bx: 0, by: 3.6, vax: 24, vay: 0, vbx: 24, vby: 0, aax: 1.5, T: 12, names: { a: 'car', b: 'truck' } },
  { id: 'fall', short: 'Two balls', name: 'Two balls in the air at once', ...still, ax: 0, ay: 1.5, bx: 9, by: 6, vax: 9, vay: 8, vbx: -2, vby: 3, aay: -9.81, aby: -9.81, T: 1.4, names: { a: 'ball A', b: 'ball B' } },
  { id: 'cross', name: 'Two velocities', ...still, ax: -2, ay: 0, bx: 2, by: 1, vax: 3, vay: 1, vbx: 1, vby: 4, T: 1.6, names: NAMES },
];

const body = (s, k) => ({ r: { x: s[`${k}x`], y: s[`${k}y`], z: 0 }, v: { x: s[`v${k}x`], y: s[`v${k}y`], z: 0 }, a: { x: s[`a${k}x`], y: s[`a${k}y`], z: 0 } });
const place = (P, t) => ({ x: P.r.x + P.v.x * t + 0.5 * P.a.x * t * t, y: P.r.y + P.v.y * t + 0.5 * P.a.y * t * t, z: 0 });
const speedOf = (P, t) => ({ x: P.v.x + P.a.x * t, y: P.v.y + P.a.y * t, z: 0 });
const mag = (q) => hypot(q.x, q.y);
const end = (s) => s.T;

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, {
    x: { name: 'x', unit: 'm', at: [-4.4, 4.4], n: 5 },
    y: { name: 'time', unit: 's', at: [-1.9, 2.1], n: 4 },
    z: { name: 'y', unit: 'm', at: [2.7, -2.7], n: 4 },
  });
  const one = (color, css) => {
    const path = createTrace(stage, N, color);
    const ground = createTrace(stage, N, color);
    ground.dot.visible = false;
    return {
      path, ground, hold: grip(path.dot, 0.36),
      drop: createLink(stage, { color, opacity: 0.35 }),
      aim: createAim(stage, { color, css, rank: 8, reach: 0.4 }),
      name: stage.tag('', { cls: 'part', color: css, rank: 7, given: true }),
    };
  };
  return {
    stage, win, a: one(M.red, CSS.red), b: one(M.blue, CSS.blue),
    rel: stage.force(M.white, WHITE, 9),
    near: createLink(stage, { color: M.yellow, width: 3, opacity: 1 }),
    gap: createLink(stage, { opacity: 0.45 }),
    tags: {
      near: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 10, answer: true }),
      hint: stage.tag('Drag an arrow’s tip', { cls: 'hint', rank: 11 }),
    },
    ride: 0, offered: true,
  };
}

const v3 = (...q) => new THREE.Vector3(...q);
const time = clock({ end, watch: 8 });

export default defineScene({
  id: 'relative', exam: 'u1', title: 'Relative motion', hint: 'Drag either velocity, or ride with A.', gapLimit: 1e-4, scenarios,
  scene: {
    views: {
      space: { label: '3D', dir: [0.5, 0.42, 0.95], at: [0, -0.15, 0], w: 6, h: 4.6 },
      map: { label: 'The map', flat: true, dir: [0, 1, 0.001], at: [0, -1.9, 0.1], w: 5.4, h: 3.7 },
      side: { label: 'x and time', flat: true, dir: [0, 0, 1], at: [0, -0.15, 0], w: 5.4, h: 3.3 },
    },
    hand: {
      parts: (h) => ['a', 'b'].flatMap((k) => [{ grip: h[k].aim.grip, axis: 'xz', k, aim: true }, { grip: h[k].hold, axis: 'y', k }]),
      down(s, h, { aim }) { take(s, h); if (aim) s.t = 0; },
      move(s, h, at, { aim, k }) {
        if (!aim) { s.t = min(s.T, max(0, h.win.inv('y', at))); return; }
        // An arrow is `reachTime` seconds of travel long, so its tip is a place on the map.
        const step = niceStep(h.top / 60);
        const from = place(body(s, k), 0);
        const put = (u) => Number((round(u / step) * step).toPrecision(6));
        s[`v${k}x`] = put((h.win.inv('x', at.x) - from.x) / h.reachTime);
        s[`v${k}y`] = put((h.win.inv('z', at.z) - from.y) / h.reachTime);
      },
      up(s, h, { aim }) { h.held = false; if (aim) runOn(s); },
    },
  },
  sliders: ['a', 'b'].flatMap((k) => ['x', 'y'].map((q) => [`v${k}${q}`, `${k.toUpperCase()}’s velocity in ${q} (m/s)`, (s) => (s.vax > 15 ? [-10, 40, 0.5] : [-12, 12, 0.1]), k === 'a' ? CSS.red : CSS.blue])),
  switches: [['ride', 'Ride with A']],
  note: 'Drag an arrow’s tip to set a velocity. Drag a dot through time.',
  ...time,
  sweep: () => ({ key: 'vbx', lo: -12, hi: 12 }),
  compute(s) {
    const [A, B] = [body(s, 'a'), body(s, 'b')];
    const t = min(max(s.t, 0), s.T);
    const at = (P) => ({ r: place(P, t), v: speedOf(P, t), a: P.a });
    const rel = relativeOf(at(A), at(B));
    const r0 = relativeOf(A, B);
    const near = closestApproach(r0.r, r0.v, r0.a, s.T);
    return { t, x: rel.r.x, y: rel.r.y, d: mag(rel.r), vx: rel.v.x, vy: rel.v.y, speed: mag(rel.v), ax: rel.a.x, ay: rel.a.y, accel: mag(rel.a), nearT: near.t, nearD: near.d, goneA: place(A, t).x - A.r.x, speedA: mag(speedOf(A, t)), speedB: mag(speedOf(B, t)) };
  },
  verify(s, c) {
    const [A, B] = [body(s, 'a'), body(s, 'b')];
    const n = relativeNumeric((t) => place(A, t), (t) => place(B, t), c.t);
    let least = Infinity;
    for (let i = 0; i <= 4000; i++) {
      const [p, q] = [place(A, (s.T * i) / 4000), place(B, (s.T * i) / 4000)];
      least = min(least, hypot(q.x - p.x, q.y - p.y));
    }
    const size = max(1, hypot(s.bx - s.ax, s.by - s.ay));
    // The search can only find a value a little above the true least one.
    const search = least - c.nearD;
    return max(abs(n.v.x - c.vx) / max(1, c.speed), abs(n.v.y - c.vy) / max(1, c.speed), abs(n.a.x - c.ax) / max(100, c.accel), abs(n.a.y - c.ay) / max(100, c.accel), search < -1e-9 * size ? 1 : search / size / 100);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags } = h;
    const want = s.show.ride ? 1 : 0;
    h.ride += (want - h.ride) * min(1, (ctx.dt ?? 0.016) * 6);
    if (abs(h.ride - want) < 2e-3) h.ride = want;
    const P = { a: body(s, 'a'), b: body(s, 'b') };
    const ts = Array.from({ length: N }, (_, i) => (s.T * i) / (N - 1));
    // Riding with A takes A's own travel away from every place on the picture.
    const shift = (t, f = h.ride) => { const q = place(P.a, t); return { x: f * (q.x - P.a.r.x), y: f * (q.y - P.a.r.y) }; };
    const seenAt = (k, t, f) => { const [q, w] = [place(P[k], t), shift(t, f)]; return { x: q.x - w.x, y: q.y - w.y }; };
    if (!h.held) {
      const all = ['a', 'b'].flatMap((k) => ts.filter((_, i) => i % 9 === 0 || i === N - 1).map((t) => seenAt(k, t, want)));
      const [x0, x1, y0, y1] = [min(...all.map((q) => q.x)), max(...all.map((q) => q.x)), min(...all.map((q) => q.y)), max(...all.map((q) => q.y))];
      const m = max((x1 - x0) / 7.4, (y1 - y0) / 4.3, 1e-6);
      const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
      win.fit({ x: [cx - 4.4 * m, cx + 4.4 * m], z: [cy - 2.7 * m, cy + 2.7 * m], y: [0, s.T] });
      h.top = max(mag(P.a.v), mag(P.b.v), c.speed, 0.1);
      h.reachTime = (1.9 * m) / h.top;
    }
    const view = win.face(ctx);
    const { X, Y, Z } = win;
    const t = ctx.blind ? 0 : c.t;
    const floor = Y(0);
    const u = (t / s.T) * (N - 1);
    const spot = (k, tt) => { const q = seenAt(k, tt); return [X(q.x), Y(tt), Z(q.y)]; };
    const inWindow = (q) => abs(q[0]) < 4.75 && abs(q[2]) < 3;
    const arrow = (v) => v3((v.x * h.reachTime) / (win.range.x[1] - win.range.x[0]) * 8.8, 0, (-v.y * h.reachTime) / (win.range.z[1] - win.range.z[0]) * 5.4);
    const ground = view.above;
    const va = speedOf(P.a, t);
    for (const k of ['a', 'b']) {
      const g = h[k];
      const pts = ts.map((tt) => { const q = spot(k, tt); return inWindow(q) ? q : null; });
      g.path.draw(pts, u);
      g.ground.draw(pts.map((q) => q && [q[0], floor, q[2]]), u);
      g.ground.dot.visible = false;
      const here = spot(k, t);
      if (g.path.dot.visible && !view.above) g.drop.set(here, [here[0], floor, here[2]]); else g.drop.hide();
      g.hold.visible = !ground && !ctx.blind;
      const start = v3(...spot(k, 0));
      const own = speedOf(P[k], 0);
      const tip = arrow({ x: own.x - h.ride * P.a.v.x, y: own.y - h.ride * P.a.v.y });
      if (view.front || h.ride > 0.02) g.aim.hide();
      else {
        // With the answers hidden there is no path to name, so the arrow carries the name.
        const under = ctx.blind && k === 'a' && !ground;
        g.aim.set(start, tip, `${ctx.blind ? `${s.names[k]} ` : ''}${fig(mag(own))} m/s`, [0, ground ? 0 : under ? -0.3 : 0.26, ground ? (tip.z > 0 ? 0.32 : -0.32) : 0]);
        g.aim.hold(!ctx.blind);
      }
      const w = arrow({ x: speedOf(P[k], t).x - h.ride * va.x, y: speedOf(P[k], t).y - h.ride * va.y });
      stage.say(g.name, s.names[k]);
      stage.show(g.name, !ctx.blind || view.front || h.ride > 0.02);
      const low = !ctx.blind && t / s.T < 0.5 ? spot(k, s.T) : start.toArray();
      g.name.position.set(...(ground ? here : inWindow(low) ? low : here)).add(ground ? v3(0, 0, w.z > 0 ? -0.34 : 0.34) : v3(0, t / s.T < 0.5 ? 0.28 : 0.3, 0));
    }
    const [pa, pb] = [spot('a', t), spot('b', t)];
    if (g3(pa, pb)) h.gap.set(pa, pb); else h.gap.hide();
    const w = arrow({ x: c.vx, y: c.vy });
    if (!view.front && w.length() > 0.05 && h.b.path.dot.visible) h.rel.set(v3(...pb), w.clone().normalize(), w.length(), `B from A: ${steady(c.speed, h.top)} m/s`, v3(0, ground ? 0 : 0.28, ground ? (w.z > 0 ? 0.36 : -0.36) : 0)); else h.rel.hide();
    const [na, nb] = [spot('a', c.nearT), spot('b', c.nearT)];
    const shown = !view.front && inWindow(na) && inWindow(nb);
    if (shown) h.near.set(na, nb); else h.near.hide();
    stage.say(tags.near, `closest ${fig(c.nearD)} m at ${fig(c.nearT)} s`);
    tags.near.position.set((na[0] + nb[0]) / 2, na[1] + (ground ? 0 : 0.3), (na[2] + nb[2]) / 2 + (ground ? 0.4 : 0));
    stage.show(tags.near, shown);
    const tip = v3(...spot('a', 0)).add(arrow(P.a.v));
    tags.hint.position.copy(tip).add(v3(0, ground ? 0 : -0.45, ground ? 0.6 : 0.3));
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing && !view.front && h.ride < 0.02);
    return [{ object: h.a.path.dot, r: 0.13 }, { object: h.b.path.dot, r: 0.13 }];
  },
  law: () => [String.raw`\vec v_{B/A}=\textcolor{#58c4dd}{\vec v_B}-\textcolor{#fc6255}{\vec v_A}`, String.raw`\vec a_{B/A}=\vec a_B-\vec a_A`],
  liveRows: (s, c) => term('A, speed', `${fig(c.speedA)} m/s`, CSS.red) + term('B, speed', `${fig(c.speedB)} m/s`, CSS.blue) + term('B from A', `(${fig(c.vx)}, ${fig(c.vy)}) m/s`) + total('its size', `${fig(c.speed)} m/s`)
    + term('apart', `${fig(c.d)} m`) + term('closest', `${fig(c.nearD)} m at ${fig(c.nearT)} s`, CSS.yellow),
  coach(s, c) {
    if (s.aay && s.aay === s.aby) return { title: 'Gravity drops out', body: `The ground sees two curves. Ride with A and B comes past in a straight line at a steady ${fig(c.speed)} m/s, because both fall at the same rate and the two accelerations cancel. They come within ${fig(c.nearD)} m.` };
    if (s.accel || c.accel > 1e-9) return { title: 'Matching speed is not standing still', body: `Both start at the same speed, so from the car the truck starts at rest and then falls back faster and faster. The relative acceleration is ${fig(c.accel)} m/s². The road speeds never enter: the pass takes the same time at any speed they share.` };
    return { title: 'Ride with A to see the danger', body: `On the map both lines look safe or not by luck. Ride with A and A stands still. B then moves along one straight line, and the shortest distance from A to that line is the closest approach: ${fig(c.nearD)} m, ${fig(c.nearT)} s after the start.` };
  },
});
const g3 = (p, q) => abs(p[0]) < 4.75 && abs(q[0]) < 4.75 && abs(p[2]) < 3 && abs(q[2]) < 3;

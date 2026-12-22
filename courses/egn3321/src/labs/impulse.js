/**
 * Shows that the area under a push is all that changes a body's motion. Take the top of the push and squash it:
 * it grows tall and brief, and its area, the impulse, stays the same. So does the speed it leaves. For a head in
 * a helmet that is the whole design: the fall fixes the area, and the liner can only make it longer and lower.
 *
 * compute() adds the areas in closed form. verify() marches m dv/dt = ΣF with RK4 and never uses an area.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { minDuration } from '@flux/subjects/mechanics/impact-pulse.js';
import { hitRun, hitTime, march, pushRun, squash } from '@flux/subjects/mechanics/pulse-run.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { clock, runOn } from '@flux/shells/scene/clock.js';
import { steady } from '@flux/shells/scene/number.js';
import { niceStep } from '@flux/shells/scene/run.js';
import { CSS, M, THREE, createStage, grip, steel } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, term, total, watchSpeed } from '../scene/lab.js';
import { WHITE, createArea, createRuler, take } from '../scene/parts.js';
import { createLines, put, v3 } from '../scene/bodies.js';
import { fig } from '../ui/format.js';

const { PI, abs, max, min, round, sign, sqrt } = Math;
const LIMIT = 300; // g, the peak a helmet must stay under (16 CFR 1203)
const FOAM = 25; // mm of liner, our choice
const N = 260;
const push = { kind: 'push', v0: 0, s1: 0, t: 0, t0: 0 };
const hit = { kind: 'hit', mass: 5, h: 1.96, t: 0, t0: -0.002 };
const scenarios = [
  { id: 'pair', short: 'Two pushes', name: 'Two pushes on a cart, one hard and one long', ...push, mass: 2, f1: 100, t1: 0.4, f2: 40, t2: 1, room: [2, 230] },
  { id: 'ramp', short: 'A push that builds', name: 'A push that builds, then the brakes', ...push, mass: 4, v0: 1, f1: 10, s1: 30, t1: 2, f2: -20, t2: 1, room: [4.2, 150] },
  { id: 'short', short: 'A kick', name: 'A kick, then a long light push', ...push, mass: 2, f1: 400, t1: 0.1, f2: 20, t2: 1, room: [1.6, 460] },
  { id: 'ball', short: 'A bounce', name: 'A tennis ball dropped 2 m on to a floor', ...hit, mass: 0.058, h: 2, tau: 5, e: 0.73, shape: 'half-sine' },
  { id: 'cpsc', short: 'In a helmet', name: 'A head in a helmet falls 2 m on to steel', ...hit, tau: 6, e: 0.1, shape: 'half-sine' },
  { id: 'bare', short: 'No helmet', name: 'The same fall with no helmet', ...hit, tau: 1, e: 0.5, shape: 'half-sine' },
];
const isHit = (s) => s.kind === 'hit';
const isBall = (s) => s.scenarioId === 'ball';
const pushOf = (s) => pushRun({ m: s.mass, v0: s.v0, f1: s.f1, s1: s.s1, t1: s.t1, f2: s.f2, t2: s.t2 });
const specOf = (s) => ({ m: s.mass, v0: sqrt(2 * G * s.h), e: s.e, tau: s.tau / 1000, shape: s.shape, g: G });
const runOf = (s) => (isHit(s) ? hitRun(specOf(s)) : pushOf(s));
const end = (s) => (isHit(s) ? max(0.01, 1.35e-3 * s.tau) : 1.2 * (s.t1 + s.t2));
const time = clock({ end });
const pace = (s) => { const T = end(s) - s.t0; s.run.speed = isHit(s) ? T / 6 : watchSpeed(T, 4, 8); };

/** Where the graph sits: under the track, or beside the falling head. */
const PLACE = { push: { x: [-4.5, 4.7], y: [-3.05, 1.2] }, hit: { x: [-1.55, 4.7], y: [-3.05, 2.75] } };
const AXES = { ball: { x: { unit: 'ms', times: 1000 }, y: { unit: 'N', times: 1 } }, push: { x: { unit: 's', times: 1 }, y: { unit: 'N', times: 1 } }, hit: { x: { unit: 'ms', times: 1000 }, y: { unit: 'kN', times: 1e-3 } } };
const TRACK = 2.55;
const HEAD = { x: -4.05, floor: -1.7, r: 1.2, K: 1.2 / 85 }; // an 85 mm radius, and K scene units a millimetre
const BALL = { ...HEAD, K: 1.2 / 33 }; // a tennis ball, 33 mm

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, { x: { name: 'time', unit: 's', at: [...PLACE.push.x] }, y: { name: 'force', unit: 'N', at: [...PLACE.push.y] } });
  const area = (opacity) => createArea(stage, { n: N, color: M.green, opacity });
  const tops = [0, 1].map(() => {
    const o = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), new THREE.MeshBasicMaterial({ color: M.white })), true);
    o.renderOrder = 8;
    return Object.assign(o, { hold: grip(o, 0.5) });
  });
  const trace = createTrace(stage, N + 1, M.green);
  const part = (rank, more = {}) => stage.tag('', { cls: 'part', rank, answer: true, ...more });
  return {
    stage, win, tops, trace, dot: grip(trace.dot, 0.4),
    ruler: createRuler(stage, { x: [-4.1, 4.3], y: TRACK, name: 's', unit: 'm' }),
    cart: stage.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.4), steel())),
    head: stage.add(new THREE.Mesh(new THREE.SphereGeometry(HEAD.r, 56, 40), steel())),
    foam: createArea(stage, { n: 120, color: 0x9a938a, opacity: 0.85, answer: false }),
    floor: createLines(stage, { width: 5, opacity: 0.9 }),
    past: area(0.5), ahead: area(0.14),
    // In a problem the pushes are given and their area is asked, so their outline stays.
    given: createLines(stage, { color: M.green, width: 2.4, opacity: 0.8, most: 300 }),
    was: createLines(stage, { width: 1.8, opacity: 0.55, answer: true, most: 300 }),
    limit: createLines(stage, { color: M.red, width: 1.8, opacity: 0.8 }),
    F: stage.force(M.green, CSS.green, 9), W: stage.force(M.blue, CSS.blue, 5), v: stage.force(M.white, WHITE, 8),
    tags: {
      areas: [0, 1].map(() => part(9, { color: CSS.green })), sizes: [0, 1].map(() => part(7, { color: CSS.green, answer: false, given: true })),
      limit: stage.tag(`limit ${LIMIT} g`, { cls: 'part', color: CSS.red, rank: 6, given: true }),
      crush: part(8), hint: stage.tag('', { cls: 'hint', rank: 10 }),
    },
    axes: 'push', offered: true,
  };
}
const force = (F) => (abs(F) >= 1000 ? `${fig(F / 1000)} kN` : `${fig(F)} N`).replace('-', '−');
const seconds = (t) => (t < 0.0995 ? `${fig(t * 1000)} ms` : `${fig(t)} s`);
const signedNs = (J) => `${fig(J).replace('-', '−')} N·s`;

export default defineScene({
  id: 'impulse', exam: 'u4', title: 'Impulse', hint: 'Drag the top of the push up or down.', gapLimit: 1e-6, scenarios,
  scene: {
    views: { push: { label: 'Force and time', flat: true, dir: [0, 0, 1], at: [0, -0.2, 0], w: 5.6, h: 4.1 } },
    hand: {
      parts: (h) => [...h.tops.map((k, i) => ({ grip: k.hold, axis: 'y', top: i })), { grip: h.dot, axis: 'x', scrub: true }],
      down(s, h, { scrub }) { take(s, h); h.squashed = !scrub; if (!scrub) { h.ghost = h.curve; h.grab = { f1: s.f1, s1: s.s1, t1: s.t1, f2: s.f2, t2: s.t2 }; } },
      move(s, h, at, { top, scrub }) {
        const { win } = h;
        if (scrub) { s.t = min(end(s), max(s.t0, win.inv('x', at))); return; }
        const F = win.inv('y', at);
        if (isHit(s)) {
          s.tau = min(15, max(0.5, round(hitTime(specOf(s), max(F, 2 * s.mass * G)) * 1e4) / 10));
        } else {
          // One piece as it was when it was taken: its height by k, its time by 1/k, so its area cannot change.
          const was = h.grab;
          const now = top ? was.f2 : was.f1 + 0.5 * was.s1 * was.t1;
          const step = niceStep(win.goal.y[1] / 90);
          const most = win.goal.x[1] / 1.25 - (top ? was.t1 : was.t2);
          const least = abs(now) * (top ? was.t2 : was.t1) / max(most, 0.05);
          const size = min(0.94 * (now > 0 ? win.goal.y[1] : -win.goal.y[0]), max(step, least, round((F * sign(now)) / step) * step));
          const k = size / abs(now);
          const w = squash(top ? { f1: was.f2, t1: was.t2 } : was, k);
          const near = (x) => Number(x.toPrecision(4));
          if (top) Object.assign(s, { f2: near(w.f1), t2: near(w.t1) }); else Object.assign(s, { f1: near(w.f1), s1: near(w.s1), t1: near(w.t1) });
        }
        s.t = end(s);
      },
      up(s, h) { h.held = false; h.ghost = null; if (h.squashed) { pace(s); runOn(s); } h.squashed = false; },
    },
  },
  sliders: [
    ['mass', 'Mass (kg)', (s) => (isBall(s) ? [0.02, 0.6, 0.002] : isHit(s) ? [3, 7, 0.1] : [0.5, 10, 0.5])],
    ['v0', 'Speed before (m/s)', [-10, 20, 0.5]],
    ['f1', 'First force (N)', (s) => [0, s.room[1], 1], CSS.green], ['t1', 'for (s)', (s) => [0.05, s.room[0] / 1.25, 0.01], CSS.green], ['s1', 'building at (N/s)', [0, 60, 1], CSS.green],
    ['f2', 'Second force (N)', (s) => [-s.room[1] / 2, s.room[1], 1], CSS.green], ['t2', 'for (s) ', (s) => [0, s.room[0] / 1.25, 0.01], CSS.green],
    ['tau', 'The stop lasts (ms)', [0.5, 15, 0.1], CSS.green], ['h', 'Height of the fall (m)', [0.5, 4, 0.01]], ['e', 'Rebound e', [0, 0.8, 0.05]],
  ],
  hidden: (s, key) => (key === 'mass' ? false : ['tau', 'h', 'e'].includes(key) ? !isHit(s) : isHit(s) || (key === 's1' && !s.s1)),
  note: 'Green is the push, and its area is the impulse. Squashing a push keeps its area.',
  ...time,
  pace,
  sweep: () => ({ key: 'mass', lo: 1, hi: 10 }),
  compute(s) {
    const q = runOf(s);
    const T = end(s);
    const t = min(max(s.t, s.t0), T);
    const now = q.at(t);
    const live = { t, tEnd: T, F: now.F, area: now.J, vNow: now.v, x: now.x };
    if (!isHit(s)) return { ...live, j1: q.J1, j2: q.J2, J: q.J, dv: q.J / s.mass, v: s.v0 + q.J / s.mass, tPush: q.T };
    const w = specOf(s);
    const W = s.mass * G;
    const [gPeak, gMean] = [q.peak / W, q.mean / W];
    return {
      ...live, v0: w.v0, J: q.J, Fpk: q.peak, Fmean: q.mean, gPeak, gMean, crush: q.crush, tCrush: q.tCrush * 1000, dv: (1 + s.e) * w.v0, v: s.e * w.v0,
      tauMin: minDuration({ ...w, limitG: LIMIT }) * 1000, pass: gPeak <= LIMIT, W,
    };
  },
  verify(s, c) {
    const q = runOf(s);
    const [v0, W] = isHit(s) ? [-c.v0, s.mass * G] : [s.v0, 0];
    if (c.t <= 0) return 0;
    const cut = isHit(s) ? [s.tau / 1000] : [s.t1, s.t1 + s.t2];
    const inside = isHit(s) ? min(c.t, s.tau / 1000) : c.t;
    const n = march((t) => (q.at(t).F - W) / s.mass, { v0, t1: inside, cuts: cut, steps: 1000 });
    const p = q.at(inside);
    const scale = abs(v0) + abs(c.J) / s.mass;
    return max(abs(n.v - p.v) / scale, abs(n.x - p.x) / (scale * inside));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags } = h;
    const heads = isHit(s);
    const q = runOf(s);
    const T = c.tEnd;
    const t = ctx.blind ? s.t0 : c.t;
    const room = heads ? [T, max(isBall(s) ? 720 * c.J : 18000, 1.14 * c.Fpk)] : [max(s.room[0], T), max(s.room[1], 1.15 * max(s.f1 + s.s1 * s.t1, s.f2, 0))];
    const axes = isBall(s) ? 'ball' : s.kind;
    const swap = h.axes !== axes;
    if (swap) {
      h.axes = axes;
      for (const k of ['x', 'y']) win.at[k].splice(0, 2, ...PLACE[s.kind][k]);
      win.label(AXES[axes]);
    }
    const low = heads ? 0 : min(0, 1.35 * s.f2);
    win.fit({ x: [s.t0, room[0]], y: [low, h.held ? max(win.goal.y[1], room[1]) : room[1]] }, swap || !h.seen);
    h.seen = true;
    win.face(ctx);
    const { X, Y } = win;

    // The push against time: bright where it has acted, faint where it has yet to.
    const cuts = heads ? [s.t0, 0, s.tau / 1000, T] : [0, s.t1, s.t1 + s.t2, T];
    const F = (u) => q.at(u).F;
    const edge = 1e-7 * T;
    const pts = cuts.slice(1).flatMap((b, i) => Array.from({ length: 87 }, (_, j) => { const u = cuts[i] + edge + ((b - cuts[i] - 2 * edge) * j) / 86; return [u, F(u)]; })).filter(([u]) => u >= s.t0);
    const drawn = (list) => list.map(([u, f]) => [X(u), Y(f), 0.03]);
    h.curve = pts;
    let i = pts.findIndex(([u]) => u >= t);
    if (i < 0) i = pts.length - 1;
    h.trace.draw(drawn(pts), i);
    const fill = (o, a, b) => o.draw((f) => { const [u, g] = pts[a + round(f * (b - a))]; return [X(u), Y(0), Y(g), 0.01]; });
    fill(h.past, 0, i);
    fill(h.ahead, i, pts.length - 1);
    h.given.draw(ctx.blind && !heads ? drawn(pts) : [[0, -60], [0, -61]]);
    h.was.draw(...(h.ghost ? [drawn(h.ghost)] : [[[0, -60], [0, -61]]]));

    // The tops to hold, each push's size and its area.
    const peakAt = heads ? [[s.tau / 2000, c.Fpk]] : [[s.t1 / 2, s.f1 + 0.5 * s.s1 * s.t1], [s.t1 + s.t2 / 2, s.f2]];
    h.tops.forEach((o, k) => {
      const p = peakAt[k];
      const on = !!p && p[1] !== 0 && (k === 0 || s.t2 > 0);
      o.visible = o.hold.visible = on;
      const [size, sum] = [tags.sizes[k], tags.areas[k]];
      stage.show(size, on && !(heads && ctx.blind));
      stage.show(sum, on);
      if (!on) return;
      const [x, y] = [X(p[0]), Y(p[1])];
      const up = sign(p[1]);
      o.position.set(x, y, 0.08);
      const wide = (heads ? s.tau / 1000 : k ? s.t2 : s.t1) * (X(1) - X(0));
      const span = heads ? s.tau / 1000 : k ? s.t2 : s.t1;
      stage.say(size, heads ? (isBall(s) ? force(p[1]) : `${force(p[1])}, ${fig(c.gPeak)} g`) : `${force(p[1])} for ${seconds(span)}`);
      stage.say(sum, signedNs(heads ? c.J : k ? c.j2 : c.j1));
      size.position.set(heads ? min(x + 0.2, 3.6) : x + (wide < 1.7 && !k ? max(0, 0.95 - wide / 2) : 0), y + up * 0.36, 0.1);
      // Inside the push when it fits there, beside it when it does not.
      const inside = wide > 1.15 && abs(y - Y(0)) > 0.5;
      sum.position.set(inside ? x : x + wide / 2 + 0.62, inside ? (y + Y(0)) / 2 : Y(0) + up * max(0.24, 0.45 * abs(y - Y(0))), 0.1);
    });

    // The body.
    h.cart.visible = !heads;
    h.head.visible = heads;
    const bare = s.scenarioId === 'bare' || isBall(s);
    h.foam.mesh.visible = heads && !bare;
    const now = q.at(t);
    if (heads) {
      h.ruler.hide();
      const foam = bare ? 0 : max(FOAM, 1000 * c.crush + 2);
      const { K, r, x, floor } = isBall(s) ? BALL : HEAD;
      const y = floor + r + K * (foam + 1000 * now.x);
      // A ball flattens on the floor. A head does not: its liner does.
      const flat = isBall(s) ? min(0, 500 * K * now.x) : 0;
      h.head.position.set(x, y - flat, -r);
      h.head.scale.set(1 - 0.4 * (flat / r), 1 + flat / r, 1);
      const R = r + K * foam;
      h.foam.draw((f) => { const u = (2 * f - 1) * R; return [x + u, max(floor, y - sqrt(max(0, R * R - u * u))), y - sqrt(max(0, r * r - u * u)), 0.05]; });
      h.floor.draw([[x - 1.45, floor - 0.03], [x + 1.45, floor - 0.03]]);
      const L = 1.5 / max(c.Fpk, 1);
      put(h.F, v3(x, max(floor, y - r) + 0.1, 0.5), PI / 2, now.F, L, force(now.F), v3(0.75, 0.1, 0));
      const V = (0.95 * abs(now.v)) / c.v0;
      put(h.v, v3(x, y + r + 0.15 + (now.v < 0 ? V : 0), 0.5), now.v < 0 ? -PI / 2 : PI / 2, abs(now.v), 0.95 / c.v0, `${steady(abs(now.v), c.v0)} m/s`, v3(0.72, now.v < 0 ? 0.4 * V : -0.2 * V, 0));
      h.W.hide();
      const top = min(room[1], LIMIT * c.W);
      if (isBall(s)) h.limit.draw([[0, -60], [0, -61]]);
      else h.limit.draw(...Array.from({ length: 26 }, (_, j) => [[X(s.t0 + ((room[0] - s.t0) * j) / 26), Y(top)], [X(s.t0 + ((room[0] - s.t0) * (j + 0.55)) / 26), Y(top)]]));
      tags.limit.position.set(3.9, Y(top) + 0.24, 0);
      const mm = 1000 * c.crush;
      const deep = foam > FOAM + 1e-9;
      stage.say(tags.crush, foam ? (deep ? `needs ${fig(mm)} mm of foam` : `${fig(mm)} mm to stop`) : `${fig(mm)} mm to ${isBall(s) ? 'turn round' : 'stop'}`);
      tags.crush.element.style.color = deep ? CSS.red : '';
      tags.crush.position.set(x, floor - 0.38, 0);
    } else {
      h.floor.draw([[0, -60], [0, -61]]);
      h.limit.draw([[0, -60], [0, -61]]);
      const xs = Array.from({ length: 60 }, (_, j) => q.at((T * j) / 59).x);
      const [a, b] = [min(0, ...xs), max(0, ...xs)];
      const pad = 0.09 * (b - a || 1);
      h.ruler.fit(a - (a < 0 ? pad : 0), b + pad);
      const x = h.ruler.X(now.x);
      const y = TRACK + 0.24;
      h.cart.position.set(x, y, 0);
      const vMax = max(abs(s.v0), abs(s.v0 + c.j1 / s.mass), abs(c.v), 0.1);
      const dir = now.F >= 0 ? 1 : -1;
      const L = (0.9 * abs(now.F)) / max(abs(s.f1 + s.s1 * s.t1), abs(s.f2), 1e-9);
      if (L > 0.14) h.F.set(v3(x - dir * (0.38 + L), y, 0.4), v3(dir, 0, 0), L, force(now.F), dir > 0 ? v3(-0.45 * L, 0.36, 0) : v3(0.25 * L + 0.48, 0, 0)); else h.F.hide();
      if (abs(now.v) > 0.01 * vMax) put(h.v, v3(x, y + 0.62, 0.4), now.v >= 0 ? 0 : PI, abs(now.v), 1.1 / vMax, `${steady(now.v, vMax)} m/s`, v3(0.25 * sign(now.v), 0.32, 0)); else h.v.hide();
      h.W.hide();
    }
    stage.show(tags.limit, heads && !isBall(s));
    stage.show(tags.crush, heads);
    stage.say(tags.hint, heads ? 'Pull the top down' : 'Drag the top');
    const [hx, hy] = [X(peakAt[0][0]), Y(peakAt[0][1])];
    tags.hint.position.set(hx + (heads ? 0.2 : 0.3), hy + 0.8, 0);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law: (s) => (isHit(s)
    ? [String.raw`\textcolor{#83c167}{\int F\,dt}=m(1+e)v_0+mg\tau`, String.raw`v_0=\sqrt{2gh}`]
    : [String.raw`mv_1+\textcolor{#83c167}{\int F\,dt}=mv_2`]),
  liveRows(s, c) {
    if (isBall(s)) return term('speed down', `${fig(c.v0)} m/s`) + term('speed up', `${fig(c.v)} m/s`) + term('push now', force(c.F), CSS.green) + term('average', force(c.Fmean)) + term('peak', force(c.Fpk)) + total('impulse', signedNs(c.J));
    if (isHit(s)) return term('speed at the steel', `${fig(c.v0)} m/s`) + term('push now', force(c.F), CSS.green) + term('average', `${fig(c.gMean)} g`) + term('peak', `${fig(c.gPeak)} g`) + term('shortest stop that passes', `${fig(c.tauMin)} ms`) + total('impulse', signedNs(c.J));
    return term('m v before', signedNs(s.mass * s.v0)) + term('area so far', signedNs(c.area), CSS.green) + term('m v now', signedNs(s.mass * c.vNow)) + total('speed at the end', `${fig(c.v).replace('-', '−')} m/s`);
  },
  coach(s, c) {
    if (isBall(s)) return { title: 'Down and back up', body: `The floor takes away ${fig(c.v0)} m/s and gives back ${fig(c.v)} m/s, so the change is the sum, ${fig(c.dv)} m/s. A firmer ball does it in less time and hits harder, for the same impulse.` };
    if (isHit(s)) {
      if (s.scenarioId === 'bare' && s.tau < 2.5) return { title: 'The same fall, stopped in no time', body: `Steel on steel lasts about ${fig(s.tau)} ms. The impulse is ${signedNs(c.J)} and there is little time to give it in, so the push peaks at ${fig(c.gPeak)} g.` };
      const deep = 1000 * c.crush > FOAM;
      if (!c.pass) return { title: 'Too short a stop', body: `The peak is ${fig(c.gPeak)} g, over the limit of ${LIMIT} g. The impulse is set by the fall. A stop of ${fig(c.tauMin)} ms or more would pass.` };
      return deep
        ? { title: 'Gentle, and too thick', body: `A longer stop needs more room. This one takes ${fig(1000 * c.crush)} mm of foam. Lower peaks cost thickness, and a helmet has little to spare.` }
        : { title: 'The liner buys time', body: `The fall sets the area at ${signedNs(c.J)}. Foam cannot change it. It spreads it over ${fig(s.tau)} ms, so the peak is ${fig(c.gPeak)} g, and it needs ${fig(1000 * c.crush)} mm to do it.` };
    }
    if (s.f2 < 0) return { title: 'Area below the line takes speed away', body: `The first push gives ${signedNs(c.j1)}. The second acts backward and its area counts as ${signedNs(c.j2)}. The sum over the mass is the change of speed, ${fig(c.dv).replace('-', '−')} m/s.` };
    return { title: 'The area is what counts', body: `${signedNs(c.j1)} and ${signedNs(c.j2)}. Each adds its area over the mass to the speed, ${fig(c.j1 / s.mass)} and ${fig(c.j2 / s.mass)} m/s. How hard and how long do not matter on their own.` };
  },
});

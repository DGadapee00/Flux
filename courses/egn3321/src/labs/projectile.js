/**
 * Shows that a throw is two separate motions on one clock. The flight stands in space with time as the third
 * axis. From the front it is the path. From the side it is height against time, a parabola. From above it is
 * distance against time, a straight line. Drag the arrow's tip to throw.
 *
 * compute() is the closed form with constant g. verify() steps the flight by RK4 and checks the path's own
 * equation, which has no time in it.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { projectile } from '@flux/subjects/mechanics/kinematics.js';
import { integrate } from '@flux/subjects/math/ode.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { clock, runOn } from '@flux/shells/scene/clock.js';
import { steady } from '@flux/shells/scene/number.js';
import { CSS, M, THREE, createStage, grip, steel } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, term, total, watchSpeed } from '../scene/lab.js';
import { WHITE, createAim, createLink, take } from '@flux/shells/scene/parts.js';
import { fig } from '../ui/format.js';

const { abs, max, min, round } = Math;
const DEG = Math.PI / 180;
const N = 200;
const K = 0.1; // scene units for each m/s of an arrow
const base = { v0: 20, th: 30, h: 0, g: G, bar: null, t: 0 };
const scenarios = [
  { id: 'level', short: 'Level ground', name: 'Thrown from level ground', ...base },
  { id: 'cliff', short: 'Off a cliff', name: 'Thrown level from the top of a cliff', ...base, v0: 15, th: 0, h: 20 },
  { id: 'kick', short: 'Over the bar', name: 'A 40 yard field goal', ...base, v0: 22, th: 40, bar: { x: 36.58, y: 3.048 } },
  { id: 'moon', short: 'On the Moon', name: 'The first throw, on the Moon', ...base, g: 1.62 },
];

const flightOf = (s) => projectile({ v0: s.v0, thetaDeg: s.th, g: s.g, y0: s.h, yLand: 0 });
const end = (s) => flightOf(s).tFlight;

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, {
    x: { name: 'x', unit: 'm', at: [-5, 5], color: CSS.green },
    y: { name: 'y', unit: 'm', at: [-2.7, 2.7], n: 4, color: CSS.blue },
    z: { name: 'time', unit: 's', at: [-2.5, 2.5], n: 4 },
  });
  const ball = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 20), steel()));
  const trace = createTrace(stage, N);
  trace.dot.scale.setScalar(0.01);
  const floor = createTrace(stage, N, M.green);
  const wall = createTrace(stage, N, M.blue);
  for (const o of [floor, wall]) o.dot.scale.setScalar(0.6);
  return {
    stage, win, ball, trace, floor, wall,
    drop: createLink(stage, { color: M.blue, opacity: 0.5 }), across: createLink(stage, { color: M.green, opacity: 0.5 }),
    ledge: createLink(stage, { width: 3, opacity: 0.7, answer: false }), post: createLink(stage, { width: 3.4, opacity: 0.9, answer: false }),
    aim: createAim(stage, { color: M.white, css: WHITE, rank: 9 }),
    grip: grip(ball, 0.45),
    vx: stage.force(M.green, CSS.green, 6), vy: stage.force(M.blue, CSS.blue, 7),
    tags: {
      top: stage.tag('', { cls: 'part', color: CSS.blue, rank: 5, answer: true }),
      land: stage.tag('', { cls: 'live', rank: 8, answer: true }),
      ledge: stage.tag('', { cls: 'part', rank: 5, given: true }),
      post: stage.tag('', { cls: 'part', rank: 5, given: true }),
      clear: stage.tag('', { cls: 'part', color: CSS.yellow, rank: 7, answer: true }),
      hint: stage.tag('Drag the arrow’s tip', { cls: 'hint', rank: 10 }),
    },
    offered: true, points: [], i: 0,
  };
}

const UP = new THREE.Vector3(0, 1, 0);
const DOWN = new THREE.Vector3(0, -1, 0);
const EAST = new THREE.Vector3(1, 0, 0);
const v3 = (...q) => new THREE.Vector3(...q);
const time = clock({ end });

export default defineScene({
  id: 'projectile', exam: 'u1', title: 'Projectile', hint: 'Drag the arrow’s tip and let go.', gapLimit: 1e-8, scenarios,
  scene: {
    views: {
      space: { label: '3D', dir: [-0.6, 0.36, 0.95], at: [0, -0.1, 0], w: 6.6, h: 4.5 },
      path: { label: 'The path', flat: true, dir: [0, 0, 1], at: [-0.1, -0.05, 0], w: 5.9, h: 3.9 },
      height: { label: 'Height', flat: true, dir: [-1, 0, 0], at: [0, -0.05, 0], w: 3.6, h: 3.9 },
      across: { label: 'Distance', flat: true, dir: [-0.001, 1, 0], at: [0.1, 0, 0], w: 3.7, h: 6.1 },
    },
    hand: {
      parts: (h) => [{ grip: h.aim.grip, axis: 'xy', aim: true }, { grip: h.grip, track: () => ({ points: h.points, i: h.i }) }],
      down(s, h, { aim }) {
        take(s, h);
        h.aiming = !!aim;
        if (h.aiming) s.t = 0;
      },
      move(s, h, at, { aim }) {
        if (!aim) { s.t = (end(s) * at) / (N - 1); return; }
        const dx = max(0.05, at.x - h.win.X(0)) / K;
        const dy = (at.y - h.win.Y(s.h)) / K;
        s.v0 = round(min(45, max(3, Math.hypot(dx, dy))) * 2) / 2;
        s.th = min(89, max(s.h > 0 ? -60 : 5, round(Math.atan2(dy, dx) / DEG)));
      },
      up(s, h) {
        h.held = false;
        if (h.aiming) { s.run.speed = watchSpeed(end(s), 3, 7); runOn(s); }
        h.aiming = false;
      },
    },
  },
  sliders: [
    ['v0', 'Speed at launch (m/s)', [3, 45, 0.5]],
    ['th', 'Angle above level (°)', (s) => [s.h > 0 ? -60 : 5, 89, 1]],
    ['h', 'Launch height (m)', [0, 60, 1], CSS.blue],
    ['g', 'Gravity g (m/s²)', [1.5, 25, 0.01], CSS.blue],
  ],
  note: 'Drag the arrow’s tip to aim, and let go to throw. Drag the ball through time.',
  ...time,
  pace(s) { s.run.speed = watchSpeed(end(s), 3, 7); },
  sweep: () => ({ key: 'v0', lo: 3, hi: 45 }),
  compute(s) {
    const f = flightOf(s);
    const t = min(max(s.t, 0), f.tFlight);
    const now = f.state(t);
    const last = f.land;
    const tBar = s.bar ? s.bar.x / now.vx : 0;
    const atBar = s.bar ? f.state(tBar).y : 0;
    return {
      t, x: now.x, y: now.y, vx: now.vx, vy: now.vy, speed: now.speed,
      range: f.range, hMax: f.hMax, tFlight: f.tFlight, tTop: max(0, f.tApex), vLand: last.speed, vyLand: last.vy,
      // The path bends by the part of g square to it: a_n = g·vx/v and ρ = v²/a_n.
      an: (s.g * now.vx) / now.speed, rho: now.speed ** 3 / (s.g * now.vx),
      ...(s.bar ? { atBar, clear: atBar - s.bar.y } : {}),
    };
  },
  verify(s, c) {
    const [vx, vy] = [s.v0 * Math.cos(s.th * DEG), s.v0 * Math.sin(s.th * DEG)];
    const step = (T) => integrate((_, [, , u, w]) => [u, w, 0, -s.g], 0, [0, s.h, vx, vy], T, 64).end;
    const size = max(1, c.range, c.hMax);
    const a = step(c.t);
    const b = step(c.tFlight);
    const path = (x) => s.h + (x * vy) / vx - (s.g * x * x) / (2 * vx * vx);
    const energy = s.h + (vy > 0 ? (vy * vy) / (2 * s.g) : 0);
    return max(abs(a[0] - c.x) / size, abs(a[1] - c.y) / size, abs(a[3] - c.vy) / s.v0, abs(b[1]) / size, abs(b[0] - c.range) / size,
      abs(path(c.x) - c.y) / size, abs(energy - c.hMax) / size, s.bar ? abs(path(s.bar.x) - c.atBar) / max(size, abs(c.atBar)) : 0);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags } = h;
    const f = flightOf(s);
    const T = f.tFlight;
    if (!h.held) {
      // One scale for x and y, so the launch angle on the screen is the real one.
      const wide = max(f.range, s.bar ? s.bar.x : 0) * 1.1;
      const high = max(f.hMax, s.bar ? s.bar.y : 0) * 1.16;
      const m = max(wide / 10, high / 5.4);
      win.fit({ x: [0, 10 * m], y: [0, 5.4 * m], z: [0, T * 1.06] });
    }
    const seen = win.face(ctx);
    const { X, Y, Z } = win;
    const t = ctx.blind ? 0 : c.t;
    const now = f.state(t);
    const inside = (q) => (q.x <= win.range.x[1] * 1.001 && q.y <= win.range.y[1] * 1.001);
    const run = Array.from({ length: N }, (_, i) => ({ t: (T * i) / (N - 1), ...f.state((T * i) / (N - 1)) }));
    h.points = run.map((q) => (inside(q) ? [X(q.x), Y(q.y), Z(q.t)] : null));
    h.i = (t / T) * (N - 1);
    h.trace.draw(h.points, h.i);
    h.floor.draw(run.map((q) => (inside(q) ? [X(q.x), Y(0), Z(q.t)] : null)), h.i);
    h.wall.draw(run.map((q) => (inside(q) ? [X(0), Y(q.y), Z(q.t)] : null)), h.i);
    // Face on, the path is one of its own shadows, so the shadows step aside.
    for (const o of [h.floor, h.wall]) o.past.line.visible = o.ahead.line.visible = !(seen.front || seen.end || seen.above);
    if (seen.front || seen.end || seen.above) h.floor.dot.visible = h.wall.dot.visible = false;
    const here = [X(now.x), Y(now.y), Z(t)];
    h.ball.visible = inside(now);
    h.ball.position.set(...here);
    h.drop.set(here, [here[0], Y(0), here[2]]);
    h.across.set(here, [X(0), here[1], here[2]]);

    const start = [X(0), Y(s.h), Z(0)];
    if (s.h > 0) h.ledge.set([X(0), Y(0), Z(0)], start); else h.ledge.hide();
    stage.say(tags.ledge, `${fig(s.h)} m`);
    tags.ledge.position.set(X(0) + 0.5, Y(s.h / 2), Z(0));
    stage.show(tags.ledge, s.h > 0 && !seen.above);
    if (!s.bar) h.post.hide();
    if (s.bar) {
      const at = f.state(s.bar.x / now.vx);
      const z = seen.front ? 0 : Z(s.bar.x / now.vx);
      if (seen.end || seen.above) h.post.hide();
      else h.post.set([X(s.bar.x), Y(0), z], [X(s.bar.x), Y(s.bar.y), z]);
      stage.say(tags.post, `bar ${fig(s.bar.y)} m high`);
      tags.post.position.set(X(s.bar.x) + 0.1, Y(s.bar.y) + 0.2, z);
      stage.say(tags.clear, c.clear > 0 ? `clears by ${fig(c.clear)} m` : at.y > 0 ? `${fig(-c.clear)} m too low` : 'falls short');
      tags.clear.position.set(X(s.bar.x) - 0.5, Y(max(s.bar.y, c.atBar)) + 0.5, z);
    }
    stage.show(tags.post, !!s.bar && !seen.end && !seen.above);
    stage.show(tags.clear, !!s.bar && !seen.end && !seen.above && !h.aiming);

    const flat = seen.end || seen.above;
    const v = v3(s.v0 * Math.cos(s.th * DEG) * K, s.v0 * Math.sin(s.th * DEG) * K, 0);
    if (flat) h.aim.hide();
    else {
      h.aim.set(v3(...start), v, `${fig(s.v0)} m/s at ${fig(s.th)}°`, [0.2, s.th > 60 ? 0.3 : 0.32, 0]);
      h.aim.hold(!ctx.blind);
    }
    const moving = t > 0.02 * T || flat;
    if (moving && !seen.end) h.vx.set(v3(...here), EAST, now.vx * K, `${steady(now.vx, s.v0)} m/s across`, v3(seen.above ? 0.2 : 0.35, seen.above ? 0 : 0.28, seen.above ? -0.9 : 0)); else h.vx.hide();
    if (moving && !seen.above) h.vy.set(v3(...here), now.vy > 0 ? UP : DOWN, abs(now.vy) * K, `${steady(abs(now.vy), s.v0)} m/s ${now.vy > 0 ? 'up' : 'down'}`, seen.end ? v3(0, 0, t > T / 2 ? -0.85 : 0.85) : v3(t > T / 2 ? 0.9 : 0.95, 0, 0)); else h.vy.hide();

    stage.say(tags.top, seen.end ? `${fig(c.hMax)} m at ${fig(c.tTop)} s` : `top ${fig(c.hMax)} m`);
    const top = f.state(c.tTop);
    tags.top.position.set(seen.end ? 0 : X(top.x), Y(top.y) + 0.34, Z(c.tTop));
    stage.show(tags.top, !seen.above && c.tTop > 0);
    stage.say(tags.land, seen.end ? `${fig(T)} s` : seen.front ? `lands at ${fig(c.range)} m` : `${fig(c.range)} m after ${fig(T)} s`);
    if (seen.end) tags.land.position.set(0, Y(0) + 0.35, Z(T) - 0.35);
    else tags.land.position.set(X(c.range) - (seen.above ? 0.35 : 0.6), Y(0) + (seen.above ? 0 : 0.34), Z(T) - (seen.above ? 1.1 : 0));
    stage.show(tags.land, !h.aiming || c.range < win.range.x[1]);
    tags.hint.position.set(start[0] + v.x + 1.1, start[1] + v.y - 0.32, start[2]);
    stage.show(tags.hint, h.offered && !ctx.blind && !flat && !s.run.playing);
    return moving ? [{ object: h.ball, r: 0.2 }] : [];
  },
  law: () => [String.raw`\textcolor{#83c167}{x=v_0\cos\theta\;t}`, String.raw`\textcolor{#58c4dd}{y=h+v_0\sin\theta\;t-\tfrac12gt^2}`],
  liveRows: (s, c) => term('time', `${fig(c.t)} s`) + term('across', `${fig(c.x)} m at ${fig(c.vx)} m/s`, CSS.green) + term('height', `${fig(c.y)} m`, CSS.blue) + term('rising at', `${fig(c.vy)} m/s`, CSS.blue)
    + term('speed', `${fig(c.speed)} m/s`) + term('top', `${fig(c.hMax)} m`) + (s.bar ? term('at the bar', `${fig(c.atBar)} m`) : '') + total('lands', `${fig(c.range)} m, ${fig(c.tFlight)} s`),
  coach(s, c) {
    if (s.bar) return { title: c.clear > 0 ? 'Over the bar' : 'Under the bar', body: `The kick takes ${fig(s.bar.x / c.vx)} s to reach the posts, 40 yards away. That time comes from the across motion alone. Put it into the up and down motion and the ball is ${fig(max(0, c.atBar))} m up. The bar is at 3.05 m.` };
    if (s.g < 3) return { title: 'Same throw, weaker pull', body: `The across speed is the same as on Earth. The Moon's pull is a sixth of ours, so the ball is up six times as long and goes six times as far: ${fig(c.range)} m.` };
    if (s.th === 0) return { title: 'Level, so it starts falling at once', body: `Nothing about the across speed shows in the fall. A ball dropped from the same ${fig(s.h)} m also lands after ${fig(c.tFlight)} s. The throw only decides how far out it lands.` };
    return { title: 'Two motions, one clock', body: `Look from above: the shadow moves at a steady ${fig(c.vx)} m/s, a straight line. Look from the side: up and down is a parabola in time. At the top the ball is not at rest. It still moves across at ${fig(c.vx)} m/s, and g still pulls down.` };
  },
});

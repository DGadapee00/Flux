/**
 * Shows that the horizontal and vertical motions of a projectile do not affect each other, and that
 * two launch angles that add to 90° land in the same place on level ground and not from a height.
 *
 * Drag is left out, so the acceleration is g, straight down, the whole way. The closed form puts the
 * landing at the later root of y(t) = y_land, a quadratic (`projectile`), or where the path meets a
 * slope through the launch point (`slopeLanding`). The check flies the same launch in small time
 * steps and bisects the last step for the landing, with no quadratic formula.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { projectile, slopeLanding } from '@flux/subjects/mechanics/kinematics.js';
import { createFlashes, flashEvery } from '@flux/shells/scene/bodies.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { WHITE, createAim, createLink, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip, steel } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { v3 } from '../scene/bodies.js';
import { defineScene, markClock, watchSpeed } from '../scene/lab.js';
import { fmt } from './define.js';

const { abs, max, min, round } = Math;
const DEG = Math.PI / 180;
const N = 200;

const show = { parts: true, twin: false };
const scenarios = [
  { id: 'level', short: 'Level', name: 'A kick on level ground, 12 m/s at 30°', v0: 12, theta: 30, y0: 0, yLand: 0, slope: 0, frac: 0.3, show },
  { id: 'height', short: 'Roof', name: 'The same kick from a 20 m roof', v0: 12, theta: 30, y0: 20, yLand: 0, slope: 0, frac: 0.3, show },
  { id: 'cliff', short: 'Cliff', name: 'A rock thrown flat off a 100 m cliff at 15 m/s', v0: 15, theta: 0, y0: 100, yLand: 0, slope: 0, frac: 0.6, show },
];

/** Where the launch comes down, by the closed forms. Null when it never reaches the landing surface. */
function landing(s) {
  if (s.slope) {
    const L = slopeLanding({ v0: s.v0, thetaDeg: s.theta, slopeDeg: s.slope, g: G });
    if (!L) return null;
    return { t: L.t, x: L.x, y: s.y0 + L.y, vx: L.vx, vy: L.vy, along: L.d };
  }
  const shot = projectile({ v0: s.v0, thetaDeg: s.theta, g: G, y0: s.y0, yLand: s.yLand });
  if (!shot.land) return null;
  return { t: shot.tFlight, x: shot.range, y: s.yLand, vx: shot.land.vx, vy: shot.land.vy, along: shot.range };
}

/** Seconds in the air, or a stand-in for a launch that never comes down on the landing surface. */
const airTime = (s) => landing(s)?.t ?? Math.max(1, (1.4 * s.v0 * Math.sin(s.theta * DEG)) / G);
const clock = markClock({ key: 'frac', end: () => 1, through: true });
const rate = (s) => { s.run.speed = watchSpeed(airTime(s), 3, 7) / airTime(s); };

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, {
    x: { name: 'x', unit: 'm', at: [-4.1, 4.1], color: CSS.green },
    y: { name: 'y', unit: 'm', at: [-3.3, 3.3], n: 5, color: CSS.blue },
    z: { name: 'time', unit: 's', at: [-2.4, 2.4], n: 4 },
  });
  const ball = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 32, 20), steel()));
  const trace = createTrace(stage, N);
  trace.dot.scale.setScalar(0.01);
  const shadow = (color) => ({ line: createTrace(stage, N, color), marks: createFlashes(stage, { most: 40, color, r: 0.055 }) });
  return {
    stage, win, ball, trace, floor: shadow(M.green), wall: shadow(M.blue),
    flashes: createFlashes(stage, { most: 40, color: M.yellow, r: 0.055 }),
    twin: createTrace(stage, N, M.gold),
    drop: createLink(stage, { color: M.blue, opacity: 0.45 }), across: createLink(stage, { color: M.green, opacity: 0.45 }),
    ledge: createLink(stage, { width: 7, opacity: 0.45, answer: false }), ground: createLink(stage, { width: 4, opacity: 0.75, answer: false }),
    aim: createAim(stage, { color: M.white, css: WHITE, rank: 9 }), grip: grip(ball, 0.42),
    vx: stage.force(M.green, CSS.green, 6), vy: stage.force(M.blue, CSS.blue, 7),
    tags: {
      top: stage.tag('', { cls: 'part', color: CSS.blue, rank: 5, answer: true }),
      land: stage.tag('', { cls: 'live', rank: 8, answer: true }),
      twin: stage.tag('', { cls: 'part', color: CSS.gold, rank: 4, answer: true }),
      hint: stage.tag('Drag the arrow’s tip', { cls: 'hint', rank: 10 }),
    },
    offered: true, points: [], i: 0,
  };
}

const [UP, DOWN, EAST] = [v3(0, 1, 0), v3(0, -1, 0), v3(1, 0, 0)];

export default defineScene({
  id: 'projectile', exam: 'u2', title: 'Projectile', scenarios,
  hint: 'Drag the arrow’s tip and let go to throw. Drag is left out: there is no air here.',
  scene: {
    views: {
      path: { label: 'Path', flat: true, dir: [0, 0, 1], at: [-0.1, -0.2, 0], w: 4.7, h: 4.2 },
      space: { label: 'With time', dir: [-0.6, 0.36, 0.95], at: [0, -0.1, 0], w: 5.7, h: 5 },
      height: { label: 'Height', flat: true, dir: [-1, 0, 0], at: [0, -0.2, 0], w: 3.4, h: 4.2 },
      across: { label: 'Distance', flat: true, dir: [-0.001, 1, 0], at: [0.1, 0, 0], w: 3.6, h: 5.2 },
    },
    hand: {
      parts: (h) => [{ grip: h.aim.grip, axis: 'xy', aim: true }, { grip: h.grip, track: () => ({ points: h.points, i: h.i }) }],
      down(s, h, { aim }) {
        take(s, h);
        h.aiming = !!aim;
        if (aim) s.frac = 0;
      },
      move(s, h, at, { aim }) {
        if (!aim) { s.frac = min(1, max(0, at / (N - 1))); return; }
        const dx = max(0.02, at.x - h.win.X(0)) / h.K;
        const dy = (at.y - h.win.Y(s.y0)) / h.K;
        s.v0 = round(min(80, max(1, Math.hypot(dx, dy))) * 2) / 2;
        s.theta = min(85, max(s.y0 > s.yLand || s.slope < 0 ? -45 : 5, round(Math.atan2(dy, dx) / DEG)));
      },
      up(s, h) {
        h.held = false;
        if (h.aiming) { rate(s); Object.assign(s.run, { playing: true, goal: null }); s.frac = 0; }
        h.aiming = false;
      },
    },
  },
  sliders: [
    ['v0', 'Launch speed (m/s)', [1, 80, 0.5]],
    ['theta', 'Angle above the horizontal (°)', [-45, 85, 1]],
    ['y0', 'Height of the launch (m)', [0, 120, 0.5], CSS.blue],
    ['yLand', 'Height of the landing (m)', [0, 40, 0.5], CSS.blue],
    ['slope', 'Slope from the launch point (°, 0 for none)', [-40, 40, 1]],
  ],
  hidden: (s, key) => key === 'yLand' && !!s.slope,
  switches: [['parts', 'Parts'], ['twin', '90° − θ']],
  note: 'Green and blue are the two motions on their own. Their marks are equal times apart.',
  ...clock,
  pace(s) {
    clock.pace(s);
    rate(s);
  },
  predictions: [
    {
      id: 'projectile-complement',
      scenario: 'level',
      ask: String.raw`On level ground, change the launch angle from $30^\circ$ to $60^\circ$ at the same speed. What happens to the range and to the highest point?`,
      apply(s) { s.theta = 60; },
      watch: [
        { id: 'range', label: 'the range', get: (c) => c.range },
        { id: 'hMax', label: 'the highest point', get: (c) => c.hMax },
      ],
      mode: 'dir',
      expect: { range: 'same', hMax: 'bigger' },
      why: String.raw`On level ground $R = v_0^2\sin 2\theta/g$, and $\sin 60^\circ = \sin 120^\circ$, so the two ranges match. The height is $v_0^2\sin^2\theta/(2g)$, and the steeper launch has the larger vertical part.`,
    },
    {
      id: 'projectile-speed',
      scenario: 'level',
      ask: String.raw`Double the launch speed, from $12$ to $24\ \mathrm{m/s}$. Keep the angle at $30^\circ$.`,
      apply(s) { s.v0 *= 2; },
      watch: [
        { id: 'range', label: 'the range', get: (c) => c.range, mode: 'factor' },
        { id: 'tFlight', label: 'the time in the air', get: (c) => c.tFlight, mode: 'factor' },
      ],
      expect: { range: 4, tFlight: 2 },
      why: String.raw`Both components of the launch double. The time in the air is $2v_0\sin\theta/g$, so it doubles. The range is the horizontal speed times that time, two doublings, so it is four times as far.`,
    },
    {
      id: 'projectile-roof',
      scenario: 'height',
      ask: String.raw`Now the kick is from a $20\ \mathrm{m}$ roof. Change the angle from $30^\circ$ to $60^\circ$ again. Is the range still the same?`,
      apply(s) { s.theta = 60; },
      watch: [{ id: 'range', label: 'how far from the wall it lands', get: (c) => c.range }],
      mode: 'dir',
      expect: { range: 'smaller' },
      why: String.raw`The rule that $\theta$ and $90^\circ - \theta$ tie holds only when the launch and the landing are at one height. From a roof the ball has $20\ \mathrm{m}$ more to fall. The flatter launch has more horizontal speed to spend in that extra time, so it lands farther out: $28.3\ \mathrm{m}$ against $20.0\ \mathrm{m}$.`,
    },
    {
      id: 'projectile-flat',
      scenario: 'cliff',
      ask: String.raw`Throw the rock flat off the cliff twice as fast, $30\ \mathrm{m/s}$ instead of $15$. What happens to its time in the air and to how far out it lands?`,
      apply(s) { s.v0 *= 2; },
      watch: [
        { id: 'tFlight', label: 'the time in the air', get: (c) => c.tFlight, mode: 'factor' },
        { id: 'range', label: 'how far out it lands', get: (c) => c.range, mode: 'factor' },
      ],
      expect: { tFlight: 1, range: 2 },
      why: String.raw`A flat throw starts with no vertical speed, so its fall is the same $100\ \mathrm{m}$ drop from rest whatever the horizontal speed: $\sqrt{2h/g} = 4.52\ \mathrm{s}$. The horizontal motion does not change the vertical one. Twice the speed for the same time is twice as far.`,
    },
  ],
  recompute(state, computed) {
    const th = state.theta * DEG;
    const v0x = state.v0 * Math.cos(th);
    const v0y = state.v0 * Math.sin(th);
    const L = landing(state);
    computed.v0x = v0x;
    computed.v0y = v0y;
    computed.lands = !!L;
    computed.tFlight = L ? L.t : NaN;
    computed.range = L ? L.x : NaN;
    computed.yEnd = L ? L.y : NaN;
    computed.along = L ? L.along : NaN;
    computed.speed = L ? Math.hypot(L.vx, L.vy) : NaN;
    computed.landAngle = L ? Math.atan2(-L.vy, L.vx) / DEG : NaN;
    // The top: the instant v_y = 0, if it comes before the landing.
    const tTop = v0y > 0 ? v0y / G : 0;
    computed.tTop = L && tTop <= L.t ? tTop : 0;
    computed.xTop = v0x * computed.tTop;
    computed.hMax = state.y0 + v0y * computed.tTop - 0.5 * G * computed.tTop ** 2;
    // The moment the slider picks.
    const t = L ? Math.min(1, Math.max(0, state.frac)) * L.t : 0;
    computed.t = t;
    computed.x = v0x * t;
    computed.y = state.y0 + v0y * t - 0.5 * G * t * t;
    computed.vx = v0x;
    computed.vy = v0y - G * t;
    computed.speedNow = Math.hypot(computed.vx, computed.vy);
  },
  second(state) {
    // Fly it in steps of 1 ms. With a constant acceleration each step is exact, so the error is only
    // rounding. Bisect the step that crosses the landing surface, and the one where v_y changes sign.
    const th = state.theta * DEG;
    const vx = state.v0 * Math.cos(th);
    const surface = (x) => (state.slope ? state.y0 + x * Math.tan(state.slope * DEG) : state.yLand);
    const h = 1e-3;
    let x = 0;
    let y = state.y0;
    let vy = state.v0 * Math.sin(th);
    let t = 0;
    let top = { t: 0, y: state.y0 };
    let land = null;
    let above = y - surface(x) > 1e-9;
    const at = (x0, y0, vy0, tau) => ({ x: x0 + vx * tau, y: y0 + vy0 * tau - 0.5 * G * tau * tau, vy: vy0 - G * tau });
    for (let i = 0; i < 1e6 && !land; i += 1) {
      const next = at(x, y, vy, h);
      if (vy > 0 && next.vy <= 0) {
        let lo = 0;
        let hi = h;
        for (let k = 0; k < 60; k += 1) {
          const mid = 0.5 * (lo + hi);
          if (at(x, y, vy, mid).vy > 0) lo = mid;
          else hi = mid;
        }
        top = { t: t + lo, y: at(x, y, vy, lo).y };
      }
      const gapNext = next.y - surface(next.x);
      if (above && gapNext <= 0) {
        let lo = 0;
        let hi = h;
        for (let k = 0; k < 60; k += 1) {
          const mid = 0.5 * (lo + hi);
          const p = at(x, y, vy, mid);
          if (p.y - surface(p.x) > 0) lo = mid;
          else hi = mid;
        }
        const p = at(x, y, vy, hi);
        land = { t: t + hi, x: p.x, y: p.y, vy: p.vy };
        break;
      }
      if (gapNext > 0) above = true;
      x = next.x;
      y = next.y;
      vy = next.vy;
      t += h;
      if (y < -1e4) break;
    }
    if (!land) return { lands: false };
    if (top.t > land.t) top = { t: 0, y: state.y0 };
    return {
      lands: true,
      tFlight: land.t,
      range: land.x,
      hMax: top.y,
      tTop: top.t,
      speed: Math.hypot(vx, land.vy),
      landAngle: Math.atan2(-land.vy, vx) / DEG,
    };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags } = h;
    const T = airTime(s);
    const at = (t, v0y = c.v0y, v0x = c.v0x) => ({ t, x: v0x * t, y: s.y0 + v0y * t - 0.5 * G * t * t });
    const run = Array.from({ length: N }, (_, i) => at((T * i) / (N - 1)));
    if (!h.held) {
      // One scale for x and y, so the launch angle on the screen is the real one. The ball sets the lowest point.
      const low = min(0, ...run.map((q) => q.y), s.slope < 0 && c.lands ? c.yEnd : 0);
      const wide = max(...run.map((q) => q.x), 1) * 1.12;
      const high = (max(...run.map((q) => q.y), s.yLand, s.y0) - low) * 1.14;
      const m = max(wide / 8.2, high / 6.6, 0.05);
      const under = low < 0 ? 1.08 * low : 0;
      win.fit({ x: [0, 8.2 * m], y: [under, under + 6.6 * m], z: [0, T * 1.06] });
      h.K = min(0.12, 2.2 / s.v0);
    }
    const seen = win.face(ctx);
    const { X, Y, Z } = win;
    const { K } = h;
    const t = ctx.blind ? 0 : min(1, max(0, s.frac)) * T;
    const now = at(t);
    const vy = c.v0y - G * t;
    const base = win.range.y[0];
    const inside = (q) => q.x <= win.range.x[1] * 1.001 && q.y <= win.range.y[1] * 1.001 && q.y >= base - 1e-6 * win.range.y[1];
    const spot = (q) => (inside(q) ? [X(q.x), Y(q.y), Z(q.t)] : null);
    h.points = run.map(spot);
    h.i = (t / T) * (N - 1);
    h.trace.draw(h.points, h.i);
    const dt = flashEvery(T, 9);
    h.flashes.draw((u) => spot(at(u)), T, dt, t);

    // The two motions on their own: the shadow on the ground and the shadow on the wall.
    const parts = s.show.parts !== false;
    const flat = seen.front || seen.end || seen.above;
    const under = (q) => (inside(q) ? [X(q.x), win.at.y[0] + (seen.front ? 0.07 : 0), Z(q.t)] : null);
    const beside = (q) => (inside(q) ? [X(0) + (seen.front ? 0.07 : 0), Y(q.y), Z(q.t)] : null);
    for (const [g, place, on] of [[h.floor, under, parts && !seen.end], [h.wall, beside, parts && !seen.above]]) {
      g.line.draw(run.map(place), h.i);
      for (const o of [g.line.past, g.line.ahead]) o.line.visible = on && !flat;
      g.line.dot.visible &&= on;
      g.marks.draw((u) => (on ? place(at(u)) : null), T, dt, t);
    }
    const here = spot(now) || [X(0), Y(0), 0];
    h.ball.visible = inside(now);
    h.ball.position.set(...here);
    if (parts && inside(now)) { h.drop.set(here, under(now)); h.across.set(here, beside(now)); } else { h.drop.hide(); h.across.hide(); }

    // The ground: level at the landing height, or the slope through the launch point.
    const z = seen.front || seen.end || seen.above ? 0 : Z(0);
    const far = win.range.x[1];
    if (s.slope) {
      const g = Math.tan(s.slope * DEG);
      const reach = min(far, g > 0 ? (win.range.y[1] - s.y0) / g : (s.y0 - base) / -g);
      h.ground.set([X(0), Y(s.y0), z], [X(reach), Y(s.y0 + reach * g), z]);
    } else h.ground.set([X(s.yLand > 0 ? 0.55 * (c.range || far) : 0), Y(s.yLand), z], [X(far), Y(s.yLand), z]);
    h.ground.o.visible = !seen.end && !seen.above;
    if (s.y0 > base && !seen.above) h.ledge.set([X(0), Y(max(base, 0)), Z(0)], [X(0), Y(s.y0), Z(0)]); else h.ledge.hide();

    // The other angle that lands in the same place on level ground.
    const twin = s.show.twin === true && !ctx.blind && !seen.end && !seen.above;
    const th2 = 90 - s.theta;
    if (twin) {
      const other = projectile({ v0: s.v0, thetaDeg: th2, g: G, y0: s.y0, yLand: s.yLand });
      const T2 = other.tFlight || T;
      const line = Array.from({ length: N }, (_, i) => at((T2 * i) / (N - 1), s.v0 * Math.sin(th2 * DEG), s.v0 * Math.cos(th2 * DEG)));
      h.twin.draw(line.map(spot), min(1, t / T2) * (N - 1));
      const k = line.findIndex((q, i) => i > 4 && !inside(q));
      const q = line[k > 0 ? max(2, k - 6) : round(N * 0.42)];
      stage.say(tags.twin, `${fmt(th2, 3)}° lands at ${fmt(other.range, 3)} m`);
      tags.twin.position.set(X(q.x) + 1.1, Y(q.y), Z(q.t));
    }
    for (const o of [h.twin.past.line, h.twin.ahead.line]) o.visible = twin;
    h.twin.dot.visible &&= twin;
    stage.show(tags.twin, twin);

    const start = v3(X(0), Y(s.y0), Z(0));
    const v = v3(c.v0x * K, c.v0y * K, 0);
    if (seen.end || seen.above) h.aim.hide();
    else {
      h.aim.set(start, v, `${fmt(s.v0, 3)} m/s at ${fmt(s.theta, 3)}°`, [s.theta > 60 ? 0.9 : 0.35, 0.3, 0]);
      h.aim.hold(!ctx.blind);
    }
    const moving = t > 0.02 * T && parts;
    const Kv = min(K * 0.8, 1.6 / max(1e-9, abs(c.v0y), abs(c.v0y - G * T)));
    if (moving && !seen.end) h.vx.set(v3(...here), EAST, c.v0x * Kv, `${fmt(c.v0x, 3)} m/s`, v3(0.45, seen.above ? 0 : 0.24, seen.above ? -0.5 : 0)); else h.vx.hide();
    if (moving && !seen.above) h.vy.set(v3(...here), vy > 0 ? UP : DOWN, abs(vy) * Kv, `${abs(vy).toFixed(1)} m/s ${vy > 0 ? 'up' : 'down'}`, seen.end ? v3(0, 0, t > T / 2 ? -0.8 : 0.8) : v3(0.85, 0, 0)); else h.vy.hide();

    stage.say(tags.top, `top ${fmt(c.hMax, 3)} m at ${fmt(c.tTop, 3)} s`);
    const top = at(c.tTop);
    tags.top.position.set(seen.end ? 0 : X(top.x), Y(top.y) + 0.3, Z(c.tTop));
    stage.show(tags.top, !seen.above && c.tTop > 0);
    stage.say(tags.land, seen.end ? `${fmt(c.tFlight, 3)} s` : `${fmt(c.range, 3)} m after ${fmt(c.tFlight, 3)} s`);
    if (seen.end) tags.land.position.set(0, Y(c.yEnd || 0) + 0.3, Z(T) - 0.4);
    else tags.land.position.set(min(3.1, X(c.range || 0)), Y(c.yEnd || 0) + (seen.above ? 0 : 0.34), Z(T) - (seen.above ? 0.5 : 0));
    stage.show(tags.land, c.lands && (t >= T || flat === false));
    tags.hint.position.set(start.x + v.x + 1.1, start.y + v.y - 0.3, start.z);
    stage.show(tags.hint, h.offered && !ctx.blind && !seen.end && !seen.above && !s.run.playing);
    return moving ? [{ object: h.ball, r: 0.18 }] : [];
  },
  law: () => [
    String.raw`x = v_0\cos\theta\,t,\qquad y = y_0 + v_0\sin\theta\,t - \tfrac12 g t^2`,
    String.raw`R = \dfrac{v_0^2\sin 2\theta}{g}\quad\text{(launch and landing at one height)}`,
  ],
  readoutCells(state, computed) {
    const rows = [
      ['Lands this far out', computed.lands ? `${fmt(computed.range)} m` : 'never reaches it'],
      ['Time in the air', `${fmt(computed.tFlight)} s`],
      ['Highest point', `${fmt(computed.hMax)} m, at ${fmt(computed.tTop, 3)} s`],
      ['Landing speed', `${fmt(computed.speed)} m/s, ${fmt(computed.landAngle, 3)}° below the horizontal`],
      [String.raw`At $t = ${fmt(computed.t, 3)}$ s`, String.raw`$v_x = ${fmt(computed.vx, 3)}$, $v_y = ${fmt(computed.vy, 3)}$ m/s`],
    ];
    if (state.slope) rows.splice(1, 0, ['Distance along the slope', `${fmt(computed.along)} m`]);
    return rows;
  },
  coach(state, computed) {
    const level = !state.slope && Math.abs(state.y0 - state.yLand) < 1e-9;
    const body = [
      String.raw`Sideways nothing pushes, so $v_x = ${fmt(computed.v0x, 4)}$ m/s from launch to landing: watch its arrow keep its length. Up and down it is free fall, with $v_y$ falling by $9.81$ m/s every second. The only thing the two motions share is the time.`,
    ];
    if (!computed.lands) body.push(String.raw`This launch never gets up to the landing height, so it has no landing point.`);
    else if (level) body.push(String.raw`Launch and landing are at one height, so $R = v_0^2\sin 2\theta/g = ${fmt(computed.range, 4)}$ m. The angle $90^\circ - \theta$ lands in the same place. Turn on 90° − θ to see it.`);
    else body.push(String.raw`Launch and landing are at different heights, so the level-ground range formula does not apply. The landing time is the later root of $y(t) = y_{\text{land}}$: here $${fmt(computed.tFlight, 4)}$ s, and the ball lands $${fmt(computed.range, 4)}$ m out.`);
    body.push(String.raw`<b>What the model leaves out.</b> Air drag. A real ball loses speed to the air, most of it at high speed, so it falls short of these numbers and comes down steeper than it went up. Spin, wind and the curve of the Earth are left out too.`);
    return { title: 'Two motions, one clock', body };
  },
});

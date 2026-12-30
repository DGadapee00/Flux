/**
 * Shows that a tangential launch is a circle only at √(GM/r), an ellipse on either side of it,
 * and an escape once the speed reaches √2 times the circular speed.
 *
 * The closed form is the conic from energy and angular momentum. The check is an RK4 step of the
 * same inverse-square motion: specific angular momentum has to survive the step.
 *
 * Numbers: OpenStax University Physics Vol. 1 §13.4, "The International Space Station"
 * (400 km, Earth 5.96×10²⁴ kg, radius 6.37×10⁶ m). The 9000 kg craft is the Soyuz of the same section.
 */
import {
  GRAV, circularOrbitPeriod, circularOrbitSpeed, conic, escapeSpeed,
  gravityEnergy, gravityField, gravityForce, rk4Central,
} from '@flux/subjects/mechanics/gravitation.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { clock } from '@flux/shells/scene/clock.js';
import { WHITE, createAim, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createFace, createRoller, paint, v3 } from '../scene/bodies.js';
import { createBars } from '../scene/charts.js';
import { defineScene, fmtTime, onPhone, shortUnit } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, acos, cbrt, cos, hypot, max, min, round, sin, sqrt } = Math;
const EARTH_M = 5.96e24;
const EARTH_R = 6.37e6;

const base = { M: EARTH_M, r: EARTH_R + 4e5, R: EARTH_R, f: 1, m: 9000, pair: false, t: 0 };
const scenarios = [
  { ...base, id: 'iss', short: 'Space station', name: 'A 9000 kg craft in the 400 km orbit' },
  { ...base, id: 'surface', short: 'At the ground', name: 'A circular orbit at the surface', r: EARTH_R },
  { ...base, id: 'higher', name: '2 000 km up', r: EARTH_R + 2e6 },
  { ...base, id: 'gps', short: 'GPS', name: 'About 20 000 km up, where GPS flies', r: EARTH_R + 2.0e7 },
  { ...base, id: 'ellipse', short: 'Too slow', name: 'Launched slower than the circular speed', r: 8 * EARTH_R, f: 0.7 },
  { ...base, id: 'escape', short: 'Escape', name: 'Launched at escape speed', f: Math.SQRT2 },
  { ...base, id: 'pair', short: 'Two craft', name: 'Two 9000 kg vehicles, 10 m apart', M: 9000, m: 9000, r: 10, R: 10, f: 1, pair: true },
];

function closed(state) {
  const vCirc = circularOrbitSpeed(state.M, state.r);
  const v = state.f * vCirc;
  const launched = conic(state.M, state.r, v);
  const bound = launched.bound ? 1 : 0;
  const U = gravityEnergy(state.m, state.M, state.r);
  const Us = gravityEnergy(state.m, state.M, state.R);
  const E = state.m * launched.specE;
  return {
    v,
    g: gravityField(state.M, state.r),
    vesc: escapeSpeed(state.M, state.r),
    force: gravityForce(state.m, state.M, state.r),
    accel: gravityForce(state.m, state.M, state.r) / state.m,
    E,
    K: 0.5 * state.m * v * v,
    dU: U - Us,
    dE: E - Us,
    e: launched.e,
    a: launched.a,
    T: bound ? circularOrbitPeriod(state.M, launched.a) : 0,
    bound,
    h: launched.h,
    r: state.r,
  };
}

const STEPS = 480;
/** How far out the picture goes, in launch distances, for a path that does not come back soon. */
const FAR = 5;

/**
 * The path as a table of time and place, from the launch. Time is the area swept over h/2, added up in small angles, so
 * one rule covers every conic. A path that meets the ground stops there. Two bodies let go fall straight together instead.
 */
function track(s) {
  const key = [s.M, s.r, s.R, s.f, s.m, s.pair].join();
  if (track.key === key) return track.last;
  const list = [];
  const mu = GRAV * s.M;
  let ends = 'round';
  if (s.pair) {
    // Radial fall from rest: r = r₀cos²η and t = √(r₀³/2G(M+m)) (η + sin η cos η).
    const unit = sqrt(s.r ** 3 / (2 * GRAV * (s.M + s.m)));
    const last = acos(sqrt(0.3));
    for (let i = 0; i <= STEPS; i += 1) { const q = (last * i) / STEPS; list.push([unit * (q + sin(q) * cos(q)), s.r * cos(q) ** 2, 0]); }
    ends = 'meet';
  } else {
    const o = conic(s.M, s.r, s.f * circularOrbitSpeed(s.M, s.r));
    const p = (o.h * o.h) / mu;
    const nu0 = s.f < 1 ? PI : 0;
    const rad = (nu) => p / (1 + o.e * cos(nu));
    const farthest = o.bound ? o.a * (1 + o.e) : Infinity;
    const low = o.bound ? o.a * (1 - o.e) : s.r;
    let turn = 2 * PI;
    if (farthest > FAR * 1.4 * s.r) { ends = 'far'; turn = acos((p / (FAR * s.r) - 1) / o.e); }
    if (low < s.R * (1 - 1e-9)) { ends = 'ground'; turn = PI - acos((p / s.R - 1) / o.e); }
    const step = turn / STEPS;
    let t = 0;
    for (let i = 0; i <= STEPS; i += 1) {
      const nu = nu0 + i * step;
      if (i > 0) t += (step / (6 * o.h)) * (rad(nu - step) ** 2 + 4 * rad(nu - step / 2) ** 2 + rad(nu) ** 2);
      list.push([t, rad(nu) * cos(nu - nu0), rad(nu) * sin(nu - nu0)]);
    }
  }
  const box = { x: [min(...list.map((q) => q[1])), max(...list.map((q) => q[1]))], y: [min(...list.map((q) => q[2])), max(...list.map((q) => q[2]))] };
  track.key = key;
  track.last = { list, ends, box, T: list[STEPS][0] };
  return track.last;
}
/** Where it is at time t, and how many table rows lie behind it. */
function place(path, t) {
  const { list } = path;
  let [lo, hi] = [0, STEPS];
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (list[mid][0] <= t) lo = mid; else hi = mid; }
  const [a, b] = [list[lo], list[hi]];
  const f = min(1, max(0, (t - a[0]) / (b[0] - a[0])));
  return { i: lo, x: a[1] + f * (b[1] - a[1]), y: a[2] + f * (b[2] - a[2]), dir: [b[1] - a[1], b[2] - a[2]] };
}
const time = clock({ end: (s) => track(s).T, watch: 8 });

const FRAME = { x: [-3.7, 1.15], y: [-0.5, 3.75] };
const LEFT = -2.7;

function build(ctx) {
  const stage = createStage(ctx);
  // A craft one unit long: a body and two wings of solar cells.
  const craft = (color) => {
    const o = stage.add(new THREE.Group());
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.42, 8, 20), paint(color));
    const wings = [-1, 1].map((k) => { const w = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.26, 0.03), paint(0x3c6e9e)); w.position.x = k * 0.5; return w; });
    o.add(body, ...wings);
    return o;
  };
  const ball = (color) => stage.add(new THREE.Mesh(new THREE.SphereGeometry(1, 36, 24), paint(color)));
  const knob = stage.bead(0.1, M.yellow, false);
  const line = (color, o = {}) => createLines(stage, { color, width: 2.8, opacity: 1, answer: true, most: STEPS + 2, ...o });
  return {
    stage, one: craft(0xc9c3bd), two: craft(0xe0a458), balls: [ball(0x5c7886), ball(0xe0a458)], planet: createRoller(stage, { color: 0x3f7fa6 }),
    knob, hold: grip(knob, 0.42), aim: createAim(stage, { color: M.white, css: WHITE, rank: 9 }),
    past: line(M.yellow, { width: 3.4 }), ahead: line(M.white, { width: 1.8, opacity: 0.35 }), dims: createLines(stage, { width: 1.5, opacity: 0.6, most: 12 }),
    F: stage.force(M.blue, CSS.blue, 7), F2: stage.force(M.blue, CSS.blue, 7),
    bars: createBars(stage, [['K', M.white, WHITE], ['U', M.blue, CSS.blue], ['E', M.yellow, CSS.yellow]], { w: 0.5 }),
    win: createWindow(stage, { x: { name: 'distance from the center', unit: 'm', at: [-2.9, 3.4], n: 7 }, y: { name: 'speed', unit: 'km/s', times: 1e-3, at: [-3.35, -1.5], n: 4, secret: true } }),
    circle: line(M.green, { most: 90 }), leave: line(M.red, { most: 90 }), over: createFace(stage, { color: M.red, opacity: 0 }), run: line(M.yellow, { width: 3.4 }), dot: stage.bead(0.1, M.yellow),
    tags: {
      alt: stage.tag('', { cls: 'part', rank: 8, given: true }), clock: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }), end: stage.tag('', { cls: 'part', rank: 7, answer: true }),
      circle: stage.tag('circle', { cls: 'part', color: CSS.green, rank: 6, answer: true }), leave: stage.tag('escape', { cls: 'part', color: CSS.red, rank: 6, answer: true }), energy: stage.tag('energy (J)', { cls: 'part', rank: 5 }),
      m1: stage.tag('', { cls: 'part', rank: 7, given: true }), m2: stage.tag('', { cls: 'part', rank: 7, given: true }), hint: stage.tag('', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'orbit', exam: 'u9', title: 'Orbit', scenarios,
  hint: 'Circular speed is √(GM/r). Escape is √2 times that, and the total energy is then zero.',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, 0.1, 0], w: 4.1, h: 4.15 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'x', key: 'r' }, { grip: h.aim.grip, axis: 'y', key: 'f' }],
      down(s, h) { take(s, h); s.t = 0; },
      move(s, h, at, { key }) {
        const { K, C, tall } = h.fit;
        if (key === 'f') { s.f = min(1.45, max(0.55, round(((at - C[1]) / tall) * 100) / 100)); return; }
        const r = (min(3.7, at) - C[0]) / K;
        s.r = s.pair ? Number(max(0.2 * h.fit.r, r).toPrecision(3)) : s.R + max(0, round((r - s.R) / 1e5) * 1e5);
      },
      up(s, h) { h.held = false; s.t = 0; time.pace(s); s.run.playing = true; },
    },
  },
  get: (s, key) => (key === 'alt' ? (s.r - s.R) / 1e3 : ['r', 'm', 'M', 'R'].includes(key) ? Math.log10(s[key]) : s[key]),
  sliders: [
    ['alt', 'Height above the surface (km)', [0, 50000, 100]],
    ['r', 'Distance apart (m)', [0, 24, 0.01], '', 10],
    ['f', 'Launch speed, in circular speeds', [0.55, 1.45, 0.01]],
    ['M', 'Mass of the planet, or of the other body (kg)', [3, 42, 0.01], '', 10],
    ['R', 'Radius of the planet (km)', [5, 9, 0.01], '', [10, 1e3]],
    ['m', 'Mass of the craft (kg)', [0, 42, 0.01], '', 10],
  ],
  hidden: (s, key) => (s.pair ? ['alt', 'f', 'R'].includes(key) : key === 'r'),
  set(s, key, x) {
    if (key === 'alt') s.r = s.R + x * 1e3;
    else if (key === 'R') { const up = s.r - s.R; s.R = 10 ** x; s.r = s.R + up; } else s[key] = ['r', 'm', 'M'].includes(key) ? 10 ** x : x;
    if (s.pair) s.R = s.r;
    time.pace(s);
    s.t = min(s.t, time.end(s));
  },
  ...time,
  predictions: [
    {
      id: 'orbit-radius',
      scenario: 'iss',
      ask: 'Double the orbital radius and keep the launch at the circular speed. What happens to the period?',
      apply(s) { s.r *= 2; },
      watch: [{ id: 'T', label: 'the period', get: (c) => c.T }],
      mode: 'factor',
      factors: [4, 2.828, 2, 1, 0.5],
      expect: { T: 2.828 },
      why: 'Kepler’s third law gives T² ∝ r³, so doubling the radius multiplies the period by 2^(3/2), which is 2.828.',
    },
    {
      id: 'orbit-mass',
      scenario: 'iss',
      ask: 'Double the craft’s mass and leave the orbit alone. What happens to the orbital speed?',
      apply(s) { s.m *= 2; },
      watch: [{ id: 'v', label: 'the orbital speed', get: (c) => c.v }],
      mode: 'factor',
      factors: [4, 2.828, 2, 1, 0.5],
      expect: { v: 1 },
      why: 'The craft’s mass cancels between the gravitational force and Newton’s second law. The speed depends on the central mass and the radius.',
    },
    {
      id: 'orbit-fast',
      scenario: 'iss',
      ask: 'Raise the launch from the circular speed to 1.25 times that speed. What happens to the eccentricity?',
      apply(s) { s.f = 1.25; },
      watch: [{ id: 'e', label: 'the eccentricity', get: (c) => c.e }],
      mode: 'dir',
      expect: { e: 'bigger' },
      why: 'A circular orbit has eccentricity zero. Any other tangential speed stretches the path into an ellipse, so the eccentricity rises.',
    },
    {
      id: 'iss-g',
      scenario: 'iss',
      ask: 'Raise the craft from 400 km to 2 000 km. What happens to g at the orbit?',
      apply(s) { s.r = s.R + 2e6; },
      watch: [{ id: 'g', label: 'g at the orbit', get: (c) => c.g }],
      mode: 'dir',
      expect: { g: 'smaller' },
      why: 'g = GM/r². A higher orbit is farther from the center, so the field is weaker. It is not zero.',
    },
  ],
  recompute(state, computed) {
    state.f = Math.min(1.45, Math.max(0.55, state.f));
    state.R = Math.max(state.R, 1);
    state.r = Math.max(state.r, state.pair ? 1 : state.R);
    Object.assign(computed, closed(state));
  },
  second(state) {
    const mu = GRAV * state.M;
    const vCirc = Math.sqrt(mu / state.r);
    const v = state.f * vCirc;
    const specE = 0.5 * v * v - mu / state.r;
    const h = state.r * v;
    const local = Math.sqrt((state.r * state.r * state.r) / mu);
    const steps = 4000;
    const end = rk4Central({ M: state.M, x: state.r, y: 0, vx: 0, vy: v, dt: (0.04 * local) / steps, steps });
    const scale = mu / state.r;
    const kept = Math.abs(end.h - h) <= 1e-8 * Math.abs(h) && Math.abs(end.specE - specE) <= 1e-8 * scale;
    if (!kept) return { v: NaN, h: NaN };
    const bound = specE < 0;
    const e = Math.sqrt(Math.max(0, 1 + (2 * specE * h * h) / (mu * mu)));
    const a = bound ? -mu / (2 * specE) : 0;
    const U = (-mu * state.m) / state.r;
    const Us = (-mu * state.m) / state.R;
    const E = state.m * specE;
    return {
      v,
      g: vCirc * vCirc / state.r,
      vesc: vCirc * Math.SQRT2,
      force: (mu * state.m) / (state.r * state.r),
      accel: mu / (state.r * state.r),
      E,
      K: 0.5 * state.m * v * v,
      dU: U - Us,
      dE: E - Us,
      e,
      a,
      T: bound ? 2 * Math.PI * Math.sqrt((a * a * a) / mu) : 0,
      bound: bound ? 1 : 0,
      h: end.h,
      r: state.r,
    };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    const path = track(s);
    const t = h.held || ctx.blind ? 0 : min(s.t, path.T);
    const now = place(path, t);
    const dist = hypot(now.x, now.y);
    const { pair } = s;
    h.planet.o.visible = !pair;
    for (const o of [h.past, h.ahead]) o.draw();
    h.dims.draw(); h.aim.hide(); h.F.hide(); h.F2.hide();
    for (const o of [tags.m1, tags.m2]) stage.show(o, pair);
    for (const o of [tags.circle, tags.leave, tags.energy]) stage.show(o, !pair);
    h.knob.visible = h.hold.visible = !ctx.blind;
    const small = s.M < 1e6 && s.m < 1e6;
    h.one.visible = pair && small; h.two.visible = !pair || small;
    h.balls.forEach((o) => { o.visible = pair && !small; });

    if (pair) {
      const K = h.held ? h.fit.K : 4.9 / s.r;
      if (!h.held) h.fit = { K, C: [LEFT, 0], r: s.r, tall: 1 };
      const y = 2.15;
      const all = s.M + s.m;
      const gone = s.r - now.x;
      // Each moves in proportion to the other's mass, so the lighter one covers more of the gap.
      const xs = [LEFT + K * gone * (s.m / all), LEFT + K * (s.r - gone * (s.M / all))];
      const heavy = max(s.M, s.m);
      [s.M, s.m].forEach((m, i) => {
        const size = max(0.3, cbrt(m / heavy));
        const o = small ? [h.one, h.two][i] : h.balls[i];
        o.position.set(xs[i], y, 0);
        o.rotation.z = small ? PI / 2 : 0;
        o.scale.setScalar((small ? 0.95 : 0.42) * size);
      });
      const F = min(1.1, 0.62 * (s.r / now.x) ** 2, 0.4 * K * now.x);
      const text = `F ${fmt(c.force * (s.r / now.x) ** 2, 3)} N`;
      h.F.set(v3(xs[0] + 0.2, y, 0.6), v3(1, 0, 0), F, text, v3(0.1, 0.5, 0));
      h.F2.set(v3(xs[1] - 0.2, y, 0.6), v3(-1, 0, 0), F, now.x < 0.75 * s.r ? '' : text, v3(-0.1, 0.5, 0));
      h.dims.draw([[xs[0], 1.05], [xs[1], 1.05]], [[xs[0], 0.95], [xs[0], 1.15]], [[xs[1], 0.95], [xs[1], 1.15]]);
      stage.say(tags.alt, `${fmt(now.x, 3)} m apart`);
      tags.alt.position.set((xs[0] + xs[1]) / 2, 0.82, 0);
      stage.say(tags.m1, `${fmt(s.M, 3)} kg`); stage.say(tags.m2, `${fmt(s.m, 3)} kg`);
      tags.m1.position.set(xs[0], y - 0.72, 0); tags.m2.position.set(xs[1], y - 0.72, 0);
      h.knob.position.set(LEFT + K * s.r, y, 1);
      h.knob.visible = !ctx.blind && t === 0;
      h.bars.hide();
      stage.say(tags.end, 'let go from rest, they drift together');
      tags.end.position.set(0, 3.4, 0);
      stage.show(tags.end, !ctx.blind);
      const { unit, times } = shortUnit(s.r * 1.3, 'm');
      h.axis = 'pair';
      // The size of the unit would hint at a force that is still being asked for.
      win.label({ x: { name: 'distance apart', unit, times }, y: { name: 'pull on each', ...(ctx.blind ? { unit: 'N', times: 1 } : shortUnit(8 * c.force, 'N')) } });
      if (!h.held) win.fit({ x: [0, 1.3 * s.r], y: [0, 8 * c.force] });
      win.face(ctx);
      const pull = (x) => (GRAV * s.M * s.m) / (x * x);
      const [a, b] = [0.34 * s.r, 1.3 * s.r];
      const lo = sqrt((GRAV * s.M * s.m) / win.range.y[1]);
      const put = (x) => [win.X(x), min(win.at.y[1], win.Y(pull(x))), 0.05];
      h.circle.draw(Array.from({ length: 81 }, (_, i) => put(max(lo, a) + ((b - max(lo, a)) * i) / 80)));
      h.leave.draw(); h.run.draw();
      const D = put(now.x);
      h.dot.position.set(D[0], D[1], 0.1);
    } else {
      // The frame holds the whole path and the planet.
      if (!h.held) {
        const bx = [min(-s.R, path.box.x[0]), max(s.R, path.box.x[1])];
        const by = [min(-s.R, path.box.y[0]), max(s.R, path.box.y[1])];
        const K = 0.96 * min((FRAME.x[1] - FRAME.x[0]) / (bx[1] - bx[0]), (FRAME.y[1] - FRAME.y[0]) / (by[1] - by[0]));
        h.fit = { K, C: [(FRAME.x[0] + FRAME.x[1]) / 2 - (K * (bx[0] + bx[1])) / 2, (FRAME.y[0] + FRAME.y[1]) / 2 - (K * (by[0] + by[1])) / 2], tall: 1.05, r: s.r };
      }
      const { K, C, tall } = h.fit;
      const at = (x, y, z = 0.1) => [C[0] + K * x, C[1] + K * y, z];
      const seen = (list) => list.map((q) => at(q[1], q[2]));
      const R = max(0.03, K * s.R);
      h.planet.shape('sphere');
      h.planet.place(...C, 0, R, -R);
      h.planet.o.rotation.set(0.35, 0.5 + (2 * PI * t) / 86164, 0);
      const { list } = path;
      const inside = ([x, y]) => x > -3.95 && x < 3.95 && y > -0.75 && y < 4.1;
      // Held, the frame stays, so a path that leaves it is drawn in the pieces that show.
      const pieces = [[]];
      for (const q of seen(list)) if (inside(q)) pieces[pieces.length - 1].push(q); else if (pieces[pieces.length - 1].length) pieces.push([]);
      if (h.held) h.ahead.draw(...pieces.filter((q) => q.length > 1));
      else {
        h.ahead.draw(seen(list));
        h.past.draw([...seen(list.slice(0, now.i + 1)), at(now.x, now.y)]);
      }
      const craft = at(now.x, now.y, 0.5);
      h.two.position.set(...craft);
      h.two.rotation.z = Math.atan2(now.dir[1], now.dir[0]) - PI / 2;
      h.two.scale.setScalar(0.42);
      const v = sqrt(max(0, 2 * (c.v * c.v / 2 + GRAV * s.M * (1 / dist - 1 / s.r))));
      const start = at(s.r, 0, 0.7);
      h.knob.position.set(start[0], start[1], 0.9);
      if (!ctx.blind) {
        h.aim.set(v3(...start), v3(0, tall * s.f, 0), `v ${fmt(c.v / 1000, 3)} km/s`, [0.1, 0.28, 0]);
        h.aim.hold(true);
      }
      const size = 0.75 * (s.r / dist) ** 2;
      if (dist * K > 0.5) h.F.set(v3(...craft), v3(-now.x / dist, -now.y / dist, 0), min(size, 0.6 * dist * K), '', null);
      stage.say(tags.alt, s.r > s.R * 1.0001 ? `${fmt((s.r - s.R) / 1e3, 3)} km up` : 'at the surface');
      tags.alt.position.set(min(0.9, start[0] + 0.15), start[1] - 0.32, 0);
      stage.say(tags.end, { round: `one orbit: ${fmtTime(c.T)}`, ground: 'this path meets the ground', far: c.bound ? `far out, and back after ${fmtTime(c.T)}` : 'it never comes back', meet: '' }[path.ends]);
      tags.end.position.set(onPhone() ? -0.4 : -1.3, -0.82, 0);
      stage.show(tags.end, !ctx.blind);

      // Energy where the craft is now. The sum stays put.
      const U = gravityEnergy(s.m, s.M, dist);
      const Ek = 0.5 * s.m * v * v;
      const deep = max(...list.filter((_, i) => i % 40 === 0).map(([, x, y]) => 1 / hypot(x, y))) * GRAV * s.M * s.m;
      const none = Math.abs(c.E) < 1e-9 * Math.abs(U);
      h.bars.draw([
        { x: 2.0, from: 0, to: Ek, text: fmt(Ek, 3) }, { x: 2.72, from: 0, to: U, text: fmt(U, 3) }, { x: 3.44, from: 0, to: none ? 0 : c.E, text: none ? '0' : fmt(c.E, 3) },
      ], { y: 2.05, k: 1.45 / deep, x: [1.65, 3.8], under: 3.75 });
      const rows = h.bars.rows;
      rows[0].value.position.y = 2.05 - 0.2;
      rows[1].value.position.y = 2.05 + 0.2;
      rows[2].value.position.y = 2.05 + (c.E < 0 ? 0.2 : -0.2);
      tags.energy.position.set(2.72, 0.2, 0);

      const out = max(2.6 * s.R, 1.12 * max(s.r, min(FAR * s.r, c.bound ? c.a * (1 + c.e) : Infinity)));
      if (h.axis !== 'orbit') { h.axis = 'orbit'; win.label({ y: { name: 'speed', unit: 'km/s', times: 1e-3 } }); }
      const near = min(s.R, path.ends === 'ground' ? s.R : s.r);
      const top = escapeSpeed(s.M, near);
      const power = 10 ** Math.floor(Math.log10(out / 1.5));
      win.label({ x: { name: 'distance from the center', unit: `10${String(round(Math.log10(power))).replace(/./g, (q) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[q])} m`, times: 1 / power } });
      if (!h.held) win.fit({ x: [0, out], y: [0, 1.06 * top] });
      win.face(ctx);
      const put = (x, y, z = 0.05) => [min(win.at.x[1], win.X(x)), min(win.at.y[1], win.Y(y)), z];
      const curve = (fn) => Array.from({ length: 81 }, (_, i) => { const x = near * (win.range.x[1] / near) ** (i / 80); return put(x, fn(x)); });
      h.circle.draw(curve((x) => circularOrbitSpeed(s.M, x)));
      h.leave.draw(curve((x) => escapeSpeed(s.M, x)));
      const speed = (r) => sqrt(max(0, c.v * c.v + 2 * GRAV * s.M * (1 / r - 1 / s.r)));
      h.run.draw(list.filter((_, i) => i % 4 === 0).map(([, x, y]) => hypot(x, y)).filter((r) => r <= win.range.x[1]).map((r) => put(r, speed(r), 0.07)));
      h.dot.position.set(...put(dist, v, 0.12));
      const mid = near + 0.62 * (win.range.x[1] - near);
      tags.circle.position.set(win.X(mid), win.Y(circularOrbitSpeed(s.M, mid)) - 0.24, 0);
      tags.leave.position.set(win.X(mid), win.Y(escapeSpeed(s.M, mid)) + 0.24, 0);
    }
    stage.say(tags.clock, `t = ${fmtTime(t)}`);
    tags.clock.position.set(-3.1, 3.95, 0);
    stage.show(tags.clock, !ctx.blind && !h.held);
    stage.say(tags.hint, pair ? 'Drag one of them' : 'Drag the launch point, or its arrow');
    tags.hint.position.set(pair ? 0.3 : 0.2, pair ? 3.9 : 4.0, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law(state) {
    if (state.pair) return [String.raw`F = \dfrac{G m_1 m_2}{r^{2}}`, String.raw`a_1 = F/m_1`];
    return [
      String.raw`v = \sqrt{GM/r}`,
      String.raw`E = -\dfrac{GMm}{2a}`,
    ];
  },
  readoutCells(state, computed) {
    if (state.pair) {
      return [
        ['Pull on each', `${fmt(computed.force)} N`],
        ['Acceleration of m', `${fmt(computed.accel)} m/s²`],
        ['Escape speed there', `${fmt(computed.vesc)} m/s`],
      ];
    }
    const kind = computed.bound ? (computed.e < 0.005 ? 'circle' : 'ellipse') : 'escape';
    return [
      ['Speed', `${fmt(computed.v)} m/s`],
      ['Period', computed.bound ? `${fmt(computed.T)} s` : 'not bound'],
      ['g there', `${fmt(computed.g)} m/s²`],
      ['Radius from the center', `${fmt(computed.r)} m`],
      ['Eccentricity', fmt(computed.e, 3)],
      ['Force', `${fmt(computed.force)} N`],
      ['Energy', `${fmt(Math.abs(computed.E) < 1e-8 * Math.max(Math.abs(gravityEnergy(state.m, state.M, state.r)), 1) ? 0 : computed.E)} J`],
      ['Escape speed there', `${fmt(computed.vesc)} m/s`],
      ['Path', kind],
    ];
  },
  coach(state, computed) {
    if (state.pair) {
      return {
        title: 'The pull between two bodies',
        body: [
          String.raw`Each pulls the other with $${fmt(computed.force)}$ N. The one of mass m starts to move at $${fmt(computed.accel)}$ m/s².`,
          'The two pulls are equal and opposite. The accelerations are equal only when the masses are.',
        ],
      };
    }
    const circle = computed.bound && computed.e < 0.005;
    const ground = track(state).ends === 'ground';
    return {
      title: circle ? 'Falling all the way round' : computed.bound ? 'Bound, and not a circle' : 'This launch escapes',
      body: [
        circle
          ? String.raw`Here $g = ${fmt(computed.g)}$ m/s², not zero. The craft falls the whole time, and the ground curves away under it. One orbit takes $${fmt(computed.T / 60, 4)}$ minutes.`
          : String.raw`Circular speed here is $${fmt(computed.vesc / Math.SQRT2)}$ m/s. The launch is $${fmt(state.f, 3)}$ times that, so the eccentricity is $${fmt(computed.e, 3)}$.`,
        circle
          ? 'The mass of the craft cancels, so a heavier one in the same orbit is no slower. K is half the size of U, so E is minus K.'
          : computed.bound
            ? `Below the circular speed the launch point is the far end of the ellipse. Above it, the launch point is the near end. The period follows the semi-major axis, not the launch radius.${ground ? ' The near end is inside the planet, so this launch hits the ground.' : ''}`
            : 'At escape speed the total energy is zero and the path does not close. A faster launch leaves with energy to spare.',
        '<b>What the model leaves out.</b> A low satellite drags on the upper atmosphere and has to be pushed back up. The planet is taken as a perfect sphere.',
      ],
    };
  },
});

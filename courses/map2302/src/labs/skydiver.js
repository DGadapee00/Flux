/** Shows a fall with air drag, and what opening a parachute does to it. Below terminal speed the
 * closed form is a tanh, above it a coth; verify() steps the same force balance by RK4. A canopy
 * that fills over time has no closed form: that part is stepped in time, and checked in distance. */
import { integrate } from '@flux/subjects/math/ode.js';
import { linearDrag, quadraticDrag } from '@flux/subjects/math/ode-methods.js';
import { G } from '@flux/subjects/mechanics/constants.js';
import { defineScene, term, total } from '../scene/lab.js';
import { CSS, M, THREE, createStage, fatLine, grip, updateFatLine } from '../scene/stage.js';
import { clock, runOn } from '../scene/clock.js';
import { createRun, createWindow } from '../scene/window.js';
import { signed } from '../scene/phase.js';
import { niceStep } from '../scene/run.js';

const { abs, ceil, max, min, sqrt } = Math;
/** 23 kg/m under 80 kg comes down at 5.8 m/s, the rate of descent given for the T-11 parachute. */
const jump = { model: 'quadratic', m: 80, c: 0.25, canopy: 23, open: null, over: 0, b: 0, v0: 0, t0: 0, t: 6, top: 1000, long: 30 };
const scenarios = [
  { id: 'jump', short: 'Parachute', name: 'A skydiver who opens a parachute', ...jump, open: 12, over: 3, t: 20 },
  { id: 'sudden', short: 'Opens at once', name: 'A parachute that opens in no time', ...jump, open: 12, t: 13 },
  { id: 'free', short: 'Free fall', name: 'A skydiver before the parachute', ...jump },
  { id: 'linear', short: 'Light and slow', name: 'Drag in proportion to speed', ...jump, model: 'linear', m: 2, b: 0.5, t: 4, top: 800, long: 24 },
];
const opens = (s) => s.open !== null && s.model === 'quadratic';
const free = (s, t) => (s.model === 'linear' ? linearDrag(s.m, s.b, G, s.v0, t) : quadraticDrag(s.m, s.c, G, s.v0, t));
const dragOf = (s, t) => (!opens(s) || t < s.open ? s.c : s.over ? s.c + (s.canopy - s.c) * min(1, (t - s.open) / s.over) : s.canopy);

const H = 0.004;
const table = { key: '', rows: null };
/** Speed and distance while the canopy fills, by RK4 in time. Kept until something but the clock changes. */
function filling(s) {
  const key = [s.m, s.c, s.canopy, s.open, s.over, s.v0].join();
  if (key === table.key) return table.rows;
  const at = free(s, s.open);
  const rows = [[at.v, at.x]];
  const f = (t, v) => G - (dragOf(s, t) * v * v) / s.m;
  const n = ceil(s.over / H);
  const h = s.over / n;
  for (let i = 0; i < n; i++) {
    const [v, x] = rows[i];
    const t = s.open + i * h;
    const k1 = f(t, v);
    const k2 = f(t + h / 2, v + (h / 2) * k1);
    const k3 = f(t + h / 2, v + (h / 2) * k2);
    const k4 = f(t + h, v + h * k3);
    rows.push([v + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4), x + h * v + ((h * h) / 6) * (k1 + k2 + k3)]);
  }
  table.key = key;
  table.rows = rows;
  return rows;
}
/** Speed and distance fallen at any time. */
export function fall(s, t) {
  if (!opens(s) || t <= s.open) return free(s, t);
  let [v, x] = [0, 0];
  let from = s.open;
  if (s.over) {
    const rows = filling(s);
    const u = ((t - s.open) / s.over) * (rows.length - 1);
    if (u < rows.length - 1) {
      const i = Math.floor(u);
      // A cubic through both ends and both slopes keeps the table's accuracy between its rows.
      const h = s.over / (rows.length - 1);
      const g = u - i;
      const [a, b] = [rows[i], rows[i + 1]];
      const acc = (k, r) => G - (dragOf(s, s.open + k * h) * r[0] * r[0]) / s.m;
      const mix = (p, dp, q, dq) => (1 + 2 * g) * (1 - g) ** 2 * p + g * (1 - g) ** 2 * h * dp + g * g * (3 - 2 * g) * q + g * g * (g - 1) * h * dq;
      return { v: mix(a[0], acc(i, a), b[0], acc(i + 1, b)), x: mix(a[1], a[0], b[1], b[0]) };
    }
    [v, x] = rows.at(-1);
    from = s.open + s.over;
  } else {
    ({ v, x } = free(s, s.open));
  }
  const r = quadraticDrag(s.m, s.canopy, G, v, t - from);
  return { v: r.v, x: x + r.x };
}
/** The latest moment the canopy can open and still leave 120 m to slow down in. */
function latest(s) {
  let [lo, hi] = [0, s.long];
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (free(s, m).x < s.top - 120) lo = m; else hi = m; }
  return lo;
}
/** When it reaches the bottom of the window, or the end of the run. */
function landing(s) {
  if (fall(s, s.long).x <= s.top) return s.long;
  let [lo, hi] = [0, s.long];
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (fall(s, m).x < s.top) lo = m; else hi = m; }
  return lo;
}
const time = clock({ end: landing, watch: 11 });

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, {
    x: { name: 'time', unit: 's', n: 6, at: [-5, 5] },
    y: { name: 'fallen', unit: 'm', times: -1, n: 5, at: [-3.2, 3.2] },
    z: { name: 'speed', unit: 'm/s', color: CSS.green, n: 6, at: [3, -3] },
  });
  const line = (color, width, opacity) => stage.add(fatLine([0, 0, 0, 0, 0, 0], { color, width, opacity }), true);
  const cord = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), new THREE.MeshBasicMaterial({ color: M.white })), true);
  return {
    stage, win, cord,
    run: createRun(stage, { n: 520 }),
    cordGrip: grip(cord, 0.85),
    limits: [line(M.green, 1.6, 0.6), line(M.green, 1.6, 0.6)],
    reach: line(M.green, 1.8, 0.8),
    weight: stage.force(M.gold, CSS.gold, 6),
    drag: stage.force(M.blue, CSS.blue, 7),
    tags: {
      speed: stage.tag('', { color: CSS.green, rank: 8, answer: true }),
      height: stage.tag('', { color: CSS.yellow, rank: 8, answer: true }),
      limits: [stage.tag('', { cls: 'part', rank: 5, answer: true }), stage.tag('', { cls: 'part', rank: 5, answer: true })],
    },
    hint: stage.tag('Drag when it opens', { cls: 'hint', rank: 9 }),
    offered: true,
  };
}
const DOWN = new THREE.Vector3(0, -1, 0);
const UP = new THREE.Vector3(0, 1, 0);

export default defineScene({
  id: 'skydiver', exam: 'u1', title: 'Skydiver', app: true, hint: 'Drag the white ball to open the parachute sooner or later.', gapLimit: 1e-6, scenarios,
  scene: {
    views: {
      space: { label: '3D', dir: [0.62, 0.32, 0.78], at: [0, -0.1, 0], w: 6.1, h: 4.9 },
      height: { label: 'Distance', flat: true, dir: [0, 0, 1], at: [-0.2, -0.2, 0], w: 6, h: 4.5 },
      speed: { label: 'Speed', flat: true, dir: [0, 1, 0.001], at: [0.3, 0, 0.2], w: 6.1, h: 4.3 },
      plane: { label: 'Speed by depth', flat: true, dir: [1, 0, 0], at: [0, -0.2, 0], w: 4.2, h: 4.5 },
    },
    hand: {
      parts: (h) => (h.cord.visible ? [{ grip: h.cordGrip, axis: 'x' }] : []),
      down(s, h) {
        h.offered = false;
        s.t = s.open;
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
      },
      move(s, h, value) {
        s.open = Math.round(min(max(h.win.inv('x', value), 1), latest(s)) * 10) / 10;
        s.t = s.open;
      },
      // Pick the fall up a little before the canopy, so that the change is seen.
      up(s) {
        runOn(s);
        s.t = max(0, s.open - 1.5);
      },
    },
  },
  sliders: [
    ['m', 'Mass (kg)', (s) => (s.model === 'linear' ? [0.5, 10, 0.5] : [50, 130, 1]), CSS.gold],
    ['c', 'Drag c in free fall (kg/m)', [0.1, 0.6, 0.01], CSS.blue],
    ['canopy', 'Drag c under the canopy (kg/m)', [10, 60, 1], CSS.blue],
    ['over', 'Canopy fills in (s)', [0, 5, 0.25], CSS.blue],
    ['b', 'Drag b (kg/s)', [0.1, 3, 0.05], CSS.blue],
  ],
  set(s, key, v) {
    s[key] = v;
    if (opens(s)) s.open = min(s.open, latest(s));
  },
  hidden: (s, key) => (key === 'b' ? s.model !== 'linear' : key === 'canopy' || key === 'over' ? !opens(s) : key === 'c' ? s.model === 'linear' : false),
  note: 'Drag grows with the square of the speed. It balances the weight at terminal speed.',
  ...time,
  compute(s) {
    const { v, x } = fall(s, s.t);
    const vt = s.model === 'linear' ? (s.m * G) / s.b : sqrt((s.m * G) / s.c);
    const drag = s.model === 'linear' ? s.b * v : dragOf(s, s.t) * v * v;
    const out = { t: s.t, v, y: v, x, y2: x, vt, weight: s.m * G, drag, accel: G - drag / s.m };
    if (s.model === 'linear') out.tau = s.m / s.b;
    if (!opens(s)) return out;
    const at = free(s, s.open);
    let jolt = (s.canopy * at.v ** 2) / (s.m * G);
    if (s.over) { const rows = filling(s); jolt = max(...rows.map(([w], i) => (dragOf(s, s.open + (i / (rows.length - 1)) * s.over) * w * w) / (s.m * G))); }
    return Object.assign(out, { vOpen: at.v, xOpen: at.x, vCanopy: sqrt((s.m * G) / s.canopy), jolt });
  },
  verify(s, c) {
    const rhs = s.model === 'linear' ? (t, [, v]) => [v, G - (s.b * v) / s.m] : (t, [, v]) => [v, G - (dragOf(s, t) * v * v) / s.m];
    const go = (y, a, b, f = rhs) => (b > a ? integrate(f, a, y, b, 20000).end : y);
    const off = ([x, v]) => max(abs(x - c.x) / max(1, c.x), abs(v - c.v) / c.vt);
    if (!opens(s) || s.t <= s.open) return off(go([0, s.v0], 0, s.t));
    // The free-fall balance, with its own drag up to the instant of opening.
    const start = go([0, s.v0], 0, s.open, (t, [, v]) => [v, G - (s.c * v * v) / s.m]);
    if (!s.over) return off(go(start, s.open, s.t, (t, [, v]) => [v, G - (s.canopy * v * v) / s.m]));
    // The same fall with distance as the variable: d(v²)/dx = 2(g − cv²/m), dt/dx = 1/v.
    const [w, t] = go([start[1] ** 2, s.open], start[0], c.x, (x, [e, u]) => [2 * (G - (dragOf(s, u) * e) / s.m), 1 / sqrt(e)]);
    return max(abs(sqrt(w) - c.v) / c.vt, abs(t - s.t) / s.long);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags } = h;
    if (s.run.fresh) {
      h.offered = true;
      s.run.fresh = false;
      s.long = max(s.long, ceil(1.2 * s.t));
      const u = niceStep(max(c.x, 1) / 5);
      s.top = max(s.top, ceil((1.15 * c.x) / u) * u);
      h.sized = '';
      time.pace(s);
    }
    const vMax = s.model === 'linear' ? c.vt : min(c.vt, fall(s, opens(s) ? s.open : landing(s)).v * 1.02);
    const unit = niceStep(max(vMax, c.vCanopy ?? 0) / 8);
    const room = ceil((1.1 * max(vMax, s.v0)) / unit) * unit;
    const sized = [s.long, s.top, room].join();
    if (sized !== h.sized) {
      h.sized = sized;
      win.fit({ x: [0, s.long], y: [-s.top, 0], z: [0, room] });
    }
    const seen = win.face(ctx);
    const { X, Y, Z } = win;
    const last = landing(s);
    const place = (t) => { const r = fall(s, t); return [X(t), Y(-r.x), Z(r.v)]; };
    const now = h.run.draw(0, ctx.t, last, place);
    const r = fall(s, now);
    const dot = h.run.dot.position;
    h.cord.visible = opens(s);
    if (h.cord.visible) h.cord.position.set(...place(s.open));
    updateFatLine(h.reach, [dot.x, dot.y, Z(0), dot.x, dot.y, dot.z]);
    h.reach.visible = !seen.front;

    // Terminal speeds: where drag equals weight, before and after the canopy.
    const speeds = [c.vt, opens(s) ? c.vCanopy : null];
    h.limits.forEach((o, i) => {
      const v = speeds[i];
      const on = v !== null && v <= room && !seen.front;
      o.visible = on;
      stage.show(tags.limits[i], on && !(seen.end && i));
      if (!on) return;
      const z = Z(v);
      updateFatLine(o, seen.end ? [0, win.at.y[0], z, 0, win.at.y[1], z] : [X(i ? s.open : 0), win.at.y[0], z, X(i || !opens(s) ? s.long : s.open), win.at.y[0], z]);
      stage.say(tags.limits[i], `${i ? 'canopy' : 'terminal'} ${signed(Number(v.toPrecision(3)))} m/s`);
      tags.limits[i].position.set(X(i ? s.long * 0.8 : s.long * 0.22), seen.end ? win.at.y[1] + 0.3 : win.at.y[0], z - (seen.above ? 0.25 : 0));
    });

    const side = seen.right;
    const drag = s.model === 'linear' ? s.b * r.v : dragOf(s, now) * r.v * r.v;
    const size = (F) => min(2.4, (1.05 * F) / c.weight);
    if (seen.above) { h.weight.hide(); h.drag.hide(); }
    else {
      const N = (F) => `${Math.round(F).toLocaleString('en').replaceAll(',', ' ')} N`;
      h.weight.set(dot, DOWN, size(c.weight), `weight ${N(c.weight)}`, side.clone().multiplyScalar(-1));
      h.drag.set(dot, UP, size(drag), `drag ${N(drag)}`, side.clone().multiplyScalar(-0.95));
    }
    stage.say(tags.speed, `${Number(r.v.toPrecision(3))} m/s`);
    tags.speed.position.copy(dot).addScaledVector(side, seen.above ? 0.8 : 0.85);
    if (seen.above) tags.speed.position.z += 0.35; else tags.speed.position.y += 0.22;
    stage.show(tags.speed, !seen.front);
    stage.say(tags.height, `${Math.round(r.x)} m`);
    tags.height.position.copy(dot).addScaledVector(side, 0.8).add(new THREE.Vector3(0, 0.25, 0));
    stage.show(tags.height, seen.front);
    h.hint.position.copy(h.cord.position).add(new THREE.Vector3(0, seen.above ? 0 : 0.7, seen.above ? -0.55 : 0)).addScaledVector(side, 1.2);
    stage.show(h.hint, h.offered && h.cord.visible && !ctx.blind && !seen.end);
    return h.cord.visible ? [{ object: h.cord, r: 0.16 }] : [];
  },
  law: (s) => (s.model === 'linear' ? [String.raw`mv'=mg-bv`, String.raw`v_t=\dfrac{mg}b,\quad v=v_t+(v_0-v_t)e^{-bt/m}`]
    : opens(s) ? [String.raw`mv'=mg-c\,v^2`, String.raw`v_t=\sqrt{\dfrac{mg}{c}},\quad c\ \text{jumps when it opens}`]
      : [String.raw`mv'=mg-c\,v^2`, String.raw`v=v_t\tanh\dfrac{gt}{v_t},\quad v_t=\sqrt{\dfrac{mg}c}`]),
  liveRows: (s, c) => term('weight mg', `${signed(c.weight)} N`, CSS.gold) + term(s.model === 'linear' ? 'drag bv' : 'drag cv²', `−${signed(c.drag)} N`, CSS.blue) + total('mv′', `${signed(c.weight - c.drag)} N`) + term('speed v', `${signed(c.v)} m/s`, CSS.green) + term('fallen', `${signed(c.x)} m`, CSS.yellow) + (opens(s) ? term('hardest pull', `${signed(c.jolt)} × weight`) : term('terminal speed', `${signed(c.vt)} m/s`)),
  coach: (s) => (s.model === 'linear' ? { title: 'One time constant', body: 'The missing speed shrinks by the same factor every m/b seconds. After one of them the body has 63% of its terminal speed.' }
    : !opens(s) ? { title: 'Drag catches up with weight', body: 'At first only the weight acts. Drag grows with the square of the speed until the two arrows match, and then the speed stops changing.' }
      : s.over ? { title: 'From above the new terminal speed', body: 'The canopy raises c, so drag is suddenly far more than the weight and the diver slows. The same equation now brings the speed down to a much smaller balance.' }
        : { title: 'Why a canopy must not open at once', body: 'With no time to fill, drag jumps to dozens of times the weight. Nobody could take that. Give the canopy a few seconds to fill and compare the hardest pull.' }),
});

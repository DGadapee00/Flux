/**
 * Shows that a car on a bend accelerates even at a steady speed. The road lies flat and the speed stands on it
 * as a height. From above it is the road, with the circle that fits the bend. From the side it is speed along
 * the road. The acceleration rides with the car as two parts: a_t along the road changes the speed, and
 * a_n = v²/ρ across it turns the velocity.
 *
 * The state names one known instant, t = 0: the place x, the speed there and the steady a_t. The run goes on
 * both sides of it. compute() uses y′ and y″ in closed form. verify() differentiates the drive in time.
 */
import { projectTimePath } from '@flux/subjects/mechanics/path.js';
import { createRoad, drive } from '@flux/subjects/mechanics/road.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { clock, runOn } from '@flux/shells/scene/clock.js';
import { steady } from '@flux/shells/scene/number.js';
import { niceStep } from '@flux/shells/scene/run.js';
import { CSS, M, THREE, createStage, fatLine, grip, steel, updateFatLine } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, term, total, watchSpeed } from '../scene/lab.js';
import { PURPLE, createArea, createLink, ladder, take } from '@flux/shells/scene/parts.js';
import { fig } from '../ui/format.js';

const { abs, max, min, round } = Math;
const N = 260;
const BEND = { shape: 'parabola', k: 1, L: null, t: 0 };
const scenarios = [
  { id: 'parabola', short: 'Steady speed', name: 'A bend at a steady speed', ...BEND, c: 0.02, x: 0, speed: 15, at: 0 },
  { id: 'turn', short: 'Speeding up', name: 'Speeding up through the bend', ...BEND, c: 0.02, x: 0, speed: 14, at: 1.5 },
  { id: 'brake', short: 'Braking', name: 'Braking through the bend', ...BEND, c: 0.02, x: 0, speed: 14, at: -2.2 },
  { id: 'sine', short: 'S-bend', name: 'An S-bend at a steady speed', ...BEND, shape: 'sine', c: 9, k: 0.05, x: 31.4, speed: 14, at: 0 },
];

/** Half the length of road shown, in x. Long enough to hold the instant that was given. */
const reach = (s) => s.L ?? (s.shape === 'sine' ? 3.6 / s.k : max(1.3 * abs(s.x), 0.95 / s.c));
function roadOf(s) {
  const { c, k } = s;
  const L = max(reach(s), abs(s.x) * 1.02);
  const f = s.shape === 'sine'
    ? { y: (x) => c * Math.sin(k * x), yp: (x) => c * k * Math.cos(k * x), ypp: (x) => -c * k * k * Math.sin(k * x) }
    : { y: (x) => (c / 2) * x * x, yp: (x) => c * x, ypp: () => c };
  return createRoad({ ...f, x0: -L, x1: L });
}
let last = { key: '' };
/** The road and the run, worked out once for each setting. */
function runOf(s) {
  const key = [s.shape, s.c, s.k, s.x, s.speed, s.at, s.L].join();
  if (key !== last.key) {
    const road = roadOf(s);
    last = { key, road, run: drive(road, s) };
  }
  return last;
}
const inside = ({ run }, t) => min(run.t1, max(run.t0, t));

/** Make now the known instant, so that a hand on the speed changes the car from here. */
function rebase(s) {
  const now = runOf(s).run.state(inside(runOf(s), s.t));
  Object.assign(s, { x: now.x, speed: now.v, t: 0 });
}

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, {
    x: { name: 'x', unit: 'm', at: [-5, 5] },
    y: { name: 'speed', unit: 'm/s', at: [-1.5, 1.5], n: 3 },
    z: { name: 'y', unit: 'm', at: [2.5, -2.5], n: 4 },
  });
  const car = stage.add(new THREE.Group());
  const shell = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.15, 0.24), steel());
  shell.position.y = 0.09;
  car.add(shell);
  const road = createTrace(stage, N, M.white);
  road.dot.visible = false;
  for (const o of [road.past, road.ahead]) o.line.traverse((q) => q.layers.set(0));
  const knob = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), new THREE.MeshBasicMaterial({ color: M.yellow })), true);
  const bend = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), new THREE.MeshBasicMaterial({ color: M.white })));
  const speed = createTrace(stage, N);
  speed.dot.scale.setScalar(0.01);
  return {
    stage, win, car, road, speed, knob, bend,
    grips: { car: grip(car, 0.42), knob: grip(knob, 0.3), bend: grip(bend, 0.42) },
    curtain: createArea(stage, { n: N, color: M.yellow, opacity: 0.09 }),
    pole: createLink(stage, { color: M.yellow, opacity: 0.7 }),
    circle: stage.add(fatLine(new Array(97 * 3).fill(0), { color: M.white, width: 1.6, opacity: 0.45 }), true),
    radius: createLink(stage, { color: M.white, width: 1.4, opacity: 0.5 }),
    centre: stage.bead(0.07, M.yellow),
    a: stage.force(M.purple, PURPLE, 8), an: stage.force(M.blue, CSS.blue, 7), at: stage.force(M.green, CSS.green, 7),
    tags: {
      v: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }),
      rho: stage.tag('', { cls: 'part', rank: 6, answer: true }),
      hint: stage.tag('Drag the car', { cls: 'hint', rank: 10 }),
    },
    offered: true, points: [], i: 0,
  };
}

const v3 = (...q) => new THREE.Vector3(...q);
const time = clock({ end: (s) => runOf(s).run.t1 });
const setPace = (s) => {
  const { run } = runOf(s);
  s.t0 = run.t0;
  s.run.speed = watchSpeed(run.t1 - run.t0, 6, 10);
};

export default defineScene({
  id: 'path-nt', exam: 'u1', title: 'Path', hint: 'Drag the car, its speed, or the end of the road.', gapLimit: 2e-3, scenarios,
  scene: {
    views: {
      space: { label: '3D', dir: [0.4, 0.62, 0.95], at: [0, -0.45, 0], w: 6.4, h: 4.1 },
      road: { label: 'The road', flat: true, dir: [0, 1, 0.001], at: [0, -1.5, 0.1], w: 5.9, h: 3.7 },
      side: { label: 'Speed', flat: true, dir: [0, 0, 1], at: [0, -0.15, 0], w: 5.9, h: 2.9 },
    },
    hand: {
      parts: (h) => [{ grip: h.grips.knob, axis: 'y', what: 'speed' }, { grip: h.grips.bend, axis: 'z', what: 'bend' }, { grip: h.grips.car, what: 'car', track: () => ({ points: h.points, i: h.i }) }],
      down(s, h, { what }) {
        take(s, h);
        s.L = reach(s);
        s.t = inside(runOf(s), s.t);
        if (what !== 'car') rebase(s);
      },
      move(s, h, at, { what }) {
        const { win } = h;
        if (what === 'car') {
          const { road, run } = runOf(s);
          s.t = run.timeAt(road.sAt(road.x0 + ((road.x1 - road.x0) * at) / (N - 1)));
        } else if (what === 'speed') {
          const top = win.goal.y[1];
          const step = niceStep(top / 100);
          s.speed = Number(max(step * 2, min(top, round(win.inv('y', at) / step) * step)).toPrecision(6));
        } else {
          const L = reach(s);
          const y = min(win.goal.z[1], max(0, win.inv('z', at)));
          const c = s.shape === 'sine' ? y / Math.sin(s.k * L * 0.4363) : (2 * y) / (L * L);
          s.c = Number(max(s.shape === 'sine' ? 0.5 / s.k / 40 : 0.12 / L, c).toPrecision(3));
        }
      },
      up(s, h, { what }) {
        h.held = false;
        s.L = null;
        setPace(s);
        if (what !== 'car') runOn(s);
      },
    },
  },
  sliders: [
    ['speed', 'Speed at the marked instant (m/s)', (s) => (s.speed < 6 && s.c > 0.2 ? [0.5, 10, 0.1] : [2, 40, 0.5]), CSS.yellow],
    ['at', 'Rate the speed changes (m/s²)', [-6, 6, 0.1], CSS.green],
    ['c', 'How sharp the road is', (s) => (s.shape === 'sine' ? [1, 14, 0.1] : s.c > 0.2 ? [0.2, 3, 0.05] : [0.004, 0.08, 0.001])],
  ],
  set(s, key, v) {
    if (key !== 'c') rebase(s);
    s[key] = v;
    setPace(s);
    s.t = inside(runOf(s), s.t);
  },
  note: 'Drag the car along the road. Drag the yellow dot to change its speed, or the end of the road to change the bend.',
  ...time,
  pace: setPace,
  replay(s) {
    s.t0 = runOf(s).run.t0;
    time.replay(s);
  },
  sweep: () => ({ key: 'speed', lo: 2, hi: 40 }),
  compute(s) {
    const now = runOf(s);
    const t = inside(now, s.t);
    const q = now.run.state(t);
    return { t, x: q.x, y: q.y, v: q.v, rho: min(q.rho, 1e9), at: q.at, an: q.an, magA: q.magA, gone: q.s, t0: now.run.t0, t1: now.run.t1 };
  },
  verify(s, c) {
    const { run } = runOf(s);
    // Central differences need room on both sides, so the last instants are checked a moment inside.
    const pad = 1e-3 * (run.t1 - run.t0) + 1e-3;
    const t = min(run.t1 - pad, max(run.t0 + pad, c.t));
    const q = run.state(t);
    const p = projectTimePath((u) => run.state(u).x, (u) => run.state(u).y, t);
    const size = max(0.1, q.magA);
    return max(abs(p.speed - q.v) / max(1, q.v), abs(p.at - q.at) / size, abs(p.an - q.an) / size, abs(Math.hypot(c.at, c.an) - c.magA) / size);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags } = h;
    const { road, run } = runOf(s);
    const xs = Array.from({ length: N }, (_, i) => road.x0 + ((road.x1 - road.x0) * i) / (N - 1));
    const speedAt = (x) => { const d = run.timeAt(road.sAt(x)); return d >= run.t1 && road.sAt(x) > run.state(run.t1).s + 1e-6 ? 0 : d <= run.t0 && road.sAt(x) < run.state(run.t0).s - 1e-6 ? 0 : run.state(d).v; };
    const vs = xs.map(speedAt);
    const ys = xs.map(road.y);
    if (!h.held) {
      const [lo, hi] = [min(0, ...ys), max(...ys)];
      const m = max((road.x1 - road.x0) / 9.6, (hi - lo) / 4.4);
      const mid = (lo + hi) / 2;
      win.fit({ x: [-5 * m, 5 * m], z: [mid - 2.5 * m, mid + 2.5 * m], y: [0, max(...vs) * 1.25] });
      h.step = ladder(max(0.01, ...xs.map((x, i) => Math.hypot(vs[i] ** 2 / (((1 + road.yp(x) ** 2) ** 1.5) / max(1e-9, abs(road.ypp(x)))), s.at))) / 2.1);
    }
    const seen = win.face(ctx);
    const { X, Y, Z } = win;
    const floor = Y(0);
    const now = ctx.blind ? run.state(0) : run.state(c.t);
    h.points = xs.map((x, i) => [X(x), floor + 0.02, Z(ys[i])]);
    h.i = ((now.x - road.x0) / (road.x1 - road.x0)) * (N - 1);
    h.road.draw(h.points, h.i);
    h.road.dot.visible = false;
    const top = xs.map((x, i) => [X(x), Y(vs[i]), Z(ys[i])]);
    if (seen.above) { h.speed.past.line.visible = h.speed.ahead.line.visible = false; } else { h.speed.past.line.visible = h.speed.ahead.line.visible = true; h.speed.draw(top, h.i); }
    h.curtain.mesh.visible = !seen.above;
    h.curtain.draw((f) => { const p = top[round(f * (N - 1))]; return [p[0], floor, p[1], p[2]]; });
    const here = v3(X(now.x), floor + 0.02, Z(now.y));
    h.car.position.copy(here);
    const along = v3(now.t.x, 0, -now.t.y).normalize();
    const inward = v3(now.n.x, 0, -now.n.y).normalize();
    h.car.rotation.y = Math.atan2(-along.z, along.x);
    h.knob.position.set(here.x, Y(now.v), here.z);
    h.pole.set([here.x, floor, here.z], h.knob.position.toArray());
    h.knob.visible = !seen.above;
    h.grips.knob.visible = !seen.above && !ctx.blind;
    h.pole.o.visible = !seen.above;
    const e = s.shape === 'sine' ? 0.4363 * road.x1 : road.x1;
    h.bend.position.set(X(e), floor + 0.05, Z(road.y(e)));
    h.bend.visible = !seen.front && !ctx.blind;
    h.grips.bend.visible = h.bend.visible;

    // The circle that fits the road here. It is left out where the road is close to straight.
    const m = (win.range.x[1] - win.range.x[0]) / 10;
    const R = now.rho / m;
    const fits = R < 6 && !seen.front;
    h.circle.visible = fits;
    h.centre.visible = fits;
    if (fits) {
      const mid = here.clone().addScaledVector(inward, R);
      const flat = [];
      const reachOf = min(Math.PI, 2.4 / R + 0.5);
      for (let i = 0; i <= 96; i++) {
        const a = -reachOf + (2 * reachOf * i) / 96;
        const q = mid.clone().addScaledVector(inward, -R * Math.cos(a)).addScaledVector(along, R * Math.sin(a));
        flat.push(q.x, floor + 0.01, q.z);
      }
      updateFatLine(h.circle, flat);
      h.centre.position.copy(mid);
      h.radius.set(here.toArray(), mid.toArray());
      tags.rho.position.copy(here).lerp(mid, 0.72).addScaledVector(along, 0.1);
    } else h.radius.hide();
    stage.say(tags.rho, `ρ ${fig(now.rho)} m`);
    stage.show(tags.rho, fits);

    const lift = v3(here.x, floor + 0.12, here.z);
    const word = (x) => steady(x, h.step * 2);
    const side = along.clone().multiplyScalar(0.5);
    if (seen.front) { h.an.hide(); h.a.hide(); } else {
      h.an.set(lift, inward, now.an / h.step, `${word(now.an)} across`, side.clone().multiplyScalar(s.at > 0 ? -1.2 : 1.2));
      const total3 = along.clone().multiplyScalar(now.at).addScaledVector(inward, now.an);
      if (abs(now.at) > 1e-9 && now.magA > 1e-9) h.a.set(lift, total3.clone().normalize(), now.magA / h.step, `${word(now.magA)} m/s²`, side.clone().multiplyScalar(s.at > 0 ? 1.3 : -1.3)); else h.a.hide();
    }
    h.at.set(lift, now.at < 0 ? along.clone().negate() : along, abs(now.at) / h.step, `${word(abs(now.at))} along`, seen.front ? v3(0, 0.3, 0) : inward.clone().multiplyScalar(-0.35));
    stage.say(tags.v, `${steady(now.v, win.goal.y[1])} m/s`);
    if (seen.above) tags.v.position.copy(here).addScaledVector(inward, -0.55).addScaledVector(along, s.at > 0 ? -0.6 : 0.5);
    else tags.v.position.copy(h.knob.position).add(v3(0, 0.32, 0));
    tags.hint.position.copy(here).add(seen.above ? v3(0, 0, 0.75) : v3(0, -0.02, seen.front ? 0 : 1));
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing && !seen.front);
    return [{ object: h.car, r: 0.2 }];
  },
  law: () => [String.raw`\textcolor{#83c167}{a_t=\dot v}\qquad\textcolor{#58c4dd}{a_n=\frac{v^2}{\rho}}`, String.raw`\rho=\frac{(1+y'^2)^{3/2}}{|y''|}`],
  liveRows: (s, c) => term('speed', `${fig(c.v)} m/s`, CSS.yellow) + term('radius', `${c.rho > 1e6 ? 'straight' : `${fig(c.rho)} m`}`) + term('along the road', `${fig(c.at)} m/s²`, CSS.green) + term('across it', `${fig(c.an)} m/s²`, CSS.blue)
    + total('acceleration', `${fig(c.magA)} m/s²`),
  coach(s, c) {
    if (s.shape === 'sine') return { title: 'Zero in the middle of the S', body: `The speed never changes, so every bit of the acceleration is across the road. It points into each bend, and it drops to zero where the road swaps sides, because there the road is straight for an instant. Here it is ${fig(c.an)} m/s².` };
    if (abs(s.at) < 1e-9) return { title: 'Steady speed, and still accelerating', body: `The car turns at the same ${fig(c.v)} m/s all the way. The acceleration points across the road, at the centre of the circle that fits it. It is largest at the sharpest point, where that circle is smallest. Go twice as fast and it is four times as large.` };
    return { title: s.at > 0 ? 'Leaning forward and in' : 'Leaning back and in', body: `The part along the road stays ${fig(abs(s.at))} m/s². The part across it is v²/ρ, now ${fig(c.an)} m/s². They are square to each other, so the total is ${fig(c.magA)} m/s², the hypotenuse and not the sum.` };
  },
});

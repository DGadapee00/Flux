/**
 * Shows two bodies let go together, with a flash at equal times. Drag grows as v², so it catches the weight:
 * the flashes spread, then come at equal spacing, and that spacing is the terminal speed. The lighter body
 * gets there sooner and slower. The second body is a heavier stack of the same shape, or the same body with
 * no air. Thrown up, a ball rises less than it would with no air and lands slower than it left.
 *
 * compute() uses the closed forms (tanh down, tan up). verify() marches m dv/dt = ΣF with RK4.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { fallTime, quadraticFall, rk4Line, terminalSpeed, throwUp } from '@flux/subjects/mechanics/drag.js';
import { clock, runOn } from '@flux/shells/scene/clock.js';
import { steady } from '@flux/shells/scene/number.js';
import { niceStep } from '@flux/shells/scene/run.js';
import { CSS, M, THREE, createStage, grip, steel } from '@flux/shells/scene/stage.js';
import { defineScene, term, total, watchSpeed } from '../scene/lab.js';
import { WHITE, createAim, take } from '@flux/shells/scene/parts.js';
import { createFlashes, createLines, flashEvery, put, v3 } from '@flux/shells/scene/bodies.js';
import { fig } from '../ui/format.js';

const { PI, abs, max, min, round, sqrt } = Math;
const RHO = 1.225; // kg/m³, sea-level air
const base = { v0: 0, stack: 4, rival: 'air', t: 0 };
const scenarios = [
  { id: 'filters', short: 'Coffee filters', name: 'One coffee filter beside a stack', ...base, m: 0.001, CA: 0.0132, stack: 4, rival: 'stack', drop: 3 },
  { id: 'skydiver', short: 'Skydiver', name: 'A skydiver, belly down', ...base, m: 80, CA: 0.5, rival: 'free', drop: 500 },
  { id: 'throw', short: 'Thrown up', name: 'A baseball thrown straight up', ...base, m: 0.145, CA: 0.0015, v0: 30, rival: 'free', drop: 0 },
  { id: 'ball', name: 'A baseball beside a steel ball its size', ...base, m: 0.145, CA: 0.0015, stack: 8, rival: 'stack', drop: 300 },
];
const thrown = (s) => s.scenarioId === 'throw';
const kOf = (s) => 0.5 * RHO * s.CA;

/** Height above the start, speed upward and acceleration upward of each body, held where it lands. */
function bodies(s) {
  const k = kOf(s);
  if (thrown(s)) {
    const up = throwUp({ m: s.m, k, v0: s.v0 });
    const TF = (2 * s.v0) / G;
    return {
      T: TF, k,
      own: { land: up.tLand, h: up.h, tTop: up.tTop, at: (t) => up.state(min(t, up.tLand)) },
      other: { land: TF, h: s.v0 ** 2 / (2 * G), at: (t) => { const u = min(t, TF); return { y: s.v0 * u - 0.5 * G * u * u, v: s.v0 - G * u, a: -G }; } },
    };
  }
  const fall = (m) => {
    const land = fallTime({ m, k, y: s.drop });
    return { land, at: (t) => { const q = quadraticFall({ m, k, t: min(t, land) }); return { y: -q.y, v: -q.v, a: -q.a }; } };
  };
  const own = fall(s.m);
  if (s.rival === 'stack') return { T: max(own.land, 1e-3), k, own, other: fall(s.m * s.stack) };
  const land = sqrt((2 * s.drop) / G);
  return { T: own.land, k, own, other: { land, at: (t) => { const u = min(t, land); return { y: -0.5 * G * u * u, v: -G * u, a: -G }; } } };
}
const end = (s) => bodies(s).T;
const time = clock({ end });
const pace = (s) => { s.run.speed = watchSpeed(end(s), 3, 8); };

const [HIGH, LOW] = [2.35, -2.55];
const TALL = HIGH - LOW;
const [X1, X2] = [-1.15, 1.35];

/** A paper filter, or a plain ball for everything else. */
function shapes(stage) {
  const pair = () => {
    const g = stage.add(new THREE.Group());
    const filter = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.26, 0.2, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: 0.9, side: THREE.DoubleSide }));
    const floor = new THREE.Mesh(new THREE.CircleGeometry(0.26, 40), filter.material);
    floor.rotation.x = -PI / 2;
    floor.position.y = -0.1;
    const cup = new THREE.Group();
    cup.add(filter, floor);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.24, 32, 24), steel());
    g.add(cup, ball);
    return { g, cup, ball };
  };
  return [pair(), pair()];
}

function build(ctx) {
  const stage = createStage(ctx);
  const [own, other] = shapes(stage);
  const f = (color, css, rank) => stage.force(color, css, rank);
  return {
    stage, own, other,
    hold: grip(own.g, 0.6),
    marks1: createFlashes(stage, { most: 60 }), marks2: createFlashes(stage, { most: 60 }),
    bar: createLines(stage, { width: 2, opacity: 0.6 }), floor: createLines(stage, { width: 3, opacity: 0.8 }),
    aim: createAim(stage, { color: M.white, css: WHITE, rank: 9 }),
    W1: f(M.blue, CSS.blue, 7), D1: f(M.red, CSS.red, 9), W2: f(M.blue, CSS.blue, 5), D2: f(M.red, CSS.red, 6), v1: f(M.white, WHITE, 8), v2: f(M.white, WHITE, 5),
    tags: {
      one: stage.tag('', { cls: 'name', rank: 8, given: true }), two: stage.tag('', { cls: 'name', rank: 8, given: true }),
      every: stage.tag('', { cls: 'part', rank: 3, answer: true }), top1: stage.tag('', { cls: 'live', rank: 7, answer: true }), top2: stage.tag('', { cls: 'part', rank: 6, answer: true }),
      hint: stage.tag('', { cls: 'hint', rank: 10 }),
    },
    ticks: Array.from({ length: 8 }, () => stage.tag('', { cls: 'tick', rank: 4 })),
    offered: true,
  };
}
const newtons = (F) => (F < 0.1 ? `${fig(F * 1000)} mN` : `${fig(F)} N`);
const mass = (m) => (m < 0.1 ? `${fig(m * 1000)} g` : `${fig(m)} kg`);

export default defineScene({
  id: 'drag', exam: 'u2', title: 'Drag', hint: 'Drag the body along its fall.', gapLimit: 1e-6, scenarios,
  scene: {
    views: { fall: { label: 'The fall', flat: true, dir: [0, 0, 1], at: [0, -0.1, 0], w: 3.6, h: 3.6 } },
    hand: {
      parts: (h) => [{ grip: h.aim.grip, axis: 'y', shove: true }, { grip: h.hold, axis: 'y' }],
      down(s, h, { shove }) { take(s, h); h.set = shove; if (shove) s.t = 0; },
      move(s, h, at, { shove }) {
        if (shove) { s.v0 = min(50, max(5, round((at - h.y0 - 0.25) / h.KV))); return; }
        // To the time nearest the one it had, among those when the body is at this height.
        let best = [s.t, Infinity];
        const q = bodies(s);
        for (let i = 0; i <= 240; i++) { const t = (q.T * i) / 240; const g = abs(h.level(q.own.at(t).y) - at) + 0.4 * abs(t - s.t) / q.T; if (g < best[1]) best = [t, g]; }
        s.t = best[0];
      },
      up(s, h) { h.held = false; if (h.set) { pace(s); runOn(s); } h.set = false; },
    },
  },
  sliders: [
    ['m', 'Mass m (kg)', (s) => ({ filters: [0.0005, 0.01, 0.0005], skydiver: [50, 120, 1] })[s.scenarioId] || [0.05, 1, 0.005], CSS.blue],
    ['CA', 'Drag area C·A (m²)', (s) => ({ filters: [0.004, 0.03, 0.0001], skydiver: [0.2, 1.2, 0.05] })[s.scenarioId] || [0.0005, 0.01, 0.0001], CSS.red],
    ['stack', 'The other is this many times as heavy', [1, 16, 1], CSS.blue],
    ['v0', 'Thrown up at (m/s)', [5, 50, 1]],
  ],
  hidden: (s, key) => (key === 'v0' ? !thrown(s) : key === 'stack' ? s.rival !== 'stack' : false),
  note: 'The marks are the bodies’ places at equal times. Drag is ½ρCAv², with ρ = 1.225 kg/m³.',
  ...time,
  pace,
  sweep: () => ({ key: 'm', lo: 0.05, hi: 1 }),
  compute(s) {
    const q = bodies(s);
    const vt = terminalSpeed({ m: s.m, k: q.k });
    const t = min(max(s.t, 0), q.T);
    const p = q.own.at(t);
    const D = q.k * p.v * p.v;
    return {
      t, tEnd: q.T, k: q.k, vt, v: abs(p.v), y: abs(p.y), a: abs(p.a), up: p.v > 0, W: s.m * G, drag: D, share: D / (s.m * G),
      t95: (vt / G) * Math.atanh(0.95), t90: (vt / G) * Math.atanh(0.9), CA: s.CA, m: s.m,
      land: q.own.land, landOther: q.other.land, high: q.own.h || 0, highFree: q.other.h || 0, vLand: abs(q.own.at(q.own.land).v), vtOther: s.rival === 'stack' ? vt * sqrt(s.stack) : null,
    };
  },
  verify(s, c) {
    // The same fall marched in small steps, with drag always against the motion.
    const t1 = min(c.t, c.land);
    const q = rk4Line((v) => -G - (c.k * v * abs(v)) / s.m, { v0: thrown(s) ? s.v0 : 0, t1, steps: 4000 });
    const high = max(c.y, abs(q.y), thrown(s) ? c.high : s.drop);
    // Tiny shares of each scale: the top of the fall is a kink the closed form crosses exactly.
    return max(abs(abs(q.y) - c.y) / high, abs(abs(q.v) - c.v) / max(c.vt, 1e-9));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags } = h;
    const q = bodies(s);
    const t = ctx.blind ? 0 : c.t;
    const up = thrown(s);
    const span = up ? c.highFree : s.drop;
    const K = (TALL - 0.3) / span;
    const y0 = up ? LOW + 0.3 : HIGH;
    h.y0 = y0;
    const level = (y) => y0 + y * K;
    h.level = level;
    const which = s.scenarioId === 'filters' ? 'cup' : 'ball';
    for (const o of [h.own, h.other]) for (const n of ['cup', 'ball']) o[n].visible = n === which;
    const [p1, p2] = [q.own.at(t), q.other.at(t)];
    const at1 = [X1, level(p1.y)];
    const at2 = [X2, level(p2.y)];
    h.own.g.position.set(...at1, 0);
    h.other.g.position.set(...at2, 0);
    h.floor.draw([[-2.9, LOW - (up ? 0.1 : 0.12)], [2.9, LOW - (up ? 0.1 : 0.12)]]);

    // Height scale between the two.
    const step = niceStep(span / 4);
    const list = Array.from({ length: h.ticks.length }, (_, i) => i * step).filter((y) => y <= span + 1e-9);
    const mid = 0.1;
    h.bar.draw([[mid, y0], [mid, level(up ? span : -span)]], ...list.map((y) => [[mid - 0.07, level(up ? y : -y)], [mid + 0.07, level(up ? y : -y)]]));
    h.ticks.forEach((o, i) => {
      stage.show(o, i < list.length);
      if (i >= list.length) return;
      stage.say(o, i ? fig(list[i]) : '0 m');
      o.position.set(mid + 0.32, level(up ? list[i] : -list[i]), 0);
    });
    const dt = flashEvery(q.T, up ? 12 : 11);
    const flash = (b, x) => (tt) => (tt <= b.land + 1e-9 ? [x, level(b.at(tt).y), 0.2] : null);
    h.marks1.draw(flash(q.own, X1 + 0.62), q.T, dt, t);
    h.marks2.draw(flash(q.other, X2 - 0.62), q.T, dt, t);
    stage.say(tags.every, `marks every ${fig(dt)} s`);
    tags.every.position.set(0, LOW - 0.42, 0);

    // Forces share a scale, set by the first body's weight so that its drag can be seen to match it.
    const m2 = s.rival === 'stack' ? s.m * s.stack : s.m;
    const DUP = up ? 1 + s.v0 ** 2 / c.vt ** 2 : 1;
    const long = 1.05;
    const F1 = long / (c.W * max(1, DUP - 1));
    const F2 = F1 * (s.rival === 'stack' ? c.W / (m2 * G) : 1) * (s.rival === 'stack' ? 1.35 : 1);
    const spot = (x, y, dy) => v3(x, y + dy, 0.4);
    const landed1 = t >= q.own.land - 1e-9;
    const landed2 = t >= q.other.land - 1e-9;
    const D1 = q.k * p1.v ** 2;
    const D2 = s.rival === 'stack' ? q.k * p2.v ** 2 : 0;
    const draw = (W, D, x, y, F, w, d, v, land, out) => {
      if (land) { W.hide(); D.hide(); return; }
      put(W, spot(x, y, 0), -PI / 2, w, F, newtons(w), v3(out * 0.62, 0.1, 0));
      if (d > 0.004 * w) put(D, spot(x + (v > 0 ? 0.12 : 0), y, 0), v > 0 ? -PI / 2 : PI / 2, d, F, `drag ${newtons(d)}`, v3(out * 0.98, v > 0 ? 0.42 : 0, 0)); else D.hide();
    };
    draw(h.W1, h.D1, ...at1, F1, c.W, D1, p1.v, landed1, -1);
    draw(h.W2, h.D2, ...at2, F2, m2 * G, D2, p2.v, landed2, 1);
    const vMax = max(abs(q.own.at(q.own.land).v), abs(q.other.at(q.other.land).v), s.v0);
    const speed = (o, x, y, v, land, out) => {
      if (land || abs(v) < 0.01 * vMax || (up && t < 0.01 * q.T)) return o.hide();
      return put(o, v3(x + out * 0.5, y, 0.4), v > 0 ? PI / 2 : -PI / 2, abs(v), 1.1 / vMax, `${steady(abs(v), vMax)} m/s`, v3(out * 0.62, v > 0 ? 0.12 : -0.12, 0));
    };
    speed(h.v1, ...at1, p1.v, landed1, -1);
    speed(h.v2, ...at2, p2.v, landed2, 1);

    const other = { filters: `${s.stack} filters`, skydiver: 'with no air', throw: 'with no air', ball: `steel, ${mass(m2)}` }[s.scenarioId];
    stage.say(tags.one, { filters: `one filter, ${mass(s.m)}`, skydiver: mass(s.m), throw: `in air, ${mass(s.m)}`, ball: `baseball, ${mass(s.m)}` }[s.scenarioId]);
    stage.say(tags.two, other);
    tags.one.position.set(X1 - 0.35, HIGH + (up ? 0.85 : 0.62), 0);
    tags.two.position.set(X2 + 0.35, HIGH + (up ? 0.85 : 0.62), 0);
    // What each reaches: the top of a throw, or the steady speed of a fall.
    if (up) {
      stage.say(tags.top1, `top ${fig(c.high)} m`);
      stage.say(tags.top2, `${fig(c.highFree)} m`);
      tags.top1.position.set(X1, level(c.high) + 0.42, 0);
      tags.top2.position.set(X2, level(c.highFree) + 0.42, 0);
    } else {
      stage.say(tags.top1, D1 > 0.98 * c.W && !landed1 ? 'drag has caught the weight' : landed1 ? `down at ${fig(c.land)} s` : '');
      tags.top1.position.set(X1 - 0.35, landed1 ? LOW + 0.55 : HIGH + 0.25, 0);
      stage.say(tags.top2, landed2 ? `down at ${fig(q.other.land)} s` : '');
      tags.top2.position.set(X2 + 0.45, LOW + 0.55, 0);
    }
    for (const o of [tags.top1, tags.top2]) stage.show(o, !!o.element.textContent);

    h.KV = 1.5 / 30;
    if (up && t < 0.02 * q.T) {
      h.aim.set(v3(X1, y0 + 0.25, 0.45), v3(0, s.v0 * h.KV, 0), `${fig(s.v0)} m/s`, [-0.55, 0, 0]);
      h.aim.hold(!ctx.blind);
    } else h.aim.hide();
    stage.say(tags.hint, 'Drag a falling body');
    tags.hint.position.set(0, LOW - 0.9, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing && t > 0);
    return [{ object: h.own.g, r: 0.3 }, { object: h.other.g, r: 0.3 }];
  },
  law: (s) => [thrown(s) ? String.raw`-\textcolor{#58c4dd}{mg}-\textcolor{#fc6255}{kv^2}=ma\ \text{(going up)}` : String.raw`\textcolor{#58c4dd}{mg}-\textcolor{#fc6255}{kv^2}=ma`, String.raw`v_t=\sqrt{mg/k},\qquad k=\tfrac12\rho CA`],
  liveRows: (s, c) => term('weight', newtons(c.W), CSS.blue) + term('drag', newtons(c.drag), CSS.red) + term('speed', `${fig(c.v)} m/s`) + (thrown(s) ? term('top, in air', `${fig(c.high)} m`) + term('lands at', `${fig(c.vLand)} m/s`) : term('90% of terminal at', `${fig(c.t90)} s`))
    + term('a', `${fig(c.a)} m/s²`) + total('terminal speed', `${fig(c.vt)} m/s`),
  coach(s, c) {
    if (thrown(s)) return c.up && c.t < c.land
      ? { title: 'Going up, both forces point down', body: `At ${fig(c.v)} m/s drag adds ${newtons(c.drag)} to the weight, so the ball slows at ${fig(c.a)} m/s², more than g. It tops out at ${fig(c.high)} m. With no air it would reach ${fig(c.highFree)} m.` }
      : { title: 'It comes back slower than it left', body: `Drag took energy on the way up and takes more on the way down. It left at ${fig(s.v0)} m/s and lands at ${fig(c.vLand)} m/s. The top is not halfway in time either: it goes up faster than it comes down.` };
    if (c.share < 0.05) return { title: 'It starts as free fall', body: 'At first there is no speed and no drag, so both bodies start at g whatever they weigh. Watch the marks spread.' };
    if (c.share > 0.95) return { title: 'Equal marks, terminal speed', body: `Drag has caught the weight: ${newtons(c.drag)} against ${newtons(c.W)}. Nothing is left to speed it up, so the marks come at equal spacing and the speed stays at ${fig(c.vt)} m/s.` };
    return { title: 'Drag is catching up', body: `Drag is ${fig(100 * c.share)}% of the weight, so a is ${fig(c.a)} m/s². ${s.rival === 'stack' ? `The other has the same shape but ${fig(s.stack)} times the weight for drag to catch. Its terminal speed is √${fig(s.stack)} times as large.` : 'With no air nothing catches up, and the marks keep spreading.'}` };
  },
});

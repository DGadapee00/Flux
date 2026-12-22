/**
 * Shows a rocket's speed against the propellant it has burned. The tank stands over the graph on the same scale,
 * so it empties exactly as the curve runs. The curve bends up: the same thrust pushes less and less mass. Drop
 * the empty part of the tank on the way and it bends up sooner. Drag the divider to choose where.
 *
 * compute() uses the rocket equation for each burn. verify() steps m dv = (ṁ v_e − m g) dt and takes no logarithm.
 */
import { bestSplit, burnByMarch, rocketRun } from '@flux/subjects/mechanics/staging.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { clock, runOn } from '@flux/shells/scene/clock.js';
import { steady } from '@flux/shells/scene/number.js';
import { CSS, M, THREE, createStage, grip, steel } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, term, total } from '../scene/lab.js';
import { WHITE, ladder, take } from '../scene/parts.js';
import { createLines, put, v3 } from '../scene/bodies.js';
import { fig } from '../ui/format.js';

const { PI, abs, max, min, round } = Math;
const N = 240;
const base = { m0: 200, mf: 80, ve: 1500, mdot: 40, g: 0, load: 20, split: null, t: 0 };
const scenarios = [
  { id: 'stage', short: 'Drop a tank', name: 'Burn, drop an empty tank, burn again', ...base, split: 0.5 },
  { id: 'coast', short: 'One tank', name: 'One tank, far from any planet', ...base },
  { id: 'heavy', short: 'More dead weight', name: 'The same propellant in a heavier rocket', ...base, m0: 400, mf: 280 },
  { id: 'gravity', short: 'Straight up', name: 'The one tank, climbing straight up', ...base, g: 9.81 },
];
const run = (s) => rocketRun({ m0: s.m0, mf: s.mf, load: min(s.load, s.mf), split: s.split, ve: s.ve, mdot: s.mdot, g: s.g });
const end = (s) => run(s).T;
const time = clock({ end, watch: 7 });
const [LEFT, RIGHT] = [-4.15, 3.3];
const [DECK, HALF] = [2.45, 0.44];

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, { x: { name: 'propellant burned', unit: 'kg', at: [LEFT, RIGHT] }, y: { name: 'speed', unit: 'm/s', at: [-3.05, 1] } });
  const tube = (r, color, opacity = 1) => {
    const o = stage.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 40, 1), new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.2, transparent: opacity < 1, opacity, depthWrite: opacity === 1 })));
    o.rotation.z = PI / 2;
    return o;
  };
  const shells = [0, 1].map(() => tube(HALF, 0xc9c3bd, 0.24));
  const fuel = [0, 1].map(() => tube(HALF - 0.07, 0xe0a83c));
  const bell = () => { const o = stage.add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.27, 0.34, 32, 1, true), Object.assign(steel(), { side: THREE.DoubleSide }))); o.rotation.z = -PI / 2; return o; };
  const nose = stage.add(new THREE.Mesh(new THREE.ConeGeometry(HALF, 0.95, 40), steel()));
  nose.rotation.z = -PI / 2;
  const jet = stage.add(new THREE.Mesh(new THREE.ConeGeometry(0.2, 1, 28, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.55, depthWrite: false })));
  jet.rotation.z = PI / 2;
  const knob = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), new THREE.MeshBasicMaterial({ color: M.yellow })));
  knob.renderOrder = 9;
  const trace = createTrace(stage, N + 1, M.white);
  const tag = (rank, more = {}) => stage.tag('', { cls: 'part', rank, ...more });
  return {
    stage, win, shells, fuel, bells: [bell(), bell()], nose, jet, knob, cut: grip(knob, 0.55), trace, dot: grip(trace.dot, 0.45),
    divider: createLines(stage, { color: M.yellow, width: 2, opacity: 0.8 }), plain: createLines(stage, { width: 2, opacity: 0.4, answer: true, most: 120 }),
    thrust: stage.force(M.green, CSS.green, 7), W: stage.force(M.blue, CSS.blue, 7),
    tags: {
      drop: tag(8, { given: true, color: CSS.yellow }), load: tag(5, { given: true }), up: tag(5, { given: true }), mass: tag(6, { answer: true }),
      end: stage.tag('', { cls: 'live', rank: 9, answer: true }), plain: tag(6, { answer: true }), now: tag(7, { answer: true, color: WHITE }), hint: stage.tag('', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}
const kg = (m) => `${fig(m)} kg`;
const kN = (F) => (F >= 1000 ? `${fig(F / 1000)} kN` : `${fig(F)} N`);

export default defineScene({
  id: 'rocket', exam: 'u4', title: 'Rocket', hint: 'Drag the yellow divider along the tank.', gapLimit: 1e-4, scenarios,
  scene: {
    views: { side: { label: 'The rocket and its speed', flat: true, dir: [0, 0, 1], at: [0, -0.25, 0], w: 5.5, h: 4 } },
    hand: {
      parts: (h) => [{ grip: h.cut, axis: 'x', cut: true }, { grip: h.dot, axis: 'x' }],
      down(s, h, { cut }) { take(s, h); h.cutting = cut; },
      move(s, h, at, { cut }) {
        const { fuel } = run(s);
        const b = h.win.inv('x', at);
        if (cut) { s.split = min(0.96, max(0.04, round((b / fuel) * 100) / 100)); s.t = end(s); } else s.t = min(fuel, max(0, b)) / s.mdot;
      },
      up(s, h) { h.held = false; if (h.cutting) { time.pace(s); runOn(s); } h.cutting = false; },
    },
  },
  sliders: [
    ['split', 'Propellant in the first tank (share)', [0.04, 0.96, 0.01], CSS.yellow],
    ['m0', 'Mass at the start (kg)', [100, 800, 10]], ['mf', 'Mass with the tanks empty (kg)', (s) => [min(30, s.mf), s.m0 - 10, 5]], ['load', 'Load in the nose (kg)', (s) => [5, s.mf, 5]],
    ['ve', 'Exhaust speed (m/s)', [500, 4500, 50]], ['mdot', 'Burn rate (kg/s)', [5, 100, 1]], ['g', 'Gravity (m/s²)', [0, 12, 0.01], CSS.blue],
  ],
  set(s, key, v) {
    s[key] = v;
    if (key === 'm0') s.mf = min(s.mf, v - 10);
    s.load = min(s.load, s.mf);
  },
  hidden: (s, key) => (key === 'split' || key === 'load' ? s.split == null : key === 'g' ? s.scenarioId !== 'gravity' : false),
  note: 'The tank lies over the graph on one scale. Where the gold ends, the dot is.',
  ...time,
  sweep: () => ({ key: 'mf', lo: 40, hi: 180 }),
  compute(s) {
    const q = run(s);
    const t = min(max(s.t, 0), q.T);
    const now = q.at(t * s.mdot);
    return {
      t, tb: q.T, tEnd: q.T, dv: q.dv, ideal: q.ideal, lost: q.lost, burned: q.fuel, ratio: s.m0 / s.mf, speed: now.v, mass: now.m, stage: now.stage, thrust: s.mdot * s.ve, a: (s.mdot * s.ve) / now.m - s.g,
      dropped: q.dropped, first: q.first, dv1: q.stages[0].gain, dv2: q.stages[1]?.gain ?? null, one: rocketRun({ ...s, split: null }).dv, lifts: s.mdot * s.ve > s.m0 * s.g,
    };
  },
  verify(s, c) {
    const v = burnByMarch({ m0: s.m0, mf: s.mf, load: min(s.load, s.mf), split: s.split, ve: s.ve, mdot: s.mdot, g: s.g });
    return abs(v - c.dv) / max(1, c.ideal);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags } = h;
    const q = run(s);
    const t = ctx.blind ? 0 : c.t;
    const b = t * s.mdot;
    const two = s.split != null;
    const best = two ? rocketRun({ ...s, split: bestSplit({ ...s }) }).dv : 0;
    win.fit({ x: [0, q.fuel], y: [min(0, 1.1 * min(q.at(0.3 * q.fuel).v, q.dv)), ctx.blind ? ladder(1.3 * max(c.dv, 1)) : 1.12 * max(c.dv, c.one, best, 1)] });
    win.face(ctx);
    const { X, Y } = win;
    const pts = Array.from({ length: N + 1 }, (_, i) => q.at((q.fuel * i) / N)).map((p, i) => [X((q.fuel * i) / N), Y(p.v), 0.05]);
    h.trace.draw(pts, (b / q.fuel) * N);
    const alone = rocketRun({ ...s, split: null });
    h.plain.draw(two ? Array.from({ length: 81 }, (_, i) => [X((q.fuel * i) / 80), Y(alone.at((q.fuel * i) / 80).v), 0.02]) : [[0, -60], [0, -61]]);

    // The rocket. Its tank spans the graph, and what has burned is empty from the engine end.
    const at = X(b);
    const cuts = two ? [LEFT, X(q.first), RIGHT] : [LEFT, RIGHT];
    const span = (o, x0, x1, y = DECK, turn = 0) => {
      o.visible = x1 - x0 > 1e-3;
      if (!o.visible) return;
      o.scale.y = x1 - x0;
      o.position.set((x0 + x1) / 2, y, 0);
      o.rotation.z = PI / 2 + turn;
    };
    const gone = two && b >= q.first ? min(1, (t - q.first / s.mdot) / (0.22 * q.T)) : 0;
    const away = 1.5 * gone;
    const fall = 0.5 * gone;
    [0, 1].forEach((k) => {
      const live = k + 1 < cuts.length;
      const off = k === 0 && two ? [away, fall] : [0, 0];
      const pad = two && k === 0 ? 0.03 : 0;
      span(h.shells[k], live ? cuts[k] - off[0] : 0, live ? cuts[k + 1] - pad - off[0] : 0, DECK - off[1]);
      h.shells[k].material.opacity = 0.24 * (k === 0 && two ? 1 - gone : 1);
      span(h.fuel[k], live ? max(cuts[k], at) + 0.02 : 0, live ? cuts[k + 1] - 0.05 : 0);
      const e = h.bells[k];
      e.visible = live && !(k === 0 && gone >= 1) && (k === 0 || b >= q.first);
      if (live) e.position.set(cuts[k] - 0.17 - off[0], DECK - off[1], 0);
      e.material.transparent = true;
      e.material.opacity = k === 0 && two ? 1 - gone : 1;
    });
    h.shells[0].visible = h.shells[0].visible && gone < 1;
    h.nose.position.set(RIGHT + 0.475, DECK, 0);
    const tail = cuts[c.stage && t > 0 ? 1 : 0] - 0.34;
    const burning = t > 0 && t < q.T * (1 - 1e-9);
    h.jet.visible = burning;
    h.jet.scale.y = 0.75;
    h.jet.position.set(tail - 0.375, DECK, -0.1);

    // Forces on the rocket, at the nose. The thrust never changes.
    const L = 0.95 / max(c.thrust, s.m0 * s.g);
    if (t < q.T * (1 - 1e-9)) put(h.thrust, v3(RIGHT + 0.98, DECK, 0.6), 0, c.thrust, L, kN(c.thrust), v3(-0.2, 0.36, 0)); else h.thrust.hide();
    if (s.g > 0) put(h.W, v3(RIGHT + 0.2, DECK, 0.6), PI, q.at(b).m * s.g, L, kN(q.at(b).m * s.g), v3(0, 0.34, 0)); else h.W.hide();
    stage.say(tags.up, 'up is this way →');
    tags.up.position.set(RIGHT - 1.1, DECK + 0.86, 0);
    stage.show(tags.up, s.g > 0);
    stage.say(tags.mass, `${steady(q.at(b).m, s.m0)} kg now`);
    tags.mass.position.set(min(RIGHT - 0.7, max(at, cuts[c.stage && t > 0 ? 1 : 0]) + 0.9), DECK - 0.72, 0);
    stage.say(tags.load, `${kg(s.load)} load`);
    tags.load.position.set(RIGHT + 0.35, DECK - 0.72, 0);
    stage.show(tags.load, two);

    // Where the first tank ends.
    h.knob.visible = h.cut.visible = two;
    if (two) {
      const x = X(q.first);
      h.divider.draw([[x, DECK - 0.55, 0.5], [x, DECK + 0.62, 0.5]], ...Array.from({ length: 14 }, (_, i) => { const y0 = win.at.y[0]; const d = (DECK - 0.55 - y0) / 14; return [[x, y0 + i * d, 0], [x, y0 + (i + 0.5) * d, 0]]; }));
      h.knob.position.set(x, DECK + 0.62, 0.55);
      stage.say(tags.drop, gone > 0 ? `${kg(c.dropped)} of empty tank dropped` : `drop ${kg(c.dropped)} here`);
      tags.drop.position.set(min(2.6, max(-2.9, x)), DECK + 0.98, 0);
    } else h.divider.draw([[0, -60], [0, -61]]);
    stage.show(tags.drop, two);

    const done = t >= q.T * (1 - 1e-9);
    stage.say(tags.end, `${fig(c.dv).replace('-', '−')} m/s`);
    tags.end.position.set(RIGHT + 0.72, Y(c.dv) + (two && abs(Y(c.dv) - Y(c.one)) < 0.4 ? 0.2 : 0), 0);
    stage.show(tags.end, done);
    stage.say(tags.plain, `one tank ${fig(c.one)}`);
    tags.plain.position.set(RIGHT + 0.72, Y(c.one) - (abs(Y(c.dv) - Y(c.one)) < 0.4 ? 0.2 : 0), 0);
    stage.show(tags.plain, two);
    stage.say(tags.now, `${steady(q.at(b).v, max(c.dv, 1))} m/s`);
    tags.now.position.set(max(LEFT + 0.75, X(b) - 0.75), Y(q.at(b).v) + 0.24, 0);
    stage.show(tags.now, !done && t > 0.03 * q.T);
    stage.say(tags.hint, two ? 'Drag the yellow dot' : 'Drag the white dot');
    const hint = two ? [min(2.4, max(-2.6, X(q.first))), DECK + 1.4] : [X(b) - 0.9, Y(q.at(b).v) + 0.7];
    tags.hint.position.set(max(-3.2, hint[0]), hint[1], 0);
    stage.show(tags.hint, h.offered && !ctx.blind && (two || done));
    return [];
  },
  law: (s) => (s.split != null
    ? [String.raw`\Delta v=v_e\ln\frac{m_0}{m_1}+v_e\ln\frac{m_2}{m_3}`]
    : [String.raw`\Delta v=v_e\ln\frac{m_0}{m_f}${s.g > 0 ? String.raw`-\textcolor{#58c4dd}{g\,t_b}` : ''}`, String.raw`\textcolor{#83c167}{\text{thrust}}=\dot m\,v_e`]),
  liveRows: (s, c) => term('mass now', kg(c.mass)) + term('speed now', `${fig(c.speed)} m/s`) + term('gaining', `${fig(c.a)} m/s²`)
    + (s.split != null ? term('first burn', `${fig(c.dv1)} m/s`) + term('second burn', `${fig(c.dv2)} m/s`) : term('mass ratio', fig(c.ratio)))
    + (s.g > 0 ? term('lost to gravity', `${fig(c.lost)} m/s`, CSS.blue) : '') + total('speed gained', `${fig(c.dv)} m/s`),
  coach(s, c) {
    if (!c.lifts) return { title: 'It does not lift off', body: `The thrust is ${kN(c.thrust)} and the rocket weighs ${kN(s.m0 * s.g)}. It has to burn faster or start lighter.` };
    if (s.split != null) return c.dv > c.one
      ? { title: 'Leave the empty tank behind', body: `Once the first part is empty, its metal has nothing left to hold. Dropping ${kg(c.dropped)} of it adds ${fig(c.dv - c.one)} m/s to the ${fig(c.one)} m/s one tank would give. Drop too early or too late and it helps less.` }
      : { title: 'No gain', body: 'There is no empty metal to drop.' };
    if (s.g > 0) return { title: 'Gravity charges by the second', body: `The burn lasts ${fig(c.tb)} s, so the weight takes ${fig(c.lost)} m/s. A faster burn pays less. The climb is drawn on its side.` };
    if (s.scenarioId === 'heavy') return { title: 'The same propellant, far less speed', body: `The engine and the propellant have not changed. The mass ratio has, from 2.5 to ${fig(c.ratio)}, and the speed goes with its logarithm.` };
    return { title: 'The last kilograms count most', body: `The thrust stays at ${kN(c.thrust)} while the mass falls from ${kg(s.m0)} to ${kg(s.mf)}. So the curve bends up, and the end of the burn gives more speed than the start.` };
  },
});

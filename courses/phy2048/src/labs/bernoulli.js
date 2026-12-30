/**
 * Shows that the speed rises and the pressure falls where a pipe narrows, that height is paid for in pressure
 * too, and that a tank drains at Torricelli’s √(2gh).
 *
 * The closed forms are continuity and Bernoulli. The check is the energy per unit volume,
 * and RK4 of the tank against the separated solution.
 *
 * Nozzle numbers: OpenStax University Physics Vol. 1 §14.5, "Calculating Fluid Speed through
 * a Nozzle" (0.500 L/s, radii 0.900 cm and 0.250 cm) and §14.6, "Calculating Pressure". Fire hose: §14.6,
 * "Calculating Pressure: A Fire Hose Nozzle" (6.40 cm hose, 40.0 L/s, 1.62×10⁶ N/m², a 10.0 m rise, a 3.00 cm
 * nozzle). The section rounds the speeds first and gets −2.9 kPa. This lab keeps full precision.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import {
  bernoulli, circleArea, flowSpeed, pressureDownstream, tankLevel, torricelli,
} from '@flux/subjects/mechanics/fluids.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { WHITE, createArea, ladder, take } from '@flux/shells/scene/parts.js';
import { CSS, M, createStage, grip, smooth } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createDots, createFace, v3 } from '../scene/bodies.js';
import { createBars } from '../scene/charts.js';
import { defineScene, loopClock } from '../scene/lab.js';
import { fmt } from './define.js';

const { abs, max, min, round, sqrt } = Math;

const base = {
  d1: 0.018, d2: 0.005, Q: 5e-4, p1: 4.24e5, h1: 0, h2: 0, rho: 1000, hTank: 5, aHole: 0.001, aTank: 0.5, flow: 0,
};
const scenarios = [
  { ...base, id: 'nozzle', short: 'Nozzle', name: 'A hose and its nozzle' },
  { ...base, id: 'venturi', short: 'Open tubes', name: 'A pipe with a neck and two open tubes', d1: 0.05, d2: 0.025, Q: 1e-3, p1: 4000 },
  { ...base, id: 'raised', short: 'Fire hose', name: 'A fire-hose nozzle 10 m up', h2: 10, p1: 1.62e6, d1: 0.064, d2: 0.03, Q: 0.04 },
  { ...base, id: 'tank', short: 'Tank', name: 'A tank with a hole, 5.00 m down' },
];
const tank = (s) => s.scenarioId === 'tank';

function closed(state) {
  const A1 = circleArea(state.d1);
  const A2 = circleArea(state.d2);
  const v1 = flowSpeed(state.Q, A1);
  const v2 = flowSpeed(state.Q, A2);
  const p2 = pressureDownstream({
    p1: state.p1, v1, h1: state.h1, v2, h2: state.h2, rho: state.rho, g: G,
  });
  const vExit = torricelli(state.hTank, G);
  return { A1, A2, v1, v2, p2, vExit, sum: bernoulli(state.p1, state.rho, v1, state.h1, G) };
}

const clock = loopClock({ key: 'flow', end: () => 1, watch: 5 });

/** The pipe in the picture: a wide part, a neck, and a narrow part that may stand higher. */
const [LEFT, RIGHT] = [-3.75, 3.3];
const NECK = [-0.75, 0.55];
const WIDE = 0.55;
const LOW = 1.35;
const RISE = 1.55 / 20;
const N = 160;
const LANES = [-0.72, -0.36, 0, 0.36, 0.72];

/** Shape along the pipe: the middle, the half width, and the volume passed so far, all in the picture's units. */
function shape(s) {
  const thin = WIDE * (s.d2 / s.d1);
  const up = RISE * min(20, s.h2 - s.h1);
  const rows = [];
  let V = 0;
  for (let i = 0; i <= N; i += 1) {
    const x = LEFT + ((RIGHT - LEFT) * i) / N;
    const f = smooth(x, ...NECK);
    const w = WIDE + (thin - WIDE) * f;
    if (i) V += 0.5 * (w * w + rows[i - 1].w ** 2) * ((RIGHT - LEFT) / N);
    rows.push({ x, y: LOW + up * f, w, V });
  }
  return rows;
}
/** Where a drop is once a volume V has passed in behind it. So the drops go faster where the pipe is thin. */
function drop(rows, V) {
  let [lo, hi] = [0, N];
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (rows[mid].V <= V) lo = mid; else hi = mid; }
  const [a, b] = [rows[lo], rows[hi]];
  const f = (V - a.V) / (b.V - a.V);
  const mix = (k) => a[k] + f * (b[k] - a[k]);
  return [mix('x'), mix('y'), mix('w')];
}

const POOL = { x0: -3.4, x1: -1.0, hole: 1.0, ground: 0.3 };

function build(ctx) {
  const stage = createStage(ctx);
  const line = (color, o = {}) => createLines(stage, { color, width: 3.4, opacity: 1, answer: true, most: 130, ...o });
  const nozzle = stage.bead(0.09, M.white, false);
  const lift = stage.bead(0.09, M.blue, false);
  return {
    stage, nozzle, lift, hold: { d2: grip(nozzle, 0.36), h2: grip(lift, 0.4) },
    water: createArea(stage, { n: N, color: M.blue, opacity: 0.36, answer: false }), walls: createLines(stage, { width: 2.8, opacity: 0.85, most: 2 * N + 12 }), dims: createLines(stage, { width: 1.4, opacity: 0.45, most: 12 }), drops: createDots(stage, { most: 420, r: 0.035, answer: false }),
    v1: stage.force(M.white, WHITE, 8), v2: stage.force(M.white, WHITE, 9),
    tubes: [0, 1].map(() => createFace(stage, { color: M.blue, opacity: 0.5 })), glass: createLines(stage, { width: 1.8, opacity: 0.7, most: 8 }),
    bars: createBars(stage, [0, 1].flatMap(() => [['p', M.blue, CSS.blue], ['½ρv²', M.white, WHITE], ['ρgh', M.gold, CSS.gold]]), { w: 0.75, beside: true }), sum: createLines(stage, { width: 1.8, opacity: 0.7, answer: true, most: 30 }),
    win: createWindow(stage, { x: { name: 'depth of the hole', unit: 'm', at: [-2.9, 3.4], n: 6 }, y: { name: 'exit speed', unit: 'm/s', at: [-3.35, -1.2], n: 4, secret: true } }),
    curve: line(M.white), dot: stage.bead(0.1, M.yellow), jet: line(M.blue, { width: 7, opacity: 0.6 }), fall: stage.bead(0.09, M.yellow), path: line(M.yellow, { width: 1.6, opacity: 0.5 }), pool: createFace(stage, { color: M.blue, opacity: 0.36, answer: false }),
    tags: {
      one: stage.tag('in the hose', { cls: 'part', rank: 6, answer: true }), two: stage.tag('at the nozzle', { cls: 'part', rank: 6, answer: true }), sum: stage.tag('the same total', { cls: 'part', rank: 5, answer: true }), bad: stage.tag('', { cls: 'live', color: CSS.red, rank: 9, answer: true }),
      rise: stage.tag('', { cls: 'part', rank: 7, given: true }), depth: stage.tag('', { cls: 'part', rank: 7, given: true }), fall: stage.tag('a drop that falls as far', { cls: 'part', color: CSS.yellow, rank: 5, answer: true }), hint: stage.tag('', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'bernoulli', exam: 'u10', title: 'Bernoulli', scenarios,
  hint: 'Where the pipe narrows, the speed rises and the pressure falls. A climb costs pressure too. A hole low on a tank sends fluid out at √(2gh).',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, 0.05, 0], w: 4, h: 4.05 } },
    hand: {
      parts: (h) => [{ grip: h.hold.d2, axis: 'y', key: 'd2' }, { grip: h.hold.h2, axis: 'y', key: 'h2' }],
      down: (s, h) => { h.offered = false; h.held = true; h.up = s.h2; },
      move(s, h, y, { key }) {
        if (tank(s)) { s.hTank = min(20, max(0.2, round(((y - POOL.hole) / h.fit) * 10) / 10)); return; }
        const mid = LOW + RISE * min(20, s.h2 - s.h1);
        if (key === 'd2') s.d2 = min(s.d1, max(0.12 * s.d1, Number(((s.d1 * (y - mid)) / WIDE).toPrecision(2))));
        else s.h2 = min(20, max(0, round(((y - LOW) / RISE) * 2) / 2));
      },
      up(s, h) { h.held = false; },
    },
  },
  get: (s, key) => (key === 'Q' || key === 'p1' ? Math.log10(s[key]) : key === 'd1' || key === 'd2' ? s[key] * 100 : s[key]),
  sliders: [
    ['Q', 'Flow (L/s)', [-4.3, -1, 0.01], '', [10, 1e-3]],
    ['d2', 'Diameter of the narrow part (cm)', (s) => [round(12 * s.d1 * 100) / 100, s.d1 * 100, 0.01]],
    ['p1', 'Pressure in the wide part (kPa)', [3, 6.6, 0.01], CSS.blue, [10, 1e3]],
    ['h2', 'Rise to the narrow part (m)', [0, 20, 0.5], CSS.gold],
    ['hTank', 'Depth of the hole (m)', [0.5, 20, 0.1], CSS.blue],
  ],
  hidden: (s, key) => (key === 'hTank') !== tank(s) || (key === 'h2' && s.scenarioId === 'venturi'),
  set(s, key, x) { s[key] = key === 'Q' || key === 'p1' ? 10 ** x : key === 'd2' ? x / 100 : x; },
  ...clock,
  predictions: [
    {
      id: 'bern-area',
      scenario: 'nozzle',
      ask: 'Halve the nozzle’s area and keep the flow rate. What happens to the nozzle speed, and to the pressure there?',
      apply(s) { s.d2 *= Math.SQRT1_2; },
      watch: [
        { id: 'v2', label: 'the nozzle speed', get: (c) => c.v2 },
        { id: 'p2', label: 'the nozzle pressure', get: (c) => c.p2, mode: 'dir', signed: true },
      ],
      mode: 'factor',
      factors: [4, 2, 1, 0.5],
      expect: { v2: 2, p2: 'smaller' },
      why: 'Continuity makes the speed double when the area is halved. Bernoulli then spends more of the energy budget on kinetic energy, so the pressure falls.',
    },
    {
      id: 'bern-tank',
      scenario: 'tank',
      ask: 'Double the depth of the hole below the surface. What happens to the exit speed?',
      apply(s) { s.hTank *= 2; },
      watch: [{ id: 'vExit', label: 'the exit speed', get: (c) => c.vExit }],
      mode: 'factor',
      factors: [2, 1.414, 1, 0.707, 0.5],
      expect: { vExit: 1.414 },
      why: 'The exit speed is √(2gh). Doubling the depth multiplies the speed by √2, which is 1.414.',
    },
    {
      id: 'hose-rise',
      scenario: 'raised',
      ask: 'Double the rise and leave the nozzle alone. What happens to the pressure at the nozzle?',
      apply(s) { s.h2 *= 2; },
      watch: [{ id: 'p2', label: 'the nozzle pressure', get: (c) => c.p2, signed: true }],
      mode: 'dir',
      expect: { p2: 'smaller' },
      why: 'Bernoulli charges ρgh for the climb. A higher nozzle, at the same speeds, has a lower pressure.',
    },
  ],
  recompute(state, computed) {
    state.d1 = Math.max(state.d1, 1e-4);
    state.d2 = Math.min(Math.max(state.d2, 1e-4), state.d1);
    state.Q = Math.max(state.Q, 1e-6);
    state.hTank = Math.max(state.hTank, 0);
    Object.assign(computed, closed(state));
  },
  second(state) {
    const A1 = Math.PI * (state.d1 / 2) ** 2;
    const A2 = Math.PI * (state.d2 / 2) ** 2;
    const v1 = state.Q / A1;
    const v2 = state.Q / A2;
    const sum1 = state.p1 + 0.5 * state.rho * v1 * v1 + state.rho * G * state.h1;
    const p2 = sum1 - 0.5 * state.rho * v2 * v2 - state.rho * G * state.h2;
    const drained = tankLevel({
      h0: state.hTank, aHole: state.aHole, aTank: state.aTank, g: G, t: 2,
    });
    const vExit = Math.sqrt(Math.max(0, 2 * (bernoulli(state.p1, state.rho, 0, state.hTank, G) - bernoulli(state.p1, state.rho, 0, 0, G)) / state.rho));
    if (Math.abs(drained.hNum - drained.h) > 1e-6 * Math.max(1, state.hTank)) return { v1: NaN };
    return { A1, A2, v1, v2, p2, vExit, sum: sum1 };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    const isTank = tank(s);
    for (const o of [h.water.mesh, h.nozzle]) o.visible = !isTank;
    for (const o of [h.pool.o, h.fall, h.dot]) o.visible = isTank;
    for (const o of [tags.one, tags.two, tags.sum]) stage.show(o, !isTank);
    for (const o of [tags.depth, tags.fall]) stage.show(o, isTank);
    h.hold.d2.visible = h.nozzle.visible = !isTank && !ctx.blind;
    h.lift.visible = h.hold.h2.visible = !ctx.blind && s.scenarioId !== 'venturi';
    stage.show(tags.bad, false);
    stage.show(tags.hint, h.offered && !ctx.blind);

    if (isTank) {
      h.bars.hide(); h.sum.draw(); h.glass.draw(); h.v1.hide(); stage.show(tags.rise, false);
      h.tubes.forEach((f) => { f.o.visible = false; });
      if (!h.held) h.fit = 2.35 / ladder(1.02 * s.hTank);
      const K = h.fit;
      const { x0, x1, hole, ground } = POOL;
      const top = hole + K * s.hTank;
      h.pool.draw([[x0, ground, 0], [x1, ground, 0], [x1, top, 0], [x0, top, 0]]);
      h.walls.draw([[x0, 3.75], [x0, ground], [x1, ground], [x1, hole - 0.07]], [[x1, hole + 0.07], [x1, 3.75]], [[x0, top], [x1, top]], [[-3.8, ground], [3.6, ground]]);
      h.lift.position.set(x0 + 0.5, top, 0.3);
      // A drop leaves level at √(2gh) and falls as it goes: x = 2√(h y).
      const far = 2 * sqrt((s.hTank * (hole - ground)) / K) * K;
      const arc = Array.from({ length: 41 }, (_, i) => { const x = (far * i) / 40; return [x1 + x, hole - (x * x) / (4 * K * s.hTank), 0.1]; });
      h.jet.draw(arc);
      const seen = [];
      for (let i = 0; i < 9; i += 1) { const x = (far * ((i + s.flow * 9) % 9)) / 9; seen.push([x1 + x, hole - (x * x) / (4 * K * s.hTank), 0.2]); }
      h.drops.draw(ctx.blind ? [] : seen);
      h.v2.set(v3(x1 + 0.05, hole, 0.4), v3(1, 0, 0), 0.95, `v ${fmt(c.vExit, 3)} m/s`, v3(0.1, 0.24, 0));
      const lane = 2.35;
      const g = (s.flow * 2.2) % 1.1;
      h.fall.position.set(lane, top - K * s.hTank * min(1, g * g), 0.3);
      h.path.draw([[lane, top], [lane, hole]], [[lane - 0.12, top], [lane + 0.12, top]], [[lane - 0.12, hole], [lane + 0.12, hole]]);
      tags.fall.position.set(lane, top + 0.25, 0);
      h.dims.draw([[x0 + 0.95, hole], [x0 + 0.95, top]], [[x0 + 0.85, hole], [x0 + 1.05, hole]]);
      stage.say(tags.depth, `${fmt(s.hTank, 3)} m`);
      tags.depth.position.set(x0 + 1.4, (hole + top) / 2, 0);
      const most = ladder(1.3 * s.hTank);
      if (!h.held) win.fit({ x: [0, most], y: [0, 1.08 * torricelli(most, G)] });
      win.face(ctx);
      h.curve.draw(Array.from({ length: 81 }, (_, i) => { const x = win.range.x[1] * (i / 80) ** 2; return [win.X(x), win.Y(torricelli(x, G)), 0.05]; }));
      h.dot.position.set(win.X(s.hTank), win.Y(c.vExit), 0.1);
      stage.say(tags.hint, 'Drag the water level');
      tags.hint.position.set(1.0, 3.95, 0);
      return [];
    }

    win.hide(); h.curve.draw(); h.jet.draw(); h.path.draw();
    const rows = shape(s);
    const [a, z] = [rows[0], rows[N]];
    h.water.draw((f) => { const q = rows[round(f * N)]; return [q.x, q.y - q.w, q.y + q.w, 0.02]; });
    h.walls.draw(rows.map((q) => [q.x, q.y + q.w, 0.05]), rows.map((q) => [q.x, q.y - q.w, 0.05]));
    // Drops in five lanes. Each spacing holds the same volume, so they spread out where they speed up.
    const step = WIDE * WIDE * 0.42;
    const list = [];
    LANES.forEach((lane, j) => {
      for (let V = step * ((s.flow * 4 + j * 0.37) % 1); V < z.V; V += step) { const [x, y, w] = drop(rows, V); list.push([x, y + lane * w, 0.1]); }
    });
    h.drops.draw(list);
    const top = 1.35;
    const fast = max(c.v1, c.v2);
    const [xa, xb] = [-2.7, 2.0];
    h.v1.set(v3(xa, a.y, 0.4), v3(1, 0, 0), max(0.16, (top * c.v1) / fast), `v₁ ${fmt(c.v1, 3)} m/s`, v3(0.1, WIDE + 0.25, 0));
    h.v2.set(v3(xb, z.y, 0.4), v3(1, 0, 0), max(0.16, (top * c.v2) / fast), `v₂ ${fmt(c.v2, 3)} m/s`, v3(-0.35, z.w + 0.3, 0));
    h.nozzle.position.set(0.85, z.y + z.w, 0.3);
    h.lift.position.set(RIGHT, z.y, 0.3);
    const rise = s.h2 - s.h1;
    stage.show(tags.rise, rise > 0);
    const xr = RIGHT + 0.22;
    h.dims.draw(...(rise > 0 ? [[[xr, LOW], [xr, z.y]], [[-0.1, LOW], [xr + 0.08, LOW]], [[xr - 0.08, z.y], [xr + 0.08, z.y]]] : []));
    stage.say(tags.rise, `${fmt(rise, 3)} m up`);
    tags.rise.position.set(2.75, min((LOW + z.y) / 2 - 0.1, z.y - z.w - 0.2), 0);

    // Water stands in an open tube as high as the pressure can hold it.
    const open = s.scenarioId === 'venturi';
    const hold = [s.p1, c.p2].map((p) => max(0, p / (s.rho * G)));
    if (!h.held || !h.stand) h.stand = 1.5 / max(...hold, 1e-9);
    const spots = [[-1.6, a.y + a.w], [1.35, z.y + z.w]];
    h.tubes.forEach((f, i) => { const [x, y] = spots[i]; f.o.visible = open; f.draw([[x - 0.1, y], [x + 0.1, y], [x + 0.1, y + h.stand * hold[i]], [x - 0.1, y + h.stand * hold[i]]].map((q) => [...q, 0.03])); });
    h.glass.draw(...(open ? spots.flatMap(([x, y]) => [[[x - 0.1, y], [x - 0.1, 3.65]], [[x + 0.1, y], [x + 0.1, 3.65]]]) : []));

    // Bernoulli's sum at both places. The three parts trade, and the total stays.
    const K1 = 0.5 * s.rho * c.v1 ** 2;
    const K2 = 0.5 * s.rho * c.v2 ** 2;
    const [U1, U2] = [s.h1, s.h2].map((y) => s.rho * G * y);
    const all = max(c.sum, s.p1);
    const low = min(0, c.p2);
    const k = 3.0 / (max(all, 1) - low);
    const y0 = -3.3 - k * low;
    const Pa = (q) => { const [size, unit] = abs(q) >= 1e6 ? [1e6, 'MPa'] : abs(q) >= 1e3 ? [1e3, 'kPa'] : [1, 'Pa']; return `${fmt(q / size, 3)} ${unit}`; };
    const stack = (x, p, K, U) => [{ x, from: 0, to: p, text: `p ${Pa(p)}` }, { x, from: p, to: p + K, text: `½ρv² ${Pa(K)}` }, { x, from: p + K, to: p + K + U, text: `ρgh ${Pa(U)}`, off: U <= 0 }];
    const [b1, b2] = [-2.6, 1.0];
    h.bars.draw([...stack(b1, s.p1, K1, U1), ...stack(b2, c.p2, K2, U2)], { y: y0, k, x: [-3.2, 1.42] });
    h.sum.draw(...Array.from({ length: 12 }, (_, i) => [[b1 + 1.7 + i * 0.125, y0 + k * all, 0.05], [b1 + 1.76 + i * 0.125, y0 + k * all, 0.05]]));
    tags.sum.position.set(b1 + 2.3, y0 + k * all + 0.2, 0);
    tags.one.position.set(b1, -3.62, 0); tags.two.position.set(b2, -3.62, 0);
    stage.say(tags.one, open ? 'in the pipe' : 'in the hose'); stage.say(tags.two, open ? 'in the neck' : 'at the nozzle');
    // The hose of the first setup is given in absolute pressure, so nothing can go below zero there. The others are gauge.
    const floor = s.scenarioId === 'nozzle' ? 0 : -101325;
    stage.show(tags.bad, c.p2 < floor);
    stage.say(tags.bad, 'the hose cannot push this much through');
    tags.bad.position.set(0.2, 3.9, 0);
    stage.say(tags.hint, open ? 'Drag the edge of the neck' : 'Drag the edge of the nozzle, or its height');
    tags.hint.position.set(-0.4, 3.95, 0);
    return [];
  },
  law() {
    return [String.raw`A_1 v_1 = A_2 v_2`, String.raw`p + \tfrac12\rho v^{2} + \rho g h = \mathrm{constant}`];
  },
  readoutCells(state, computed) {
    if (tank(state)) {
      return [
        ['Exit speed from the tank', `${fmt(computed.vExit)} m/s`],
        ['Depth of the hole', `${fmt(state.hTank)} m`],
      ];
    }
    return [
      ['Wide speed', `${fmt(computed.v1)} m/s`],
      ['Narrow speed', `${fmt(computed.v2)} m/s`],
      ['Pressure in the wide part', `${fmt(state.p1)} Pa`],
      ['Pressure in the narrow part', `${fmt(computed.p2)} Pa`],
      ['Wide area', `${fmt(computed.A1)} m²`],
      ['Narrow area', `${fmt(computed.A2)} m²`],
    ];
  },
  coach(state, computed) {
    if (tank(state)) {
      return {
        title: 'The hole is a free fall',
        body: [
          String.raw`The surface is nearly still and both ends are open to the air. Bernoulli then leaves $${fmt(computed.vExit)}$ m/s, which is the speed of a drop that has fallen $${fmt(state.hTank)}$ m.`,
          'The picture keeps the tank full. A real one slows down as its level falls.',
        ],
      };
    }
    const up = state.h2 > state.h1;
    return {
      title: up ? 'Speed, then the climb' : 'Faster where it is narrow, at a lower pressure',
      body: [
        String.raw`The wide speed is $${fmt(computed.v1)}$ m/s and the narrow speed is $${fmt(computed.v2)}$ m/s. The pressure in the narrow part is $${fmt(computed.p2)}$ Pa. The Bernoulli sum is the same at both places.`,
        up
          ? String.raw`The climb of $${fmt(state.h2 - state.h1)}$ m takes $${fmt(state.rho * G * (state.h2 - state.h1))}$ Pa of pressure. These are gauge pressures. <b>What the model leaves out:</b> friction in the hose, the bend, and a stream that breaks up in the air.`
          : 'Each drop in the picture stands for the same volume. They spread out where they speed up.',
      ],
    };
  },
});

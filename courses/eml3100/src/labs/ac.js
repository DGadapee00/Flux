/**
 * Shows the best a heat pump or an air conditioner can do, as ground over the two temperatures. The
 * height is the COP on a logarithmic scale. Where indoors and outdoors are equally warm the ground runs
 * off to a ridge without a top, and it falls away on both sides: heating on one, cooling on the other.
 * The floor is a COP of 1, which is a plain electric heater. A real machine's curve lies in between.
 *
 * The real curve is NREL's fit for a typical single-speed heat pump, in data/heat-pump.js. The loads
 * and the water heater's temperatures are chosen. verify() takes an ideal gas round a Carnot loop
 * between the two temperatures and divides its heat by its work.
 */
import { copHeatPump, copRefrigerator, fromC, gas, idealGasCarnot, toC } from '@flux/subjects/thermo';
import { setFatSegments } from '@flux/core/scene3d/manim.js';
import { createBox, createSheet } from '@flux/shells/scene/box.js';
import { CSS, M, THREE, createStage, fatLine, fatSegments, grip, updateFatLine } from '@flux/shells/scene/stage.js';
import { INSIDE, SPAN, TESTS, machineCop } from '../data/heat-pump.js';
import { defineScene, term, total } from '../scene/lab.js';
import { num } from '../scene/units.js';

const { abs, max, min } = Math;
const lg = Math.log10;
const C0 = 273.15;
const AIR = gas('air');
const BTU = 3.412142; // Btu/h in one watt

const scenarios = [
  { id: 'january', short: 'January', name: 'Heating a house at −8 °C outside', mode: 'heat', free: false, Tin: fromC(INSIDE.heat), Tout: fromC(-8.33), load: 8 },
  { id: 'mild', short: 'Mild day', name: 'Heating a house at 8 °C outside', mode: 'heat', free: false, Tin: fromC(INSIDE.heat), Tout: fromC(8.33), load: 4 },
  { id: 'rated', short: 'Summer', name: 'Cooling a house at 35 °C outside', mode: 'cool', free: false, Tin: fromC(INSIDE.cool), Tout: fromC(35), load: 8 },
  { id: 'water', short: 'Hot water', name: 'Heating water to 55 °C on a 20 °C day', mode: 'heat', free: true, Tin: fromC(55), Tout: fromC(20), load: 2 },
];
const LIM = { out: [-25, 45], in: [15, 60], cop: [1, 100] };
const AT = { x: [-4.3, 4.3], y: [-2.6, 2.7], z: [2.8, -2.8] };
const span = (k, f) => AT[k][0] + f * (AT[k][1] - AT[k][0]);
const X = (c) => span('x', (c - LIM.out[0]) / (LIM.out[1] - LIM.out[0]));
const Y = (cop) => span('y', lg(max(1, min(LIM.cop[1], cop))) / 2);
const Z = (c) => span('z', (c - LIM.in[0]) / (LIM.in[1] - LIM.in[0]));
const back = (k, u, [a, b]) => a + ((u - AT[k][0]) / (AT[k][1] - AT[k][0])) * (b - a);
/** Carnot's COP for the job the two temperatures leave: heat the inside, or cool it. */
const best = (inside, out) => (inside > out ? copHeatPump(out + C0, inside + C0) : copRefrigerator(inside + C0, out + C0));
/** The outdoor temperature at which Carnot's COP has fallen to `cop`, on either side of the ridge. */
const outFor = (inside, cop, mode) => (mode === 'heat' ? inside - (inside + C0) / cop : inside + (inside + C0) / cop);
const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const at = (out, inside, cop, up = 0) => [X(out), Y(cop) + up, Z(inside)];

const range = (s) => (s.free ? [-25, 45] : SPAN[s.mode]);
function keep(s) {
  const [lo, hi] = range(s);
  s.Tout = fromC(min(hi, max(lo, toC(s.Tout))));
  if (!s.free) { s.Tin = fromC(INSIDE[s.mode]); return; }
  // Not on the ridge, where nothing has to be pumped.
  if (abs(s.Tin - s.Tout) < 4) s.Tout = s.Tin - (s.Tin - s.Tout >= 0 ? 4 : -4);
  s.mode = s.Tin > s.Tout ? 'heat' : 'cool';
}

function build(ctx) {
  const stage = createStage(ctx);
  const sheets = ['heat', 'cool'].map((mode) => {
    const top = mode === 'heat' ? 60 : 41;
    const rows = steps(15, top, 26).map((t) => {
      const near = outFor(t, 100, mode);
      const far = mode === 'heat' ? LIM.out[0] : LIM.out[1];
      const edge = mode === 'heat' ? min(LIM.out[1], near) : near;
      // Even steps in the height, where the ground is steep.
      const [a, b] = [best(t, edge), best(t, far)].map(lg);
      return steps(a, b, 44).map((u) => at(outFor(t, 10 ** u, mode), t, 10 ** u));
    });
    return createSheet(stage, rows, () => new THREE.Color(mode === 'heat' ? M.gold : M.blue), { opacity: 0.34, answer: true });
  });
  const level = [];
  for (const cop of [2, 5, 10, 20, 50]) for (const mode of ['heat', 'cool']) {
    const line = steps(15, 60, 45).map((t) => [outFor(t, cop, mode), t]).filter(([o]) => o >= LIM.out[0] && o <= LIM.out[1]);
    for (let i = 0; i + 1 < line.length; i++) level.push(...at(...line[i], cop, 0.01), ...at(...line[i + 1], cop, 0.01));
  }
  const over = (o) => { Object.assign(o, { renderOrder: 6 }).material.depthTest = false; return o; };
  const curve = (mode) => over(stage.add(fatLine(steps(...SPAN[mode], 60).flatMap((o) => at(o, INSIDE[mode], machineCop(mode, o))), { color: M.yellow, width: 3.4 }), true));
  const bead = (color, r, answer = true) => { const o = stage.bead(r, color, answer); o.renderOrder = 7; Object.assign(o.material, { depthTest: false, transparent: true }); return o; };
  const tests = Object.entries(TESTS).flatMap(([mode, list]) => list.map((o) => { const b = bead(0xf2ede8, 0.075); b.position.set(...at(o, INSIDE[mode], machineCop(mode, o))); return b; }));
  const dot = bead(M.yellow, 0.14);
  return {
    stage, sheets, dot, tests,
    lines: stage.add(fatSegments(level, { color: M.white, width: 1.1, opacity: 0.35 }), true),
    real: { heat: curve('heat'), cool: curve('cool') },
    slice: over(stage.add(fatSegments(new Array(120 * 6).fill(0), { color: M.teal, width: 3.6 }), true)),
    post: over(stage.add(fatLine(new Array(6).fill(0), { color: M.white, width: 1.8, opacity: 0.6 }), true)),
    foot: over(stage.add(fatLine(new Array(6).fill(0), { color: M.yellow, width: 1.8, opacity: 0.6 }), true)),
    top: bead(M.teal, 0.12),
    mark: bead(M.yellow, 0.1, false),
    grip: grip(dot, 0.6),
    box: createBox(stage, AT, {
      x: { name: 'outdoors', unit: '°C', ticks: [-20, 0, 20, 40].map((c) => [X(c), String(c).replace('-', '−')]) },
      y: { name: 'COP', ticks: [1, 2, 5, 10, 20, 50, 100].map((v) => [Y(v), String(v)]) },
      z: { name: 'indoors', unit: '°C', ticks: [20, 30, 40, 50, 60].map((c) => [Z(c), String(c)]) },
    }),
    tags: {
      best: stage.tag('', { cls: 'part', color: CSS.teal, rank: 8, answer: true }),
      real: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }),
      heat: stage.tag('heating', { cls: 'part', color: CSS.gold, rank: 3 }),
      cool: stage.tag('cooling', { cls: 'part', color: CSS.blue, rank: 3 }),
      floor: stage.tag('electric heater: COP 1', { cls: 'part', rank: 4, given: true }),
      setup: stage.tag('', { cls: 'part', color: CSS.yellow, rank: 9, given: true }),
      hint: stage.tag('Drag the weather', { cls: 'hint', rank: 8 }),
    },
    offered: true,
  };
}
const kW = (P) => (P < 0.9995 ? `${num(P * 1e3)} W` : `${num(P)} kW`);
const deg = (T) => `${String(Number(toC(T).toFixed(1))).replace('-', '−')} °C`;

export default defineScene({
  id: 'ac', exam: 'u4', title: 'Heat pump', hint: 'Drag the yellow dot to change the weather.', gapLimit: 1e-9, scenarios,
  scene: {
    views: {
      space: { label: '3D', dir: [-0.52, 0.42, 0.78], at: [0, -0.25, 0], w: 6.6, h: 5.2 },
      curve: { label: 'Against the weather', flat: true, dir: [0, 0, 1], at: [-0.2, -0.25, 0], w: 5.6, h: 3.9 },
    },
    hand: {
      parts: (h) => [{ grip: h.grip, axis: h.free && !h.front ? 'xz' : 'x' }],
      down(s, h) { h.offered = false; s.run.touched = true; },
      move(s, h, u) {
        const both = typeof u === 'object';
        s.Tout = fromC(back('x', both ? u.x : u, LIM.out));
        if (both) s.Tin = fromC(min(60, max(15, back('z', u.z, LIM.in))));
        keep(s);
      },
    },
  },
  sliders: [
    ['Tout', 'Outdoors (°C)', (s) => [...range(s), 0.5], CSS.blue],
    ['Tin', 'Kept at (°C)', [15, 60, 0.5], CSS.red],
    ['load', 'Heat to move (kW)', [1, 16, 0.5]],
  ],
  hidden: (s, key) => key === 'Tin' && !s.free,
  get: (s, key) => (key === 'load' ? s.load : Number(toC(s[key]).toFixed(2))),
  set(s, key, value) { s[key] = key === 'load' ? value : fromC(value); keep(s); },
  note: 'Drag the yellow dot. White dots on the machine’s curve are the standard test temperatures.',
  moves: false,
  pace(s) { s.t = 1; s.run.playing = false; },
  tick: () => false,
  sweep: (s) => ({ key: 'Tout', lo: fromC(s.free ? -25 : SPAN[s.mode][0]), hi: s.free ? s.Tin - 5 : fromC(SPAN[s.mode][1]) }),
  compute(s) {
    const heating = s.Tin > s.Tout;
    const copK = heating ? copHeatPump(s.Tout, s.Tin) : copRefrigerator(s.Tin, s.Tout);
    const least = s.load / copK;
    const c = { Tin: s.Tin, Tout: s.Tout, load: s.load, copK, least, lift: abs(s.Tin - s.Tout) };
    if (s.free) return c;
    const copE = machineCop(s.mode, toC(s.Tout));
    const power = s.load / copE;
    // The other heat: from outdoors when heating, to the outdoors when cooling.
    return { ...c, copE, eer: copE * BTU, power, other: heating ? s.load - power : s.load + power, ratio: copE / copK, saved: s.load - power };
  },
  verify(s, c) {
    const [TL, TH] = [min(s.Tin, s.Tout), max(s.Tin, s.Tout)];
    const loop = idealGasCarnot(AIR, { TH, TL, v1: 0.2, v2: 0.5 });
    const cop = (s.Tin > s.Tout ? loop.qH : loop.qL) / loop.wNet;
    // And for the machine, the COP as an air conditioner's label gives it: Btu/h for each watt.
    const label = s.free ? 0 : abs(((s.load * 1e3 * BTU) / (c.power * 1e3)) / c.eer - 1);
    return max(abs(cop / c.copK - 1), label);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags } = h;
    const view = h.box.face(ctx);
    h.front = view.front;
    h.free = s.free;
    for (const o of h.sheets) o.material.opacity = view.front ? 0.05 : 0.34;
    h.lines.material.opacity = view.front ? 0 : 0.35;
    const [inside, out] = [toC(s.Tin), toC(s.Tout)];
    // Carnot's limit at this indoor temperature, broken where the two temperatures meet.
    const seg = [];
    for (const mode of ['heat', 'cool']) {
      const near = outFor(inside, 100, mode);
      const list = steps(...(mode === 'heat' ? [LIM.out[0], min(LIM.out[1], near)] : [near, LIM.out[1]]), 59);
      if (mode === 'cool' && near > LIM.out[1]) { for (let i = 0; i < 59; i++) seg.push(...at(out, inside, c.copK), ...at(out, inside, c.copK)); continue; }
      for (let i = 0; i < 59; i++) seg.push(...at(list[i], inside, best(inside, list[i]), 0.015), ...at(list[i + 1], inside, best(inside, list[i + 1]), 0.015));
    }
    setFatSegments(h.slice, seg);
    const T = at(out, inside, c.copK, 0.015);
    const D = s.free ? T : at(out, inside, c.copE);
    h.dot.position.set(...D);
    h.top.position.set(...T);
    h.top.visible = !s.free;
    updateFatLine(h.post, [...D, ...T]);
    updateFatLine(h.foot, [D[0], AT.y[0], D[2], ...D]);
    for (const o of [h.real.heat, h.real.cool, ...h.tests]) o.visible = !s.free;
    stage.say(tags.best, `limit ${num(c.copK)}`);
    const left = D[0] > 1.5 ? -1 : 1;
    // The limit climbs towards the ridge, so its name goes to the other side.
    const small = ctx.free.right - ctx.free.left < 500;
    const down = (s.mode === 'heat' ? -1 : 1) * (small ? 1.35 : 1);
    tags.best.position.set(T[0] + (view.front ? 0.95 : 0.75) * down, T[1] + (view.front ? 0.4 : 0.55) * (small ? 1.35 : 1), T[2]);
    stage.show(tags.real, !s.free);
    if (!s.free) stage.say(tags.real, `COP ${num(c.copE)}`);
    tags.real.position.set(D[0] + 0.85 * left, D[1] - 0.36, D[2]);
    tags.heat.position.set(X(-20), Y(17), Z(view.front ? 21 : 45));
    tags.cool.position.set(X(view.front ? 41 : 44), view.front ? Y(60) : Y(75), Z(view.front ? 18 : 30));
    // In practice the limit is hidden, and the two temperatures the problem gives stay on the floor.
    h.mark.visible = !!ctx.blind;
    h.mark.position.set(D[0], AT.y[0], D[2]);
    stage.say(tags.setup, `${deg(s.Tout)} out, ${deg(s.Tin)} in`);
    tags.setup.position.set(D[0], AT.y[0] + 0.4, D[2]);
    stage.show(tags.setup, !!ctx.blind);
    stage.say(tags.floor, small ? 'heater: COP 1' : 'electric heater: COP 1');
    tags.floor.position.set(X(18), AT.y[0] + (view.front ? 0.2 : 0), view.front ? AT.z[0] : Z(25));
    tags.hint.position.set(D[0], D[1] - (s.free ? 0.6 : 0.85), D[2]);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law: (s) => (s.mode === 'heat' ? [String.raw`\mathrm{COP_{HP}}=\dfrac{\dot Q_H}{\dot W}\le\dfrac{T_H}{T_H-T_L}`] : [String.raw`\mathrm{COP_R}=\dfrac{\dot Q_L}{\dot W}\le\dfrac{T_L}{T_H-T_L}`]),
  liveRows(s, c) {
    const head = term('lift', `${num(c.lift)} K`) + term('best possible COP', num(c.copK), CSS.teal);
    if (s.free) return head + term('heat delivered', kW(c.load), CSS.red) + total('least electricity', kW(c.least));
    if (s.mode === 'heat') return head + term('this machine', num(c.copE), CSS.yellow) + term('heat into the house', kW(c.load), CSS.red) + term('of that, from outdoors', kW(c.other), CSS.blue) + term('an electric heater needs', kW(c.load)) + total('this machine needs', kW(c.power));
    return head + term('this machine', `${num(c.copE)}, or EER ${num(c.eer)}`, CSS.yellow) + term('heat out of the house', kW(c.load), CSS.blue) + term('heat let go outdoors', kW(c.other), CSS.red) + total('this machine needs', kW(c.power));
  },
  coach(s, c) {
    if (s.free) return { title: 'Everything is in the lift', body: `Pumping heat from ${deg(min(s.Tin, s.Tout) === s.Tin ? s.Tin : s.Tout)} up to ${deg(max(s.Tin, s.Tout))} can never beat a COP of ${num(c.copK)}. Drag the dot towards the ridge and the limit climbs without end. That is why floor heating at 35 °C suits a heat pump better than radiators at 60 °C.` };
    if (s.mode === 'heat') return { title: 'Heat out of freezing air', body: `Air at ${deg(s.Tout)} is far above absolute zero, so it still holds heat to take. This machine draws ${kW(c.power)} and delivers ${kW(c.load)}. In colder weather the lift grows and the COP falls, when the house needs more. It stays above the floor, where every heater with a glowing wire sits.` };
    return { title: 'The same machine, turned round', body: `Now the house is the cold side. The machine runs at ${num(100 * c.ratio)}% of the limit, because its coils must be colder than the room and hotter than the street. The refrigerant is lifted much further than the ${num(c.lift)} K between the two airs.` };
  },
});

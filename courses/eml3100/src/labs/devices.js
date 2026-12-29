/**
 * Shows what a steady-flow device does to enthalpy. The machine is cut open over its P–h chart, and both
 * show one state: the fluid's colour in the machine is its temperature on the chart. In 3D the ground is h over pressure and temperature. A valve
 * passes no heat and no work, so the state walks along one level. A turbine takes the state downhill and
 * the height it loses is the work per kilogram. A compressor carries it up. A feed pump raises
 * the pressure nearly a thousand times and hardly climbs, because a liquid's v is so small.
 *
 * Every state is the library's: IAPWS-IF97 for water, Tillner-Roth and Baehr for R-134a, NASA's c_p for
 * air. Kinetic and potential energy are left out, and no device loses heat. The path inside a turbine or a
 * compressor is a choice, with even losses all the way. The balance fixes only its ends. The flows and the
 * ends are chosen. verify() writes h as u + Pv for steam, integrates c_p for air and v dp for the pump, and
 * walks the Joule–Thomson slope for dry steam in a valve.
 */
import { fromC, gas, integrateVdp, isentropicT, throttleByJouleThomson, toC, waterP } from '@flux/subjects/thermo';
import { AIR_FLOW, devicePath, isenthalp } from '@flux/subjects/thermo/open.js';
import { R134A, WATER } from '@flux/subjects/thermo/fluids.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { clock } from '@flux/shells/scene/clock.js';
import { Arrow, CSS, M, THREE, createStage, fatLine, grip, updateFatLine } from '@flux/shells/scene/stage.js';
import { createGround } from '../scene/enthalpy.js';
import { createMachines } from '../scene/machines.js';
import { defineScene, term, total } from '../scene/lab.js';
import { celsius, num, pressure } from '../scene/units.js';

const { abs, max, min } = Math;
const AIR = gas('air');
const FL = { water: WATER, r134a: R134A, air: AIR_FLOW };
const scenarios = [
  { id: 'turbine', short: 'Turbine', name: 'A power-station turbine', device: 'turbine', fluid: 'water', sat: false, m: 50, p1: 8e6, T1: fromC(500), p2: 10e3, x2: 0.9, T2: null },
  { id: 'compressor', short: 'Compressor', name: 'A shop air compressor', device: 'compressor', fluid: 'air', sat: false, m: 0.1, p1: 100e3, T1: fromC(20), p2: 800e3, x2: null, T2: fromC(300) },
  { id: 'pump', short: 'Feed pump', name: 'The pump that feeds the boiler', device: 'pump', fluid: 'water', sat: false, m: 50, p1: 10e3, T1: fromC(45), p2: 8e6, x2: null, T2: null },
  { id: 'fridge', short: 'Fridge valve', name: "A refrigerator's expansion valve", device: 'valve', fluid: 'r134a', sat: true, m: 0.01, p1: null, T1: fromC(35), p2: 132.7e3, x2: null, T2: null },
  { id: 'throttle', short: 'Steam valve', name: 'A valve that lowers steam pressure', device: 'valve', fluid: 'water', sat: false, m: 0.5, p1: 2e6, T1: fromC(300), p2: 100e3, x2: null, T2: null },
  { id: 'air', short: 'Air valve', name: 'Compressed air through a valve', device: 'valve', fluid: 'air', sat: false, m: 0.1, p1: 800e3, T1: fromC(27), p2: 100e3, x2: null, T2: null },
];

const inletOf = (s) => {
  const fl = FL[s.fluid];
  if (!s.sat) return { ...fl.tp(s.T1, s.p1), T: s.T1, p: s.p1 };
  const r = fl.sat(s.T1);
  return { ...r.f, T: s.T1, p: r.p, x: 0 };
};
/** The least enthalpy a turbine can leave with, and the least a compressor can: no losses at all. */
const ideal = (s, one) => (s.fluid === 'air' ? AIR.h(isentropicT(AIR, one.T, one.p, s.p2)) : waterP(s.p2, 's', one.s).h);
function outletOf(s, one) {
  const fl = FL[s.fluid];
  if (s.device === 'valve') return { ...fl.ph(s.p2, one.h), p: s.p2 };
  if (s.device === 'pump') return { ...fl.ph(s.p2, ideal(s, one)), p: s.p2 };
  if (s.x2 != null) return { ...fl.mix(fl.tsat(s.p2), s.x2), p: s.p2 };
  return { ...fl.tp(s.T2, s.p2), T: s.T2, p: s.p2 };
}
const kept = new Map();
function pathOf(s, one, two) {
  const key = [s.fluid, s.device, one.T, one.p, two.p, two.h].join();
  if (!kept.has(key)) {
    if (kept.size > 30) kept.clear();
    const fl = FL[s.fluid];
    kept.set(key, s.device === 'valve' ? isenthalp(fl, one.h, one.p, two.p) : devicePath(fl, one, two));
  }
  return kept.get(key);
}
const range = (s) => ({ turbine: [4e3, 0.6 * s.p1], compressor: [1.3 * (s.p1 || 1), 1.8e6], pump: [1e5, 15e6], valve: s.fluid === 'r134a' ? [6e4, 0.98 * R134A.psat(s.T1)] : [s.fluid === 'air' ? 25e3 : 5e3, 0.98 * s.p1] }[s.device]);
function keep(s) {
  const [a, b] = range(s);
  s.p2 = min(b, max(a, s.p2));
  if (s.device !== 'turbine' && s.device !== 'compressor') return;
  const one = inletOf(s);
  aim(s, one, outletOf(s, one).h);
}
/** Put the exit at enthalpy h, no better than a device without losses. */
function aim(s, one, h) {
  const least = ideal(s, one);
  const most = s.device === 'turbine' ? one.h - 0.02 * (one.h - least) : AIR.h(fromC(395));
  const r = FL[s.fluid].ph(s.p2, min(most, max(least, h)));
  const wet = r.x > 0 && r.x < 1;
  Object.assign(s, { x2: wet ? r.x : null, T2: wet ? null : r.T });
}
const WATCH = 7;
const time = clock({ end: () => WATCH, watch: WATCH });
const ease = (f) => f * f * (3 - 2 * f);

function build(ctx) {
  const stage = createStage(ctx);
  const N = 49;
  const trace = createTrace(stage, 200);
  const line = (color, width, opacity) => stage.add(fatLine([0, 0, 0, 0, 0, 0], { color, width, opacity }), true);
  const arrow = stage.add(new Arrow(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 1, M.teal, undefined, undefined, 0.055), true);
  const [first, last] = [stage.bead(0.11, M.white, false), stage.bead(0.15, M.yellow)];
  for (const o of [first, last]) { o.renderOrder = 7; Object.assign(o.material, { depthTest: false, transparent: true }); }
  return {
    machines: createMachines(stage, [0, 5.35]), stage, trace, arrow, first, last, N, grounds: {}, level: line(M.white, 1.8, 0.7), grip: grip(last, 0.6),
    tags: {
      one: stage.tag('', { cls: 'part', rank: 7, given: true }),
      two: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }),
      work: stage.tag('', { cls: 'part', color: CSS.teal, rank: 8, answer: true }),
      level: stage.tag('one level: h does not change', { cls: 'part', rank: 6, answer: true }),
      flow: stage.tag('', { cls: 'part', rank: 7, given: true }),
      shaft: stage.tag('', { cls: 'part', color: CSS.teal, rank: 8, answer: true }),
      now: stage.tag('', { cls: 'part', color: CSS.yellow, rank: 5, answer: true }),
      hint: stage.tag('Drag the exit', { cls: 'hint', rank: 8 }),
    },
    offered: true,
  };
}
const power = (W) => (abs(W) < 999.5 ? `${num(W)} W` : abs(W) < 999.5e3 ? `${num(W / 1e3)} kW` : `${num(W / 1e6)} MW`);
const perKg = (J) => `${num(abs(J) / 1e3)} kJ/kg`;

export default defineScene({
  id: 'devices', exam: 'u3', title: 'Turbine, pump and valve', hint: 'Drag the yellow exit state.', gapLimit: 1e-6, scenarios,
  scene: {
    views: {
      machine: { label: 'Machine', flat: true, dir: [0, 0, 1], at: [-0.35, 1.9, 0], w: 5.6, h: 6 },
      space: { label: '3D', dir: [0.62, 0.5, 0.8], at: [0, -0.3, 0], w: 6.1, h: 5.4 },
      map: { label: 'Map', flat: true, dir: [0, 1, 0.001], at: [-0.35, 0, 0.35], w: 5.6, h: 4 },
      drop: { label: 'P–h chart', flat: true, dir: [0, 0, 1], at: [-0.35, -0.1, 0], w: 5.6, h: 3.9 },
    },
    hand: {
      parts: (h) => [{ grip: h.grip, axis: h.free && !h.above ? 'xy' : 'x' }],
      down(s, h) {
        h.offered = false;
        s.t = WATCH;
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
      },
      move(s, h, at) {
        const g = h.ground;
        const x = typeof at === 'object' ? at.x : at;
        const { p: [a, b] } = g.limit;
        const one = inletOf(s);
        const two = outletOf(s, one);
        s.p2 = a * (b / a) ** ((x + 4.4) / 8.8);
        const [lo, hi] = range(s);
        s.p2 = min(hi, max(lo, s.p2));
        if (h.free) aim(s, one, typeof at === 'object' ? g.inv(at.y) : two.h);
      },
    },
  },
  sliders: [
    ['p2', 'Pressure at the exit (kPa)', (s) => { const [a, b] = range(s).map((p) => Math.log10(p)); return [Number(a.toFixed(3)), Number(b.toFixed(3)), 0.005]; }, CSS.yellow, 1e-3],
    ['x2', 'Quality at the exit', [0.6, 1, 0.005], CSS.yellow],
    ['T2', 'Temperature at the exit (°C)', [20, 395, 1], CSS.yellow],
    ['T1', 'Temperature in (°C)', (s) => ({ water: s.device === 'pump' ? [10, 45, 1] : [220, 600, 1], r134a: [10, 60, 1], air: [0, 60, 1] }[s.fluid])],
    ['p1', 'Pressure in (kPa)', (s) => (s.fluid === 'water' ? [500, 10000, 50] : [100, 1500, 10])],
    ['m', 'Mass flow (kg/s)', (s) => (s.m > 5 ? [5, 200, 1] : [0.01, 5, 0.01])],
  ],
  hidden: (s, key) => (key === 'x2' ? s.device !== 'turbine' : key === 'T2' ? s.device !== 'compressor' : key === 'p1' ? s.sat || s.device === 'pump' || s.device === 'compressor' : key === 'm' ? s.fluid === 'r134a' : false),
  get: (s, key) => (key === 'p2' ? Math.log10(s.p2) : key === 'T1' || key === 'T2' ? Number(toC(s[key] ?? s.T1).toFixed(2)) : key === 'p1' ? (s.p1 || 0) / 1e3 : key === 'x2' ? Number((s.x2 ?? 1).toFixed(4)) : s[key]),
  set(s, key, value) {
    s.t = WATCH;
    s.run.playing = false;
    if (key === 'p2') s.p2 = 10 ** value;
    else if (key === 'T1') s.T1 = fromC(value);
    else if (key === 'p1') s.p1 = value * 1e3;
    else if (key === 'x2') Object.assign(s, { x2: min(value, 0.99999), T2: null });
    else if (key === 'T2') s.T2 = fromC(value);
    else s.m = value;
    keep(s);
  },
  note: 'Drag the exit state. Drag the empty space to turn the view.',
  ...time,
  sweep(s) { const [lo, hi] = range(s); return { key: 'p2', lo, hi, log: true }; },
  compute(s) {
    const one = inletOf(s);
    const two = outletOf(s, one);
    const w = s.device === 'valve' ? 0 : one.h - two.h;
    return { W: s.m * w, w, h1: one.h, h2: two.h, dh: two.h - one.h, T1: one.T, T2: two.T, p1: one.p, x2: two.x ?? null, v1: one.v };
  },
  verify(s, c) {
    const one = inletOf(s);
    const two = outletOf(s, one);
    const size = max(abs(c.w), 1e3);
    if (s.device === 'pump') return abs(integrateVdp((p) => waterP(p, 's', one.s).v, one.p, s.p2, 100) + c.w) / size;
    if (s.fluid === 'air') {
      // ∫ c_p dT by Simpson's rule. Through a valve the temperature has to come back unchanged.
      const n = 400;
      const d = (c.T2 - c.T1) / n;
      let sum = AIR.cp(c.T1) + AIR.cp(c.T2);
      for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * AIR.cp(c.T1 + i * d);
      return abs((sum * d) / 3 + c.w) / size;
    }
    if (s.device === 'turbine') return abs(one.u + one.p * one.v - (two.u + two.p * two.v) - c.w) / size;
    if (c.x2 !== null) { const { f, g } = FL[s.fluid].sat(c.T2); return abs(f.u + s.p2 * f.v + c.x2 * (g.u + s.p2 * g.v - f.u - s.p2 * f.v) - c.h1) / c.h1; }
    // Starting close to the boiling line, the first steps of the slope need to be short.
    return abs(throttleByJouleThomson(one.T, one.p, s.p2, 400) - c.T2) / c.T2;
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags } = h;
    h.grounds[s.fluid] ||= createGround(stage, s.fluid);
    for (const [id, g] of Object.entries(h.grounds)) if (id !== s.fluid) g.show(false);
    if (h.ground !== h.grounds[s.fluid]) { h.ground = h.grounds[s.fluid]; h.ground.show(true); }
    const g = h.ground;
    const face = g.face(ctx);
    h.above = face.above;
    h.free = s.device === 'turbine' || s.device === 'compressor';
    const one = inletOf(s);
    const two = outletOf(s, one);
    const path = pathOf(s, one, two);
    const up = 0.03;
    const at = (r) => { const q = g.at(r); return [q[0], q[1] + up, q[2]]; };
    const points = path.map(at);
    const f = ctx.blind ? 0 : ease(min(1, (s.t ?? WATCH) / WATCH));
    const u = f * (points.length - 1);
    h.trace.draw(points, u);
    const i = min(points.length - 2, Math.floor(u));
    // The machine stands over the chart in its own view, and is out of the way in the others.
    const near = face.front && ctx.controls.target.y > 1;
    h.machines.show(near);
    const small = innerWidth <= 720;
    stage.show(tags.flow, near && !small);
    stage.show(tags.shaft, near && s.device !== 'valve');
    if (near) {
      const [cool, hot] = g.limit.T;
      const along = (key, want) => { const w = (ctx.blind ? 0 : want) * (path.length - 1); const k = min(path.length - 2, Math.floor(w)); const [a, b] = [path[k][key], path[k + 1][key]]; return a === undefined || b === undefined ? a ?? b : a + (w - k) * (b - a); };
      const spots = h.machines.draw(s.device, {
        f, go: ctx.blind ? 0 : (s.t ?? WATCH) * 0.16,
        hue: (q) => (along('T', q) - cool) / (hot - cool), volume: (q) => along('v', q) / along('v', 0),
        x: (q) => { const x = along('x', q); return x > 0 && x < 1 ? x : 1; },
      });
      stage.say(tags.flow, `${num(s.m)} kg/s of ${{ water: s.device === 'pump' || one.x === 0 ? 'water' : 'steam', r134a: 'R-134a', air: 'air' }[s.fluid]}`);
      tags.flow.position.set(...spots.inlet);
      if (spots.shaft) {
        stage.say(tags.shaft, `${s.device === 'turbine' ? 'generator' : 'motor'}: ${power(abs(c.W))}`);
        const [x, y] = spots.shaft;
        tags.shaft.position.set(x + (small ? Math.sign(x) * 1.6 : 0), y, 0);
      }
    }
    const mix = (k) => path[i][k] + (u - i) * (path[i + 1][k] - path[i][k]);
    const done = f > 0.995;
    h.trace.dot.visible = !done;
    const [A, B] = [at(one), at(two)];
    h.first.position.set(...A);
    h.last.position.set(...B);

    // The level it came in at, and the height between that and the state now.
    const here = points[i].map((v, k) => v + (u - i) * (points[i + 1][k] - v));
    const flat = s.device === 'valve';
    const w = one.h - mix('h');
    updateFatLine(h.level, [...A, here[0], A[1], here[2]]);
    h.level.visible = !flat && !face.above;
    const fall = A[1] - here[1];
    h.arrow.visible = !flat && !face.above && abs(fall) > 0.16;
    if (h.arrow.visible) {
      h.arrow.position.set(here[0], A[1], here[2]);
      h.arrow.setDirection(new THREE.Vector3(0, -Math.sign(fall), 0));
      h.arrow.setLength(abs(fall));
    }
    stage.say(tags.work, `work ${w >= 0 ? 'out' : 'in'} ${perKg(w)}`);
    const pumping = s.device === 'pump';
    // Beside the arrow, on the side the path does not cross.
    const squeezing = s.device === 'compressor';
    const wide = small ? 2.4 : 1.4;
    if (pumping) tags.work.position.set(here[0] - wide, here[1] + 0.34, here[2]);
    else tags.work.position.set(here[0] + (squeezing || here[0] < -2 ? wide : -wide), squeezing ? A[1] + 0.35 * (here[1] - A[1]) : (A[1] + here[1]) / 2, here[2]);
    stage.show(tags.work, !flat && !face.above && !(near && small) && (h.arrow.visible || pumping));

    stage.say(tags.one, `in: ${pressure(one.p)}, ${celsius(one.T)}`);
    const right = A[0] > 1.6;
    tags.one.position.set(A[0] + (right ? -0.9 : 0.2), A[1] + (face.above ? 0 : flat || A[1] < 2.2 ? 0.5 : 0.42), A[2] - (face.above ? 0.42 : 0));
    if (squeezing && face.front) tags.one.position.set(A[0] - wide, A[1] + 0.1, A[2]);
    stage.say(tags.two, `${pressure(two.p)}, ${celsius(two.T)}${two.x > 0 && two.x < 1 ? `, x = ${two.x.toFixed(2)}` : ''}`);
    tags.two.position.set(B[0] + (B[0] < -1.5 ? 1.2 : B[0] > 2 ? -1 : 0), B[1] - (face.above ? 0 : 0.5), B[2] + (face.above ? 0.45 : 0));
    if (squeezing && face.front) tags.two.position.set(B[0] - 1.2, B[1] + 0.42, B[2]);
    stage.show(tags.level, flat && !face.end && done);
    const mid = points[points.length >> 1];
    tags.level.position.set(mid[0], mid[1] + (face.above ? 0 : 0.36), mid[2] - (face.above ? 0.36 : 0));
    stage.say(tags.now, `${pressure(mix('p'))}, ${celsius(mix('T'))}`);
    tags.now.position.set(here[0] - (squeezing && face.front ? wide : 0), here[1] + (face.above ? 0 : 0.45), here[2] - (face.above ? 0.4 : 0));
    stage.show(tags.now, !done && f > 0.05);
    tags.hint.position.set(B[0] + (B[0] < -2 ? 1.2 : 0), B[1] - (face.above ? 0 : 1.05), B[2] + (face.above ? 1 : 0));
    stage.show(tags.hint, h.offered && !ctx.blind && done);
    return [];
  },
  law: (s) => [String.raw`\dot Q-\dot W=\dot m\,(h_2-h_1)`, { turbine: String.raw`\dot Q=0:\quad \dot W=\dot m\,(h_1-h_2)`, compressor: String.raw`\dot Q=0:\quad \dot W_{\text{in}}=\dot m\,(h_2-h_1)`, pump: String.raw`w_{\text{in}}\approx v\,(P_2-P_1)`, valve: String.raw`\dot Q=\dot W=0:\quad h_2=h_1` }[s.device]],
  liveRows: (s, c) => term('enthalpy in h₁', perKg(c.h1), CSS.gold) + term('enthalpy out h₂', perKg(c.h2), CSS.gold)
    + term('temperature out', celsius(c.T2)) + (c.x2 === null ? '' : term('quality out', c.x2.toFixed(3)))
    + (s.device === 'valve' ? total('work', 'none') : term(`work ${c.w >= 0 ? 'out' : 'in'} per kg`, perKg(c.w), CSS.teal) + total(`power ${c.w >= 0 ? 'out' : 'in'}`, power(abs(c.W)))),
  coach(s, c) {
    if (s.device === 'turbine') return { title: 'Height lost is work done', body: `Each kilogram leaves ${perKg(c.w)} lower than it came, and the shaft takes all of it. ${num(s.m)} kg every second makes ${power(c.W)}. On the way down the steam reaches the boiling cliff and some of it turns to water, so the exit lies part of the way down.` };
    if (s.device === 'compressor') return { title: 'Work lifts the enthalpy', body: `For an ideal gas the ground is level along the pressure, so h and T climb together. The motor pays ${perKg(c.w)}, and the air leaves at ${celsius(c.T2)}. That is why a compressor has a cooler after it. The picture follows one cylinder full of air. Over many strokes the flow is steady.` };
    if (s.device === 'pump') return { title: 'Squeezing a liquid costs little', body: `The pressure rises ${num(s.p2 / c.p1)} times and the height hardly changes. Work in is about v times the rise in pressure, and a liquid's v is small: ${perKg(c.w)} here. Vapour has a far larger v, so a turbine gives back far more than its feed pump takes. The picture shows one wheel. A real feed pump has several in a row.` };
    if (s.fluid === 'air') return { title: 'Level ground', body: 'A valve keeps h. For an ideal gas h depends on temperature alone, so keeping h keeps T. The pressure is gone and no work was done for it.' };
    if (s.fluid === 'r134a') return { title: 'Cold from a valve', body: `Warm liquid goes in. At the low pressure it can only stay liquid if it is much colder, so ${num((c.x2 ?? 0) * 100, 2)}% of it boils and takes its heat from the rest. It leaves at ${celsius(c.T2)} with the same h, and nothing was pumped out.` };
    return c.x2 !== null ? { title: 'Hot liquid flashes', body: `The level leads into the boiling cliff. ${num(c.x2 * 100, 2)}% of the water turns to steam, and the rest cools to the boiling temperature at the new pressure.` }
      : { title: 'Along the level line', body: `No heat and no work, so h stays the same. Steam's level lines slope a little, so it cools from ${celsius(c.T1)} to ${celsius(c.T2)}. The pressure is spent and nothing is gained from it.` };
  },
});

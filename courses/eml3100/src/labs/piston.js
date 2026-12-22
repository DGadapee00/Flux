/**
 * Shows the first law with a piston in your hand. The cylinder lies under the graph with its face at the
 * volume on the axis, so moving one moves the other. The work done is the area under the path, and heat
 * and work are the two arrows at the cylinder's ends.
 *
 * "By hand" is a gas with a wall that leaks heat: m c_v dT = −P dV − UA (T − T_wall) dt. A quick push
 * has no time to lose heat, and a slow one loses all of it. Let go, and the gas throws the piston back.
 * The pump's size, its UA of 0.2 W/K, the piston's 0.5 kg and the seal's drag are chosen for the lab.
 * The other scenarios follow a named path, worked out from any volume.
 *
 * Air is the NASA polynomials and steam is IAPWS-IF97. verify() adds up P dV by Simpson's rule, and
 * finds the pushed gas again from its entropy.
 */
import { fromC, gas, mixP, toC, waterP, waterTP } from '@flux/subjects/thermo';
import { belowRange, isentropicRatio, isentropicTv, stepPiston, stroke, strokeByEntropy } from '@flux/subjects/thermo/closed.js';
import { WATER } from '@flux/subjects/thermo/fluids.js';
import { Arrow, CSS, M, THREE, coil, createStage, fatLine, grip, iron, steel, updateFatLine } from '@flux/shells/scene/stage.js';
import { createWindow, roundTicks } from '@flux/shells/scene/window.js';
import { niceStep } from '@flux/shells/scene/run.js';
import { warmth } from '../scene/heat.js';
import { defineScene, term, total } from '../scene/lab.js';
import { createStateSheet } from '../scene/state-sheet.js';
import { celsius, litres, num, pressure } from '../scene/units.js';

const { PI, abs, cos, log, max, min, sin, sqrt } = Math;
const AIR = gas('air');
const COLD = belowRange(AIR);
const WATCH = 6; // seconds for a named path
const PUMP = { UA: 0.2, Tw: fromC(20), area: (PI * 0.04 ** 2) / 4, mass: 0.5, drag: 16, outside: 100e3 };

const air = { gas: 'air', n: 1.3 };
const scenarios = [
  { id: 'push', short: 'By hand', name: 'Air pushed by hand', ...air, process: 'push', p1: 100e3, T1: fromC(20), V1: 0.4e-3, V2: 0.13e-3, tau: 0.3 },
  { id: 'isobaric', short: 'Fixed load', name: 'Air heated under a fixed load', ...air, process: 'isobaric', p1: 200e3, T1: fromC(27), V1: 0.05, V2: 0.1 },
  { id: 'isothermal', short: 'Slow', name: 'Air at constant temperature', ...air, process: 'isothermal', p1: 400e3, T1: fromC(77), V1: 0.02, V2: 0.06 },
  { id: 'spring', short: 'Spring', name: 'Air heated against a spring', ...air, process: 'spring', p1: 200e3, T1: fromC(27), V1: 0.02, V2: 0.03, k: 25e3, area: 0.05 },
  { id: 'diesel', short: 'Diesel', name: 'A diesel compression stroke', ...air, process: 'adiabatic', p1: 100e3, T1: fromC(40), V1: 0.5e-3, V2: 0.5e-3 / 18 },
  { id: 'steam', short: 'Steam', name: 'Steam pushing a fixed load', gas: 'steam', process: 'isobaric', p1: 500e3, x1: 0.2, m: 0.5, V2: 0.08 },
  { id: 'polytropic', name: 'Air on a polytropic path', ...air, process: 'polytropic', p1: 1000e3, T1: fromC(327), V1: 0.01, V2: 0.04 },
];

const pushed = (s) => s.process === 'push';
/** The volume at the start, m³. The state keeps the mass, so a problem can set that instead. */
const startV = (s) => (s.gas === 'steam' ? s.m * mixP(s.p1, s.x1).v : (s.m * AIR.R * s.T1) / s.p1);
/** Pressure on a named path at volume V. */
function pAt(s, V, V1 = startV(s)) {
  if (s.process === 'isobaric') return s.p1;
  if (s.process === 'isothermal') return (s.p1 * V1) / V;
  if (s.process === 'spring') return s.p1 + (s.k * (V - V1)) / s.area ** 2;
  if (s.process === 'adiabatic' || pushed(s)) return ((s.p1 * V1) / V) * (isentropicTv(AIR, s.T1, V1 / V) / s.T1);
  return s.p1 * (V1 / V) ** s.n;
}
const tAt = (s, V, V1) => (s.gas === 'steam' ? waterP(s.p1, 'v', V / s.m).T : (pAt(s, V, V1) * V) / (s.m * AIR.R));

/** The volumes the property data covers on this path. */
function v2Range(s) {
  if (s.gas === 'steam') {
    const f = mixP(s.p1, 0).v;
    return [s.m * (f + 0.02 * (mixP(s.p1, 1).v - f)), s.m * waterTP(fromC(400), s.p1).v];
  }
  const V1 = startV(s);
  if (pushed(s)) return [0.2 * V1, 0.9 * V1];
  let [lo, hi] = [V1 * 0.25, V1 * 5];
  // T₂ stays inside the air data's range, 200 K to 3500 K, with a margin.
  const [cold, hot] = [AIR.T_low * 1.02, AIR.T_high * 0.98];
  if (s.process === 'isobaric') [lo, hi] = [max(lo, (V1 * cold) / s.T1), min(hi, (V1 * hot) / s.T1)];
  else if (s.process === 'polytropic') { const e = 1 / (s.n - 1); [lo, hi] = [max(lo, V1 * (s.T1 / hot) ** e), min(hi, V1 * (s.T1 / cold) ** e)]; }
  else if (s.process === 'adiabatic') [lo, hi] = [max(V1 / 25, V1 / isentropicRatio(AIR, s.T1, 1800)), min(hi, V1 / isentropicRatio(AIR, s.T1, cold))];
  else if (s.process === 'spring') {
    // P V = m R T with P rising in V: the volume where T reaches 1500 K.
    const K = s.k / s.area ** 2;
    const b = s.p1 - K * V1;
    [lo, hi] = [V1, (-b + sqrt(b * b + 4 * K * s.m * AIR.R * 1500)) / (2 * K)];
  }
  return [lo, hi];
}
const clampV2 = (s) => { const [lo, hi] = v2Range(s); return min(hi, max(lo, s.V2)); };

/** Work done by the gas along a named path, in closed form. */
function closedWork(s, V1, V2) {
  if (s.process === 'isobaric') return s.p1 * (V2 - V1);
  if (s.process === 'isothermal') return s.p1 * V1 * log(V2 / V1);
  if (s.process === 'spring') return s.p1 * (V2 - V1) + 0.5 * s.k * ((V2 - V1) / s.area) ** 2;
  if (s.process === 'adiabatic') return s.m * (AIR.u(s.T1) - AIR.u(tAt(s, V2, V1)));
  return (pAt(s, V2, V1) * V2 - s.p1 * V1) / (1 - s.n);
}
function simpson(f, a, b, n = 400) {
  const h = (b - a) / n;
  let sum = f(a) + f(b);
  for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * f(a + i * h);
  return (sum * h) / 3;
}

/** The programmed push, worked out once for each set of numbers. */
const kept = { key: '' };
function pushOf(s) {
  const key = [s.m, s.T1, s.p1, s.V2, s.tau].join();
  if (kept.key !== key) {
    const hold = (6 * s.m * AIR.cv(s.T1)) / PUMP.UA;
    Object.assign(kept, { key, run: stroke({ g: AIR, m: s.m, T1: s.T1, V1: startV(s), V2: s.V2, tau: s.tau, UA: PUMP.UA, Tw: PUMP.Tw, hold }) });
  }
  return kept.run;
}
const handState = (s) => { const { y, t } = s.hand; return { t, V: y.V, T: y.T, p: (s.m * AIR.R * y.T) / y.V, W: y.W, Q: y.Q }; };
const pushNow = (s, t = s.t ?? s.tau) => (s.hand ? handState(s) : pushOf(s).at(t));

const COLS = 90;
const R = 0.42;
const LOW = { y: -3.4, z: 4.15 };

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, {
    x: { name: 'V', unit: 'L', times: 1e3, n: 5, at: [-4.2, 4.2] },
    y: { name: 'P', unit: 'kPa', times: 1e-3, n: 5, at: [-1.8, 2.9] },
    z: { name: 'T', unit: '°C', n: 4, at: [2.6, -2.6] },
  });
  const solid = (geometry, material, answer = false) => stage.add(new THREE.Mesh(geometry, material), answer);
  const lying = (r, open = false) => new THREE.CylinderGeometry(r, r, 1, 48, 1, open).rotateZ(PI / 2).translate(0.5, 0, 0);
  const area = new THREE.BufferGeometry();
  area.setAttribute('position', new THREE.BufferAttribute(new Float32Array((COLS + 1) * 6), 3));
  area.setIndex(Array.from({ length: COLS }, (_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2]).flat());
  const work = solid(area, new THREE.MeshBasicMaterial({ color: M.teal, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }), true);
  work.frustumCulled = false;
  const contents = solid(lying(R - 0.03), new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.42, roughness: 0.6, depthWrite: false }));
  const liquid = solid(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: M.blue, transparent: true, opacity: 0.85, roughness: 0.3 }));
  const disc = solid(new THREE.CylinderGeometry(R - 0.02, R - 0.02, 0.2, 48).rotateZ(PI / 2), steel());
  const rod = solid(lying(0.075), steel());
  const wall = solid(new THREE.CylinderGeometry(R + 0.07, R + 0.07, 0.14, 48).rotateZ(PI / 2), iron());
  const stop = solid(new THREE.CylinderGeometry(R + 0.07, R + 0.07, 0.14, 48).rotateZ(PI / 2), iron());
  const glass = solid(lying(R, true), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.15, side: THREE.DoubleSide, depthWrite: false }));
  glass.renderOrder = 3;
  const dot = stage.bead(0.13);
  dot.renderOrder = 7;
  Object.assign(dot.material, { depthTest: false, transparent: true });
  const over = (o) => { Object.assign(o.line, { renderOrder: 6 }).material.depthTest = false; return o; };
  const arrow = (color) => stage.add(new Arrow(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, color, undefined, undefined, 0.05), true);
  const spring = stage.group.children.length;
  const wind = coil(stage, { coils: 9, radius: 0.26, n: 300, width: 2.4 });
  return {
    stage, win, work, contents, liquid, disc, rod, wall, stop, glass, dot, wind,
    springLine: stage.group.children[spring],
    sheet: createStateSheet(stage),
    past: over(stage.strand(240, () => 1, { width: 4.6 })),
    ahead: over(stage.strand(240, () => 0.42, { width: 2.2 })),
    quick: over(stage.strand(120, () => 0.7, { width: 1.8, color: M.red })),
    slow: over(stage.strand(120, () => 0.7, { width: 1.8, color: M.blue })),
    edge: stage.add(fatLine(new Array(240 * 3).fill(0), { color: M.teal, width: 1.8, opacity: 0.8 }), true),
    heat: arrow(M.red), out: arrow(M.teal),
    grips: { dot: grip(dot, 0.55), disc: grip(disc, 0.75) },
    tags: {
      live: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }),
      W: stage.tag('', { color: CSS.teal, rank: 6, answer: true }),
      quick: stage.tag('no heat lost', { cls: 'part', color: CSS.red, rank: 3, answer: true }),
      slow: stage.tag('stays at 20 °C', { cls: 'part', color: CSS.blue, rank: 3, answer: true }),
      heat: stage.tag('', { cls: 'part', color: CSS.red, rank: 7, answer: true }),
      stored: stage.tag('', { cls: 'part', color: CSS.gold, rank: 7, answer: true }),
      out: stage.tag('', { cls: 'part', color: CSS.teal, rank: 7, answer: true }),
      hint: stage.tag('Drag the piston', { cls: 'hint', rank: 8 }),
    },
    offered: true,
  };
}

/** The axes: big enough for the whole run, and round. */
function frameOf(s) {
  const V1 = startV(s);
  const ends = [V1, s.end ?? s.V2];
  const list = Array.from({ length: 25 }, (_, i) => ends[0] + ((ends[1] - ends[0]) * i) / 24);
  const steam = s.gas === 'steam';
  const ts = list.map((V) => (steam ? toC(tAt(s, V, V1)) : toC(tAt(s, V, V1))));
  const top = (v, n = 5) => { const step = niceStep(v / n); return Math.ceil(v / step - 1e-9) * step; };
  const Vtop = top(max(...ends) * (pushed(s) ? 1.35 : 1.18));
  const Ptop = top(max(...list.map((V) => pAt(s, V, V1))) * 1.12);
  const [cold, hot] = [min(...ts), max(...ts)];
  const pad = max(0.1 * (hot - cold), steam ? 60 : 12);
  const step = niceStep((hot - cold + 2 * pad) / 4);
  const T = [max(steam ? 20 : -270, Math.floor((cold - pad) / step) * step), Math.ceil((hot + pad) / step) * step];
  return { V: [0, Vtop], P: [0, Ptop], T };
}
/** Pressure and volume on the sheet, for the substance in the cylinder. */
const sheetOf = (s) => (s.gas === 'steam'
  ? {
    P: (T, V) => WATER.tv(T, V / s.m).p,
    V: (T, p) => s.m * (p >= WATER.psat(T) * (1 - 1e-9) ? WATER.sat(T).f.v : WATER.tp(T, p, 'g').v),
  }
  : { P: (T, V) => (s.m * AIR.R * T) / V, V: (T, p) => (s.m * AIR.R * T) / p });

/** Liquid lying in the bottom of a cylinder on its side, as a slice of unit length. */
function pool(f, r) {
  // The angle whose segment holds the share f of the circle.
  let [a, b] = [0, PI];
  for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if ((c - sin(c) * cos(c)) / PI < f) a = c; else b = c; }
  const shape = new THREE.Shape(Array.from({ length: 25 }, (_, i) => { const th = -a + (2 * a * i) / 24; return new THREE.Vector2(r * sin(th), -r * cos(th)); }));
  return new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false }).rotateY(PI / 2);
}

const energy = (J) => { if (abs(J) < 1e-6) return '0 J'; const k = abs(J) < 999.5 ? [num(J), 'J'] : [num(J / 1e3), 'kJ']; return k.join(' '); };
const FORM = {
  push: String.raw`dU=\delta Q-P\,dV`,
  isobaric: String.raw`W_b=P\,(V_2-V_1)`,
  isothermal: String.raw`W_b=P_1V_1\ln\dfrac{V_2}{V_1}`,
  polytropic: String.raw`W_b=\dfrac{P_2V_2-P_1V_1}{1-n}`,
  adiabatic: String.raw`Q=0,\quad W_b=-\Delta U`,
  spring: String.raw`W_b=\tfrac12(P_1+P_2)(V_2-V_1)`,
};

export default defineScene({
  id: 'piston', exam: 'u2', title: 'Piston', hint: 'Drag the piston, or the yellow dot.', gapLimit: 2e-6, scenarios,
  scene: {
    views: {
      space: { label: '3D', dir: [0.42, 0.36, 0.84], at: [-0.35, -0.95, 0.7], w: 6.5, h: 5.7 },
      pv: { label: 'P–V', flat: true, dir: [0, 0, 1], at: [0, -0.45, 0], w: 5.6, h: 4.15 },
      tv: { label: 'T–V', flat: true, dir: [0, 1, 0.001], at: [0, 0, 1], w: 5.6, h: 4.3 },
    },
    hand: {
      parts: (h) => [{ grip: h.grips.disc, axis: 'x' }, { grip: h.grips.dot, axis: 'x' }],
      down(s, h) {
        h.offered = false;
        Object.assign(s.run, { playing: pushed(s), stopAt: null, touched: true });
        if (!pushed(s)) return;
        const y = pushNow(s);
        if (!s.hand) {
          const { run } = kept;
          const upto = s.t ?? s.tau;
          s.hand = { t: y.t ?? 0, y: { V: y.V, w: 0, T: y.T, W: y.W, Q: y.Q }, log: Array.from({ length: 121 }, (_, i) => { const r = run.at((upto * i) / 120); return [r.V, r.p, r.T]; }) };
        }
        Object.assign(s.hand, { held: true, goal: s.hand.y.V });
      },
      move(s, h, x) {
        const V = h.win.inv('x', x);
        if (pushed(s)) {
          const [lo] = v2Range(s);
          s.hand.goal = min(0.98 * h.frame.V[1], max(lo * 0.8, V));
          return;
        }
        const [lo, hi] = v2Range(s);
        let v = min(hi, 0.99 * h.frame.V[1], max(lo, 0.01 * h.frame.V[1], V));
        // A steep path leaves the top of the graph before it runs out of data.
        if (pAt(s, v) > h.frame.P[1]) { let [a, b] = [v, startV(s)]; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (pAt(s, m) > h.frame.P[1]) a = m; else b = m; } v = b; }
        Object.assign(s, { V2: v, end: v, t: WATCH });
      },
      up(s) { if (s.hand) s.hand.held = false; },
    },
  },
  sliders: [
    ['lgtau', 'Time for the stroke (s)', [-1.3, 1.78, 0.01], '', 1],
    ['V2', 'Final volume (L)', (s) => { const [lo, hi] = v2Range(s).map((V) => V * 1e3); return [Number(lo.toPrecision(3)), Number(hi.toPrecision(3)), niceStep((hi - lo) / 400)]; }],
    ['p1', 'Pressure at the start (kPa)', [50, 2000, 10]],
    ['T1', 'Temperature at the start (°C)', [-50, 600, 1]],
    ['x1', 'Quality at the start', [0, 0.95, 0.01]],
    ['k', 'Spring stiffness (kN/m)', [5, 100, 1]],
    ['n', 'Exponent n', [1.05, 1.8, 0.05]],
  ],
  hidden: (s, key) => !['V2', ...({ push: ['lgtau'], spring: ['k', 'T1'], polytropic: ['n', 'p1', 'T1'], adiabatic: ['T1'] }[s.process] || (s.gas === 'steam' ? ['p1', 'x1'] : ['p1', 'T1']))].includes(key),
  get: (s, key) => (key === 'lgtau' ? Math.log10(s.tau || 1) : key === 'V2' ? Number((s.V2 * 1e3).toPrecision(4)) : key === 'p1' ? s.p1 / 1e3 : key === 'T1' ? Math.round(toC(s.T1 || 300) * 10) / 10 : key === 'k' ? (s.k || 0) / 1e3 : s[key] ?? 0),
  set(s, key, value) {
    const V1 = startV(s);
    if (key === 'lgtau') s.tau = 10 ** value;
    else if (key === 'V2') s.V2 = value / 1e3;
    else if (key === 'p1') s.p1 = value * 1e3;
    else if (key === 'T1') s.T1 = fromC(value);
    else if (key === 'k') s.k = value * 1e3;
    else s[key] = value;
    // The same cylinder, filled to the new state.
    if (s.gas === 'air' && (key === 'p1' || key === 'T1')) s.m = (s.p1 * V1) / (AIR.R * s.T1);
    s.hand = null;
    if (pushed(s)) {
      s.t = 0;
      s.run.playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
      s.run.speed = max(1, pushOf(s).end / 14);
      s.end = s.V2;
      return;
    }
    s.V2 = clampV2(s);
    s.end = s.V2;
    s.t = WATCH;
    s.run.playing = false;
  },
  note: 'Drag the piston and let go. Drag the empty space to turn the view.',
  applyScenario(name, s) {
    const sc = scenarios.find((x) => x.id === name) || scenarios[0];
    const { id: scenarioId, name: _n, short: _s, V1, ...values } = sc;
    for (const key of ['hand', 'end', 't', 'tau', 'k', 'area', 'x1', 'T1']) delete s[key];
    Object.assign(s, values, { scenarioId, show: {}, run: { playing: true, rate: 1, speed: 1, span: 10, held: false, stopAt: null, before: [], fresh: true } });
    if (sc.gas === 'air') s.m = (sc.p1 * V1) / (AIR.R * sc.T1);
  },
  /** Asked before a run and before an example opens: the state now set is where the run should end. */
  pace(s) {
    s.hand = null;
    if (!pushed(s)) s.V2 = clampV2(s);
    s.end = s.V2;
    s.t = pushed(s) ? s.tau : WATCH;
    s.run.speed = pushed(s) ? max(1, pushOf(s).end / 14) : 1;
  },
  seek(s) {
    if (pushed(s)) return;
    const V1 = startV(s);
    const f = min(1, (s.t ?? WATCH) / WATCH);
    s.V2 = f === 1 ? s.end : V1 + ((s.end - V1) * (1 - cos(PI * f))) / 2;
  },
  tick(dt, s) {
    if (s.hand) {
      if (!s.run.playing) return false;
      const d = dt * s.run.rate;
      const { hand } = s;
      const par = { g: AIR, m: s.m, ...PUMP, most: 0.6e-3 };
      if (hand.held) {
        // The hand is stronger than the gas: the piston follows it, closely and without a jump.
        const steps = 12;
        for (let i = 0; i < steps; i++) {
          const h = d / steps;
          const V = hand.y.V + (hand.goal - hand.y.V) * (1 - Math.exp(-h * 30));
          const r = stroke({ g: COLD, m: s.m, T1: hand.y.T, V1: hand.y.V, V2: V, tau: max(h, 1e-6), UA: PUMP.UA, Tw: PUMP.Tw }, 2).at(h);
          hand.y = { V, w: (V - hand.y.V) / max(h, 1e-6), T: r.T, W: hand.y.W + r.W, Q: hand.y.Q + r.Q };
        }
      } else {
        hand.y = stepPiston(par, hand.y, d);
        const p = (s.m * AIR.R * hand.y.T) / hand.y.V;
        if (abs(hand.y.w) < 2e-6 && abs(hand.y.T - PUMP.Tw) < 0.3 && abs(p / PUMP.outside - 1) < 0.01) s.run.playing = false;
      }
      hand.t += d;
      const [V, , T] = hand.log.at(-1);
      if (abs(hand.y.V / V - 1) > 0.004 || abs(hand.y.T - T) > 0.6) hand.log.push([hand.y.V, (s.m * AIR.R * hand.y.T) / hand.y.V, hand.y.T]);
      if (hand.log.length > 900) hand.log.splice(0, 1);
      return true;
    }
    if (!s.run.playing) return false;
    const end = pushed(s) ? pushOf(s).end : WATCH;
    s.t += dt * s.run.rate * s.run.speed;
    const stopAt = min(end, s.run.stopAt ?? end);
    if (s.t >= stopAt) {
      s.t = stopAt;
      Object.assign(s.run, { playing: false, stopAt: null });
    }
    this.seek(s);
    return true;
  },
  replay(s) {
    if (s.hand) { s.hand = null; s.t = 0; return; }
    if (s.t >= (pushed(s) ? pushOf(s).end : WATCH) * 0.9999) { s.t = 0; this.seek(s); }
  },
  sweep(s) {
    if (pushed(s)) return { key: 'tau', lo: 0.05, hi: 60, log: true };
    const [lo, hi] = v2Range(s);
    return { key: 'V2', lo, hi };
  },
  compute(s) {
    const V1 = startV(s);
    const base = { gas: s.gas, process: s.process, m: s.m, V1, p1: s.p1, x2: null };
    if (pushed(s)) {
      const r = pushNow(s);
      const same = abs(log(r.V / V1)) < 0.02;
      return { ...base, V2: r.V, p2: r.p, T1: s.T1, T2: r.T, W: r.W, Q: r.Q, dU: s.m * (COLD.u(r.T) - AIR.u(s.T1)), n: same ? null : log(r.p / s.p1) / log(V1 / r.V), force: (r.p - PUMP.outside) * PUMP.area, time: r.t };
    }
    const V2 = clampV2(s);
    const W = closedWork(s, V1, V2);
    if (s.gas === 'steam') {
      const [a, b] = [mixP(s.p1, s.x1), waterP(s.p1, 'v', V2 / s.m)];
      const dU = s.m * (b.u - a.u);
      return { ...base, V2, p2: s.p1, T1: a.T, T2: b.T, W, dU, dH: s.m * (b.h - a.h), Q: dU + W, x2: b.x ?? null };
    }
    const T2 = tAt(s, V2, V1);
    const dU = s.m * (AIR.u(T2) - AIR.u(s.T1));
    return { ...base, V2, p2: pAt(s, V2, V1), T1: s.T1, T2, W, dU, dH: s.m * (AIR.h(T2) - AIR.h(s.T1)), Q: s.process === 'adiabatic' ? 0 : dU + W };
  },
  verify(s, c) {
    const size = max(abs(c.W), 1e-3 * c.p1 * c.V1);
    if (pushed(s)) {
      const par = { g: AIR, m: s.m, T1: s.T1, V1: c.V1, V2: s.V2, tau: s.tau, UA: PUMP.UA, Tw: PUMP.Tw };
      return max(abs(strokeByEntropy(par, c.time) / c.T2 - 1), abs(c.Q - c.W - c.dU) / size);
    }
    const gaps = [abs(simpson((V) => pAt(s, V, c.V1), c.V1, c.V2) - c.W) / size];
    if (s.process === 'isobaric') gaps.push(abs(c.Q - c.dH) / max(abs(c.dH), size));
    if (s.process === 'isothermal') gaps.push(abs(c.dU) / size);
    return max(...gaps);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags } = h;
    const V1 = startV(s);
    const steam = s.gas === 'steam';
    const frame = frameOf(s);
    const key = [s.gas, s.m, ...frame.V, ...frame.P, ...frame.T].join();
    if (key !== h.key) {
      h.key = key;
      h.frame = frame;
      const [small, high] = [frame.V[1] < 0.02, frame.P[1] >= 2e6];
      win.label({ x: { unit: small ? 'L' : 'm³', times: small ? 1e3 : 1 }, y: { unit: high ? 'MPa' : 'kPa', times: high ? 1e-6 : 1e-3 } });
      win.fit({ x: frame.V, y: frame.P, z: frame.T }, true);
      const shown = high ? 1e6 : 1e3;
      h.sheet.draw({ ...sheetOf(s), range: { ...frame, T: frame.T.map(fromC) }, place: (V, p, T) => [win.X(V), win.Y(p), win.Z(toC(T))], ticksT: roundTicks(...frame.T, 4).list.map(fromC), ticksP: steam ? [] : roundTicks(0, frame.P[1] / shown, 5).list.map((p) => p * shown) });
    }
    const face = win.face(ctx);
    h.sheet.fade(face.flat ?? (face.front || face.above));
    const { X, Y, Z } = win;
    const { V: [, vTop], P: [, pTop], T: [tLow, tTop] } = h.frame;
    const at = (V, p, T) => (p > pTop * 1.001 || V > vTop * 1.001 || toC(T) > tTop + 0.5 || toC(T) < tLow - 0.5 ? null : [X(V), Y(p), Z(toC(T))]);
    const named = (V) => at(V, pAt(s, V, V1), tAt(s, V, V1));

    // Where the gas is now, and where it has been.
    const now = ctx.blind ? { V: V1, p: s.p1, T: c.T1, W: 0, Q: 0 } : { V: c.V2, p: c.p2, T: c.T2, W: c.W, Q: c.Q };
    const push = pushed(s);
    let trail; // f from 0 to 1 gives [V, p, T] along the past
    if (push && s.hand) {
      const { log: L } = s.hand;
      trail = (f) => { const x = f * (L.length - 1); const i = min(L.length - 2, Math.floor(x)); return L.length < 2 ? L[0] : L[i].map((v, k) => v + (x - i) * (L[i + 1][k] - v)); };
    } else if (push) {
      const run = pushOf(s);
      const t = ctx.blind ? 0 : s.t ?? s.tau;
      // The stroke is quick and the wait is long, so each gets half of the points.
      const part = (f, a, b) => { const r = run.at(a + f * (b - a)); return [r.V, r.p, r.T]; };
      trail = (f) => (t <= s.tau ? part(f, 0, t) : f < 0.5 ? part(2 * f, 0, s.tau) : part(2 * f - 1, s.tau, t));
      h.ahead.draw((_, f) => at(...(t < s.tau && f < 0.5 ? part(2 * f, t, s.tau) : part(max(0, 2 * f - 1), max(t, s.tau), run.end))));
    } else trail = (f) => { const V = V1 + f * (now.V - V1); return [V, pAt(s, V, V1), tAt(s, V, V1)]; };
    const past = Array.from({ length: 240 }, (_, i) => trail(i / 239));
    // A rebound can leave the box for a moment. The line then runs along its side.
    const inside = (V, p, T) => [X(min(V, vTop)), Y(min(p, pTop)), Z(min(tTop, max(tLow, toC(T))))];
    h.past.draw((i) => inside(...past[i]));
    h.ahead.line.visible = !(push && s.hand);
    if (!push) {
      const [lo, hi] = v2Range(s);
      const [a, b] = [max(lo, 0.004 * vTop), min(hi, vTop)];
      const list = Array.from({ length: 240 }, (_, i) => named(a * (b / a) ** (i / 239)));
      const first = list.find(Boolean);
      let last = first;
      h.ahead.draw((i) => (last = list[i] || last));
    }
    for (const [o, on] of [[h.quick, push], [h.slow, push]]) o.line.visible = on;
    stage.show(tags.quick, push);
    stage.show(tags.slow, push);
    if (push) {
      const lo = 0.17 * V1;
      const curve = (P) => (_, f) => { const V = lo * (V1 / lo) ** f; const T = P(V); return at(V, (s.m * AIR.R * T) / V, T) || null; };
      const hot = (V) => isentropicTv(AIR, s.T1, V1 / V);
      const draw = (strand, P) => { const g = curve(P); const list = Array.from({ length: 120 }, (_, i) => g(i, i / 119)); let last = list.find(Boolean); strand.draw((i) => (last = list[i] || last)); };
      draw(h.quick, hot);
      draw(h.slow, () => s.T1);
      const vq = V1 * 0.62;
      tags.quick.position.set(X(vq) + 1.05, Y((s.m * AIR.R * hot(vq)) / vq) + 0.42, Z(toC(hot(vq))) - (face.above ? 0.45 : 0));
      const vs = V1 * 0.8;
      tags.slow.position.set(X(vs) - 1.1, Y((s.m * AIR.R * s.T1) / vs) - 0.42, Z(toC(s.T1)) - (face.above ? 0.4 : 0));
    }

    // The work: the area under the path, on the far wall.
    const wallZ = win.at.z[1] + 0.02;
    const buf = h.work.geometry.attributes.position;
    for (let i = 0; i <= COLS; i++) {
      const [V, p] = trail(i / COLS);
      buf.array.set([X(V), Y(0), wallZ, X(V), Y(min(p, pTop)), wallZ], i * 6);
    }
    buf.needsUpdate = true;
    updateFatLine(h.edge, past.flatMap(([V, p]) => [X(V), Y(min(p, pTop)), wallZ]));
    h.edge.visible = !face.front && !face.above;
    h.work.visible = !face.above;

    const here = inside(now.V, now.p, now.T);
    h.dot.position.set(...here);
    stage.say(tags.live, `${pressure(now.p)}, ${celsius(now.T)}`);
    // On the open side of the path: a falling line leaves room above it to the right.
    const falls = now.p < s.p1 * 0.98;
    tags.live.position.set(here[0] + (here[0] < 1.2 ? 1.55 : falls ? 0.9 : -1.55), here[1] + (face.above ? 0 : 0.5), here[2] - (face.above ? 0.5 : 0));
    const mid = trail(0.5);
    stage.say(tags.W, `W = ${energy(now.W)}`);
    tags.W.position.set(X((V1 + now.V) / 2), (Y(0) + Y(min(pTop, mid[1]))) / 2, wallZ);
    stage.show(tags.W, h.work.visible && abs(now.V - V1) > 0.12 * vTop && !(push && now.V > 1.05 * V1));

    // The cylinder, with its face at the volume on the axis.
    const x0 = X(0);
    const xp = X(now.V);
    const place = (o, x, long) => { o.position.set(x, LOW.y, LOW.z); if (long) o.scale.x = max(1e-3, long); };
    place(h.wall, x0 - 0.07);
    place(h.glass, x0, X(vTop) - x0);
    place(h.contents, x0, xp - x0);
    place(h.disc, xp + 0.1);
    place(h.rod, xp + 0.2, X(vTop) + 0.25 - xp);
    const spring = s.process === 'spring';
    h.rod.visible = !spring;
    h.stop.visible = h.springLine.visible = spring;
    if (spring) {
      place(h.stop, X(vTop) + 0.2);
      h.wind(0, xp + 0.2, X(vTop) + 0.13);
      h.springLine.rotation.z = -PI / 2;
      h.springLine.position.set(0, LOW.y, LOW.z);
    }
    const [cold, hot] = h.frame.T;
    h.contents.material.color.copy(warmth((toC(now.T) - cold) / (hot - cold)));
    // Denser gas is thicker to look through.
    h.contents.material.opacity = min(0.8, 0.22 + 0.14 * log(1 + (now.p / now.T / (s.p1 / c.T1)) * 1.6));
    const x = steam ? (ctx.blind ? s.x1 : c.x2) : null;
    h.liquid.visible = x !== null && x < 1;
    if (h.liquid.visible) {
      const share = ((1 - x) * s.m * mixP(s.p1, 0).v) / now.V;
      if (abs(share / (h.share || 9) - 1) > 0.02) {
        h.share = share;
        h.liquid.geometry.dispose();
        h.liquid.geometry = pool(share, R - 0.03);
      }
      place(h.liquid, x0, xp - x0);
    }

    // Heat at the closed end and work at the open one, drawn to one scale.
    const dU = now.Q - now.W;
    const most = max(abs(now.Q), abs(now.W), 1e-9);
    const energyArrow = (o, J, inward, from, sign) => {
      const len = (0.95 * abs(J)) / most;
      o.visible = len > 0.2;
      if (!o.visible) return;
      const dir = new THREE.Vector3((inward ? 1 : -1) * sign, 0, 0);
      const base = inward ? from - sign * len : from;
      o.position.set(base, LOW.y, LOW.z);
      o.setDirection(dir);
      o.setLength(len);
    };
    energyArrow(h.heat, now.Q, now.Q > 0, x0 - 0.2, 1);
    energyArrow(h.out, now.W, now.W < 0, X(vTop) + 0.45, -1);
    stage.say(tags.heat, `heat ${now.Q < 0 ? 'out' : 'in'} ${energy(abs(now.Q))}`);
    stage.say(tags.stored, `stored ${dU < 1e-6 ? '' : '+'}${energy(dU)}`);
    stage.say(tags.out, `work ${now.W < 0 ? 'in' : 'out'} ${energy(abs(now.W))}`);
    const under = face.above ? [0, 0.8] : [-0.78, 0];
    [[tags.heat, -4.15], [tags.stored, 0], [tags.out, 4.15]].forEach(([o, u]) => o.position.set(u, LOW.y + under[0], LOW.z + under[1]));
    tags.hint.position.set(xp + 0.1, LOW.y + (face.above ? 0 : 0.72), LOW.z - (face.above ? 0.8 : 0));
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law: (s) => [String.raw`Q-W=\Delta U`, FORM[s.process]],
  liveRows(s, c) {
    return term('volume V', litres(c.V2)) + term('pressure P', pressure(c.p2)) + term('temperature T', celsius(c.T2)) + (c.x2 === null ? '' : term('quality x', c.x2.toFixed(3)))
      + (pushed(s) ? term('push on the handle', `${num(abs(c.force) < 0.5 ? 0 : c.force)} N`) : '')
      + term('work by the gas W', energy(c.W), CSS.teal) + term('stored ΔU', energy(c.dU), CSS.gold) + total('heat added Q', energy(c.Q));
  },
  coach(s, c) {
    if (pushed(s)) {
      const n = c.n === null || !Number.isFinite(c.n) ? '' : ` Up to here the path is close to \\(PV^n=C\\) with \\(n=${c.n.toFixed(2)}\\).`.replace(/\\[()]/g, '$');
      return { title: 'Speed decides the path', body: `Pushing does work on the air, and the energy first goes into the air. A quick push leaves the heat no time to get out, so the air gets hot and pushes back harder. A slow push loses the heat as it goes, and the temperature hardly moves.${n} Let go, and the air pushes the piston back.` };
    }
    if (s.gas === 'steam') return c.x2 !== null
      ? { title: 'Boiling at constant pressure', body: 'The load on the piston never changes, so the pressure and the boiling temperature stay put. The heat turns liquid into vapour. Most of it stays in the vapour, and a small part leaves as work on the load.' }
      : { title: 'The liquid has gone', body: 'Now the heat raises the temperature. The pressure is still set by the load on the piston.' };
    if (s.process === 'isothermal') return { title: 'All of the heat becomes work', body: 'The internal energy of an ideal gas depends on its temperature alone. The temperature holds, so nothing is stored, and every joule of heat that comes in leaves as work.' };
    if (s.process === 'spring') return { title: 'A straight line that climbs', body: 'The spring pushes harder the further it is squeezed, so the pressure climbs in a straight line with the volume. The area is a trapezium: the average pressure times the change in volume.' };
    if (s.process === 'adiabatic') return { title: `Hot enough to light the fuel`, body: `The stroke lasts about a hundredth of a second, so almost no heat escapes. All the work goes into the air. At ${num(c.V1 / c.V2)} to 1 it reaches ${celsius(c.T2)}, and a diesel engine has no spark plug.` };
    if (s.process === 'polytropic') return { title: 'One exponent for a real path', body: `With $n = ${num(s.n)}$ the pressure falls faster than $1/V$. The air cools as it pushes, and it takes in ${c.Q >= 0 ? 'a little heat' : 'no heat'} on the way.` };
    return { title: 'A fixed load, a level line', body: 'The load on the piston sets the pressure, so the path is level and the area is a rectangle. The heat does two jobs: it warms the air, and it lifts the load.' };
  },
});

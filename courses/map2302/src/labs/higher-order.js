/** Shows that a fourth-order equation needs four conditions, on a rail pressed into its ballast and
 * on a beam fixed in a wall. Closed solutions; verify() steps the equation by RK4 along the rail
 * and checks that the supports carry the load. */
import { integrate } from '@flux/subjects/math/ode.js';
import { defineScene, term, total } from '../scene/lab.js';
import { CSS, M, THREE, createStage, fatLine, grip, iron, steel } from '../scene/stage.js';
import { signed, steady } from '../scene/phase.js';
import { niceStep } from '../scene/run.js';
import { fig } from '../ui/format.js';

const rail = { mode: 'rail', EI: 6.4e6, k: 4e7, P: 1e5, a: 0, gap: 0, going: 1, t: 0, grown: 1 };
const beam = { mode: 'beam', EI: 2e6, L: 3, q0: 2000, q1: 0, t: 0, grown: 1 };
const scenarios = [
  { id: 'wheel', short: 'One wheel', name: 'One wheel on a rail', ...rail },
  { id: 'pair', short: 'Two wheels', name: 'Two wheels on a rail', ...rail, gap: 1.8 },
  { id: 'beam', short: 'Loaded beam', name: 'A beam under an even load', ...beam },
  { id: 'growing', short: 'Growing load', name: 'A beam under a load that grows to its tip', ...beam, q0: 0, q1: 4000 },
];

export const beta = (s) => (s.k / (4 * s.EI)) ** 0.25;
/** y, y′, y″, y‴ at distance x from one wheel. y points down. */
export function wheel(s, x) {
  const b = beta(s);
  const u = Math.abs(x) * b;
  const e = ((s.P * b) / (2 * s.k)) * Math.exp(-u);
  const [C, S] = [Math.cos(u), Math.sin(u)];
  const g = Math.sign(x) || 1;
  return [e * (C + S), -2 * b * e * S * g, 2 * b * b * e * (S - C), 4 * b ** 3 * e * C * g];
}
/** The same four for a beam fixed at x = 0 and free at L, under q0 + q1 x/L. */
export function cantilever(s, x) {
  const { L, EI } = s;
  const c3 = -(s.q0 * L + (s.q1 * L) / 2);
  const c2 = (s.q0 * L * L) / 2 + (s.q1 * L * L) / 3;
  return [
    (s.q0 * x ** 4) / 24 + (s.q1 * x ** 5) / (120 * L) + (c3 * x ** 3) / 6 + (c2 * x * x) / 2,
    (s.q0 * x ** 3) / 6 + (s.q1 * x ** 4) / (24 * L) + (c3 * x * x) / 2 + c2 * x,
    (s.q0 * x * x) / 2 + (s.q1 * x ** 3) / (6 * L) + c3 * x + c2,
    s.q0 * x + (s.q1 * x * x) / (2 * L) + c3,
  ].map((v) => v / EI);
}
const shape = (s, x) => {
  if (s.mode === 'beam') return cantilever(s, x);
  const one = wheel(s, x - s.a);
  return s.gap ? one.map((v, i) => v + wheel(s, x - s.a - s.gap)[i]) : one;
};

const W = 7.4;
const LINE = 1.1; // height of the unloaded rail
const MOMENT = -2.7;
const DOWN = new THREE.Vector3(0, -1, 0);
const UP = new THREE.Vector3(0, 1, 0);
const from = new THREE.Vector3();
const side = new THREE.Vector3();
const N = 300;

function build(ctx) {
  const stage = createStage(ctx);
  stage.plane([-W, W], [-4, 4], (a, b) => [a, b, -0.6])(0.7);
  const rest = stage.add(fatLine([-W, LINE, 0, W, LINE, 0], { color: M.white, width: 1.2, opacity: 0.4 }));
  const base = stage.add(fatLine([-W, MOMENT, 0, W, MOMENT, 0], { color: M.white, width: 1.2, opacity: 0.4 }));
  const wheels = [0, 1].map(() => {
    const g = stage.add(new THREE.Group());
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.3, 56), steel());
    disc.rotation.x = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.34, 24), iron());
    hub.rotation.x = Math.PI / 2;
    const mark = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshBasicMaterial({ color: 0x4b4a4c }));
    mark.position.set(0, 0.42, 0.16);
    const spin = new THREE.Group();
    spin.add(disc, hub, mark);
    g.add(spin);
    return { g, spin, grip: grip(g, 0.95), load: stage.force(M.gold, CSS.gold, 6) };
  });
  const wall = stage.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.6, 0.5), iron()));
  const curve = stage.strand(N, () => 1, { width: 5 });
  return {
    stage, rest, base, wheels, wall, curve,
    moment: stage.strand(N, () => 0.85, { width: 2.6, color: M.teal }),
    ground: Array.from({ length: 25 }, () => stage.force(M.blue, CSS.blue, 1)),
    loads: Array.from({ length: 13 }, () => stage.force(M.gold, CSS.gold, 1)),
    loadGrip: grip(stage.group, 0.9),
    deep: stage.tag('', { rank: 7, answer: true }),
    lift: stage.tag('', { cls: 'part', rank: 5, answer: true }),
    big: stage.tag('', { color: CSS.teal, rank: 6, answer: true }),
    curveTag: stage.tag('', { cls: 'part', rank: 3, x: W - 0.9, y: LINE + 0.3 }),
    momentTag: stage.tag('bending moment', { cls: 'part', rank: 3, x: W - 1.2, y: MOMENT - 0.3 }),
    ticks: Array.from({ length: 9 }, () => stage.tag('', { cls: 'tick', rank: 2 })),
    hint: stage.tag('', { cls: 'hint', rank: 9 }),
    offered: true,
    scale: { x: 1, y: 1, m: 1 },
  };
}
/** Metres per scene unit along the rail: the same picture for a soft or a stiff bed. */
const PER = 0.9;
const xOf = (s, X) => (s.mode === 'beam' ? ((X + 6) / 12) * s.L : X * PER);
const XOf = (s, x) => (s.mode === 'beam' ? (x / s.L) * 12 - 6 : x / PER);

export default defineScene({
  id: 'higher-order', exam: 'u2', title: 'Rail on ballast', hint: 'Drag the wheel along the rail.', gapLimit: 1e-6, scenarios,
  scene: {
    views: { side: { label: 'Side', flat: true, dir: [0, 0, 1], at: [0, -0.1, 0], w: W + 0.3, h: 4.4 } },
    hand: {
      parts: (h) => (h.loadGrip.visible ? [{ grip: h.loadGrip, axis: 'y', load: true }] : h.wheels.map((w, i) => ({ grip: w.grip, axis: 'x', i })).filter((p) => h.wheels[p.i].g.visible)),
      down(s, h) {
        h.offered = false;
        Object.assign(s.run, { playing: false, touched: true });
        s.grown = 1;
      },
      move(s, h, value, part) {
        if (part.load) {
          const q = Math.round(THREE.MathUtils.clamp((value - LINE - 0.3) / h.perLoad, 200, 6000) / 100) * 100;
          if (s.q1) s.q1 = q;
          else s.q0 = q;
        } else if (part.i) s.gap = Math.round(THREE.MathUtils.clamp(value * PER - s.a, 0.6, 6.4 - s.a) * 100) / 100;
        else s.a = THREE.MathUtils.clamp(value * PER, -6, 6 - s.gap);
      },
    },
  },
  sliders: [
    ['k', 'Ballast stiffness k (MN/m per m of rail)', [5, 160, 1], CSS.blue],
    ['P', 'Load on each wheel P (kN)', [20, 200, 5], CSS.gold],
    ['q', 'Load at its largest q (kN/m)', [0.5, 6, 0.1], CSS.gold],
    ['EI', 'Bending stiffness EI (MN m²)', [1, 16, 0.2]],
  ],
  get: (s, key) => Number((key === 'k' ? s.k / 1e6 : key === 'P' ? s.P / 1e3 : key === 'q' ? (s.q1 || s.q0) / 1e3 : s.EI / 1e6).toPrecision(6)),
  set(s, key, v) {
    if (key === 'k') s.k = v * 1e6;
    if (key === 'P') s.P = v * 1e3;
    if (key === 'EI') s.EI = v * 1e6;
    if (key === 'q') s[s.q1 ? 'q1' : 'q0'] = v * 1e3;
  },
  hidden: (s, key) => (s.mode === 'beam' ? key === 'k' || key === 'P' : key === 'q'),
  note: 'The bend is drawn far larger than it is. Drag the wheel, or the load on the beam.',
  tick(dt, s) {
    if (!s.run.playing) return false;
    if (s.mode === 'beam') {
      s.grown = Math.min(1, s.grown + dt * s.run.rate * 0.6);
      if (s.grown === 1) s.run.playing = false;
      return true;
    }
    s.a += s.going * dt * s.run.rate * 0.8;
    if (s.a > 4.4 - s.gap) s.going = -1;
    if (s.a < -4.4) s.going = 1;
    return true;
  },
  /** Opening a scenario puts the load on from nothing. An example or a problem opens fully loaded. */
  begin(s) {
    if (s.mode === 'beam') s.grown = 0;
    else s.a = -4.2;
  },
  replay(s) {
    if (s.mode === 'beam' && s.grown === 1) s.grown = 0;
  },
  compute(s) {
    if (s.mode === 'beam') {
      const tip = cantilever(s, s.L);
      return { tip: tip[0], slope: tip[1], wallMoment: s.EI * cantilever(s, 0)[2], y: tip[0], q: s.q0 + s.q1, total: s.q0 * s.L + (s.q1 * s.L) / 2 };
    }
    const b = beta(s);
    const [y, , y2] = shape(s, s.a);
    return { y, sink: y, beta: b, reach: 1 / b, moment: -s.EI * y2, zero: (3 * Math.PI) / (4 * b), lift: ((s.P * b) / (2 * s.k)) * Math.exp(-Math.PI), roots: b };
  },
  verify(s, c) {
    const far = s.mode === 'beam' ? s.L : 1.5 / beta(s);
    const start = s.mode === 'beam' ? 0 : s.a + s.gap;
    const load = (x) => (s.mode === 'beam' ? s.q0 + (s.q1 * x) / s.L : 0);
    const bed = s.mode === 'beam' ? 0 : s.k;
    const first = shape(s, start);
    const { end } = integrate((x, y) => [y[1], y[2], y[3], (load(x) - bed * y[0]) / s.EI], start, first, start + far, 2000);
    const last = shape(s, start + far);
    const gaps = last.map((v, i) => Math.abs(v - end[i]) / Math.max(...first.map((f, j) => Math.abs(f) * far ** (i ? j - i : j)), 1e-12));
    if (s.mode === 'beam') return Math.max(...gaps.slice(0, 2), Math.abs(end[2]) / Math.abs(first[2]), Math.abs(end[3]) / Math.abs(first[3]), Math.abs(c.tip - end[0]) / c.tip);
    // The ballast must carry the wheels: the area under k y is the total load.
    const reach = 20 / beta(s);
    const carried = [[s.a - reach, s.a], [s.a, s.a + s.gap], [s.a + s.gap, s.a + s.gap + reach]].reduce((sum, [p, q]) => sum + (q > p ? integrate((x) => [s.k * shape(s, x)[0]], p, [0], q, 4000).end[0] : 0), 0);
    return Math.max(...gaps.slice(0, 2), Math.abs(carried / (s.P * (s.gap ? 2 : 1)) - 1));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage } = h;
    const isBeam = s.mode === 'beam';
    const grown = ctx.blind ? 0 : s.grown;
    if (s.run.fresh) {
      const most = isBeam ? c.tip : shape(s, s.a)[0];
      h.scale = { y: most / (isBeam ? 1.7 : 1.5), m: Math.abs(isBeam ? c.wallMoment : c.moment) / 1.1 };
      h.perLoad = 1.5 / (s.q0 + s.q1 || 1);
      h.newton = 1.2 / (s.P || 1);
      h.offered = true;
      s.run.fresh = false;
    }
    const height = (X) => LINE - (grown * shape(s, xOf(s, X))[0]) / h.scale.y;
    const [X0, X1] = isBeam ? [-6, 6] : [-W, W];
    h.curve.line.visible = true;
    // A problem not solved yet shows the rail before it bends.
    h.curve.line.layers.set(0);
    h.curve.draw((i, f) => [X0 + f * (X1 - X0), height(X0 + f * (X1 - X0)), 0]);
    h.moment.draw((i, f) => {
      const X = X0 + f * (X1 - X0);
      const M2 = (isBeam ? 1 : -1) * s.EI * shape(s, xOf(s, X))[2] * grown;
      return [X, MOMENT + M2 / h.scale.m, 0];
    });
    h.wall.visible = isBeam;
    h.wall.position.set(-6.25, LINE, 0);

    h.wheels.forEach((w, i) => {
      const on = !isBeam && (i === 0 || s.gap > 0);
      w.g.visible = on;
      w.grip.visible = on;
      if (!on) return w.load.hide();
      const x = s.a + (i ? s.gap : 0);
      const X = XOf(s, x);
      const y = height(X);
      w.g.position.set(X, y + 0.66, 0.1);
      w.spin.rotation.z = -X / 0.62;
      const L = Math.min(2.2, s.P * h.newton);
      w.load.set(from.set(X, y + 1.35 + L, 0.4), DOWN, L, `${fig(s.P / 1e3)} kN`, side.set(0.75, 0, 0));
    });
    // What the ballast pushes back with, sleeper by sleeper. Where the rail lifts it pulls.
    h.ground.forEach((g, i) => {
      const X = -7.2 + i * 0.6;
      const push = isBeam ? 0 : (s.k * shape(s, xOf(s, X))[0] * grown) / (s.k * h.scale.y);
      const L = Math.abs(push) * 0.75;
      if (isBeam || L < 0.03 || ctx.blind) return g.hide();
      g.arrow.visible = true;
      stage.show(g.label, false);
      g.arrow.position.set(X, height(X) - 0.08 - (push > 0 ? L : 0), 0);
      g.arrow.setDirection(push > 0 ? UP : DOWN);
      g.arrow.setLength(L);
    });
    const q = (x) => (s.q0 + (s.q1 * x) / s.L) * h.perLoad;
    h.loads.forEach((g, i) => {
      g.hide();
      const X = -6 + i;
      const L = isBeam ? q(xOf(s, X)) * (ctx.blind ? 1 : grown) : 0;
      if (L < 0.05) return;
      g.arrow.traverse((o) => o.layers.set(0));
      g.arrow.visible = true;
      g.arrow.position.set(X, height(X) + 0.1 + L, 0);
      g.arrow.setDirection(DOWN);
      g.arrow.setLength(L);
    });
    h.loadGrip.visible = isBeam;
    const tipLoad = isBeam ? q(s.L) : 0;
    h.loadGrip.position.set(6, height(6) + 0.1 + tipLoad, 0);

    const mm = (v) => `${steady(v * 1e3, (h.scale.y * 1e3) / 1.5)} mm`;
    const kNm = (v) => `${steady(v / 1e3, h.scale.m / 1e3 / 2)} kN m`;
    if (isBeam) {
      stage.say(h.deep, `tip ${mm(c.tip * grown)}`);
      h.deep.position.set(5.2, height(5.2) - 0.45, 0);
      stage.say(h.big, kNm(c.wallMoment * grown));
      h.big.position.set(-5, MOMENT + 1.45 * grown, 0);
      stage.say(h.hint, 'Drag the load');
      h.hint.position.set(4.6, height(6) + tipLoad + 0.85, 0);
    } else {
      const X = XOf(s, s.a);
      stage.say(h.deep, `${mm(c.sink)} down`);
      h.deep.position.set(X - 1.4, height(X) - 0.35, 0);
      const first = X < 0 ? 1 : -1;
      const XL = XOf(s, s.a + (first > 0 ? s.gap : 0) + (first * Math.PI) / c.beta);
      stage.say(h.lift, `lifts ${mm(-shape(s, xOf(s, XL))[0])}`);
      h.lift.position.set(XL, height(XL) + 0.45, 0);
      stage.say(h.big, kNm(c.moment));
      h.big.position.set(X, MOMENT + c.moment / h.scale.m + 0.35, 0);
      stage.say(h.hint, 'Drag the wheel');
      h.hint.position.set(X, LINE + 2.6, 0);
    }
    stage.show(h.lift, !isBeam && shape(s, xOf(s, h.lift.position.x))[0] < 0);
    stage.show(h.hint, h.offered && !ctx.blind);
    stage.say(h.curveTag, isBeam ? '' : 'rail');
    const step = isBeam ? niceStep(s.L / 6) : 1;
    h.ticks.forEach((o, i) => {
      const x = isBeam ? i * step : i - 4 + (i >= 4 ? 1 : 0);
      stage.say(o, `${signed(Number(x.toPrecision(3)))} m`);
      o.position.set(XOf(s, isBeam ? x : x * 1.5), -4.25, 0);
      if (!isBeam) stage.say(o, `${signed(x * 1.5)} m`);
      stage.show(o, !isBeam || x <= s.L * 1.001);
    });
    return h.wheels.filter((w) => w.g.visible).map((w) => ({ object: w.g, r: 0.55 }));
  },
  law: (s) => (s.mode === 'beam' ? [String.raw`EI\,y''''=\textcolor{#f0ac5f}{q(x)}`, String.raw`y(0)=y'(0)=0,\quad y''(L)=y'''(L)=0`] : [String.raw`EI\,y''''+\textcolor{#58c4dd}{k y}=0`, String.raw`y=\tfrac{P\beta}{2k}e^{-\beta x}(\cos\beta x+\sin\beta x),\ \beta=\sqrt[4]{k/4EI}`]),
  liveRows: (s, c) => (s.mode === 'beam'
    ? term('at the wall: y, y′', '0, 0') + term('at the tip: y″, y‴', '0, 0') + term('whole load', `${fig(c.total / 1e3)} kN`, CSS.gold) + total('tip moves down', `${fig(c.tip * 1e3)} mm`) + term('moment at the wall', `${fig(c.wallMoment / 1e3)} kN m`, CSS.teal)
    : term('β', `${fig(c.beta)} per m`) + term('reach 1/β', `${fig(c.reach)} m`) + total('rail under the wheel', `${fig(c.sink * 1e3)} mm`) + term('moment there', `${fig(c.moment / 1e3)} kN m`, CSS.teal) + (s.gap ? term('wheels apart', `${fig(s.gap)} m`) : term('rail level again at', `${fig(c.zero)} m`))),
  coach: (s) => (s.mode === 'beam'
    ? { title: 'Two conditions at each end', body: 'The wall fixes the height and the slope. The free tip has no moment and no shear. Four conditions pick one curve from a family with four constants.' }
    : s.gap ? { title: 'Wheels can help each other', body: 'The equation is linear, so the two bends add. Put the second wheel where the first one lifts the rail and the rail sinks less.' } : { title: 'The rail lifts ahead of the wheel', body: 'The four roots are ±β ± iβ. Two of them grow without limit away from the wheel, so they are dropped. What is left dies away in one small wave.' }),
});

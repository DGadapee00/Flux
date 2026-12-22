/**
 * Shows heat as an area. One kilogram of water is heated or cooled at constant pressure, on water's own
 * surface of entropy, temperature and enthalpy. The height starts at absolute zero, so the area under the
 * path on the T–s diagram is the heat. Seen from above, the same heat is the distance the path climbs in h.
 * The average height is the temperature at which the heat was taken in.
 *
 * Every state is IAPWS-IF97. compute() takes q from the enthalpies. verify() adds up T ds along the path.
 */
import { WATER, along } from '@flux/subjects/thermo/fluids.js';
import { fromC, toC } from '@flux/subjects/thermo';
import { createTrace } from '@flux/shells/scene/box.js';
import { clock } from '@flux/shells/scene/clock.js';
import { CSS, M, createStage, fatLine, grip, updateFatLine } from '@flux/shells/scene/stage.js';
import { createCurtain, createEntropy } from '../scene/entropy.js';
import { defineScene, term, total } from '../scene/lab.js';
import { num, pressure } from '../scene/units.js';

const { abs, max, min } = Math;
const mixed = (p, x) => { const T = WATER.tsat(p); const { f, g } = WATER.sat(T); return { T, p, x, h: f.h + x * (g.h - f.h), s: f.s + x * (g.s - f.s) }; };
const scenarios = [
  { id: 'boiler', short: 'Boiler', name: "A power station's boiler", p: 8e6, T1: fromC(45), x1: null, h2: WATER.tp(fromC(500), 8e6).h },
  { id: 'heat', short: 'Superheater', name: 'Steam heated further at 0.5 MPa', p: 5e5, T1: fromC(200), x1: null, h2: WATER.tp(fromC(400), 5e5).h },
  { id: 'condenser', short: 'Condenser', name: "The same station's condenser", p: 1e4, T1: fromC(45), x1: 0.9, h2: mixed(1e4, 0).h },
  { id: 'warm', short: 'Hot-water tank', name: 'Water warmed for a tank', p: 1e5, T1: fromC(20), x1: null, h2: WATER.tp(fromC(80), 1e5).h },
];
const LOW = fromC(5);
const TOP = fromC(590);
const stateAt = (p, h) => { const r = WATER.ph(p, h); return { ...r, p }; };
const startOf = (s) => (s.x1 != null ? mixed(s.p, s.x1) : { ...WATER.tp(s.T1, s.p), T: s.T1, p: s.p });

const kept = { key: '' };
/** The line of constant pressure, which the end can be dragged along. */
function lineOf(p, line) {
  if (kept.key !== p) Object.assign(kept, { key: p, list: line(p, 110) });
  return kept.list;
}
const keep = (s) => { s.h2 = min(WATER.tp(TOP, s.p).h, max(WATER.tp(LOW, s.p).h, s.h2)); };

const WATCH = 7;
const time = clock({ end: () => WATCH, watch: WATCH });
const ease = (f) => f * f * (3 - 2 * f);
const N = 160;

function build(ctx) {
  const stage = createStage(ctx);
  const surface = createEntropy(stage, 'water', { kelvin: true });
  const curtain = createCurtain(stage, N);
  const trace = createTrace(stage, 300);
  const line = (color, width, opacity) => stage.add(fatLine(new Array(12).fill(0), { color, width, opacity }), true);
  const [first, last] = [stage.bead(0.11, M.white, false), stage.bead(0.15)];
  const [mean, climb] = [line(M.teal, 2.4, 0.95), line(M.red, 2.4, 0.9)];
  mean.material.depthTest = false;
  for (const o of [first, last]) { o.renderOrder = 7; Object.assign(o.material, { depthTest: false, transparent: true }); }
  return {
    stage, surface, curtain, trace, first, last, grip: grip(last, 0.6),
    mean, climb,
    tags: {
      one: stage.tag('', { cls: 'part', rank: 8, given: true }),
      two: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }),
      heat: stage.tag('', { cls: 'part', rank: 8, answer: true }),
      mean: stage.tag('', { cls: 'part', color: CSS.teal, rank: 7, answer: true }),
      hint: stage.tag('Drag the end', { cls: 'hint', rank: 8 }),
    },
    offered: true, points: [], i: 0,
  };
}
const perKg = (J) => `${num(abs(J) / 1e3)} kJ/kg`;
const deg = (T) => `${String(Number(toC(T).toFixed(1))).replace('-', '−')} °C`;
const both = (T) => `${num(T)} K, or ${deg(T)}`;
const wet = (r) => r.x > 1e-6 && r.x < 1 - 1e-6;
const words = (r) => (wet(r) ? `${deg(r.T)}, x = ${r.x.toFixed(2)}` : deg(r.T));

export default defineScene({
  id: 'ts', exam: 'u5', title: 'Heat as an area', hint: 'Drag the end of the path.', gapLimit: 1e-3, scenarios,
  scene: {
    views: {
      space: { label: '3D', dir: [0.55, 0.42, 0.85], at: [0, -0.3, 0], w: 6.2, h: 5.3 },
      ts: { label: 'T–s', flat: true, dir: [0, 0, 1], at: [-0.3, -0.15, 0], w: 5.6, h: 3.9 },
      hs: { label: 'h–s', flat: true, dir: [0, 1, 0.001], at: [-0.4, 0, 0.3], w: 5.7, h: 4.1 },
    },
    hand: {
      parts: (h) => [{ grip: h.grip, track: () => ({ points: h.points, i: h.i }) }],
      down(s, h) {
        h.offered = false;
        s.t = WATCH;
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
      },
      move(s, h, i) { s.h2 = lineOf(s.p, h.surface.line)[i].h; keep(s); },
    },
  },
  sliders: [
    ['p', 'Pressure (kPa)', [Number(Math.log10(8e3).toFixed(3)), 7.6, 0.005], '', 1e-3],
    ['h2', 'Heat added (kJ/kg)', (s) => { const h1 = startOf(s).h; const to = (h) => Math.round((h - h1) / 1e3); return [to(WATER.tp(LOW, s.p).h), to(WATER.tp(TOP, s.p).h), 1]; }, CSS.yellow],
    ['T1', 'Temperature at the start (°C)', [10, 500, 1]],
    ['x1', 'Quality at the start', [0, 1, 0.01]],
  ],
  hidden: (s, key) => (key === 'T1' ? s.x1 != null : key === 'x1' ? s.x1 == null : false),
  get: (s, key) => (key === 'p' ? Math.log10(s.p) : key === 'T1' ? Number(toC(s.T1).toFixed(2)) : key === 'x1' ? (s.x1 ?? 0) : Math.round((s.h2 - startOf(s).h) / 1e3)),
  set(s, key, value) {
    s.t = WATCH;
    s.run.playing = false;
    if (key === 'h2') s.h2 = startOf(s).h + value * 1e3;
    else {
      const r = stateAt(s.p, s.h2);
      if (key === 'p') {
        s.p = 10 ** value;
        // The end stays the same kind of state: as wet, or as hot.
        s.h2 = wet(r) || (r.x === 0 && s.p < WATER.pc) ? (s.p < WATER.pc * 0.99 ? mixed(s.p, r.x).h : r.h) : WATER.tp(r.T, s.p).h;
      } else if (key === 'T1') s.T1 = fromC(value);
      else s.x1 = value;
    }
    keep(s);
  },
  note: 'Drag the yellow end along its line. Drag the empty space to turn the view.',
  ...time,
  sweep(s) { const h1 = startOf(s).h; return h1 > 2e6 && s.x1 != null ? { key: 'h2', lo: 2e5, hi: h1 - 5e4 } : { key: 'h2', lo: h1 + 4e4, hi: WATER.tp(fromC(550), s.p).h }; },
  compute(s) {
    const one = startOf(s);
    const two = stateAt(s.p, s.h2);
    const [q, ds] = [two.h - one.h, two.s - one.s];
    return { p: s.p, T1: one.T, T2: two.T, h1: one.h, h2: two.h, s1: one.s, s2: two.s, x1: one.x ?? null, x2: two.x ?? null, q, ds, mean: abs(ds) > 1e-6 ? q / ds : one.T };
  },
  verify(s, c) {
    // Add up T ds over short steps between the two ends, split where boiling starts and stops.
    const cuts = [c.h1, c.h2];
    if (s.p < WATER.pc) { const { f, g } = WATER.sat(WATER.tsat(s.p)); for (const h of [f.h, g.h]) if ((h - c.h1) * (h - c.h2) < 0) cuts.push(h); }
    cuts.sort((a, b) => a - b);
    let sum = 0;
    for (let k = 0; k + 1 < cuts.length; k++) {
      let was = stateAt(s.p, cuts[k]);
      for (let i = 1; i <= 160; i++) { const r = stateAt(s.p, cuts[k] + ((cuts[k + 1] - cuts[k]) * i) / 160); sum += ((was.T + r.T) / 2) * (r.s - was.s); was = r; }
    }
    return abs(abs(c.q) - sum) / max(abs(c.q), 1e4);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, surface, tags } = h;
    const face = surface.face(ctx);
    const list = lineOf(s.p, surface.line);
    if (h.key !== s.p) { h.key = s.p; h.points = list.map((r) => (surface.inside(r) ? surface.at(r) : null)); }
    const one = startOf(s);
    const [i1, i2] = [along(list, 'h', c.h1).i, along(list, 'h', c.h2).i];
    h.i = i2;
    const lerp = (u) => { const a = min(list.length - 2, max(0, Math.floor(u))); const f = u - a; const [A, B] = [list[a], list[a + 1]]; return ['s', 'T', 'h'].map((k) => A[k] + f * (B[k] - A[k])); };
    const place = (u) => { const [S, T, H] = lerp(u); return surface.at({ s: S, T, h: H }); };
    const f = ctx.blind ? 0 : ease(min(1, (s.t ?? WATCH) / WATCH));
    // The path keeps its own corners: the ends, and every point of the line between them.
    const between = [];
    const way = i2 >= i1 ? 1 : -1;
    for (let k = way > 0 ? Math.floor(i1) + 1 : Math.ceil(i1) - 1; way > 0 ? k < i2 : k > i2; k += way) between.push(k);
    const path = [i1, ...between, i2];
    const pts = path.map(place);
    // The clock follows the heat, so that a long stretch of boiling takes its share of the time.
    const goal = c.h1 + f * c.q;
    let u = path.length - 1;
    if (f < 1) { const hs = path.map((k) => lerp(k)[2]); const j = Math.max(1, hs.findIndex((v) => (v - goal) * way >= 0)); u = f === 0 ? 0 : j - 1 + (goal - hs[j - 1]) / (hs[j] - hs[j - 1] || 1); }
    h.trace.draw(pts, u);
    const at = (w) => { const a = min(pts.length - 2, Math.floor(w)); return pts[a].map((v, k) => v + (w - a) * (pts[a + 1][k] - v)); };
    // Even steps in entropy, so that the curtain keeps its shape where the path is flat.
    const [xa, xb] = [pts[0][0], at(u)[0]];
    let seg = 0;
    h.curtain.draw((g) => {
      const x = xa + g * (xb - xa);
      while (seg + 2 < pts.length && (pts[seg + 1][0] - x) * way < 0) seg += 1;
      const [A, B] = [pts[seg], pts[seg + 1]];
      const t = abs(B[0] - A[0]) < 1e-9 ? 0 : min(1, max(0, (x - A[0]) / (B[0] - A[0])));
      return A.map((v, k) => v + t * (B[k] - v));
    });
    const hot = c.q >= 0;
    h.curtain.mesh.material.color.set(hot ? M.red : M.blue);
    h.curtain.mesh.material.opacity = face.front ? 0.42 : 0.28;
    h.curtain.mesh.visible = !face.above && !ctx.blind;
    const done = f > 0.995;
    h.trace.dot.visible = !done && !ctx.blind;
    const [A, B] = [pts[0], pts.at(-1)];
    h.first.position.set(...A);
    h.last.position.set(...B);

    const yM = surface.Y(c.mean);
    updateFatLine(h.mean, [A[0], surface.AT.y[0], A[2], A[0], yM, A[2], B[0], yM, B[2], B[0], surface.AT.y[0], B[2]]);
    h.mean.visible = face.front && done && !ctx.blind;
    updateFatLine(h.climb, [A[0], 2.9, A[2], B[0], 2.9, A[2], B[0], 2.9, B[2], B[0], 2.9, B[2]]);
    h.climb.visible = face.above && done && !ctx.blind;

    stage.say(tags.one, `from ${words(one)}`);
    const up = face.above ? 0 : 0.42;
    const low = c.q >= 0;
    tags.one.position.set(A[0] + (A[0] < -2.5 ? 1 : A[0] > 2 ? -0.4 : 0.3), A[1] + (low && !face.above ? -0.4 : up), A[2] + (face.above ? (low ? 0.42 : -0.42) : 0));
    stage.say(tags.two, `to ${words({ T: c.T2, x: c.x2 ?? undefined })}`);
    tags.two.position.set(B[0] + (B[0] < -2.5 ? 0.95 : 0), B[1] + (low ? up : face.above ? 0 : -0.42), B[2] - (face.above ? 0.45 : 0));
    const mid = (A[0] + B[0]) / 2;
    stage.say(tags.heat, `${low ? 'heat in' : 'heat out'} ${perKg(c.q)}`);
    tags.heat.element.style.color = low ? CSS.red : CSS.blue;
    if (face.above) tags.heat.position.set(B[0] + (B[0] > 1.5 ? -1.15 : 1.15), 2.9, (A[2] + B[2]) / 2);
    else tags.heat.position.set(max(-3, mid), (surface.AT.y[0] + max(yM, -1.6)) / 2, face.front ? 0 : (A[2] + B[2]) / 2);
    stage.show(tags.heat, done && !face.end);
    stage.say(tags.mean, `average ${num(c.mean)} K`);
    tags.mean.position.set(max(-2.6, mid), yM - 0.26, 0);
    stage.show(tags.mean, face.front && done && abs(c.T2 - c.T1) > 8);
    tags.hint.position.set(B[0] + (B[0] > 2 ? -1.6 : 1.5), B[1], B[2]);
    stage.show(tags.hint, h.offered && !ctx.blind && done);
    return [];
  },
  law: () => [String.raw`q=h_2-h_1=\int T\,ds`, String.raw`\bar T=\dfrac{q}{\Delta s}`],
  liveRows: (s, c) => term('pressure P', pressure(c.p)) + term('start', deg(c.T1)) + term('end', words({ T: c.T2, x: c.x2 ?? undefined }), CSS.yellow)
    + term('entropy change Δs', `${num(c.ds / 1e3, 4)} kJ/kg·K`) + term('average temperature', `${num(c.mean)} K`, CSS.teal) + total(c.q >= 0 ? 'heat in' : 'heat out', `${num(abs(c.q) / 1e3, 4)} kJ/kg`),
  coach(s, c) {
    if (c.q < 0) return { title: 'Heat out, entropy out', body: `The path runs to the left. The water gives away ${perKg(c.q)}, and its entropy falls by ${num(-c.ds / 1e3)} kJ/kg·K. Nothing is broken: the river that takes the heat is colder, so it gains more entropy than the water loses.` };
    if (s.p > WATER.pc) return { title: 'Over the top of the dome', body: `Above ${pressure(WATER.pc)} there is no flat part. The heat arrives at ${both(c.mean)} on average. Higher pressure lifts that average, and an engine fed at a higher temperature can turn more of its heat into work.` };
    const { f, g } = WATER.sat(WATER.tsat(s.p));
    if (c.h1 < f.h && c.h2 > g.h) return { title: 'The average is what counts', body: `The steam leaves at ${deg(c.T2)}, but much of its heat went in while it was still cold water. On average the heat arrived at ${both(c.mean)}. An engine's limit uses that average, so stations raise the boiler pressure and warm the water before it goes in.` };
    if (c.h2 <= f.h) return { title: 'A narrow strip', body: `Liquid water gains little entropy, so the strip is narrow and tall. The heat is c ΔT, and the entropy is c ln(T₂/T₁) with kelvin: ${num(c.ds / 1e3)} kJ/kg·K here. An average of ${num(c.mean)} K is close to half way between the ends.` };
    return { title: 'Height is temperature, width is entropy', body: `The strip is ${num(c.ds / 1e3)} kJ/kg·K wide and ${num(c.mean)} K high on average. Multiply them and you have the heat, ${perKg(c.q)}. A table gives the same number as h₂ − h₁.` };
  },
});

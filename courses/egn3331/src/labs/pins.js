/**
 * Shows how a pin carries a pull across a joint, and what gives first. The bar presses on the pin, the pin presses
 * back on the plates that hold it, and it is cut wherever it crosses a gap. One gap carries the whole load. Two
 * gaps carry half each. The shackle is the same joint, with the figures a maker publishes.
 *
 * compute() is load over area for each way it can fail. verify() walks along the pin adding up the pushes, and
 * puts the largest load back on every area.
 */
import { M_PER_IN, N_PER_LBF, PA_PER_PSI } from '@flux/subjects/convert.js';
import { bearing, circleArea, pinSegments, pinShear } from '@flux/subjects/mechanics/materials.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { CSS, M, createStage } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createArea, ladder, take } from '@flux/shells/scene/parts.js';
import { SIZES, shackleLoad } from '../data/shackle.js';
import { DARK, createLoad, createPlate, createStress, rect } from '../scene/solid.js';
import { defineScene, mover, term, total } from '../scene/lab.js';
import { fig } from '../ui/format.js';

const { abs, max, min, round } = Math;
const KSI = 1e3 * PA_PER_PSI;
const HALF = SIZES['1/2'];
const base = { P: 10e3, d: 12e-3, tb: 12e-3, tc: 12e-3, planes: 1, tauAllow: 100e6, bearAllow: 200e6, us: false, jaw: 0, asks: '' };
/** The catalog gives no width for what hangs in the shackle, so the picture shows an eye six tenths of the jaw. */
export const shackleState = (size, frac) => {
  const row = SIZES[size];
  return { us: true, planes: 2, P: shackleLoad(size, frac) * N_PER_LBF, d: row.d * M_PER_IN, jaw: row.jaw * M_PER_IN, tb: 0.6 * row.jaw * M_PER_IN, tc: 0.6 * row.d * M_PER_IN };
};
const scenarios = [
  { id: 'single', short: 'One plate', name: 'The bar laps one plate', ...base },
  { id: 'double', short: 'Two plates', name: 'The bar sits in a clevis', ...base, tc: 8e-3, planes: 2 },
  { id: 'thin', short: 'Thin bar', name: 'A thin bar in the clevis', ...base, tb: 5e-3, tc: 8e-3, planes: 2 },
  { id: 'wll', short: 'Shackle', name: 'A 1/2 in shackle at its working load', ...base, ...shackleState('1/2', 1) },
  { id: 'proof', name: 'The shackle at its proof load', ...base, ...shackleState('1/2', 2) },
];

/** The three ways the joint can fail, each as stress and stress over its allowable. `tb` is the bar's thickness: `t` is the clock. */
export function modes(state) {
  const { P, d, tb, tc, planes, tauAllow, bearAllow } = state;
  return [
    { id: 'shear', name: 'pin in shear', stress: pinShear(P, d, planes), allow: tauAllow },
    { id: 'bar', name: 'bar in bearing', stress: bearing(P, d, tb), allow: bearAllow },
    // Each leg of a clevis carries P/2. The single plate carries all of P.
    { id: 'leg', name: planes === 2 ? 'legs in bearing' : 'plate in bearing', stress: bearing(P / planes, d, tc), allow: bearAllow },
  ].map((m) => ({ ...m, use: m.stress / m.allow }));
}
/** The load at which the first of them reaches its allowable. A shackle's table gives a load, not an allowable stress. */
const limitOf = (s) => (s.us ? 2 * shackleLoad('1/2', 1) * N_PER_LBF : 1 / max(...modes({ ...s, P: 1 }).map((m) => m.use)));

const Y0 = 0.95; // the pin's middle
const CLEAR = 0.26; // a gap between plates, drawn wide so that the cut in it shows
const FAR = 30;
const stress = (s, x) => (s.us ? `${fig(x / KSI)} ksi` : `${fig(x / 1e6)} MPa`);
const load = (s, x) => (s.us ? `${fig(x / N_PER_LBF)} lbf` : `${fig(x / 1e3)} kN`);

function build(ctx) {
  const stage = createStage(ctx);
  const map = createWindow(stage, { x: { name: 'along the pin', bare: true, at: [-2.6, 2.6] }, y: { name: 'shear force', unit: 'kN', at: [-3.15, -1.45], n: 4 } });
  const line = (color, width, opacity, answer = true) => createLines(stage, { color, width, opacity, answer });
  const tag = (rank, more = {}) => stage.tag('', { cls: 'part', rank, ...more });
  const plates = [0, 1, 2].map((i) => createPlate(stage, i === 1 ? {} : { color: DARK }));
  const parts = {
    stage, map, plates, web: createPlate(stage, { color: DARK }), pin: createArea(stage, { n: 160, color: 0x8b9099, opacity: 1, answer: false }), edge: line(M.white, 1.8, 0.8, false), pull: createLoad(stage, { hold: true }), ground: line(M.white, 2, 0.7, false),
    bear: [0, 1, 2].map(() => createStress(stage, { color: M.blue })), slide: [0, 1].map(() => line(M.green, 3, 0.95)), planes: line(M.green, 1.4, 0.4), zero: line(M.white, 1.4, 0.5, false), area: createArea(stage, { n: 240, color: M.green, opacity: 0.3 }), curve: line(M.green, 3, 0.95),
    gauges: [0, 1, 2].map((i) => ({ track: createPlate(stage, { color: 0x15181d, edge: 0.35 }), fill: createPlate(stage, { color: i ? M.blue : M.green, edge: 0, z: 0.05, answer: true }), name: tag(8, { given: true, color: i ? CSS.blue : CSS.green }) })),
    limit: line(M.white, 2.4, 0.9, false), limitTag: tag(7, { given: true }),
    tags: {
      tau: tag(9, { cls: 'live', answer: true, color: CSS.green }), bar: tag(7, { cls: 'live', answer: true, color: CSS.blue }), leg: tag(6, { cls: 'live', answer: true, color: CSS.blue }), size: tag(5, { given: true }), jaw: tag(5, { given: true }),
      V: [0, 1].map(() => tag(8, { answer: true, color: CSS.green })), verdict: stage.tag('', { cls: 'live', rank: 10, answer: true }), hint: stage.tag('', { cls: 'hint', rank: 3 }),
    },
    offered: true,
  };
  Object.assign(parts.pin.mesh.material, { transparent: false, depthWrite: true });
  return parts;
}
const FLAT = { flat: true, dir: [0, 0, 1] };
const VIEWS = {
  joint: { label: 'The joint', ...FLAT, at: [0, -0.12, 0], w: 4, h: 3.85 },
  gauges: { label: 'What gives first', ...FLAT, at: [FAR, 0, 0], w: 3.9, h: 2.5 },
};
const ALONE = { joint: VIEWS.joint };

export default defineScene({
  id: 'pins', exam: 'u1', title: 'Pins', hint: 'Pull the yellow dot up to load the joint.', gapLimit: 1e-9, scenarios,
  scene: {
    views: (s) => (s.us ? ALONE : VIEWS),
    hand: {
      parts: (h) => [{ grip: h.pull.grip, axis: 'y' }],
      down(s, h) { take(s, h); },
      move(s, h, y) {
        const step = s.us ? 50 * N_PER_LBF : 100;
        s.P = min(1.25 * limitOf(s), max(step, round((y - h.top - 0.2) / h.F / step) * step));
      },
      up(s, h) { h.held = false; },
    },
  },
  sliders: [
    ['P', 'Load (kN)', [0.5, 60, 0.1], CSS.yellow], ['lbf', 'Load (lbf)', [100, 10000, 50], CSS.yellow],
    ['d', 'Pin diameter (mm)', [4, 30, 0.5]], ['din', 'Pin diameter (in)', [0.25, 1.5, 0.01]],
    ['tb', 'Bar thickness (mm)', [3, 30, 0.5]], ['tc', 'Plate thickness (mm)', [3, 30, 0.5]],
  ],
  get: (s, key) => ({ P: +(s.P / 1e3).toFixed(2), lbf: round(s.P / N_PER_LBF), d: s.d * 1e3, din: s.d / M_PER_IN, tb: s.tb * 1e3, tc: s.tc * 1e3 })[key],
  set(s, key, v) {
    const [name, si] = { P: ['P', 1e3], lbf: ['P', N_PER_LBF], d: ['d', 1e-3], din: ['d', M_PER_IN], tb: ['tb', 1e-3], tc: ['tc', 1e-3] }[key];
    s[name] = v * si;
  },
  hidden: (s, key) => (key === 'lbf' || key === 'din') !== s.us,
  note: 'The view cuts the joint down the middle of the pin. The gaps between the plates are drawn wide, and the slip is much enlarged.',
  ...mover('P', { to: limitOf, watch: 7 }),
  sweep: () => ({ key: 'tb', lo: 3e-3, hi: 30e-3 }),
  compute(s) {
    const list = modes(s);
    const governs = list.reduce((a, m) => (m.use > a.use ? m : a));
    const c = { planes: s.planes, area: circleArea(s.d), V: s.P / s.planes, tau: list[0].stress, tauKsi: list[0].stress / KSI };
    if (s.us) return c;
    return { ...c, bearBar: list[1].stress, bearLeg: list[2].stress, modes: list, governs: governs.id, bearingGoverns: governs.id !== 'shear', FS: 1 / governs.use, Pallow: s.P / governs.use, reached: governs.use >= 1 - 1e-6 };
  },
  verify(s, c) {
    // Walk along the pin and add up what presses on it. What has built up at a gap is the shear there.
    const seg = pinSegments(s.P, s.planes);
    const slice = (s.d * s.d) / 4 * 2; // the round section again, as strips of width 2√(r² − y²)
    let round2 = 0;
    for (let i = 0; i < 4000; i++) { const u = -1 + (i + 0.5) / 2000; round2 += Math.sqrt(1 - u * u) / 2000; }
    let gap = max(abs(max(...seg.shears) / c.area - c.tau) / c.tau, seg.residual / s.P, abs((round2 * slice) / c.area - 1) > 1e-4 ? 1 : 0);
    if (!s.us) {
      const back = { shear: (c.Pallow / s.planes) / (c.area * s.tauAllow), bar: c.Pallow / (s.d * s.tb * s.bearAllow), leg: c.Pallow / s.planes / (s.d * s.tc * s.bearAllow) };
      gap = max(gap, abs(back[c.governs] - 1), max(...Object.values(back)) - 1);
    }
    return gap;
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, map } = h;
    const two = s.planes === 2;
    const parts = two ? [['leg', s.tc], ['bar', s.tb], ['leg', s.tc]] : [['bar', s.tb], ['leg', s.tc]];
    // In the shackle the gap is real: half of what the jaw leaves beside the eye.
    const gaps = parts.length - 1;
    const metal = parts.reduce((sum, [, w]) => sum + w, 0);
    const K = min((3.7 - gaps * CLEAR) / metal, 1.15 / s.d);
    const total2 = metal * K + gaps * CLEAR;
    const r = (s.d * K) / 2;
    const use = min(1.25, s.P / limitOf(s));
    // How far the bar has pulled ahead, enlarged so that the pin's cut can be seen.
    const slip = ctx.blind ? 0 : 0.17 * use;

    const spans = [];
    let x = -total2 / 2;
    for (const [kind, w] of parts) { spans.push({ kind, x0: x, x1: x + w * K, up: kind === 'bar' ? slip : 0 }); x += w * K + CLEAR; }
    const bar = spans.find((q) => q.kind === 'bar');
    const legs = spans.filter((q) => q.kind === 'leg');
    h.top = Y0 + 1.42 + slip;
    const foot = Y0 - 1.72;
    h.plates[1].draw(rect(bar.x0, Y0 - r - 0.62 + slip, bar.x1, h.top));
    [0, 2].forEach((k, i) => { const q = legs[i]; if (q) h.plates[k].draw(rect(q.x0, foot, q.x1, Y0 + r + 0.62)); else h.plates[k].show(false); });
    // The two legs of a clevis are one piece, joined below the bar.
    if (two) h.web.draw(rect(legs[0].x0, foot - 0.02, legs[1].x1, foot + 0.24)); else h.web.show(false);
    const [g0, g1] = [legs[0].x0 - 0.2, legs.at(-1).x1 + 0.2];
    const floor = foot - 0.02;
    h.ground.draw([[g0, floor], [g1, floor]], ...Array.from({ length: Math.floor((g1 - g0) / 0.16) }, (_, i) => [[g0 + 0.1 + i * 0.16, floor], [g0 + i * 0.16, floor - 0.12]]));

    // The pin follows the plates it passes through, and leans across each gap.
    const ridge = [[spans[0].x0 - 0.22, spans[0].up], ...spans.flatMap((q) => [[q.x0, q.up], [q.x1, q.up]]), [spans.at(-1).x1 + 0.22, spans.at(-1).up]];
    const [left, right] = [ridge[0][0], ridge.at(-1)[0]];
    const rise = (u) => { let i = 1; while (i < ridge.length - 1 && ridge[i][0] < u) i++; const [a, b] = [ridge[i - 1], ridge[i]]; return a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]); };
    h.pin.draw((f) => { const u = left + f * (right - left); return [u, Y0 - r + rise(u), Y0 + r + rise(u), 0.1]; });
    h.edge.draw([...ridge.map(([a, u]) => [a, Y0 - r + u, 0.12]), ...ridge.toReversed().map(([a, u]) => [a, Y0 + r + u, 0.12]), [left, Y0 - r + ridge[0][1], 0.12]]);

    // Bearing: the bar presses up on the pin, the plates that hold it press down.
    const ref = s.us ? 0 : max(c.bearBar, c.bearLeg, s.bearAllow);
    const tall = (v) => (0.55 * v) / ref;
    if (s.us) for (const b of h.bear) b.hide();
    else {
      h.bear[0].normal([bar.x0, Y0 - r + slip], [bar.x1, Y0 - r + slip], [0, -1], tall(c.bearBar), { press: true, gap: 0.24 });
      [0, 1].forEach((i) => { const q = legs[i]; if (q) h.bear[i + 1].normal([q.x0, Y0 + r], [q.x1, Y0 + r], [0, 1], tall(c.bearLeg), { press: true, gap: 0.24 }); else h.bear[i + 1].hide(); });
    }

    // The cuts: on each gap one half of the pin slides past the other.
    const cuts = spans.slice(1).map((q, i) => ({ x: (spans[i].x1 + q.x0) / 2, up: q.up > spans[i].up || (!slip && q.kind === 'bar') ? 1 : -1, y: Y0 + slip / 2 }));
    const long = 0.12 + min(0.8, 1.35 * r) * min(1, s.us ? s.P / limitOf(s) : c.tau / max(s.tauAllow, c.tau));
    h.slide.forEach((o, i) => {
      const q = cuts[i];
      if (!q) { o.draw(); return; }
      const arrow = (dx, way) => { const [a, b] = [q.y - (way * long) / 2, q.y + (way * long) / 2]; const X = q.x + dx; return [[[X, a, 0.4], [X, b, 0.4]], [[X - 0.06, b - way * 0.12, 0.4], [X, b, 0.4], [X + 0.06, b - way * 0.12, 0.4]]]; };
      o.draw(...arrow(-0.1, -q.up), ...arrow(0.1, q.up));
    });

    h.F = 0.7 / limitOf(s);
    h.pull.set([(bar.x0 + bar.x1) / 2, h.top + 0.04], [0, 1], 0.16 + s.P * h.F, s.asks === 'P' ? 'P' : load(s, s.P), [0.78, 0]);
    h.pull.grip.visible = h.pull.knob.visible = !ctx.blind;

    stage.say(tags.tau, stress(s, c.tau));
    tags.tau.position.set(spans.at(-1).x1 + 1.08, Y0, 0.5);
    stage.show(tags.bar, !s.us);
    stage.show(tags.leg, !s.us);
    if (!s.us) {
      stage.say(tags.bar, stress(s, c.bearBar));
      tags.bar.position.set(spans[0].x0 - 0.94, Y0 - r - 0.3, 0.5);
      stage.say(tags.leg, stress(s, c.bearLeg));
      tags.leg.position.set(spans.at(-1).x1 + 0.94, Y0 + r + 0.35, 0.5);
    }
    stage.say(tags.size, s.us ? `pin ${fig(s.d / M_PER_IN)} in` : `pin ${fig(s.d * 1e3)} mm`);
    tags.size.position.set(spans[0].x0 - 1.06, Y0 + 0.05, 0.5);
    stage.show(tags.size, s.asks !== 'd');
    stage.say(tags.jaw, `jaw ${fig(s.jaw / M_PER_IN)} in`);
    tags.jaw.position.set(spans.at(-1).x1 + 0.85, Y0 - 0.95, 0.5);
    stage.show(tags.jaw, s.us);
    const gone = c.reached ? c.modes.find((m) => m.id === c.governs) : null;
    stage.say(tags.verdict, gone ? `the ${gone.name} is at its limit` : '');
    tags.verdict.position.set(0, h.top + 1.22, 0.5);
    stage.show(tags.verdict, !!gone);
    stage.say(tags.hint, 'Pull the dot up');
    tags.hint.position.set(-1.7, h.top + 0.3, 0.5);
    stage.show(tags.hint, h.offered && !ctx.blind);

    // What each stretch of the pin carries, straight below it.
    const unit = s.us ? { unit: 'lbf', times: 1 / N_PER_LBF } : { unit: 'kN', times: 1e-3 };
    const kind = `${s.us},${ctx.blind}`;
    if (kind !== h.kind) map.label({ y: { ...unit, bare: ctx.blind } });
    h.kind = kind;
    const want = 1.15 * ladder(max(s.P, 0.3 * limitOf(s)));
    if (!h.held) map.fit({ x: [-2.6, 2.6], y: two ? [-0.6 * want, 0.6 * want] : [0, want] }, h.was !== s.scenarioId);
    map.face(ctx);
    const push = { leg: (two ? -1 : 0) * c.V, bar: s.P };
    const V = (u) => {
      let sum = 0;
      for (const q of spans) sum += push[q.kind] * min(1, max(0, (u - q.x0) / (q.x1 - q.x0)));
      if (!two) sum -= s.P * min(1, max(0, (u - spans[1].x0) / (spans[1].x1 - spans[1].x0)));
      return sum;
    };
    const [p0, p1] = [spans[0].x0, spans.at(-1).x1];
    h.zero.draw([[-2.6, map.Y(0), 0.05], [2.6, map.Y(0), 0.05]]);
    h.area.draw((f) => { const u = p0 + f * (p1 - p0); return [u, map.Y(0), map.Y(V(u)), 0.03]; });
    h.curve.draw(Array.from({ length: 121 }, (_, i) => { const u = p0 + (i / 120) * (p1 - p0); return [u, map.Y(V(u)), 0.06]; }));
    h.planes.draw(...cuts.map((q) => [[q.x, Y0 - r, -0.05], [q.x, map.Y(V(q.x)), -0.05]]));
    tags.V.forEach((o, i) => {
      const q = cuts[i];
      stage.show(o, !!q);
      if (!q) return;
      const v = V(q.x);
      stage.say(o, load(s, abs(v)));
      o.position.set(q.x + (two ? (i ? 0.85 : -0.85) : 0.9), map.Y(v), 0.2);
    });

    // How much of each allowable is used. The first to reach the line sets the load.
    const wide = 5.2;
    const L = FAR - 3;
    const most = s.us ? 1.3 : max(1.3, 1.05 * max(...c.modes.map((m) => m.use)));
    h.gauges.forEach((q, i) => {
      const m = c.modes?.[i];
      const y = 1.05 - i * 1.25;
      q.track.show(!!m);
      q.fill.show(!!m);
      stage.show(q.name, !!m);
      if (!m) return;
      q.track.draw(rect(L, y - 0.2, L + wide * 1.12, y + 0.2));
      q.fill.draw(rect(L, y - 0.2, L + max(0.01, (wide * 1.12 * m.use) / most), y + 0.2));
      stage.say(q.name, ctx.blind ? `${m.name}, limit ${stress(s, m.allow)}` : `${m.name}: ${stress(s, m.stress)} of ${stress(s, m.allow)}`);
      q.name.position.set(L + 1.9, y + 0.44, 0.1);
    });
    const one = L + (wide * 1.12) / most;
    h.limit.draw(...(s.us ? [] : [[[one, 1.4, 0.2], [one, -1.8, 0.2]]]));
    stage.say(h.limitTag, 'the limit');
    h.limitTag.position.set(one, -2.02, 0.2);
    stage.show(h.limitTag, !s.us);
    h.was = s.scenarioId;
    return [];
  },
  law: (s) => [s.planes === 2 ? String.raw`\textcolor{#83c167}{\tau}=\frac{P/2}{\pi d^2/4}` : String.raw`\textcolor{#83c167}{\tau}=\frac{P}{\pi d^2/4}`, ...(s.us ? [] : [String.raw`\textcolor{#58c4dd}{\sigma_b}=\frac{P}{d\,t}`])],
  liveRows: (s, c) => term('each cut carries', load(s, c.V), CSS.green) + term('area of the pin', s.us ? `${fig(c.area / M_PER_IN ** 2)} in²` : `${fig(c.area * 1e6)} mm²`)
    + (s.us ? total('shear stress', stress(s, c.tau)) : term('shear in the pin', stress(s, c.tau), CSS.green) + term('bar on the pin', stress(s, c.bearBar), CSS.blue) + term(s.planes === 2 ? 'each leg on the pin' : 'plate on the pin', stress(s, c.bearLeg), CSS.blue) + total('most it may carry', load(s, c.Pallow))),
  coach(s, c) {
    if (s.us) return { title: 'The jaw is not in the sum', body: `The pin crosses two gaps, so each cut carries half the load over a ${fig(s.d / M_PER_IN)} in pin: ${fig(c.tauKsi)} ksi. The ${fig(s.jaw / M_PER_IN)} in jaw is the space for the load, not a size of the pin. The table is Crosby's G-209, stock ${HALF.stock} for the 1/2 in size. It gives no width for the bearing, so none is shown.` };
    const m = c.modes.find((q) => q.id === c.governs);
    if (c.governs === 'shear') return s.planes === 2
      ? { title: 'Two cuts share the load', body: `Each gap carries P/2, so the pin is at ${stress(s, c.tau)}, half of what one gap would give. It still reaches its limit first, at ${load(s, c.Pallow)}.` }
      : { title: 'One cut carries it all', body: `The pin crosses one gap, so all of P is cut there: ${stress(s, c.tau)}. The joint may carry ${load(s, c.Pallow)}. Hold the bar between two plates and that doubles, until something else gives first.` };
    return { title: `The ${m.name} gives first`, body: `The pin could take more, but the ${c.governs === 'bar' ? 'bar' : 'plate'} presses on it over a small face, d by ${c.governs === 'bar' ? 't' : 'the plate thickness'}. That reaches ${stress(s, m.allow)} at ${load(s, c.Pallow)}. Make ${c.governs === 'bar' ? 'the bar' : 'the plate'} thicker, not the pin stronger.` };
  },
});

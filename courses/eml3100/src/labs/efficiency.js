/**
 * Shows what an isentropic efficiency means. A turbine, a compressor or a nozzle is a path across the
 * fluid's own surface of entropy, temperature and enthalpy. The ideal machine goes straight: its entropy
 * does not change. The real one ends on the same line of constant pressure, further along it, so it makes
 * entropy. Drag the exit along that line and the efficiency follows. On the h–s diagram the two machines
 * are two drops, side by side. In the first view the machine itself stands over its T–s chart, cut open.
 *
 * Steam is IAPWS-IF97 and air is an ideal gas with varying c_p. compute() goes through the enthalpies.
 * verify() adds up v dp along the ideal path and T ds along the exit line, and uses no efficiency.
 */
import { WATER } from '@flux/subjects/thermo/fluids.js';
import { AIR_FLOW, devicePath } from '@flux/subjects/thermo/open.js';
import { compressionExit, expansionExit, fromC, gas, isentropicT, toC, waterP } from '@flux/subjects/thermo';
import { createTrace } from '@flux/shells/scene/box.js';
import { clock } from '@flux/shells/scene/clock.js';
import { CSS, M, THREE, createStage, fatLine, grip, updateFatLine } from '@flux/shells/scene/stage.js';
import { createEntropy } from '../scene/entropy.js';
import { defineScene, term, total } from '../scene/lab.js';
import { createMachines } from '../scene/machines.js';
import { createPassage } from '../scene/passage.js';
import { waterColour } from '../scene/solids.js';
import { num, pressure } from '../scene/units.js';

const { abs, exp, log, max, min, sqrt } = Math;
const AIR = gas('air');
const LEAST = 0.5;
const spot = new THREE.Vector3();
const scenarios = [
  { id: 'station', short: 'Power station', name: 'A steam turbine down to a condenser', kind: 'turbine', T1: fromC(500), p1: 8e6, p2: 1e4, eta: 0.85, V1: 0 },
  { id: 'turbine', short: 'Process steam', name: 'A turbine that sends its steam to a factory', kind: 'turbine', T1: fromC(400), p1: 3e6, p2: 5e5, eta: 0.85, V1: 0 },
  { id: 'compressor', short: 'Shop compressor', name: 'An air compressor in a workshop', kind: 'compressor', T1: fromC(20), p1: 1e5, p2: 8e5, eta: 0.7, V1: 0 },
  { id: 'nozzle', short: 'Air nozzle', name: 'A nozzle fed with warm air', kind: 'nozzle', T1: 400, p1: 5e5, p2: 1e5, eta: 0.92, V1: 0 },
];
const steam = (s) => s.kind === 'turbine';
const up = (s) => s.kind === 'compressor';
const fluid = (s) => (steam(s) ? WATER : AIR_FLOW);

/** The two ends and the ideal exit, each with its T, p, h, s and v. */
function ends(s) {
  const fl = fluid(s);
  const one = { ...fl.tp(s.T1, s.p1), T: s.T1, p: s.p1 };
  const ideal = { ...(steam(s) ? waterP(s.p2, 's', one.s) : AIR_FLOW.tp(isentropicT(AIR, s.T1, s.p1, s.p2), s.p2)), p: s.p2 };
  const exit = (eta) => (up(s) ? compressionExit : expansionExit)(one.h, ideal.h, eta);
  const at = (eta) => ({ ...fl.ph(s.p2, exit(eta)), p: s.p2 });
  return { fl, one, ideal, two: at(min(1, s.eta)), at };
}
const kept = { key: '' };
/** The lines that only the setup fixes: the ideal path, the exit's line, and the part of it that can be dragged along. */
function fixed(s, line) {
  const key = [s.kind, s.T1, s.p1, s.p2].join();
  if (kept.key !== key) {
    const { fl, one, ideal, at } = ends(s);
    Object.assign(kept, { key, ideal: devicePath(fl, one, ideal), line: line(s.p2), reach: Array.from({ length: 101 }, (_, i) => at(1 - ((1 - LEAST) * i) / 100)) });
  }
  return kept;
}
function keep(s) {
  s.eta = min(1, max(LEAST, s.eta));
  if (steam(s)) {
    s.p1 = min(2e7, max(5e4, s.p1));
    s.p2 = max(7e3, min(s.p2, 0.9 * s.p1));
    s.T1 = min(fromC(590), max(WATER.tsat(s.p1) + 3, s.T1));
  } else if (up(s)) s.p2 = min(1.2e6, max(s.p2, 1.1 * s.p1));
  else s.p2 = max(3e4, min(s.p2, 0.95 * s.p1));
}
const WATCH = 6;
const HIGH = 5.35; // the middle of the machine, over the chart
const time = clock({ end: () => WATCH, watch: WATCH });

function build(ctx) {
  const stage = createStage(ctx);
  const surfaces = { water: createEntropy(stage, 'water'), air: createEntropy(stage, 'air') };
  const line = (n, color, width, opacity, answer = true) => { const o = stage.add(fatLine(new Array(n * 3).fill(0), { color, width, opacity }), answer); Object.assign(o, { renderOrder: 5 }).material.depthTest = false; return o; };
  const trace = createTrace(stage, 200);
  const [first, last, best] = [stage.bead(0.11, M.white, false), stage.bead(0.15), stage.bead(0.1, M.teal)];
  for (const o of [first, last, best]) { o.renderOrder = 7; Object.assign(o.material, { depthTest: false, transparent: true }); }
  const passage = createPassage(stage);
  for (const o of passage.parts) o.position.y = HIGH;
  // The air lies close behind the cut wall. Drawn this small, the two would fight for the same depth.
  Object.assign(passage.gas.material, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  return {
    machines: createMachines(stage, [0, HIGH]), passage, stage, surfaces, trace, first, last, best, grip: grip(last, 0.6),
    ideal: line(49, M.teal, 3, 0.95), out: line(120, M.white, 1.8, 0.6, false), slip: line(40, M.red, 5, 0.95),
    drops: [line(4, M.teal, 2.4, 0.95), line(4, M.yellow, 2.4, 0.95)], made: line(4, M.red, 2.2, 0.9),
    tags: {
      one: stage.tag('', { cls: 'part', rank: 8, given: true }),
      out: stage.tag('', { cls: 'part', rank: 7, given: true }),
      two: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }),
      best: stage.tag('', { cls: 'part', color: CSS.teal, rank: 7, answer: true }),
      made: stage.tag('', { cls: 'part', color: CSS.red, rank: 7, answer: true }),
      drop: stage.tag('', { cls: 'part', color: CSS.teal, rank: 6, answer: true }),
      real: stage.tag('', { cls: 'part', color: CSS.yellow, rank: 6, answer: true }),
      shaft: stage.tag('', { cls: 'part', color: CSS.yellow, rank: 8, answer: true }),
      could: stage.tag('', { cls: 'part', color: CSS.teal, rank: 7, answer: true }),
      hint: stage.tag('Drag the exit', { cls: 'hint', rank: 8 }),
    },
    offered: true, reach: [], shown: '',
  };
}
const deg = (T) => `${String(Number(toC(T).toFixed(1))).replace('-', '−')} °C`;
const wet = (r) => r.x !== undefined && r.x !== null && r.x > 1e-6 && r.x < 1 - 1e-6;
const words = (r) => (wet(r) ? `${deg(r.T)}, x = ${r.x.toFixed(2)}` : deg(r.T));
const perKg = (J) => `${num(abs(J) / 1e3)} kJ/kg`;
const perK = (J) => `${num(J / 1e3)} kJ/kg·K`;

export default defineScene({
  id: 'efficiency', exam: 'u5', title: 'Real machines', hint: 'Drag the exit along its line.', gapLimit: 1e-3, scenarios,
  scene: {
    views: {
      machine: { label: 'Machine', flat: true, dir: [0, 0, 1], at: [-0.35, 1.9, 0], w: 5.6, h: 6 },
      space: { label: '3D', dir: [0.55, 0.42, 0.85], at: [0, -0.3, 0], w: 6.2, h: 5.3 },
      ts: { label: 'T–s', flat: true, dir: [0, 0, 1], at: [-0.3, -0.15, 0], w: 5.6, h: 3.9 },
      hs: { label: 'h–s', flat: true, dir: [0, 1, 0.001], at: [-0.4, 0, 0.3], w: 5.7, h: 4.1 },
    },
    hand: {
      parts: (h) => [{ grip: h.grip, track: () => ({ points: h.reach, i: h.i }) }],
      down(s, h) {
        h.offered = false;
        s.t = WATCH;
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
      },
      move(s, _h, i) { s.eta = Math.round((1 - ((1 - LEAST) * i) / 100) * 200) / 200; },
    },
  },
  sliders: [
    ['eta', 'Isentropic efficiency', [LEAST, 1, 0.005], CSS.yellow],
    ['T1', 'Inlet temperature (°C)', (s) => (steam(s) ? [Math.ceil(toC(WATER.tsat(s.p1))) + 5, 590, 1] : up(s) ? [-20, 60, 1] : [0, 300, 1])],
    ['p1', 'Inlet pressure (kPa)', (s) => (steam(s) ? [1.7, 4.3, 0.005] : [2, 3, 0.005]), '', 1],
    ['p2', 'Exit pressure (kPa)', (s) => (steam(s) ? [0.85, 4.2, 0.005] : [1.5, 3.079, 0.005]), '', 1],
  ],
  hidden: (s, key) => key === 'p1' && up(s),
  get: (s, key) => (key === 'T1' ? Number(toC(s.T1).toFixed(2)) : key === 'eta' ? Number(s.eta.toFixed(4)) : Math.log10(s[key] / 1e3)),
  set(s, key, value) {
    s.t = WATCH;
    s.run.playing = false;
    s[key] = key === 'T1' ? fromC(value) : key === 'eta' ? value : 1e3 * 10 ** value;
    keep(s);
  },
  note: 'Drag the yellow exit along its line of pressure. Drag the empty space to turn the view.',
  ...time,
  sweep: () => ({ key: 'eta', lo: 0.6, hi: 1 }),
  compute(s) {
    const { one, ideal, two } = ends(s);
    const w = abs(two.h - one.h);
    return { kind: s.kind, eta: min(1, s.eta), T1: s.T1, T2: two.T, T2s: ideal.T, h1: one.h, h2: two.h, h2s: ideal.h, s1: one.s, s2: two.s, w, ws: abs(ideal.h - one.h), sgen: two.s - one.s, x2: two.x ?? null, x2s: ideal.x ?? null, V2: s.kind === 'nozzle' ? sqrt(s.V1 ** 2 + 2 * w) : 0 };
  },
  verify(s, c) {
    // The ideal work is v dp added up at one entropy. What the real machine misses is T ds along the exit's line.
    const n = 240;
    const u = log(s.p2 / s.p1) / n;
    const vp = (i) => { const p = s.p1 * exp(i * u); return p * (steam(s) ? waterP(p, 's', c.s1).v : (AIR.R * isentropicT(AIR, s.T1, s.p1, p)) / p); };
    let ws = 0;
    for (let i = 0, a = vp(0); i < n; i++) { const b = vp(i + 1); ws += (abs(u) * (a + b)) / 2; a = b; }
    let lost = 0;
    let was = { T: c.T2s, s: c.s1 };
    for (let i = 1; i <= 160; i++) { const r = fluid(s).ph(s.p2, c.h2s + ((c.h2 - c.h2s) * i) / 160); lost += ((was.T + r.T) / 2) * (r.s - was.s); was = r; }
    const w = up(s) ? ws + lost : ws - lost;
    return abs(w - c.w) / c.ws + (s.kind === 'nozzle' ? abs(c.V2 ** 2 - s.V1 ** 2 - 2 * w) / (2 * c.ws) : 0);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags } = h;
    const id = steam(s) ? 'water' : 'air';
    const surface = h.surfaces[id];
    if (h.shown !== id) { h.shown = id; for (const [k, o] of Object.entries(h.surfaces)) o.show(k === id); }
    const face = surface.face(ctx);
    const F = fixed(s, surface.line);
    if (h.key !== F.key) {
      h.key = F.key;
      updateFatLine(h.ideal, F.ideal.flatMap(surface.at));
      const seen = F.line.filter(surface.inside);
      updateFatLine(h.out, Array.from({ length: 120 }, (_, i) => surface.at(seen[Math.round((i / 119) * (seen.length - 1))])).flat());
      h.reach = F.reach.map((r) => (surface.inside(r) ? surface.at(r) : null));
    }
    h.i = ((1 - c.eta) / (1 - LEAST)) * 100;
    const { fl, one, ideal, two } = ends(s);
    const states = devicePath(fl, one, two);
    const path = states.map(surface.at);
    const f = ctx.blind ? 0 : min(1, (s.t ?? WATCH) / WATCH);
    h.trace.draw(path, f * (path.length - 1));
    const done = f > 0.995;
    h.trace.dot.visible = !done && !ctx.blind;
    const [A, B, I] = [surface.at(one), surface.at(two), surface.at(ideal)];
    h.first.position.set(...A);
    h.last.position.set(...B);
    h.best.position.set(...I);
    updateFatLine(h.slip, Array.from({ length: 40 }, (_, i) => surface.at(fl.ph(s.p2, c.h2s + ((c.h2 - c.h2s) * i) / 39))).flat());
    const loss = c.sgen > 0.5;
    h.slip.visible = loss && !ctx.blind;

    // From the front, the entropy made is a width on the axis.
    const floor = surface.AT.y[0];
    updateFatLine(h.made, [...I, I[0], floor + 0.12, I[2], B[0], floor + 0.12, B[2], ...B]);
    h.made.visible = face.front && loss && done && !ctx.blind;
    // From above, the two machines are two drops in h.
    const side = A[0] > -0.5 ? -1 : 1;
    [[ideal, 1.15], [two, 0.6]].forEach(([r, d], k) => {
      const [x, z] = [A[0] + side * d, surface.at(r)[2]];
      updateFatLine(h.drops[k], [A[0], 2.95, A[2], x, 2.95, A[2], x, 2.95, z, k ? B[0] : I[0], 2.95, z]);
      h.drops[k].visible = face.above && done && !ctx.blind;
    });

    // The machine stands over the chart in its own view, and is out of the way in the others.
    const near = face.front && ctx.controls.target.y > 1;
    const small = innerWidth <= 720;
    const jet = s.kind === 'nozzle';
    h.machines.show(near && !jet);
    for (const o of h.passage.parts) o.visible = near && jet;
    stage.show(tags.shaft, near);
    stage.show(tags.could, near && c.sgen > 0.5);
    if (near) {
      const [cool, hot] = steam(s) ? [290, 870] : [240, 680];
      const shade = (T) => (T - cool) / (hot - cool);
      const word = jet ? '' : `${up(s) ? 'motor' : 'shaft'}: `;
      stage.say(tags.shaft, jet ? `${num(c.V2)} m/s` : `${word}${perKg(c.w)}`);
      stage.say(tags.could, jet ? `ideal ${num(sqrt(s.V1 ** 2 + 2 * c.ws))} m/s` : `ideal ${perKg(c.ws)}`);
      let place;
      if (jet) {
        // The bore follows the area each kilogram needs, v/V. In practice it is the ideal nozzle's.
        const run = ctx.blind ? F.ideal : states;
        const speed = (q) => sqrt(s.V1 ** 2 + 2 * max(0, one.h - q.h));
        const list = run.map((q) => ({ r: sqrt(q.v / max(1, speed(q))), T: q.T }));
        const neck = min(...list.map((q) => q.r));
        h.passage.draw((g) => {
          const w = g * (list.length - 1);
          const i = min(list.length - 2, Math.floor(w));
          const mix = (key) => list[i][key] + (w - i) * (list[i + 1][key] - list[i][key]);
          return { x: -2.6 + 5.2 * g, r: min(1.35, (0.62 * mix('r')) / neck), ink: waterColour(shade(ctx.blind ? s.T1 : mix('T'))) };
        }, 0.16);
        place = [small ? 4.5 : 3.75, HIGH + 0.25];
      } else {
        const along = (key, q) => { const w = (ctx.blind ? 0 : q) * (states.length - 1); const i = min(states.length - 2, Math.floor(w)); const [a, b] = [states[i][key], states[i + 1][key]]; return a == null || b == null ? a ?? b : a + (w - i) * (b - a); };
        const spots = h.machines.draw(s.kind, {
          f, go: ctx.blind ? 0 : (s.t ?? WATCH) * 0.16,
          hue: (q) => shade(along('T', q)), volume: (q) => along('v', q) / along('v', 0),
          x: (q) => { const x = along('x', q); return x > 0 && x < 1 ? x : 1; },
        });
        place = spots.shaft;
        if (small) place = [place[0] + Math.sign(place[0]) * 1.6, place[1]];
      }
      tags.shaft.position.set(place[0], place[1], 0);
      tags.could.position.set(place[0], place[1] + (small ? 0.8 : 0.42), 0);
    }

    // Labels stand beside their dots, by their own widths.
    const per = spot.set(...B).project(ctx.camera).x;
    const wide = ((spot.set(B[0] + 1, B[1], B[2]).project(ctx.camera).x - per) / 2) * ctx.renderer.domElement.clientWidth;
    const half = (o) => o.element.offsetWidth / 2 / max(20, wide);
    const rise = up(s) ? -1 : 1;
    stage.say(tags.one, `in: ${pressure(s.p1)}, ${deg(s.T1)}`);
    tags.one.position.set(A[0] + (face.above ? 0.9 : 0), A[1] + (face.above ? 0 : 0.36 * rise), A[2] - (face.above ? 0.3 * rise : 0));
    // The bracket of the entropy made hangs under a compressor's inlet, so its label stands to the left.
    if (up(s) && face.front) tags.one.position.set(A[0] - 0.25 - half(tags.one), A[1], A[2]);
    const E = surface.at(F.line.filter(surface.inside).at(-1));
    stage.say(tags.out, `out at ${pressure(s.p2)}`);
    tags.out.position.set(E[0], E[1] + (face.above ? 0 : 0.3), E[2] - (face.above ? 0.3 : 0));
    stage.show(tags.out, !!ctx.blind);
    stage.say(tags.two, `real: ${s.kind === 'nozzle' ? `${num(c.V2)} m/s, ` : ''}${words(two)}`);
    tags.two.position.set(B[0] + 0.3 + half(tags.two), B[1] + (face.above ? 0 : up(s) ? 0.3 : -0.05), B[2] + (face.above ? 0.2 * rise : 0));
    stage.say(tags.best, `ideal: ${words(ideal)}`);
    tags.best.position.set(I[0] - 0.25 - half(tags.best), I[1] + (face.above ? 0 : 0.28), I[2] + (face.above ? 0.42 * rise : 0));
    stage.say(tags.made, `entropy made ${perK(c.sgen)}`);
    tags.made.position.set(I[0] - 0.2 - half(tags.made), floor + 0.2, I[2]);
    stage.show(tags.made, face.front && loss && done && !(near && small));
    const word = s.kind === 'nozzle' ? 'kinetic energy' : 'work';
    stage.say(tags.drop, `ideal ${word} ${perKg(c.ws)}`);
    stage.say(tags.real, `real ${word} ${perKg(c.w)}`);
    const x = A[0] + side * 1.3;
    const mid = (A[2] + I[2]) / 2;
    tags.drop.position.set(x + side * 1.15, 2.95, mid - 0.25);
    tags.real.position.set(x + side * 1.15, 2.95, mid + 0.25);
    stage.show(tags.drop, face.above && done && loss);
    stage.show(tags.real, face.above && done);
    tags.hint.position.set(B[0] + (B[0] > 2 ? 0.9 : 1.6), B[1] + (up(s) ? 0.95 : 0.8), B[2]);
    stage.show(tags.hint, h.offered && !ctx.blind && done && !face.above);
    return [];
  },
  law: (s) => [up(s) ? String.raw`\eta=\dfrac{h_{2s}-h_1}{h_2-h_1}` : String.raw`\eta=\dfrac{h_1-h_2}{h_1-h_{2s}}`, String.raw`s_{\text{gen}}=s_2-s_1`],
  liveRows(s, c) {
    const word = s.kind === 'nozzle' ? 'kinetic energy' : up(s) ? 'work in' : 'work out';
    return term('efficiency', c.eta.toFixed(3)) + term('ideal exit', words({ T: c.T2s, x: c.x2s }), CSS.teal) + term('real exit', words({ T: c.T2, x: c.x2 }), CSS.yellow)
      + term(`ideal ${word}`, perKg(c.ws), CSS.teal) + term(`real ${word}`, perKg(c.w), CSS.yellow) + (s.kind === 'nozzle' ? term('exit speed', `${num(c.V2)} m/s`) : '')
      + total('entropy made', perK(max(0, c.sgen)));
  },
  coach(s, c) {
    if (c.sgen < 0.5) return { title: 'The ideal machine', body: 'No heat and no friction: the entropy stays where it was, and the path goes straight. No real machine does this. It is the mark that the real ones are measured against.' };
    if (up(s)) return { title: 'Pay more, and get hotter air', body: `The ideal compressor needs ${perKg(c.ws)}. This one needs ${perKg(c.w)}, and the extra leaves as heat in the air, at ${deg(c.T2)}. For a compressor the ideal work goes on top of the fraction, so the answer stays below one.` };
    if (s.kind === 'nozzle') return { title: 'Speed hides the loss', body: `The efficiency is a share of the kinetic energy. The speed goes with its square root, so ${num(100 * c.eta)}% of the energy still gives ${num(100 * sqrt(c.w / c.ws))}% of the speed. The rest stays in the air as warmth.` };
    if (wet({ x: c.x2 }) && wet({ x: c.x2s })) return { title: 'The same temperature, but drier', body: `Both exits are inside the dome, so the pressure sets one temperature for both. The energy that the real turbine fails to take out evaporates more of the water: x = ${c.x2.toFixed(3)} instead of ${c.x2s.toFixed(3)}. Drier steam is gentler on the last blades, but it is work you did not get.` };
    return { title: 'The missing work stays in the steam', body: `The turbine gives ${perKg(c.w)} of a possible ${perKg(c.ws)}. The rest leaves in the steam, which comes out at ${deg(c.T2)} instead of ${deg(c.T2s)}. A hot exhaust is a sign of a worn turbine.` };
  },
});

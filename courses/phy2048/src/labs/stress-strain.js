/**
 * Shows that below the yield a stretch is FL/(AE), and that unloading from past
 * the yield leaves a permanent set.
 *
 * The closed form is Hooke's law, or the bilinear curve past yield. The check
 * integrates the pillar's own weight in slices, and unloads the yielded wire along E.
 */
import {
  avgShear, axialStress, bilinear, normalStrain, permanentSet, segmentElongation,
} from '@flux/subjects/mechanics/materials.js';
import { G } from '@flux/subjects/mechanics/constants.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { clock } from '@flux/shells/scene/clock.js';
import { PURPLE, createArea, ladder, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip, iron, smooth, steel } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createFace, paint, v3 } from '../scene/bodies.js';
import { defineScene, shortUnit } from '../scene/lab.js';
import { fmt } from './define.js';

const { abs, cbrt, max, min, round, sqrt } = Math;

const MODES = [
  ['rod', 'Steel rod in tension'],
  ['pillar', 'Granite pillar'],
  ['shear', 'A shelf in shear'],
  ['yield', 'A wire past yield'],
];

const rod = { mode: 'rod', rodM: 550, rodL: 2, rodA: 3e-5, rodE: 2e11, g: 9.8 };
const pillar = {
  mode: 'pillar', pilSculpt: 10000, pilH: 3, pilA: 0.2, pilRho: 2700, pilE: 4.5e10, g: 9.8,
};
const shelf = { mode: 'shear', shF: 50, shA: 0.27, shL: 1.8, shX: 0.15 };
const yielded = { mode: 'yield', yEps: 0.01, yE: 2e11, yY: 250e6, yEt: 1e10, unloaded: false, t: 0 };

const scenarios = [
  { ...rod, ...pillar, ...shelf, ...yielded, id: 'rod', short: 'Rod', name: 'A 2.0 m steel rod, 0.30 cm², holding 550 kg', mode: 'rod' },
  { ...rod, ...pillar, ...shelf, ...yielded, id: 'pillar', short: 'Pillar', name: 'Granite 3.0 m below a 10,000 N sculpture', mode: 'pillar' },
  { ...rod, ...pillar, ...shelf, ...yielded, id: 'shelf', short: 'Shelf', name: 'A 50.0 N push, 15.0 cm of shear', mode: 'shear' },
  { ...rod, ...pillar, ...shelf, ...yielded, id: 'yield', short: 'Wire', name: 'A wire pulled to strain 0.010, then still loaded', mode: 'yield' },
  { ...rod, ...pillar, ...shelf, ...yielded, id: 'release', short: 'Let go', name: 'The same wire, let go', mode: 'yield', unloaded: true },
];

function pillarWeight(state, slices) {
  const dh = state.pilH / slices;
  let weight = 0;
  for (let i = 0; i < slices; i += 1) weight += state.pilRho * state.pilA * dh * state.g;
  return weight;
}

function closed(state) {
  const rodForce = state.rodM * state.g;
  const rodStress = axialStress(rodForce, state.rodA);
  const rodDelta = segmentElongation(rodForce, state.rodL, state.rodA, state.rodE);
  const pilForce = pillarWeight(state, 1) + state.pilSculpt;
  const pilStress = axialStress(pilForce, state.pilA);
  const pilStrain = pilStress / state.pilE;
  const shStress = avgShear(state.shF, state.shA);
  const shStrain = normalStrain(state.shX, state.shL);
  const shMod = shStress / shStrain;
  const curve = bilinear(state.yEps, state.yE, state.yY, state.yEt);
  const permanent = state.unloaded ? permanentSet(state.yEps, curve.stress, state.yE) : 0;
  return {
    rodStress, rodDelta, pilStress, pilStrain, shStress, shStrain, shMod,
    yStress: curve.stress, permanent,
  };
}

function integrated(state) {
  const rodForce = state.rodM * state.g;
  const rodStress = rodForce / state.rodA;
  const rodDelta = (rodStress * state.rodL) / state.rodE;
  const pilForce = pillarWeight(state, 4000) + state.pilSculpt;
  const pilStress = pilForce / state.pilA;
  const pilStrain = pilStress / state.pilE;
  const shStress = state.shF / state.shA;
  const shStrain = state.shX / state.shL;
  const shMod = shStress / shStrain;
  const ey = state.yY / state.yE;
  const yStress = state.yEps <= ey
    ? state.yE * state.yEps
    : state.yY + state.yEt * (state.yEps - ey);
  const permanent = state.unloaded ? Math.max(0, state.yEps - yStress / state.yE) : 0;
  return {
    rodStress, rodDelta, pilStress, pilStrain, shStress, shStrain, shMod, yStress, permanent,
  };
}

/** The load comes on in the first part of the run. A wire that is let go comes back down in the second part. */
const time = clock({ end: () => 1, watch: 5 });
const letsGo = (s) => s.mode === 'yield' && s.unloaded;
const loading = (s, f) => (letsGo(s) ? smooth(f, 0, 0.5) : smooth(f, 0, 0.75));
const freed = (s, f) => (letsGo(s) ? smooth(f, 0.58, 0.95) : 0);

const X0 = -2.15;
const TOP = 3.0;
const BASE = -3.0;

/** Where the specimen stands on its curve: the strain, the stress and the modulus of its straight part. */
function point(s, c) {
  if (s.mode === 'pillar') return { eps: c.pilStrain, sig: c.pilStress, E: s.pilE };
  if (s.mode === 'shear') return { eps: c.shStrain, sig: c.shStress, E: c.shMod };
  if (s.mode === 'yield') return { eps: s.yEps, sig: c.yStress, E: s.yE };
  return { eps: c.rodDelta / s.rodL, sig: c.rodStress, E: s.rodE };
}
/** Stress on the way out, at any strain. */
const outward = (s, E, eps) => (s.mode === 'yield' ? bilinear(eps, E, s.yY, s.yEt).stress : E * eps);

function build(ctx) {
  const stage = createStage(ctx);
  const box = (w, h, d, m) => stage.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m));
  const bar = stage.add(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40), steel()));
  const roof = box(1.9, 0.18, 0.9, iron());
  const mass = box(1, 1, 1, paint(0xe0a458));
  const pillar = box(1, 1, 1, paint(0x8b8580, { roughness: 0.9 }));
  const rest = box(1, 1, 1, paint(0x8b8580, { roughness: 0.9, transparent: true, opacity: 0.28 }));
  const statue = stage.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), paint(0xb9a58a)));
  const shelf = createFace(stage, { color: 0xa9835a, opacity: 0.6, answer: false });
  const boards = createLines(stage, { color: 0x6d5136, width: 4, opacity: 1, most: 20 });
  const knob = stage.bead(0.11, M.yellow, false);
  const line = (color, o = {}) => createLines(stage, { color, width: 3.4, opacity: 1, answer: true, most: 90, ...o });
  return {
    stage, bar, roof, mass, pillar, rest, statue, shelf, boards, knob, hold: grip(knob, 0.5),
    ground: createLines(stage, { width: 2, opacity: 0.6, most: 4 }), ghost: createLines(stage, { width: 1.5, opacity: 0.55, most: 30 }), gap: createLines(stage, { color: M.yellow, width: 2, opacity: 0.9, most: 12 }),
    F: stage.force(M.gold, CSS.gold, 8), F2: stage.force(M.gold, CSS.gold, 5), W: stage.force(M.blue, CSS.blue, 8), inside: createArea(stage, { n: 24, color: M.purple, opacity: 0.4 }),
    win: createWindow(stage, { x: { name: 'strain', at: [0.85, 3.65], n: 4, secret: true }, y: { name: 'stress', at: [-2.35, 2.75], n: 6, secret: true } }),
    path: line(M.yellow), ahead: line(M.white, { width: 1.8, opacity: 0.4 }), back: line(M.purple), dot: stage.bead(0.11, M.yellow), set: stage.bead(0.09, M.purple),
    tags: {
      load: stage.tag('', { cls: 'part', color: CSS.gold, rank: 8, given: true }), len: stage.tag('', { cls: 'part', rank: 7, given: true }), gap: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }),
      times: stage.tag('', { cls: 'part', rank: 5 }), E: stage.tag('', { cls: 'part', rank: 6, answer: true }), yield: stage.tag('yield', { cls: 'part', rank: 6, answer: true }), set: stage.tag('', { cls: 'part', color: PURPLE, rank: 8, answer: true }), inside: stage.tag('stress down the pillar', { cls: 'part', color: PURPLE, rank: 4, answer: true }),
      hint: stage.tag('', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

const HINT = { rod: 'Drag the load down', pillar: 'Drag the cut up or down', shear: 'Drag the top sideways', yield: 'Drag the end of the wire' };

export default defineScene({
  id: 'stress-strain', exam: 'u8', title: 'Stress and strain', scenarios,
  hint: 'In the straight part of the curve, stress over strain is the modulus. Past yield, letting go does not restore the length.',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, 0.1, 0], w: 4.1, h: 4.1 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'xy', key: 'load' }],
      down(s, h) { take(s, h); h.kept = { ...h.now }; h.ref = null; },
      move(s, h, at) {
        const { K, big, k } = h.kept;
        if (s.mode === 'shear') {
          h.ref ??= at.x - K * big * s.shX;
          s.shX = min(0.4, max(0.001, round(((at.x - h.ref) / (K * big)) * 1000) / 1000));
          return;
        }
        if (s.mode === 'pillar') {
          h.ref ??= at.y + K * s.pilH;
          s.pilH = min(8, max(0.5, round(((h.ref - at.y) / K) * 10) / 10));
          return;
        }
        const stretch = (x) => (s.mode === 'rod' ? x * k : x * s.wire) * K * big;
        const now = s.mode === 'rod' ? s.rodM : s.yEps;
        h.ref ??= at.y + stretch(now);
        const x = (h.ref - at.y) / stretch(1);
        if (s.mode === 'rod') s.rodM = min(2000, max(50, round(x / 10) * 10)); else s.yEps = min(0.02, max(0.0005, round(x * 2000) / 2000));
      },
      up(s, h) { h.held = false; s.t = 0; s.run.playing = true; },
    },
  },
  choices: [['mode', 'Specimen', MODES], ['unloaded', 'After the pull', [[false, 'Still loaded'], [true, 'Let go']]]],
  get: (s, key) => (key === 'rodA' ? s.rodA * 1e4 : ['rodE', 'pilE', 'yE', 'yEt'].includes(key) ? s[key] / 1e9 : key === 'yY' ? s.yY / 1e6 : key === 'shX' ? s.shX * 100 : key === 'unloaded' ? String(s.unloaded) : s[key]),
  sliders: [
    ['rodM', 'Hanging mass (kg)', [50, 2000, 10], CSS.gold], ['rodL', 'Length (m)', [0.2, 6, 0.1]], ['rodA', 'Area (cm²)', [0.05, 4, 0.01]], ['rodE', 'Young’s modulus (GPa)', [10, 400, 5]],
    ['pilH', 'Depth of the cut (m)', [0.5, 8, 0.1]], ['pilSculpt', 'Weight of the sculpture (N)', [0, 50000, 100], CSS.gold], ['pilA', 'Area (m²)', [0.05, 1, 0.01]], ['pilRho', 'Density (kg/m³)', [500, 8000, 50]], ['pilE', 'Young’s modulus (GPa)', [10, 400, 5]],
    ['shX', 'Shift of the top (cm)', [0.1, 40, 0.1]], ['shF', 'Sideways force (N)', [5, 500, 1], CSS.gold], ['shA', 'Area (m²)', [0.05, 2, 0.01]], ['shL', 'Height (m)', [0.2, 4, 0.1]],
    ['yEps', 'Strain at the end of the pull', [0.0005, 0.02, 0.0005]], ['yE', 'Young’s modulus (GPa)', [50, 400, 10]], ['yY', 'Yield stress (MPa)', [50, 500, 10]], ['yEt', 'Slope past yield (GPa)', [0, 40, 1]],
  ],
  hidden: (s, key) => (key === 'unloaded' ? s.mode !== 'yield' : key !== 'mode' && !key.startsWith({ rod: 'rod', pillar: 'pil', shear: 'sh', yield: 'y' }[s.mode])),
  set(s, key, x) {
    if (key === 'unloaded') { s.unloaded = x === 'true'; s.t = 0; s.run.playing = true; return; }
    if (key === 'mode') { s.mode = x; s.t = 0; s.run.playing = true; return; }
    s[key] = x * (key === 'rodA' ? 1e-4 : ['rodE', 'pilE', 'yE', 'yEt'].includes(key) ? 1e9 : key === 'yY' ? 1e6 : key === 'shX' ? 0.01 : 1);
  },
  ...time,
  predictions: [
    {
      id: 'ss-load',
      scenario: 'rod',
      ask: 'Double the hanging mass and keep the rod. What happens to the elongation?',
      apply(s) { s.rodM *= 2; },
      watch: [{ id: 'delta', label: 'the elongation', get: (c) => c.rodDelta, mode: 'factor' }],
      expect: { delta: 2 },
      why: 'Below the yield, ΔL = FL/(AE). The elongation is proportional to the force, and the force is the weight.',
    },
    {
      id: 'ss-area',
      scenario: 'rod',
      ask: 'Double the cross-sectional area and keep the mass. What happens to the stress?',
      apply(s) { s.rodA *= 2; },
      watch: [{ id: 'stress', label: 'the stress', get: (c) => c.rodStress, mode: 'factor' }],
      expect: { stress: 0.5 },
      why: 'Stress is force over area. The weight did not change, so twice the area cuts the stress in half.',
    },
    {
      id: 'ss-unload',
      scenario: 'yield',
      ask: 'Unload the wire from past the yield, back to zero force. Is a permanent stretch left?',
      apply(s) { s.unloaded = true; },
      watch: [{ id: 'set', label: 'a permanent set', get: (c) => c.permanent > 1e-6, mode: 'bool' }],
      expect: { set: true },
      why: 'The unload follows Young’s modulus, not the path that got there. The strain that remains is the permanent set.',
    },
  ],
  recompute(state, computed) {
    Object.assign(computed, closed(state));
  },
  second(state) {
    return integrated(state);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    const { mode } = s;
    const f = h.held ? (letsGo(s) ? 0.5 : 1) : ctx.blind ? 0 : s.t;
    const on = loading(s, f);
    const off = freed(s, f);
    const p = point(s, c);
    // The load comes on evenly in strain. A wire past yield then runs back down its own modulus.
    const eps = p.eps * on - off * (p.sig / p.E);
    const sig = off > 0 ? p.sig * (1 - off) : outward(s, p.E, p.eps * on);
    const hung = mode === 'rod' || mode === 'yield';
    for (const o of [h.bar, h.roof]) o.visible = hung;
    h.mass.visible = mode === 'rod';
    h.pillar.visible = h.rest.visible = h.statue.visible = mode === 'pillar';
    h.shelf.o.visible = mode === 'shear';
    h.inside.mesh.visible = mode === 'pillar';
    stage.show(tags.inside, mode === 'pillar');
    h.boards.draw(); h.ghost.draw(); h.gap.draw(); h.ground.draw();
    h.F.hide(); h.F2.hide(); h.W.hide();
    h.knob.visible = h.hold.visible = !ctx.blind;
    stage.show(tags.gap, mode !== 'pillar' && on > 0.02);
    stage.show(tags.times, false);
    const scaleOf = (long, whole) => ladder(whole / max(1e-12, long)) || 1;

    if (hung) {
      // A wire is given by its strain alone, so it is drawn as a wire 2 m long.
      s.wire = 2;
      const L = mode === 'rod' ? s.rodL : s.wire;
      const K = h.held ? h.kept.K : 3.3 / max(L, 2);
      const stretch = eps * L;
      const big = h.held ? h.kept.big : max(1, scaleOf(p.eps * L * K, 0.75));
      h.now = { K, big, k: p.eps * L / s.rodM };
      const long = K * L;
      const end = TOP - long - stretch * K * big;
      const r = mode === 'rod' ? min(0.3, 0.09 * sqrt(s.rodA / 3e-5)) : 0.05;
      h.roof.position.set(X0, TOP + 0.09, 0);
      h.bar.scale.set(r, TOP - end, r);
      h.bar.position.set(X0, (TOP + end) / 2, 0);
      const side = min(1.15, 0.62 * cbrt(s.rodM / 300));
      h.mass.scale.set(side, side, side);
      h.mass.position.set(X0, end - side / 2, 0);
      h.ghost.draw([[X0 - 0.75, TOP - long], [X0 + 1.0, TOP - long]]);
      if (stretch * K * big > 0.02) h.gap.draw([[X0 + 0.78, TOP - long], [X0 + 0.78, end]], [[X0 + 0.66, end], [X0 + 0.9, end]]);
      stage.say(tags.gap, mode === 'rod' ? `ΔL = ${fmt(stretch * 1000, 3)} mm` : `strain ${fmt(eps, 3)}`);
      tags.gap.position.set(X0 + 1.5, (TOP - long + end) / 2, 0);
      stage.say(tags.len, mode === 'rod' ? `${fmt(L, 3)} m` : 'wire');
      tags.len.position.set(X0 - 0.55, TOP - long / 2, 0);
      stage.show(tags.len, true);
      stage.say(tags.load, mode === 'rod' ? `${fmt(s.rodM, 3)} kg` : off > 0 ? 'let go' : 'pulled');
      stage.show(tags.load, true);
      if (mode === 'rod') tags.load.position.set(X0 - side / 2 - 0.5, end - side / 2, 0.8);
      else {
        const F = 0.85 * (sig / p.sig);
        h.F.set(v3(X0, end, 0.3), v3(0, -1, 0), F, '', null);
        tags.load.position.set(X0 - 0.55, end - 0.3, 0);
      }
      if (ctx.blind && mode === 'yield') { h.F.hide(); stage.show(tags.load, false); }
      h.knob.position.set(X0, mode === 'rod' ? end - side / 2 : end, 1);
      stage.say(tags.times, `stretch drawn ${fmt(big, 3)} times larger`);
      stage.show(tags.times, big > 1 && !ctx.blind);
    } else if (mode === 'pillar') {
      const K = h.held ? h.kept.K : 4.4 / max(5, 1.25 * s.pilH);
      h.now = { K };
      const w = min(1.5, 0.95 * sqrt(s.pilA / 0.2));
      const top = 1.85;
      const cut = top - K * s.pilH;
      const whole = max(5, 1.25 * s.pilH, 1.05 * s.pilH);
      const foot = max(BASE + 0.2, top - K * whole);
      h.pillar.scale.set(w, top - cut, w); h.pillar.position.set(X0, (top + cut) / 2, 0);
      const under = max(0.001, cut - foot);
      h.rest.scale.set(w, under, w); h.rest.position.set(X0, foot + under / 2, 0);
      const size = s.pilSculpt > 0 ? min(1.15, max(0.4, cbrt(s.pilSculpt / 10000))) : 0.001;
      h.statue.scale.set(size, 1.45 * size, size); h.statue.position.set(X0, top + 0.58 * size, 0);
      h.ground.draw([[-3.8, foot], [0.1, foot]]);
      h.ghost.draw([[X0 - w / 2 - 0.35, cut], [X0 + w / 2 + 0.35, cut]]);
      // The stress at each depth, drawn as the width of a strip beside the pillar.
      const at = (y) => (s.pilSculpt + s.pilRho * s.pilA * s.g * y) / s.pilA;
      const wide = 0.95 / max(at(s.pilH), at(3));
      const xs = X0 + w / 2 + 0.12;
      const pos = h.inside.mesh.geometry.attributes.position;
      for (let i = 0; i <= 24; i += 1) { const y = (i / 24) * s.pilH; pos.setXYZ(2 * i, xs, top - K * y, 0.1); pos.setXYZ(2 * i + 1, xs + wide * at(y) * on, top - K * y, 0.1); }
      pos.needsUpdate = true;
      tags.inside.position.set(X0 + w / 2 + 0.95, top + 0.2, 0);
      stage.say(tags.load, `${fmt(s.pilSculpt, 3)} N`);
      stage.show(tags.load, s.pilSculpt > 0);
      tags.load.position.set(X0 - 0.42 * size - 0.6, top + 0.55 * size, 0);
      stage.say(tags.len, `cut ${fmt(s.pilH, 3)} m down`);
      stage.show(tags.len, true);
      tags.len.position.set(X0 + 0.1, cut - 0.24, 0.9);
      h.knob.position.set(X0, cut, 1);
    } else {
      const K = h.held ? h.kept.K : 3.1 / max(s.shL, 1.2);
      const big = h.held ? h.kept.big : max(1, scaleOf(p.eps * s.shL * K, 0.3));
      h.now = { K, big };
      const tall = K * s.shL;
      const wide = 1.7;
      const foot = -2.0;
      const [a, b] = [X0 - wide / 2, X0 + wide / 2];
      const go = eps * s.shL * K * big;
      const at = (u, v) => [a + u * wide + v * go, foot + v * tall, 0];
      h.shelf.draw([at(0, 0), at(1, 0), at(1, 1), at(0, 1)]);
      h.boards.draw([at(0, 0), at(0, 1)], [at(1, 0), at(1, 1)], ...[0, 1, 2, 3, 4].map((i) => [at(0, i / 4), at(1, i / 4)]));
      h.ghost.draw([[a, foot], [a, foot + tall]], [[a, foot + tall], [b, foot + tall]], [[b, foot + tall], [b, foot]]);
      h.ground.draw([[-3.8, foot - 0.03], [0.1, foot - 0.03]]);
      h.F.set(v3(at(0, 1)[0] - 0.95, foot + tall - 0.02, 0.3), v3(1, 0, 0), 0.85, '', null);
      h.F2.set(v3(b + 0.95, foot + 0.05, 0.3), v3(-1, 0, 0), 0.85, '', null);
      stage.say(tags.load, `${fmt(s.shF, 3)} N`);
      stage.show(tags.load, true);
      tags.load.position.set(at(0, 1)[0] - 0.62, foot + tall + 0.28, 0);
      if (go > 0.02) h.gap.draw([[b, foot + tall + 0.16], [b + go, foot + tall + 0.16]], [[b, foot + tall + 0.08], [b, foot + tall + 0.24]], [[b + go, foot + tall + 0.08], [b + go, foot + tall + 0.24]]);
      stage.say(tags.gap, `Δx = ${fmt(eps * s.shL * 100, 3)} cm`);
      tags.gap.position.set(b + go / 2, foot + tall + 0.45, 0);
      stage.say(tags.len, `${fmt(s.shL, 3)} m`);
      stage.show(tags.len, true);
      tags.len.position.set(a - 0.45, foot + tall / 2, 0);
      h.knob.position.set(...at(1, 1).slice(0, 2), 1);
      stage.say(tags.times, `shift drawn ${fmt(big, 3)} times larger`);
      stage.show(tags.times, big > 1 && !ctx.blind);
    }
    tags.times.position.set(X0 + 0.15, -3.45, 0);

    // The curve: bright as far as the load has gone, pale to the end of the window.
    if (!h.held) h.top = { x: ladder(1.25 * p.eps), y: ladder(1.15 * max(p.sig, outward(s, p.E, 1.05 * p.eps))) };
    const { x: xm, y: ym } = h.top;
    const small = xm < 0.05 ? 10 ** Math.ceil(-Math.log10(xm)) : 1;
    const power = String(round(Math.log10(small))).replace(/./g, (q) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[q]);
    const { unit, times } = shortUnit(ym, 'Pa');
    const key = `${small}${unit}${mode}${ctx.blind}`;
    if (key !== h.key) { h.key = key; win.label({ x: { name: mode === 'shear' ? 'shear strain' : 'strain', unit: small > 1 && !ctx.blind ? `10⁻${power}` : '', times: small }, y: { unit, times } }); }
    win.fit({ x: [0, xm], y: [0, ym] });
    win.face(ctx);
    const put = (e, q, z = 0.05) => [win.X(e), min(win.at.y[1], win.Y(q)), z];
    const trace = (a, b, z) => Array.from({ length: 41 }, (_, i) => { const e = a + ((b - a) * i) / 40; return put(e, outward(s, p.E, e), z); });
    let last = min(win.range.x[1], xm);
    if (mode !== 'yield') last = min(last, win.range.y[1] / p.E);
    const knee = s.yY / s.yE;
    h.ahead.draw(trace(p.eps * on, max(last, p.eps * on)));
    h.path.draw(trace(0, p.eps * on, 0.06));
    h.back.draw(...(off > 0 ? [[put(p.eps, p.sig, 0.08), put(eps, sig, 0.08)]] : []));
    h.dot.position.set(...put(eps, sig, 0.12));
    h.set.visible = off > 0.98 && c.permanent > 0;
    h.set.position.set(...put(c.permanent, 0, 0.1));
    stage.say(tags.set, `permanent ${fmt(c.permanent, 3)}`);
    tags.set.position.set(min(2.9, win.X(c.permanent) + 0.1), win.at.y[0] + 0.3, 0);
    stage.show(tags.set, h.set.visible);
    stage.say(tags.E, `slope ${fmt(p.E * shortUnit(p.E, 'Pa').times, 3)} ${shortUnit(p.E, 'Pa').unit}`);
    const m = 0.45 * min(p.eps, mode === 'yield' ? knee : p.eps);
    tags.E.position.set(max(1.5, win.X(m) + 0.75), max(win.at.y[0] + 0.3, win.Y(p.E * m) - 0.25), 0);
    stage.show(tags.E, mode !== 'shear' || on > 0.9);
    stage.show(tags.yield, mode === 'yield' && knee < xm);
    if (mode === 'yield') tags.yield.position.set(win.X(knee) + 0.05, win.Y(s.yY) + 0.25, 0);
    stage.say(tags.hint, HINT[mode]);
    tags.hint.position.set(X0 + 0.2, 3.75, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law(state) {
    if (state.mode === 'shear') return [String.raw`\mathrm{stress} = F_{\parallel}/A`, String.raw`S = \dfrac{F_{\parallel}/A}{\Delta x/L_0}`];
    if (state.mode === 'yield') {
      const past = state.yEps > state.yY / state.yE;
      return past
        ? [String.raw`\sigma = \sigma_Y + Y_t(\varepsilon - \sigma_Y/Y)`, String.raw`\varepsilon_{\mathrm{set}} = \varepsilon - \sigma/Y`]
        : [String.raw`\sigma = Y\varepsilon`, String.raw`\varepsilon_{\mathrm{set}} = 0`];
    }
    return [String.raw`\sigma = F/A`, String.raw`\Delta L = FL/(AY)`];
  },
  readoutCells(state, computed) {
    if (state.mode === 'pillar') {
      return [
        ['Compressive stress', `${fmt(computed.pilStress)} Pa`],
        ['Strain', fmt(computed.pilStrain)],
      ];
    }
    if (state.mode === 'shear') {
      return [
        ['Shear stress', `${fmt(computed.shStress)} Pa`],
        ['Shear strain', fmt(computed.shStrain)],
        ['Shear modulus', `${fmt(computed.shMod)} Pa`],
      ];
    }
    if (state.mode === 'yield') {
      return [
        ['Stress', `${fmt(computed.yStress)} Pa`],
        ['Permanent strain', fmt(computed.permanent)],
      ];
    }
    return [
      ['Tensile stress', `${fmt(computed.rodStress)} Pa`],
      ['Elongation', `${fmt(computed.rodDelta)} m`],
    ];
  },
  coach(state, computed) {
    if (state.mode === 'pillar') {
      return {
        title: 'The pillar weighs something too',
        body: [
          String.raw`The stress $${fmt(computed.pilStress)}$ Pa includes the sculpture and the granite above this cut. The strain is $${fmt(computed.pilStrain)}$.`,
          'A uniform pillar is most stressed at the base, where the whole column stands on the cut. The modulus of granite is about 4.5×10¹⁰ Pa.',
        ],
      };
    }
    if (state.mode === 'shear') {
      return {
        title: 'Shear is a sideways shift',
        body: [
          String.raw`The shear stress is $${fmt(computed.shStress)}$ Pa and the shear strain is $${fmt(computed.shStrain)}$. Their ratio is the shear modulus, $${fmt(computed.shMod)}$ Pa.`,
          'The weight of the bookcase never enters. Only the sideways force, the area it acts on, and the shift it produces.',
        ],
      };
    }
    if (state.mode === 'yield') {
      return {
        title: state.unloaded ? 'The wire did not come back' : 'Still on the way out',
        body: [
          state.unloaded
            ? String.raw`Unloaded, the permanent strain is $${fmt(computed.permanent)}$. The stress went to zero along Young’s modulus, from a point past the yield.`
            : String.raw`At this strain the stress is $${fmt(computed.yStress)}$ Pa. ${state.yEps > state.yY / state.yE ? 'The straight line would have gone higher. The shallow part is past the yield.' : 'That is still on the straight part, so letting go now would leave no stretch.'}`,
          'The yield stress and the tangent modulus are givens for this wire. Another wire has other values and a curve of the same shape.',
        ],
      };
    }
    return {
      title: 'Force per area, not the force',
      body: [
        String.raw`The stress is $${fmt(computed.rodStress)}$ Pa. The rod grows by $${fmt(computed.rodDelta)}$ m. Double the area and the stress is cut in half. Double the force and the stretch doubles.`,
        'This rod is still on the straight part of the curve. The modulus of steel is about 2.0×10¹¹ Pa.',
      ],
    };
  },
});

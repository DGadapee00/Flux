/**
 * Vacancy: a sheet of atoms that can be heated, under the curve of its free energy. The learner heats the sheet, or
 * drags the dot to force more or fewer sites empty.
 *
 * Shows that empty sites are not flaws a perfect process would remove. Each costs an energy Q, and the first few add
 * far more disorder than they cost, so the free energy is lowest with some sites empty. A real metal has about one
 * empty site in 100,000 near 1000 K, which no drawn sheet can show, so the first sheet is a model crystal with cheap
 * vacancies. The lowest point is checked by searching the curve, and by counting the ways to empty n sites
 * (packages/subjects/src/matsci/vacancies.js).
 */
import { KB, costAndGain, fraction, freeEnergy, lowestCount, vacancies } from '@flux/subjects/matsci/vacancies.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { CSS, M, THREE, createStage, grip, markAnswer } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, mover, term, total } from '../scene/lab.js';
import { fig, sci } from '../ui/format.js';

const { abs, floor, max, min, round } = Math;
const MODEL = 0.25; // eV, chosen so that a sheet of 300 shows some
const scenarios = [
  { id: 'model', short: 'Model sheet', name: 'A model crystal, 0.25 eV for each empty site', Q: MODEL, T: 1000, f: 1 },
  { id: 'hot', short: 'Real metal, hot', name: 'A real metal, 1.0 eV, at 1000 K', Q: 1, T: 1000, f: 1 },
  { id: 'room', name: 'The same at room temperature', Q: 1, T: 300, f: 1 },
  { id: 'easy', name: 'A low energy, 0.7 eV, at 900 K', Q: 0.7, T: 900, f: 1 },
  { id: 'hard', name: 'A high energy, 1.5 eV, at 1300 K', Q: 1.5, T: 1300, f: 1 },
];

const [NX, NY, GAP] = [25, 12, 0.205];
const SITES = NX * NY;
const LEFT = -2.02;
const LOW = -3.3;
const HEAT = { x: -2.85, y: [-3.2, -0.72], T: [300, 1400] };
const heatY = (T) => HEAT.y[0] + ((T - HEAT.T[0]) / (HEAT.T[1] - HEAT.T[0])) * (HEAT.y[1] - HEAT.y[0]);
const cheap = (s) => s.Q <= 0.3;
/** The window: a share in % and an energy in meV for the model, or both against the lowest point for a real metal. */
const scale = (s, c) => (cheap(s) ? { x: 0.16, y: 0.02 } : { x: 3.2 * c.c, y: 4 * KB * s.T * c.c });

/** The order in which sites empty: chosen once, so a hotter sheet keeps the empty sites it had. */
const ORDER = (() => {
  let h = 7;
  const list = Array.from({ length: SITES }, (_, i) => { h = Math.imul(h ^ (h >>> 15), 2246822519) + 3266489917 + i; return [(h >>> 0) / 4294967296, i]; });
  return list.sort((a, b) => a[0] - b[0]).map(([, i]) => i);
})();
const siteAt = (i) => [LEFT + (i % NX) * GAP, LOW + floor(i / NX) * GAP];
const commas = (n) => (n < 1e6 ? round(n).toLocaleString('en-US') : sci(n, 2));
/** "1 in 110,000": two figures are enough for a count like this. */
export const oneIn = (c) => (c >= 0.01 ? `${fig(100 * c)}% of sites` : `1 site in ${commas(Number((1 / c).toPrecision(2)))}`);

function build(ctx) {
  const stage = createStage(ctx);
  const map = createWindow(stage, { x: { name: '', unit: '', at: [-2.6, 3.15], n: 4 }, y: { name: 'energy', unit: '', at: [0.72, 3.12], n: 4 } });
  const line = (o) => createLines(stage, { most: 260, ...o });
  const tag = (text, more) => stage.tag(text, { cls: 'part', ...more });
  const atoms = new THREE.InstancedMesh(new THREE.SphereGeometry(0.094, 18, 12), new THREE.MeshStandardMaterial({ roughness: 0.55 }), SITES + 2 * NX);
  atoms.frustumCulled = false;
  stage.add(atoms);
  markAnswer(atoms);
  const dot = stage.bead(0.13, M.yellow);
  const hot = stage.bead(0.15, M.red, false);
  const tube = line({ color: M.grey, width: 6, opacity: 0.45 });
  tube.draw([[HEAT.x, HEAT.y[0], 0], [HEAT.x, HEAT.y[1], 0]]);
  return {
    stage, map, atoms, dot, hot, pick: grip(dot, 0.42), heat: grip(hot, 0.42),
    zero: line({ color: M.white, width: 1.2, opacity: 0.4 }), mercury: line({ color: M.red, width: 6, opacity: 0.9 }),
    cost: line({ color: M.red, width: 2, opacity: 0.8, answer: true }), gain: line({ color: M.blue, width: 2, opacity: 0.8, answer: true }),
    sum: line({ color: M.white, width: 4, opacity: 1, answer: true }), holes: line({ color: M.red, width: 1.6, opacity: 0.95, answer: true, most: 1200 }),
    tags: {
      T: tag('', { cls: 'part live', rank: 9, given: true, color: CSS.red }), c: tag('', { cls: 'part live', rank: 8, answer: true, color: CSS.yellow }),
      cost: tag('cost of the empty sites', { rank: 6, answer: true, color: CSS.red }), gain: tag('gain from disorder', { rank: 6, answer: true, color: CSS.blue }),
      sum: tag('sum', { rank: 7, answer: true }), sheet: tag('', { rank: 7, answer: true }), hint: stage.tag('', { cls: 'hint', rank: 3 }),
    },
    offered: true,
  };
}
const ink = { sheet: new THREE.Color(M.blueD), top: new THREE.Color(M.gold) };
const mat = new THREE.Matrix4();

export default defineScene({
  id: 'vacancy', exam: 'u2', title: 'Vacancy', hint: 'Drag the red bead to heat the sheet. Then drag the yellow dot along the curve, to force more sites empty or fewer.', gapLimit: 1e-5, scenarios,
  scene: {
    views: { sheet: { label: 'Sheet', flat: true, dir: [0, 0, 1], at: [0, 0.02, 0], w: 3.62, h: 3.72 } },
    hand: {
      parts: (h) => [{ grip: h.heat, axis: 'y', heat: true }, { grip: h.pick, axis: 'x' }],
      down(s, h) {
        h.offered = false;
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
      },
      move(s, h, at, part) {
        if (part.heat) {
          const T = HEAT.T[0] + ((at - HEAT.y[0]) / (HEAT.y[1] - HEAT.y[0])) * (HEAT.T[1] - HEAT.T[0]);
          s.T = 10 * round(min(HEAT.T[1], max(HEAT.T[0], T)) / 10);
          s.f = 1;
          return;
        }
        const top = scale(s, { c: fraction(s.Q, s.T) }).x;
        const f = min(top * 0.98, max(0, h.map.inv('x', at) * (cheap(s) ? 1 : fraction(s.Q, s.T)))) / fraction(s.Q, s.T);
        // It settles at the lowest point when it is let go near it.
        s.f = abs(f - 1) < 0.05 ? 1 : f;
      },
    },
  },
  sliders: [
    ['T', 'Temperature (K)', [300, 1400, 5], CSS.red],
    ['Q', 'Energy of one empty site (eV)', [0.2, 2, 0.01]],
  ],
  set(s, key, v) {
    s[key] = v;
    s.f = 1;
    s.run.playing = false;
  },
  note: 'The 0.25 eV of the model sheet is chosen, so that 300 sites show some empty ones. Metals need roughly 0.5 to 2 eV. An atom that leaves its site goes to the edge of the crystal, and is drawn gold there.',
  // Play lets the sheet settle: sites empty until the energy is lowest.
  ...mover('f', { from: 0, to: 1, watch: 6 }),
  sweep: () => ({ key: 'T', lo: 300, hi: 1400 }),
  compute(s) {
    const v = vacancies({ Q: s.Q, T: s.T });
    const now = v.c * s.f;
    const g = now > 0 ? freeEnergy(now, s.Q, s.T) : 0;
    return { ...v, now, g, ...costAndGain(now, s.Q, s.T), empty: round(now * SITES), sheets: 1 / (v.c * SITES), settled: abs(s.f - 1) < 1e-6 };
  },
  verify: (s, c) => max(c.gap, abs(lowestCount(1e4, s.Q, s.T) - 1e4 * c.c) <= 1 ? 0 : 1),
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, map, tags } = h;
    const model = cheap(s);
    const w = scale(s, c);
    const [ux, uy] = model ? [1, 1] : [c.c, KB * s.T * c.c];
    if (h.model !== model) {
      map.label({ x: model ? { name: 'sites empty', unit: '%', times: 100 } : { name: 'sites empty, against the resting share', unit: '', times: 1 }, y: model ? { unit: 'meV for each site', times: 1000, bare: false } : { unit: 'not to scale', times: 1, bare: true } });
      map.fit({ x: [0, w.x / ux], y: [-w.y / uy, w.y / uy] }, true);
      h.model = model;
    }
    map.face(ctx);
    const at = (x, g, z) => [map.X(x / ux), map.Y(g / uy), z];
    const run = (f, z) => Array.from({ length: 200 }, (_, i) => { const x = max(w.x * 1e-6, w.x * (i / 199) ** 2); return [x, f(x)]; }).filter(([, g]) => abs(g) <= w.y).map(([x, g]) => at(x, g, z));
    const key = `${s.Q},${s.T}`;
    if (h.key !== key || model !== h.was) {
      h.key = key;
      h.was = model;
      h.cost.draw(run((x) => costAndGain(x, s.Q, s.T).cost, 0.05));
      h.gain.draw(run((x) => costAndGain(x, s.Q, s.T).gain, 0.05));
      h.sum.draw(run((x) => freeEnergy(x, s.Q, s.T), 0.08));
    }
    h.zero.draw([[map.X(0), map.Y(0), 0.03], [map.at.x[1], map.Y(0), 0.03]]);
    h.dot.position.set(...at(c.now, max(-w.y, min(w.y, c.g)), 0.3));
    h.hot.position.set(HEAT.x, heatY(s.T), 0.2);
    h.mercury.draw([[HEAT.x, HEAT.y[0], 0.05], [HEAT.x, heatY(s.T), 0.05]]);
    h.pick.visible = h.heat.visible = !ctx.blind;

    if (h.empty !== c.empty) {
      h.empty = c.empty;
      const gone = new Set(ORDER.slice(0, c.empty));
      const rings = [];
      for (let i = 0; i < SITES + 2 * NX; i++) {
        const k = i - SITES;
        const on = k < 0 ? !gone.has(i) : k < c.empty;
        const [x, y] = siteAt(i);
        mat.makeScale(on ? 1 : 0, on ? 1 : 0, on ? 1 : 0).setPosition(x, y, 0);
        h.atoms.setMatrixAt(i, mat);
        h.atoms.setColorAt(i, k < 0 ? ink.sheet : ink.top);
        if (k < 0 && !on) rings.push(Array.from({ length: 15 }, (_, j) => [x + 0.08 * Math.cos((j * Math.PI) / 7), y + 0.08 * Math.sin((j * Math.PI) / 7), 0.05]));
      }
      h.atoms.instanceMatrix.needsUpdate = true;
      h.atoms.instanceColor.needsUpdate = true;
      h.holes.draw(...rings);
    }

    const put = (t, words, x, y, on = true) => { stage.say(t, words); t.position.set(x, y, 0.4); stage.show(t, on); };
    put(tags.T, `${fig(s.T)} K`, HEAT.x + 0.1, HEAT.y[1] + 0.3);
    const [X, Yd] = h.dot.position.toArray();
    put(tags.c, oneIn(max(c.now, 1e-99)), min(2.2, X + 0.3), Yd - 0.33, c.now > 0);
    put(tags.cost, 'cost of the empty sites', model ? 1.3 : 0.1, 2.95);
    put(tags.gain, 'gain from disorder', model ? 0.9 : -0.3, 0.92);
    put(tags.sum, 'sum', map.X(0.86 * map.goal.x[1]), map.Y(freeEnergy(0.86 * w.x, s.Q, s.T) / uy) - 0.24);
    put(tags.sheet, c.empty ? `${c.empty} of these ${SITES} sites empty` : c.sheets < 2 ? 'None empty here' : `One empty in ${commas(Number(c.sheets.toPrecision(2)))} such sheets`, 0.55, LOW + (NY + (c.empty > NX ? 2 : c.empty ? 1 : 0)) * GAP + 0.1, s.f > 0);
    put(tags.hint, 'Drag the red bead', HEAT.x + 1.25, HEAT.y[0] - 0.05, h.offered && !ctx.blind);
    return [];
  },
  law: () => [String.raw`g=\textcolor{#fc6255}{cQ}+\textcolor{#58c4dd}{kT\,[c\ln c+(1-c)\ln(1-c)]}`, String.raw`c^*=\frac{1}{1+e^{Q/kT}}\approx e^{-Q/kT}`],
  liveRows(s, c) {
    return total('lowest at', oneIn(c.c)) + term('sites empty now', c.now > 0 ? oneIn(c.now) : 'none', CSS.yellow)
      + term('Q ÷ kT', fig(s.Q / (KB * s.T))) + term('cost, each site', c.now > 0 ? `${sci(c.cost, 2)} eV` : '0', CSS.red) + term('gain, each site', c.now > 0 ? `${sci(-c.gain, 2)} eV` : '0', CSS.blue)
      + (cheap(s) ? '' : term('in 1 cm³ of copper', sci(c.perCm3, 2)));
  },
  coach(s, c) {
    if (s.f < 0.95) return { title: 'Too few are empty', body: 'The curve still slopes down to the right. One more empty site gives more disorder than it costs, so atoms keep leaving for the edge.' };
    if (s.f > 1.05) return { title: 'Too many are empty', body: 'Past the lowest point each new empty site costs more than its disorder gives back. Left alone, atoms move back in. A hot metal cooled fast has no time for that, and keeps too many.' };
    if (cheap(s)) return { title: 'The lowest point has some sites empty', body: `At ${fig(s.T)} K the sheet rests with ${oneIn(c.c)} empty. A perfect sheet would have more energy, not less. This crystal is a model: its empty sites cost far less than in a metal.` };
    if (s.T < 400) return { title: 'Cold: hardly any, but not none', body: `At ${fig(s.T)} K about ${oneIn(c.c)} is empty. In 1 cm³ of copper that is still ${sci(c.perCm3, 2)} of them. At any temperature above absolute zero the lowest point is not at zero.` };
    return { title: 'Rare, and still enough', body: `At ${fig(s.T)} K about ${oneIn(c.c)} is empty. That is too few to draw, and enough to let atoms trade places: ${sci(c.perCm3, 2)} in each cm³ of copper. The model leaves out how an empty site loosens its neighbours, which raises the number a few times.` };
  },
});

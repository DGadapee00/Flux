/**
 * Crystal: one cell of a metal, solid, with every atom cut where the cell ends. The learner turns it and swells the
 * atoms until they touch. In the plane scenarios three handles set where a plane meets the cell's axes, and its
 * Miller indices are one over those.
 *
 * Shows that metals do not all pack as tightly as they can: BCC iron fills 68% of space, FCC copper 74%. And that a
 * plane's indices give both how far apart its layers are and how closely atoms sit on it. The packing is checked by
 * counting grid points inside atoms, and the planes with vectors (packages/subjects/src/matsci/crystal.js).
 */
import { STRUCTURES, crystal, cutCell, packingByGrid, plane, planeByVectors } from '@flux/subjects/matsci/crystal.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createCell, edges, place } from '../scene/cell.js';
import { defineScene, mover, term, total } from '../scene/lab.js';
import { fig } from '../ui/format.js';

const { abs, max, min, round, sqrt } = Math;
/** Atomic radius (nm), molar mass (g/mol), own structure and measured density (g/cm³). */
export const MATERIALS = {
  po: { name: 'Polonium', R: 0.168, A: 209.0, own: 'sc', rho: 9.196 },
  fe: { name: 'Iron', R: 0.1241, A: 55.85, own: 'bcc', rho: 7.874 },
  cu: { name: 'Copper', R: 0.1278, A: 63.55, own: 'fcc', rho: 8.96 },
  al: { name: 'Aluminum', R: 0.1431, A: 26.98, own: 'fcc', rho: 2.7 },
  mg: { name: 'Magnesium', R: 0.1604, A: 24.31, own: 'hcp', rho: 1.738 },
};
const pack = { mode: 'pack', grow: 1, h: 1, k: 1, l: 1, slide: 1, show: { whole: false }, given: '' };
const cut = { ...pack, mode: 'plane' };
const scenarios = [
  { id: 'cu', short: 'Copper', name: 'Copper: face-centred cubic', material: 'cu', structure: 'fcc', ...pack },
  { id: 'fe', short: 'Iron', name: 'Iron: body-centred cubic', material: 'fe', structure: 'bcc', ...pack },
  { id: 'po', short: 'Polonium', name: 'Polonium: simple cubic', material: 'po', structure: 'sc', ...pack },
  { id: 'mg', short: 'Magnesium', name: 'Magnesium: hexagonal close-packed', material: 'mg', structure: 'hcp', ...pack },
  { id: 'small', name: 'Copper with the atoms at half size', material: 'cu', structure: 'fcc', ...pack, grow: 0.5 },
  { id: 'p111', short: 'Plane in Cu', name: 'A plane in copper', material: 'cu', structure: 'fcc', ...cut },
  { id: 'p110', short: 'Plane in Fe', name: 'A plane in iron', material: 'fe', structure: 'bcc', ...cut, l: 0 },
];

const EDGE = 3.1; // the cube's edge in the picture
const HEX = 1.72;
const FAR = 1.25; // a handle parked here means the plane never meets this axis
const span = (st) => (st === 'hcp' ? HEX : EDGE);
const KEYS = ['h', 'k', 'l'];
const frac = (n) => ['never', '1', '½', '⅓'][n];
const list = (s) => KEYS.map((x) => s[x]);
const name = (s) => `(${list(s).join(' ')})`;

function touching(st, L) {
  const P = (...p) => place(L, p);
  if (st === 'sc') return [P(1, 0, 1), P(1, 1, 1)];
  if (st === 'bcc') return [P(0, 0, 0), P(1, 1, 1)];
  if (st === 'fcc') return [P(1, 0, 0), P(1, 1, 1)];
  const c = (sqrt(8 / 3) * L) / 2;
  return [[-L, c, 0], [L, c, 0]];
}

function build(ctx) {
  const stage = createStage(ctx);
  const cells = Object.fromEntries(Object.keys(STRUCTURES).map((st) => [st, createCell(stage, st, span(st))]));
  const tag = (text, more) => stage.tag(text, { cls: 'part', ...more });
  const flat = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: M.green, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }));
  stage.add(flat);
  const touch = createLines(stage, { color: M.yellow, width: 5, opacity: 1, answer: true });
  touch.o.material.depthTest = false;
  touch.o.renderOrder = 4;
  const knobs = KEYS.map(() => stage.bead(0.14, M.yellow, false));
  // A bead often stands on a corner atom, so it is drawn over everything.
  for (const o of knobs) Object.assign(o.material, { depthTest: false, transparent: true });
  for (const o of knobs) o.renderOrder = 5;
  return {
    stage, cells, flat, touch, knobs, grips: knobs.map((o) => grip(o, 0.36)),
    box: createLines(stage, { color: M.white, width: 2, opacity: 0.8 }), axes: createLines(stage, { color: M.white, width: 1.6, opacity: 0.55 }),
    rim: createLines(stage, { color: M.green, width: 3, opacity: 1 }), family: createLines(stage, { color: M.green, width: 1.4, opacity: 0.5, answer: true }),
    tags: {
      what: tag('', { rank: 9, given: true }), a: tag('', { rank: 7, answer: true }), fill: tag('', { cls: 'part live', rank: 8, answer: true, color: CSS.yellow }),
      hkl: tag('', { cls: 'part live', rank: 9, answer: true, color: CSS.green }), d: tag('', { rank: 7, answer: true, color: CSS.green }), hint: stage.tag('', { cls: 'hint', rank: 3 }),
      axis: KEYS.map((_, i) => tag(['a₁', 'a₂', 'a₃'][i], { rank: 5, given: true })), meets: KEYS.map(() => tag('', { rank: 8, given: true, color: CSS.yellow })),
    },
    offered: true,
  };
}

const swell = mover('grow', { from: 0.5, to: 1, watch: 5 });
const pass = mover('slide', { from: 0, to: 1, watch: 4 });
const by = (s) => (s.mode === 'plane' ? pass : swell);
const VIEWS = {
  cell: { label: 'Cell', dir: [0.62, 0.4, 1], at: [0, -0.1, 0], w: 3.05, h: 3.2 },
  face: { label: 'Face on', flat: true, dir: [0, 0, 1], at: [0, -0.1, 0], w: 2.7, h: 3 },
};

export default defineScene({
  id: 'crystal', exam: 'u1', title: 'Crystal', hint: 'Turn the cell and count the pieces of atom in it. Then open a plane and drag the yellow beads along the edges.', gapLimit: 1e-2, scenarios,
  scene: {
    views: VIEWS,
    hand: {
      parts: (h) => h.grips.map((g, i) => ({ grip: g, axis: 'zxy'[i], i })),
      down(s, h) {
        h.offered = false;
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
        s.slide = 1;
      },
      move(s, h, at, part) {
        const f = at / EDGE + 0.5;
        const n = f > 1.16 ? 0 : min(3, max(1, round(1 / max(f, 0.3))));
        if (KEYS.some((x, i) => (i === part.i ? n : s[x]) > 0)) s[KEYS[part.i]] = n;
      },
    },
  },
  sliders: [
    ['grow', 'Atom size, as a share of touching', [0.5, 1, 0.01], CSS.yellow],
    ['h', 'First index h', [0, 3, 1]], ['k', 'Second index k', [0, 3, 1]], ['l', 'Third index l', [0, 3, 1]],
  ],
  hidden: (s, key) => (key === 'grow') === (s.mode === 'plane'),
  set(s, key, v) {
    if (key === 'grow') { s.grow = v; s.run.playing = false; return; }
    if (KEYS.some((x) => (x === key ? v : s[x]) > 0)) s[key] = v;
    s.slide = 1;
  },
  switches: [['whole', 'Full atoms']],
  note: 'Atoms are drawn as hard balls, cut where the cell ends. Blue atoms sit at the corners and gold ones between. They are the same element. In the plane scenarios they are drawn small, to let the plane show. Full atoms fills in the ones on the plane.',
  // Play swells the atoms until they touch, or carries a plane from the corner to the next one of its family.
  moves: true,
  ...Object.fromEntries(['pace', 'begin', 'seek', 'replay'].map((f) => [f, (s) => by(s)[f](s)])),
  tick: (dt, s) => by(s).tick(dt, s),
  sweep: (s) => (s.mode === 'plane' ? { key: 'slide', lo: 0, hi: 1 } : { key: 'grow', lo: 0.5, hi: 1 }),
  compute(s) {
    const m = MATERIALS[s.material];
    const c = crystal({ structure: s.structure, R: m.R, A: m.A, grow: s.grow });
    const own = s.structure === m.own;
    const p = s.structure === 'hcp' ? null : plane({ structure: s.structure, a: c.a, h: s.h, k: s.k, l: s.l });
    return { ...c, name: m.name, R: m.R, own, measured: own ? m.rho : null, off: own ? (c.density - m.rho) / m.rho : null, plane: p, hkl: name(s) };
  },
  verify(s, c) {
    const grid = abs(packingByGrid(s.structure, c.R, s.grow) - c.apf) / c.apf;
    if (!c.plane) return grid;
    const two = planeByVectors({ structure: s.structure, a: c.a, h: s.h, k: s.k, l: s.l });
    return max(grid, abs(two.d - c.plane.d) / c.plane.d, abs(two.perArea - c.plane.perArea) / c.plane.perArea);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags } = h;
    const L = span(s.structure);
    const cutting = s.mode === 'plane';
    for (const [st, o] of Object.entries(h.cells)) o.group.visible = st === s.structure;
    const cell = h.cells[s.structure];
    const r = (c.r / c.a) * L;
    cell.size(cutting ? 0.17 : r, cutting || s.show.whole);
    const full = cutting && s.show.whole;
    h.box.draw(...edges(s.structure, L));
    const put = (t, words, at, on = true) => { stage.say(t, words); t.position.set(...at); stage.show(t, on); };

    // Planes. The one that moves is hx + ky + lz = slide.
    const n = list(s);
    const on = (at) => abs(at[0] * n[0] + at[1] * n[1] + at[2] * n[2] - s.slide) < 0.012;
    if (cutting) cell.light(on, full ? c.R / c.a * L / 0.17 : 1.45);
    const poly = cutting ? cutCell(...n, max(1e-4, s.slide)).map((p) => place(L, p)) : [];
    h.flat.visible = poly.length > 2;
    if (h.flat.visible) {
      const q = [];
      for (let i = 1; i < poly.length - 1; i++) q.push(...poly[0], ...poly[i], ...poly[i + 1]);
      h.flat.geometry.setAttribute('position', new THREE.Float32BufferAttribute(q, 3));
      h.flat.geometry.computeBoundingSphere();
    }
    h.rim.draw(...(poly.length ? [[...poly, poly[0]]] : []));
    const others = [];
    if (cutting) for (let t = 0; t <= n[0] + n[1] + n[2]; t++) { const p = t === 1 ? [] : cutCell(...n, t).map((q) => place(L, q)); if (p.length) others.push([...p, p[0]]); }
    h.family.draw(...others);
    const axis = (i, f) => { const p = [0, 0, 0]; p[i] = f; return place(L, p); };
    h.axes.draw(...(cutting ? [0, 1, 2].map((i) => [axis(i, 0), axis(i, 1.38)]) : []));
    KEYS.forEach((x, i) => {
      const f = s[x] ? 1 / s[x] : FAR;
      h.knobs[i].visible = cutting;
      h.knobs[i].position.set(...axis(i, f));
      h.grips[i].visible = cutting && !ctx.blind;
      const p = axis(i, f);
      const aside = [[-0.36, 0.1, 0], [0, -0.3, 0], [-0.42, 0, 0]][i];
      put(tags.meets[i], frac(s[x]), p.map((v, j) => v + aside[j]), cutting);
      put(tags.axis[i], ['a₁', 'a₂', 'a₃'][i], axis(i, 1.48), cutting);
    });

    const touch = !cutting && s.grow > 0.995;
    h.touch.draw(...(touch ? [touching(s.structure, L)] : []));
    const low = s.structure === 'hcp' ? -(sqrt(8 / 3) * L) / 2 : -L / 2;
    const front = s.structure === 'hcp' ? L * 0.87 : L / 2;
    put(tags.what, `${c.name}, ${STRUCTURES[s.structure].name.toLowerCase()}`, [cutting ? 1.5 : 0, 2.55, 0]);
    put(tags.a, `a = ${c.a.toPrecision(4)} nm`, [0, low - 0.42, front], !cutting);
    put(tags.fill, `${touch ? 'touching: ' : ''}${fig(round(1000 * c.apf) / 10)}% full`, [0, low - 0.88, front], !cutting);
    put(tags.hkl, `plane ${c.hkl}`, [0, low - 0.66, front], cutting);
    put(tags.d, c.plane ? `layers ${fig(c.plane.d)} nm apart` : '', [0, low - 1.12, front], cutting);
    put(tags.hint, 'Drag a yellow bead', [0.3, low - 1.55, front], cutting && h.offered && !ctx.blind);
    return [];
  },
  law: (s) => (s?.mode === 'plane'
    ? [String.raw`(h\,k\,l)=\left(\tfrac{1}{x},\tfrac{1}{y},\tfrac{1}{z}\right)`, String.raw`d=\frac{a}{\sqrt{h^2+k^2+l^2}}`]
    : [String.raw`\text{filled}=\frac{N\,\tfrac43\pi R^3}{a^3},\quad \rho=\frac{NA}{a^3N_A}`]),
  liveRows(s, c) {
    if (s.mode === 'plane') {
      return total('plane', c.hkl, CSS.green) + term('meets the axes at', list(s).map(frac).join(', ')) + term('cell edge a', `${c.a.toPrecision(4)} nm`)
        + term('spacing d', `${fig(c.plane.d)} nm`, CSS.green) + term('atoms on it', `${fig(c.plane.perArea)} per nm²`);
    }
    const shares = { sc: '8 × ⅛ = 1', bcc: '8 × ⅛ + 1 = 2', fcc: '8 × ⅛ + 6 × ½ = 4', hcp: '12 × ⅙ + 2 × ½ + 3 = 6' }[s.structure];
    return total('space filled', `${fig(round(1000 * c.apf) / 10)}%`) + term('atoms in the cell', shares) + term('nearest neighbours', c.coordination)
      + term('cell edge a', `${c.a.toPrecision(4)} nm`) + term('density', `${fig(c.density)} g/cm³`) + (c.own ? term('measured density', `${fig(c.measured)} g/cm³`) : '');
  },
  coach(s, c) {
    if (s.mode === 'plane') {
      const best = (s.structure === 'fcc' && c.hkl === '(1 1 1)') || (s.structure === 'bcc' && KEYS.filter((x) => s[x] === 1).length === 2 && KEYS.some((x) => s[x] === 0));
      const zero = KEYS.some((x) => s[x] === 0) ? ' An index of 0 means the plane runs along that axis and never meets it.' : '';
      return { title: best ? 'The closest-packed plane' : 'One over where it meets the axes', body: `The plane meets the axes at ${list(s).map(frac).join(', ')} of an edge. One over those gives ${c.hkl}.${zero} Its layers are ${fig(c.plane.d)} nm apart${best ? `. No other plane here holds more atoms on each nm², ${fig(c.plane.perArea)}. Metals slip on planes like this` : ''}.` };
    }
    if (s.grow < 0.995) return { title: 'Not touching yet', body: `The cell keeps its size while the atoms swell. At ${fig(100 * s.grow)}% of the touching radius they fill ${fig(round(1000 * c.apf) / 10)}% of it. Volume goes as the cube of the radius.` };
    const fits = c.own ? ` That gives a density within ${fig(max(0.1, round(abs(1000 * c.off)) / 10))}% of the measured one.` : '';
    if (s.structure === 'bcc') return { title: 'Not as tight as it can be', body: `The atoms touch along the body diagonal and leave gaps along the edges, so ${fig(round(1000 * c.apf) / 10)}% is filled. Iron takes this structure at room temperature anyway: its bonding decides, and not packing alone.${fits}` };
    if (s.structure === 'hcp') return { title: 'As tight as FCC', body: `The atoms fill ${fig(round(1000 * c.apf) / 10)}% of the space, the same as FCC, with the close-packed layers stacked in another order. The three gold atoms lean out of the prism. Atoms of the next cells lean in by as much, so they count as three whole ones.${fits}` };
    return { title: `Touching ${c.touch}`, body: `That fixes the cell edge at ${fig(c.a)} nm, and the atoms fill ${fig(round(1000 * c.apf) / 10)}% of the space.${fits} Real atoms are not hard balls, and their size shifts a little with the structure.` };
  },
});

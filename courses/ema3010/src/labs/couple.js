/**
 * Galvanic: steel joined to copper under water, eaten away over the years, under its corrosion rate against the areas of
 * the two. The learner drags the joint and changes how much there is of each.
 *
 * Shows that a small piece of steel beside a large piece of copper goes fast, because it has to feed the whole copper
 * surface with electrons. The balance of currents is checked by halving on the net current, and the depth by counting
 * the charge (packages/subjects/src/matsci/galvanic.js).
 */
import { galvanicClosed, galvanicNumeric, mmPerYear } from '@flux/subjects/matsci/galvanic.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, mover, term, total } from '../scene/lab.js';
import { fig } from '../ui/format.js';

const { abs, log10, max, min } = Math;
const scenarios = [
  { id: 'equal', short: 'Equal areas', name: 'Equal areas of steel and copper', lr: 0, yr: 10, goal: 10 },
  { id: 'rivet', short: 'Steel rivet', name: 'A steel rivet in a copper sheet, 1 to 100', lr: 2, yr: 3, goal: 6 },
  { id: 'scratch', short: 'A scratch', name: 'Painted steel with a scratch, 1 to 1000', lr: 3, yr: 0.6, goal: 1 },
  { id: 'bigsteel', short: 'Copper fitting', name: 'A copper fitting on a steel tank, 100 to 1', lr: -2, yr: 10, goal: 10 },
];
const X = [-2.6, 3.15];
const SPAN = X[1] - X[0];
const [FLOOR, TOP, WATER] = [-2.95, -2.05, -0.72];
const PLATE = 6; // mm thick
const PER = (TOP - FLOOR) / PLATE;
const [SPARKS, IONS] = [16, 14];
const YEARS = 10;
const joint = (r) => X[0] + max(0.045, min(SPAN - 0.045, SPAN / (1 + r)));
/** A small loss reads better in µm. */
const size = (mm) => (mm < 0.01 ? `${fig(1000 * mm)} µm` : `${fig(mm)} mm`);
const ago = (yr) => (yr < 1 ? `${fig(12 * yr)} months` : `${fig(yr)} years`);

function build(ctx) {
  const stage = createStage(ctx);
  const map = createWindow(stage, { x: { name: 'copper area to steel area', unit: '', at: X, bare: true }, y: { name: 'steel lost', unit: 'mm a year', at: [0.72, 3.1], bare: true } });
  const line = (o) => createLines(stage, { most: 160, ...o });
  const tag = (text, more) => stage.tag(text, { cls: 'part', ...more });
  const [dot, hold] = [stage.bead(0.13, M.yellow), stage.bead(0.13, M.yellow)];
  const slab = (color, opacity = 1) => stage.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity })));
  const drops = (n, color, r) => Array.from({ length: n }, () => stage.add(new THREE.Mesh(new THREE.CircleGeometry(r, 14), new THREE.MeshBasicMaterial({ color })), true));
  return {
    stage, map, dot, hold, pick: grip(dot, 0.42), turn: grip(hold, 0.42), water: slab(M.blue, 0.13), steel: slab(0x7d858c), copper: slab(0xb8713c), sparks: drops(SPARKS, M.yellow, 0.045), ions: drops(IONS, M.red, 0.055),
    curve: line({ color: M.red, width: 3.2, opacity: 1, answer: true }), was: line({ color: M.white, width: 1.6, opacity: 0.6 }),
    ticks: [...[[-2, '1 : 100'], [0, '1 : 1'], [2, '100 : 1']].map(([v, t]) => ({ v, axis: 'x', o: stage.tag(t, { cls: 'tick', rank: 3 }) })), ...[[-2, '0.01'], [-1, '0.1'], [0, '1'], [1, '10']].map(([v, t]) => ({ v, axis: 'y', o: stage.tag(t, { cls: 'tick', rank: 3 }) }))],
    tags: {
      now: tag('', { cls: 'part live', rank: 9, answer: true, color: CSS.yellow }), steel: tag('steel', { rank: 7, given: true }), copper: tag('copper', { rank: 7, given: true }), year: tag('', { rank: 8, answer: true }),
      ions: tag('iron goes into the water', { rank: 5, answer: true, color: CSS.red }), sparks: tag('electrons', { rank: 4, answer: true, color: CSS.yellow }), hint: stage.tag('', { cls: 'hint', rank: 3 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'couple', exam: 'u5', title: 'Galvanic', hint: 'Drag the yellow bead at the joint and change how much is steel. Watch how fast the steel goes.', gapLimit: 2e-3, scenarios,
  scene: {
    views: { tank: { label: 'Tank', flat: true, dir: [0, 0, 1], at: [0, -0.05, 0], w: 3.62, h: 3.72 } },
    hand: {
      parts: (h) => [{ grip: h.turn, axis: 'x', joint: true }, { grip: h.pick, axis: 'x' }],
      down(s, h) {
        h.offered = false;
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
      },
      move(s, h, at, part) {
        const share = min(0.99, max(0.001, (at - X[0]) / SPAN));
        s.lr = min(3, max(-2, part.joint ? log10((1 - share) / share) : h.map.inv('x', at)));
      },
    },
  },
  sliders: [
    ['lr', 'Copper area ÷ steel area', [-2, 3, 0.01], CSS.yellow, 1],
    ['yr', 'Years in the water', [0, YEARS, 0.1]],
  ],
  set(s, key, v) {
    s[key] = v;
    s.run.playing = false;
  },
  note: 'Both plates are 6 mm thick. Their widths are to scale down to a sliver. The two reactions follow model lines for iron dissolving and for oxygen on copper. In still water oxygen arrives slowly and sets its own limit, which this leaves out. The steel is shown going evenly, and real attack is worst close to the joint.',
  ...mover('yr', { from: 0, to: (s) => s.goal, watch: 8 }),
  sweep: () => ({ key: 'lr', lo: -2, hi: 3 }),
  compute(s) {
    const c = galvanicClosed(s);
    return { ...c, equal: galvanicClosed({ lr: 0 }).rate, depth: min(PLATE, c.rate * s.yr), lasts: PLATE / c.rate, through: c.rate * s.yr >= PLATE };
  },
  verify(s, c) {
    const n = galvanicNumeric(s);
    return max(abs(n.ia - c.ia) / c.ia, abs(mmPerYear('iron', n.ia) - c.rate) / c.rate);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, map, tags } = h;
    map.fit({ x: [-2, 3], y: [-2.7, 1.2] });
    map.face(ctx);
    const P = (a, b, z = 0.08) => [map.X(a), map.Y(b), z];
    const put = (t, words, x, y, on = true) => { stage.say(t, words); t.position.set(x, y, 0.5); stage.show(t, on); };
    for (const { v, axis, o } of h.ticks) { o.position.set(...(axis === 'x' ? [map.X(v), map.at.y[0] - 0.32, 0] : [X[0] - 0.36, map.Y(v), 0])); stage.show(o, true); }
    h.curve.draw(Array.from({ length: 51 }, (_, i) => { const lr = -2 + i / 10; return P(lr, log10(galvanicClosed({ lr }).rate)); }));
    h.dot.position.set(...P(s.lr, log10(c.rate), 0.3));

    const J = joint(c.r);
    const lost = ctx.blind ? 0 : c.depth * PER;
    const lay = (o, x0, x1, y0, y1, z) => { o.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); o.scale.set(max(1e-4, x1 - x0), max(1e-4, y1 - y0), 1); };
    lay(h.water, X[0], X[1], FLOOR, WATER, 0);
    lay(h.steel, X[0], J, FLOOR, TOP - lost, 0.05);
    lay(h.copper, J, X[1], FLOOR, TOP, 0.05);
    h.was.draw([[X[0], TOP, 0.12], [J, TOP, 0.12]], [[J, FLOOR, 0.12], [J, TOP, 0.12]]);
    h.hold.position.set(J, TOP, 0.4);
    // Electrons run through the metal from steel to copper. Iron leaves the steel's face, as fast as the picture can show.
    const phase = s.yr * 1.3;
    const going = !ctx.blind && !c.through;
    h.sparks.forEach((o, i) => { const u = (i / SPARKS + phase * 0.35) % 1; o.visible = going; o.position.set(X[0] + 0.06 + u * (SPAN - 0.12), FLOOR + 0.22 + 0.07 * (i % 2), 0.2); });
    h.ions.forEach((o, i) => { const u = (i / IONS + phase * 0.5) % 1; const x = X[0] + (J - X[0]) * ((i * 0.618) % 1); o.visible = going; o.position.set(max(X[0] + 0.07, x + 0.12 * u * ((i % 3) - 1)), TOP - lost + 0.08 + u * 0.85, 0.2); });
    h.pick.visible = h.turn.visible = !ctx.blind;

    const [Xd, Yd] = h.dot.position.toArray();
    put(tags.now, `${size(c.rate)} a year`, Xd > -1.3 ? Xd - 1.25 : Xd + 0.9, min(2.9, Yd + 0.3));
    put(tags.steel, 'steel', max(-2.4, (X[0] + J) / 2), FLOOR - 0.22);
    put(tags.copper, 'copper', min(2.8, (J + X[1]) / 2), FLOOR - 0.22);
    put(tags.year, c.through ? `eaten through after ${ago(c.lasts)}` : `after ${ago(s.yr)}: ${size(c.depth)} gone`, 0.5, WATER + 0.2);
    put(tags.ions, 'iron goes into the water', max(-1.5, min(1.8, J < -1 ? J + 1.5 : (X[0] + J) / 2)), WATER - 0.28, going);
    put(tags.sparks, 'electrons', max(-0.6, min(2.6, (J + X[1]) / 2)), FLOOR + 0.55, going && J < 1.4);
    put(tags.hint, 'Drag the joint', min(2.3, J + 0.85), TOP + 0.35, h.offered && !ctx.blind);
    return [];
  },
  law: () => [String.raw`A_\text{Fe}\,i_\text{Fe}=A_\text{Cu}\,i_\text{Cu}`, String.raw`i=i_0\,10^{(E-E_0)/b}`],
  liveRows(s, c) {
    return total('steel lost', `${size(c.rate)} a year`) + term('copper area ÷ steel area', fig(c.r), CSS.yellow) + term('against equal areas', `${fig(c.rate / c.equal)} times`) + term('current from the steel', `${fig(c.ia)} A/m²`)
      + term('the pair settles at', `${fig(c.E)} V`) + term('6 mm lasts', ago(c.lasts), CSS.red);
  },
  coach(s, c) {
    if (c.through) return { title: 'Eaten through', body: `The steel was gone after ${ago(c.lasts)}. The copper lost nothing. It only gave oxygen a place to take electrons.` };
    if (c.r > 5) return { title: 'A little steel feeds a lot of copper', body: `Oxygen takes electrons all over the copper, and every one comes from the steel. With ${fig(c.r)} times as much copper, each patch of steel goes ${fig(c.rate / c.equal)} times as fast as at equal areas. A scratch in painted steel is the same picture.` };
    if (c.r < 0.2) return { title: 'The loss is spread thin', body: `There is little copper for oxygen to work on, and ${fig(1 / c.r)} times as much steel to share the loss. At ${size(c.rate)} a year the plate outlasts its owner.` };
    return { title: 'A cell with no battery', body: `Steel gives up electrons more easily than copper, so they run from steel to copper through the joint. Iron goes into the water to pay for them, ${size(c.rate)} a year.` };
  },
});

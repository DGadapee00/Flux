/**
 * Grain size: a section of a metal drawn to scale, under the Hall–Petch line. The learner shrinks the grain in the
 * middle by its width, and all the others with it.
 *
 * Shows that grain boundaries make a metal stronger, because slip stops at each one, and that the strength goes as one
 * over the root of the grain size. The axis is spaced that way, so the relation is a straight line. The strength is
 * checked by raising the stress until the pile-up at a boundary pushes slip through it
 * (packages/subjects/src/matsci/hallpetch.js).
 */
import { METALS, yieldAt, yieldBySearch } from '@flux/subjects/matsci/hallpetch.js';
import { createGrains } from '@flux/subjects/matsci/grains.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { CSS, M, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, mover, term, total } from '../scene/lab.js';
import { createFace, ink } from '../scene/section.js';
import { fig } from '../ui/format.js';

const { abs, max, min, round, sqrt } = Math;
const [DLO, DHI] = [5, 250];
/** `fine` is 1/√d, with d in micrometres. */
const of = (d) => 1 / sqrt(d);
const scenarios = [
  { id: 'coarse', short: 'Steel, 100 µm', name: 'Mild steel with 100 µm grains', metal: 'steel', fine: of(100) },
  { id: 'fine', short: 'Steel, 10 µm', name: 'Mild steel with 10 µm grains', metal: 'steel', fine: of(10) },
  { id: 'titanium', short: 'Titanium', name: 'Titanium with 40 µm grains', metal: 'titanium', fine: of(40) },
  { id: 'copper', short: 'Copper', name: 'Copper with 50 µm grains', metal: 'copper', fine: of(50) },
];
const CUT = { x: [-2.95, 3.2], y: [-3.35, -0.72], nx: 420, ny: 180 };
const WIDE = 300;
const UNIT = (CUT.x[1] - CUT.x[0]) / WIDE;
const MID = [(CUT.x[0] + CUT.x[1]) / 2, (CUT.y[0] + CUT.y[1]) / 2];
const [REST, REST2, DARK] = [ink(M.blue, 0x0b1a24, 0.66), ink(M.blue, 0x0b1a24, 0.42), ink(M.blue, 0x05090c, 0.94)];
const [MINE, LINE] = [ink(M.gold, 0x000000, 0.3), ink(M.gold, 0x000000, 0.85)];
const mix = (a, b, f) => a.map((v, i) => v + f * (b[i] - v));

function build(ctx) {
  const stage = createStage(ctx);
  const map = createWindow(stage, { x: { name: 'grain size d, spaced by one over √d', unit: 'µm', at: [-2.6, 3.15], bare: true, step: 0.1 }, y: { name: 'yield strength', unit: 'MPa', at: [0.62, 3.1], step: 100 } });
  map.fit({ x: [0, 0.46], y: [0, 450] }, true);
  for (const d of [250, 50, 20, 10, 7, 5]) stage.tag(String(d), { cls: 'tick', rank: 5, x: map.X(of(d)), y: map.at.y[0] - 0.32 });
  const line = (o) => createLines(stage, { most: 40, ...o });
  const tag = (text, more) => stage.tag(text, { cls: 'part', ...more });
  const [dot, end] = [stage.bead(0.13, M.yellow), stage.bead(0.13, M.yellow, false)];
  return {
    stage, map, dot, end, pick: grip(dot, 0.42), hold: grip(end, 0.42), grains: createGrains(CUT.nx, CUT.ny, WIDE), metal: createFace(stage, CUT),
    mine: line({ color: M.white, width: 3.4, opacity: 1, answer: true }), others: line({ color: M.grey, width: 1.8, opacity: 0.7, answer: true }), base: line({ color: M.blue, width: 1.6, opacity: 0.8, answer: true }),
    across: line({ color: M.yellow, width: 3.4, opacity: 1 }), rise: line({ color: M.gold, width: 3, opacity: 1, answer: true }),
    tags: {
      now: tag('', { cls: 'part live', rank: 9, answer: true, color: CSS.yellow }), d: tag('', { cls: 'part live', rank: 8, given: true, color: CSS.yellow }),
      name: tag('', { rank: 7, given: true }), base: tag('', { rank: 6, answer: true, color: CSS.blue }), hint: stage.tag('', { cls: 'hint', rank: 3 }),
      others: [0, 1].map(() => tag('', { rank: 4, answer: true })),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'grain', exam: 'u6', title: 'Grain size', hint: 'Drag the yellow bead to shrink the grain in the middle, and all the others with it. Then try another metal.', gapLimit: 1e-8, scenarios,
  scene: {
    views: { section: { label: 'Section', flat: true, dir: [0, 0, 1], at: [0, -0.05, 0], w: 3.62, h: 3.72 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'x', width: true }, { grip: h.pick, axis: 'x' }],
      down(s, h) {
        h.offered = false;
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
      },
      move(s, h, at, part) {
        const d = part.width ? (2 * (at - MID[0])) / UNIT : 1 / max(1e-3, h.map.inv('x', at)) ** 2;
        s.fine = of(min(DHI, max(DLO, d)));
      },
    },
  },
  sliders: [['d', 'Grain size d (µm)', [DLO, DHI, 1], CSS.yellow]],
  get: (s) => Number((1 / s.fine ** 2).toPrecision(3)),
  set(s, key, v) {
    s.fine = of(v);
    s.run.playing = false;
  },
  note: 'The section is a drawing, 300 µm across. The size of the grains is to scale. The lines in them are the slip lines, and only a few are drawn. Real grains have a spread of sizes, and d is their average.',
  // Play makes the grains finer.
  ...mover('fine', { from: of(DHI), to: (s) => scenarios.find((x) => x.id === s.scenarioId)?.fine ?? of(10), watch: 7 }),
  sweep: () => ({ key: 'fine', lo: of(DHI), hi: of(DLO) }),
  compute(s) {
    const d = 1 / s.fine ** 2;
    const { s0, ky, name } = METALS[s.metal];
    const sy = yieldAt({ metal: s.metal, dum: d });
    return { d, dum: d, sy, s0, ky, name, extra: sy - s0, crossed: 1000 / d };
  },
  verify: (s, c) => abs(yieldBySearch({ metal: s.metal, dum: c.d }) - c.sy) / c.sy,
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, map, tags } = h;
    map.face(ctx);
    const P = (x, y, z = 0.08) => [map.X(x), map.Y(y), z];
    const lineOf = (m) => { const top = min(0.455, (445 - m.s0) / (m.ky * 1e3)); return [P(0, m.s0), P(top, m.s0 + m.ky * 1e3 * top)]; };
    const rest = Object.entries(METALS).filter(([id]) => id !== s.metal);
    h.mine.draw(lineOf(METALS[s.metal]));
    h.others.draw(...rest.map(([, m]) => lineOf(m)));
    h.base.draw([P(0, c.s0), P(s.fine, c.s0)]);
    h.rise.draw([P(s.fine, c.s0, 0.1), P(s.fine, c.sy, 0.1)]);
    h.dot.position.set(...P(s.fine, c.sy, 0.3));
    const half = (c.d * UNIT) / 2;
    h.across.draw([[MID[0] - half, MID[1], 0.2], [MID[0] + half, MID[1], 0.2]]);
    h.end.position.set(MID[0] + half, MID[1], 0.3);
    h.pick.visible = h.hold.visible = !ctx.blind;
    if (!ctx.blind) {
      const key = c.d.toFixed(2);
      if (h.cutKey !== key) {
        h.cutKey = key;
        h.grains.even({ d: c.d, step: 7 });
        const { mid, tone, ink: dark } = h.grains;
        h.metal.paint(key, (k) => (mid[k] ? mix(MINE, LINE, dark[k]) : mix(mix(REST, REST2, tone[k]), DARK, dark[k])));
      }
    }
    const put = (t, words, x, y, on = true) => { stage.say(t, words); t.position.set(x, y, 0.4); stage.show(t, on); };
    const [X, Y] = h.dot.position.toArray();
    put(tags.now, `${fig(c.sy)} MPa`, X > 1.6 ? X - 0.75 : X + 0.1, Y + 0.32);
    put(tags.d, `${fig(c.d)} µm`, MID[0], MID[1] + (c.d < 60 ? 0.42 : 0.24));
    put(tags.name, c.name.toLowerCase(), -1.95, 2.85);
    put(tags.base, 'inside a grain', max(-1.5, min(1.6, X - 0.9)), map.Y(c.s0) + (c.s0 < 40 ? 0.19 : -0.19), s.fine > 0.18);
    rest.forEach(([, m], i) => { const e = lineOf(m)[1]; put(tags.others[i], m.name.toLowerCase(), min(2.6, e[0] - 0.4), e[1] + (e[1] > 2.9 ? -0.35 : 0.2), abs(e[1] - Y) > 0.5 || X < 1.2); });
    put(tags.hint, 'Drag the yellow bead', min(2.1, MID[0] + half + 0.2), MID[1] - 0.95, h.offered && !ctx.blind);
    return [];
  },
  law: () => [String.raw`\sigma_y=\textcolor{#58c4dd}{\sigma_0}+\frac{k_y}{\sqrt{\textcolor{#f4d345}{d}}}`],
  liveRows(s, c) {
    return total('yields at', `${fig(c.sy)} MPa`) + term('inside a grain, σ₀', `${fig(c.s0)} MPa`, CSS.blue) + term('added by boundaries', `${fig(c.extra)} MPa`, CSS.gold)
      + term('slope k', `${fig(c.ky)} MPa√m`) + term('boundaries met in 1 mm', fig(round(c.crossed)));
  },
  coach(s, c) {
    if (s.metal === 'copper') return { title: 'Copper gains little', body: `Slip passes from grain to grain easily in copper, so its line is the flattest: the boundaries add only ${fig(c.extra)} MPa here. To make copper strong you work it cold instead.` };
    if (c.d > 80) return { title: 'Slip runs a long way', body: `A line of slip crosses ${fig(c.d)} µm before a boundary stops it. Many dislocations queue up behind the first, and together they push hard on the boundary. So the next grain gives way at a low stress, ${fig(c.sy)} MPa.` };
    if (c.d < 8) return { title: 'Fine grains', body: `Slip meets a boundary every ${fig(c.d)} µm. The queues are short, so it takes ${fig(c.sy)} MPa to push slip on. The line cannot go on for ever. Below about 10 nm a grain is too small to hold a queue, and metals get softer again.` };
    return { title: 'Boundaries stop slip', body: `The planes of two grains do not line up, so slip cannot walk across. At ${fig(c.d)} µm the boundaries add ${fig(c.extra)} MPa to the ${fig(c.s0)} MPa that the grain itself needs. To double what they add, make the grains a quarter of the size.` };
  },
});

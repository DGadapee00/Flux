/**
 * Crack: a loaded plate with a crack through it, coloured by its own stress, under the line that says how much pull
 * such a crack can take. The learner drags the crack's tip until it runs.
 *
 * Shows that a crack breaks a plate far below its yield strength, and that its length matters as much as the pull. The
 * colours are the exact elastic solution. K = σ√(πa) is checked by following that stress right up to the tip
 * (packages/subjects/src/matsci/fracture.js).
 */
import { ALLOYS, crackClosed, kNumeric, openingStress } from '@flux/subjects/matsci/fracture.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createArea } from '@flux/shells/scene/parts.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, mover, term, total } from '../scene/lab.js';
import { createFace, ink } from '../scene/section.js';
import { fig } from '../ui/format.js';

const { abs, log2, max, min, round, sqrt } = Math;
/** `wide` is half the width of plate shown, in mm, and `top` the end of the stress axis, in MPa. */
const scenarios = [
  { id: 'holds', short: 'Steel, 5 mm', name: '4340 steel, 5 mm crack, 300 MPa', alloy: 'steel', amm: 5, sigma: 300, wide: 25, top: 1000 },
  { id: 'alu', short: 'Aluminum', name: '7075 aluminum, 10 mm crack, 150 MPa', alloy: 'aluminium', amm: 10, sigma: 150, wide: 25, top: 600 },
  { id: 'safety', short: 'Steel, half yield', name: '4340 at half its yield, 1 mm crack', alloy: 'steel', amm: 1, sigma: 735, wide: 5, top: 1600 },
  { id: 'titanium', short: 'Titanium', name: 'Titanium, 2 mm crack, 600 MPa', alloy: 'titanium', amm: 2, sigma: 600, wide: 10, top: 1200 },
  { id: 'glass', short: 'Window glass', name: 'Window glass, 0.5 mm crack, 15 MPa', alloy: 'glass', amm: 0.5, sigma: 15, wide: 2.5, top: 50 },
];
const CUT = { x: [-2.95, 3.2], y: [-3.05, -0.95], nx: 420, ny: 144 };
const [MX, MY] = [(CUT.x[0] + CUT.x[1]) / 2, (CUT.y[0] + CUT.y[1]) / 2];
const HALF = (CUT.x[1] - CUT.x[0]) / 2;
const LEAST = 0.02; // the shortest crack, as a share of the plate shown

/** Stress over the far pull, as a colour: none is dark, the far pull is blue, and each doubling goes on toward white. */
const RAMP = [[0, ink(M.blue, 0x05090c, 0.9)], [1, ink(M.blue, 0x0b1a24, 0.5)], [1.7, ink(M.gold, 0x1a1208, 0.35)], [2.6, ink(M.yellow)], [4, ink(M.white)]];
const heat = (f) => {
  const u = f < 1 ? max(0, f) : 1 + log2(f);
  for (let i = 1; i < RAMP.length; i++) {
    const [[a, p], [b, q]] = [RAMP[i - 1], RAMP[i]];
    if (u <= b) return p.map((v, k) => v + ((u - a) / (b - a)) * (q[k] - v));
  }
  return RAMP.at(-1)[1];
};
const [GONE, SLACK] = [ink(0x0b0c0f), ink(M.blue, 0x05090c, 0.72)];

function build(ctx) {
  const stage = createStage(ctx);
  const map = createWindow(stage, { x: { name: 'half the crack’s length a', unit: 'mm', at: [-2.6, 3.15] }, y: { name: 'pull', unit: 'MPa', at: [0.62, 3.1] } });
  const line = (o) => createLines(stage, { most: 260, ...o });
  const tag = (text, more) => stage.tag(text, { cls: 'part', ...more });
  const [dot, tip] = [stage.bead(0.13, M.yellow), stage.bead(0.13, M.yellow)];
  const arrows = [1, -1].flatMap((d) => [-1, 0, 1].map((x) => {
    const o = stage.add(new THREE.ArrowHelper(new THREE.Vector3(0, d, 0), new THREE.Vector3(MX + x, d > 0 ? CUT.y[1] + 0.05 : CUT.y[0] - 0.05, 0.1), 0.3, M.white, 0.14, 0.12));
    return o;
  }));
  return {
    stage, map, dot, tip, arrows, pick: grip(dot, 0.42), hold: grip(tip, 0.42), metal: createFace(stage, CUT), runs: createArea(stage, { color: M.red, opacity: 0.16 }),
    edge: line({ color: M.red, width: 3.2, opacity: 1, answer: true }), yields: line({ color: M.white, width: 1.5, opacity: 0.55 }), flaw: line({ color: M.white, width: 3, opacity: 0.9 }),
    tags: {
      now: tag('', { cls: 'part live', rank: 9, answer: true, color: CSS.yellow }), runs: tag('the crack runs', { rank: 6, answer: true, color: CSS.red }), holds: tag('it holds', { rank: 5, answer: true }),
      sy: tag('yield strength', { rank: 5, given: true }), a: tag('', { rank: 8, answer: true, color: CSS.yellow }), pull: tag('', { rank: 7, given: true }), hint: stage.tag('', { cls: 'hint', rank: 3 }),
    },
    offered: true,
  };
}
const least = (s) => LEAST * s.wide;

export default defineScene({
  id: 'griffith', exam: 'u4', title: 'Crack', hint: 'Drag the yellow bead at the crack’s tip and make the crack longer until the plate breaks. Then try a smaller pull.', gapLimit: 1e-5, scenarios,
  scene: {
    views: { plate: { label: 'Plate', flat: true, dir: [0, 0, 1], at: [0, -0.05, 0], w: 3.62, h: 3.72 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'x', tip: true }, { grip: h.pick, axis: 'xy' }],
      down(s, h) {
        h.offered = false;
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
      },
      move(s, h, at, part) {
        const a = part.tip ? ((at - MX) / HALF) * s.wide : h.map.inv('x', at.x);
        s.amm = Number(min(0.98 * s.wide, max(least(s), a)).toPrecision(3));
        if (!part.tip) s.sigma = round(min(s.top, max(s.top / 50, h.map.inv('y', at.y))) / (s.top / 200)) * (s.top / 200);
      },
    },
  },
  sliders: [
    ['amm', 'Half the crack’s length a (mm)', (s) => [0, s.wide, s.wide / 250], CSS.yellow],
    ['sigma', 'Pull σ (MPa)', (s) => [0, s.top, s.top / 200]],
  ],
  set(s, key, v) {
    s[key] = max(v, key === 'amm' ? least(s) : s.top / 50);
    s.run.playing = false;
  },
  note: 'The colours are the stress that pulls the crack open, for a wide plate of an elastic metal. The crack is drawn far wider than it opens. Within a small zone at the tip a metal yields, which this picture leaves out. Toughness values are typical ones.',
  // Play lets the crack grow to the length the scenario gives.
  ...mover('amm', { from: (s) => least(s), to: (s) => scenarios.find((x) => x.id === s.scenarioId)?.amm ?? 5, watch: 6 }),
  sweep: (s) => ({ key: 'amm', lo: least(s), hi: s.wide }),
  compute(s) {
    const c = crackClosed(s);
    return { ...c, share: c.K / c.KIc, name: ALLOYS[s.alloy].name };
  },
  verify: (s, c) => abs(kNumeric(s) - c.K) / c.K,
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, map, tags } = h;
    if (h.was !== s.scenarioId) {
      h.was = s.scenarioId;
      map.fit({ x: [0, s.wide], y: [0, s.top] }, true);
    }
    map.face(ctx);
    const P = (x, y, z = 0.08) => [map.X(x), map.Y(y), z];
    const [hi, lo] = [map.at.y[1], s.wide / 200];
    // The line where K reaches the toughness, and the side of it where the crack runs.
    const most = (a) => (1000 * c.KIc) / sqrt(1000 * Math.PI * a);
    const from = max(lo, ((c.KIc / s.top) ** 2 / Math.PI) * 1000);
    const at = (u) => from + (s.wide - from) * u * u;
    h.edge.draw(Array.from({ length: 121 }, (_, i) => P(at(i / 120), most(at(i / 120)))));
    h.runs.draw((u) => { const x = from + (s.wide - from) * u * u; return [map.X(x), map.Y(most(x)), hi, 0.02]; });
    h.yields.draw(...(c.sy && c.sy < s.top ? Array.from({ length: 30 }, (_, i) => [P((s.wide * i) / 30, c.sy, 0.04), P((s.wide * (i + 0.55)) / 30, c.sy, 0.04)]) : []));
    h.dot.position.set(...P(s.amm, min(s.sigma, s.top), 0.3));

    // The plate. Once the crack runs it crosses the whole plate, and the two halves carry nothing.
    const a = (s.amm / s.wide) * HALF;
    const wideOpen = 0.05 + 0.09 * min(1, c.share);
    const [dx, dy] = [(CUT.x[1] - CUT.x[0]) / CUT.nx, (CUT.y[1] - CUT.y[0]) / CUT.ny];
    if (!ctx.blind) {
      h.metal.paint(`${c.breaks},${(c.breaks ? 0 : a).toFixed(4)},${wideOpen.toFixed(3)}`, (k) => {
        const [x, y] = [CUT.x[0] + ((k % CUT.nx) + 0.5) * dx - MX, CUT.y[0] + (Math.floor(k / CUT.nx) + 0.5) * dy - MY];
        if (c.breaks) return abs(y - 0.03 * Math.sin(9 * x) - 0.02 * Math.sin(23 * x + 1)) < 0.16 ? GONE : SLACK;
        if (abs(x) < a && abs(y) < wideOpen * sqrt(1 - (x / a) ** 2)) return GONE;
        return heat(openingStress(x, y, a, 1));
      });
    }
    h.flaw.draw(...(ctx.blind ? [[[MX - a, MY, 0.2], [MX + a, MY, 0.2]]] : []));
    h.tip.position.set(MX + a, MY, 0.3);
    h.pick.visible = h.hold.visible = !ctx.blind;
    for (const o of h.arrows) o.setLength(0.12 + 0.24 * min(1, s.sigma / s.top), 0.11, 0.1);

    const put = (t, words, x, y, on = true) => { stage.say(t, words); t.position.set(x, y, 0.4); stage.show(t, on); };
    const [X, Y] = h.dot.position.toArray();
    put(tags.now, `K = ${fig(c.K)} of ${fig(c.KIc)}`, max(-1.75, X - 0.5), Y > 1.15 ? Y - 0.32 : Y + 0.32);
    put(tags.runs, 'the crack runs', 2.05, 2.25);
    put(tags.holds, 'it holds', -2.1, map.Y(0) + 0.2, X > 0);
    put(tags.sy, 'yield strength', 1.9, map.Y(c.sy ?? 0) + (c.sy > 0.8 * s.top ? -0.17 : 0.17), !!c.sy && c.sy < s.top);
    put(tags.a, c.breaks ? 'broken' : `a = ${fig(s.amm)} mm`, c.breaks ? MX : min(2.2, max(-1.9, MX + a / 2)), MY - 0.42);
    put(tags.pull, `pull ${fig(s.sigma)} MPa`, -1.85, CUT.y[1] + 0.22);
    put(tags.hint, 'Drag the yellow bead', min(2, MX + a + 0.2), MY - 0.78, h.offered && !ctx.blind);
    return [];
  },
  law: () => [String.raw`K=\sigma\sqrt{\pi\textcolor{#f4d345}{a}}`, String.raw`\text{runs when }K\ge\textcolor{#fc6255}{K_{Ic}}`],
  liveRows(s, c) {
    return total('K at the tip', `${fig(c.K)} MPa√m`) + term('toughness', `${fig(c.KIc)} MPa√m`, CSS.red) + term('a that runs at this pull', `${fig(1000 * c.ac)} mm`, CSS.yellow)
      + term('pull this crack can take', `${fig(c.sc)} MPa`) + (c.sy ? term('yield strength', `${fig(c.sy)} MPa`) + term('zone that yields', `${fig(1000 * c.rp)} mm`) : '');
  },
  coach(s, c) {
    if (c.breaks) return { title: 'It breaks', body: `K reached ${fig(c.K)} and this material holds only ${fig(c.KIc)} MPa√m. ${c.sy ? `The pull was ${fig(100 * s.sigma / c.sy)}% of the yield strength. ` : ''}As the crack grows K grows too, so nothing stops it. Drag the crack shorter to start with a new plate.` };
    if (s.alloy === 'glass') return { title: 'Glass is strong until it is scratched', body: `Glass cannot yield, so nothing blunts the tip. A crack of ${fig(s.amm)} mm each way holds ${fig(c.sc)} MPa. A fresh glass fibre with no scratch holds thousands.` };
    if (c.share > 0.85) return { title: 'Close to the edge', body: `K is ${fig(100 * c.share)}% of the toughness. At this pull the crack may grow only ${fig(1000 * c.ac - s.amm)} mm more at each end.` };
    return { title: 'The pull goes round the crack', body: `The open faces carry nothing. What they would have carried crowds into the metal at the tips. Above and below the crack the plate is slack. The tip can hold a K of ${fig(c.KIc)}, and it has ${fig(c.K)}.` };
  },
});

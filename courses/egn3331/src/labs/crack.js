/**
 * Shows that the pull a hole takes away must go round it, and that a sharper end crowds more of it into less metal.
 * The lines are lines of force: the same force runs between any two of them. So where they crowd the stress is high.
 * What sets the peak is how sharp the end is, not how big the hole is.
 *
 * compute() uses Inglis's 1 + 2a/b for an ellipse in a wide plate, and Heywood's fit to the measured curve for a round
 * hole in a strip. verify() finds the peak from the whole stress field in subjects/mechanics/hole.js, which knows only
 * equilibrium, compatibility and the free edge. For the strip the fit itself is good to about 2 percent.
 *
 * A number 40 drill is 0.098 in (the number-drill series). The loads, the plates and the tip radius of the sharp crack are assumed.
 */
import { M_PER_IN, PA_PER_PSI } from '@flux/subjects/convert.js';
import { holeInStrip, ktEllipse, ktTip } from '@flux/subjects/mechanics/deformation.js';
import { ellipseHole, stripHole } from '@flux/subjects/mechanics/hole.js';
import { arc, createLines } from '@flux/shells/scene/bodies.js';
import { steady } from '@flux/shells/scene/number.js';
import { CSS, M, createStage, grip } from '@flux/shells/scene/stage.js';
import { createArea, ladder, take } from '@flux/shells/scene/parts.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { DARK, createPlate, createStress } from '../scene/solid.js';
import { defineScene, mover, term, total } from '../scene/lab.js';
import { fig } from '../ui/format.js';

const { abs, cos, max, min, round, sin, sqrt, PI } = Math;
const IN = M_PER_IN;
const MM = 1e-3;
const KSI = 1e3 * PA_PER_PSI;

const wide = { kind: 'wide', us: false, S: 40e6, a: 0.01, ratio: 1, ends: 8, start: 1, big: 12, w: 0.06, d: 0.012, thick: 0.01, P: 30e3, given: 'Sa' };
const cracked = { ...wide, us: true, S: 10 * KSI, a: IN, ratio: sqrt(1000), ends: sqrt(1000), big: 40 };
const strip = { ...wide, kind: 'strip', ends: 0.03, given: 'Pd' };
const scenarios = [
  { id: 'hole', short: 'Round hole', name: 'A round hole in a wide plate', ...wide },
  { id: 'crack', short: 'Crack', name: 'A 2 in crack in a wide sheet', ...cracked },
  { id: 'drill40', short: 'Drilled ends', name: 'The crack with a 0.098 in hole at each end', ...cracked, ratio: sqrt(1 / 0.049), ends: sqrt(1 / 0.049) },
  { id: 'strip', short: 'Narrow bar', name: 'A round hole in a bar 60 mm wide', ...strip },
  { id: 'slot', name: 'A slot 20 mm long and 4 mm high', ...wide, ratio: 5 },
  { id: 'along', name: 'The same slot along the pull', ...wide, a: 0.002, ratio: 0.2, start: 0.2, ends: 1 },
];
const narrow = (s) => s.kind === 'strip';

// The field for a shape is found once and kept while the shape stays.
const kept = new Map();
function fieldOf(s) {
  const key = narrow(s) ? `s${(s.d / s.w).toFixed(4)}` : `e${s.ratio.toFixed(5)}`;
  if (!kept.has(key)) {
    if (kept.size > 60) kept.clear();
    // In units of the bar's width, or of the hole's half-length.
    kept.set(key, narrow(s) ? stripHole(Number((s.d / s.w).toFixed(4)), 1) : ellipseHole(1, 1 / s.ratio));
  }
  return kept.get(key);
}
const nets = (s) => holeInStrip(s.P, s.w, s.d, s.thick);

const Y = 1.42; // the middle line of the plate
const TALL = 1.15;
const HALF = 3.2;
const GRAPH = [-2.6, -0.58];
const LINES = 7;
const N = 28;

function build(ctx) {
  const stage = createStage(ctx);
  const line = (color, width, opacity, answer = true, most = 200) => createLines(stage, { color, width, opacity, answer, most });
  const tag = (rank, more = {}) => stage.tag('', { cls: 'part', rank, ...more });
  const [top, tip] = [stage.bead(0.1, M.white, false), stage.bead(0.1, M.white, false)];
  return {
    stage, plate: createPlate(stage, { edge: 0 }), hole: createPlate(stage, { most: 72, color: DARK, edge: 0.8, z: 0.05 }), sides: line(M.white, 2, 0.8, false), round: line(M.white, 1.4, 0.7, false),
    pull: [1, -1].map(() => createStress(stage, { color: M.yellow, answer: false })), flow: line(M.white, 1.6, 0.6, true, 2 * LINES * 2 * N + 8), cut: line(M.white, 1.3, 0.4, false),
    map: createWindow(stage, { x: { name: 'distance from the middle', unit: 'mm', at: [-HALF, HALF], n: 6 }, y: { name: '', at: GRAPH, n: 4 } }),
    area: [1, -1].map(() => createArea(stage, { n: 220, color: M.red, opacity: 0.5 })), edge: line(M.white, 2, 0.85, true, 500), far: line(M.yellow, 1.6, 0.8, false), rail: line(M.white, 1.2, 0.3, false),
    peak: [1, -1].map(() => stage.bead(0.08, M.red)), top, tip, holds: [grip(top, 0.42), grip(tip, 0.42)],
    tags: { S: tag(9, { given: true, color: CSS.yellow }), peak: stage.tag('', { cls: 'live', rank: 9, answer: true, color: CSS.red }), name: tag(6), far: tag(5, { color: CSS.yellow, given: true }), size: tag(7, { given: true }), hint: stage.tag('', { cls: 'hint', rank: 3 }) },
    offered: true,
  };
}
const str = (s, x) => (s.us ? `${fig(x / KSI)} ksi` : `${fig(x / 1e6)} MPa`);
const len = (s, x) => (s.us ? `${fig(x / IN)} in` : `${fig(x / MM)} mm`);
const pull = (s) => `${fig(s.P / 1e3)} kN`;
const main = mover('ratio', { from: (s) => s.start, to: (s) => s.ends, watch: 8 });
const other = mover('d', { from: (s) => 0.1 * s.w, to: (s) => s.ends, watch: 7 });
const pick = (s) => (narrow(s) ? other : main);

export default defineScene({
  id: 'crack', exam: 'u3', title: 'Hole and crack', hint: 'Push the top of the hole down to squeeze it into a crack. Drag its end to make it longer.', gapLimit: 1e-6, scenarios,
  scene: {
    views: { plate: { label: 'The plate', flat: true, dir: [0, 0, 1], at: [0, -0.1, 0], w: 4, h: 3.45 } },
    hand: {
      parts: (h) => [{ grip: h.holds[0], axis: 'y', key: 'b' }, { grip: h.holds[1], axis: 'x', key: 'a' }],
      down(s, h) { take(s, h); h.from = null; },
      move(s, h, at, part) {
        h.from ??= { at, a: s.a, b: s.a / s.ratio, d: s.d };
        const d = (at - h.from.at) / h.K;
        if (narrow(s)) { s.d = min(0.5 * s.w, max(0.05 * s.w, h.from.d + 2 * d)); s.d = s.us ? round((s.d / IN) * 32) / 32 * IN : round(s.d / MM) * MM; return; }
        if (part.key === 'b') s.ratio = min(s.big, max(0.2, s.a / max(1e-9, h.from.b + d)));
        else { const step = s.us ? 0.05 * IN : MM; s.a = min(5 * step * 8, max(step, round((h.from.a + d) / step) * step)); }
      },
      up(s, h) { h.held = false; },
    },
  },
  sliders: [
    ['ratio', 'How many times longer than high', (s) => [0.2, s.big, 0.1]], ['a', 'Half the length of the hole (mm)', [1, 40, 1]], ['ai', 'Half the length of the crack (in)', [0.05, 2, 0.05]],
    ['S', 'Stress far from the hole (MPa)', [5, 100, 1], CSS.yellow], ['Si', 'Stress far from the crack (ksi)', [1, 20, 0.5], CSS.yellow],
    ['d', 'Diameter of the hole (mm)', (s) => [0.05 * s.w * 1e3, 0.5 * s.w * 1e3, 0.5]], ['w', 'Width of the bar (mm)', [20, 100, 1]], ['P', 'Load (kN)', [1, 60, 1], CSS.yellow],
  ],
  get: (s, key) => ({ ratio: s.ratio, a: s.a / MM, ai: s.a / IN, S: s.S / 1e6, Si: s.S / KSI, d: s.d / MM, w: s.w / MM, P: s.P / 1e3 })[key],
  set(s, key, v) {
    if (key === 'ai') s.a = v * IN; else if (key === 'Si') s.S = v * KSI; else s[key] = v * { ratio: 1, a: MM, S: 1e6, d: MM, w: MM, P: 1e3 }[key];
    if (key === 'w') s.d = min(s.d, 0.5 * s.w);
  },
  hidden: (s, key) => (narrow(s) ? !['d', 'w', 'P'].includes(key) : ['d', 'w', 'P', ...(s.us ? ['a', 'S'] : ['ai', 'Si'])].includes(key)),
  note: 'The same force runs between any two neighbouring lines. The stress is drawn for metal that has not yielded.',
  moves: true,
  pace: (s) => pick(s).pace(s), begin: (s) => pick(s).begin(s), seek: (s) => pick(s).seek(s), replay: (s) => pick(s).replay(s), tick: (dt, s) => pick(s).tick(dt, s),
  sweep: (s) => (narrow(s) ? { key: 'd', lo: 0.05 * s.w, hi: 0.5 * s.w } : { key: 'ratio', lo: 0.2, hi: s.big }),
  compute(s) {
    if (narrow(s)) {
      const h = nets(s);
      return { Kt: h.Kt, nominal: h.net, gross: h.gross, peak: h.peak, rho: s.d / 2, a: s.d / 2, b: s.d / 2, ratio: 1 };
    }
    const b = s.a / s.ratio;
    const Kt = 1 + 2 * s.ratio;
    return { Kt, nominal: s.S, gross: s.S, peak: Kt * s.S, rho: (b * b) / s.a, a: s.a, b, ratio: s.ratio };
  },
  verify(s, c) {
    const f = fieldOf(s);
    if (narrow(s)) {
      const net = f.middle(s.d / s.w / 2) * (1 - s.d / s.w); // the field was found for a gross stress of 1
      const apart = abs(net / c.Kt - 1);
      return apart > 0.025 ? apart : abs(c.nominal * (s.w - s.d) * s.thick - s.P) / s.P + abs(c.peak / c.nominal - c.Kt);
    }
    return max(abs(f.middle(1) - c.Kt), abs(ktTip(c.a, c.rho) - c.Kt), abs(ktEllipse(c.a, c.b) - c.Kt)) / c.Kt;
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, map } = h;
    const fresh = h.was !== s.scenarioId;
    const tells = (k) => !ctx.blind || s.given.includes(k);
    const thin = narrow(s);
    // Scene units for each metre. A bar fills the width. In a wide plate the hole keeps about one size.
    const want = thin ? (2 * HALF * 0.86) / s.w : 1.05 / ladder(s.a);
    if (fresh || !h.held) h.goal = want;
    h.K = fresh || !h.K ? h.goal : h.K + (h.goal - h.K) * min(1, 7 * ctx.dt);
    const K = h.K;
    const side = thin ? (K * s.w) / 2 : HALF;
    const [a, b] = [K * c.a, K * c.b];
    h.plate.draw([[-side, Y - TALL], [side, Y - TALL], [side, Y + TALL], [-side, Y + TALL]]);
    h.sides.draw(...(thin ? [[[-side, Y - TALL, 0.1], [-side, Y + TALL, 0.1]], [[side, Y - TALL, 0.1], [side, Y + TALL, 0.1]]] : []));
    h.hole.draw(Array.from({ length: 72 }, (_, i) => { const t = (2 * PI * i) / 72; return [a * cos(t), Y + min(b, TALL) * sin(t)]; }));
    // The circle that fits the end of the hole. Its radius is what sets the peak.
    const r = K * c.rho;
    h.round.draw(...(!thin && s.ratio > 1.6 && r > 0.012 ? [arc(a - r, Y, r, 0, 2 * PI, 36), arc(r - a, Y, r, 0, 2 * PI, 36)].map((l) => l.map(([x, y]) => [x, y, 0.2])) : []));

    // The pull on the far edges, a yellow block of even height.
    [1, -1].forEach((k, i) => h.pull[i].normal([-side, Y + k * TALL], [side, Y + k * TALL], [0, k], 0.34, { gap: 0.62 }));
    stage.say(tags.S, thin ? pull(s) : str(s, s.S));
    tags.S.position.set(0, Y + TALL + 0.53, 0.4);
    stage.show(tags.S, tells(thin ? 'P' : 'S'));

    // Lines of force, found once for each shape: x where the force carried since the middle line is the line's own share.
    const f = fieldOf(s);
    const unit = thin ? 1 / (K * s.w) : 1 / (K * s.a); // field units for each scene unit
    const key = [s.kind, unit.toPrecision(7), thin ? (s.d / s.w).toFixed(4) : s.ratio.toFixed(5)].join();
    if (key !== h.key) {
      h.key = key;
      const chains = [];
      for (let k = 0; k < LINES; k++) {
        const share = ((k + 0.5) / LINES) * side * unit;
        const quarter = [];
        for (let i = 0; i <= N; i++) {
          const y = TALL * (i / N) ** 1.6;
          let lo = f.edge(y * unit);
          let hi = max(side * unit, lo) * 1.6 + 0.4;
          if (thin) hi = side * unit;
          for (let j = 0; j < 22; j++) { const m = (lo + hi) / 2; if (f.flow(m, y * unit) < share) lo = m; else hi = m; }
          quarter.push([(lo + hi) / 2 / unit, y]);
        }
        const whole = [...quarter.slice(1).reverse().map(([x, y]) => [x, -y]), ...quarter];
        for (const m of [1, -1]) chains.push(whole.map(([x, y]) => [m * min(x, HALF + 0.05), Y + y, 0.12]));
      }
      h.flow.draw(...chains);
    }

    // The stress across the middle line, on the same width.
    const small = s.us ? IN : MM;
    const big = s.us ? KSI : 1e6;
    const look = `${s.us}${ctx.blind}`;
    if (look !== h.look) map.label({ x: { unit: s.us ? 'in' : 'mm' }, y: { bare: ctx.blind } });
    h.look = look;
    const top = c.peak / big;
    if (!h.held || fresh || top > map.goal.y[1]) map.fit({ y: [0, max(1.12 * ladder(top), 3.4 * (c.gross / big))] }, fresh);
    const width = HALF / K / small;
    map.fit({ x: [-width, width] }, true);
    map.face(ctx);
    const S = c.gross / big;
    const sigma = (x) => S * f.middle(x * unit); // x in scene units
    // More points where it is steep: the step grows from the edge outward.
    const at = (v) => a + (side - a) * v ** 3;
    h.area.forEach((o, i) => { const m = i ? -1 : 1; o.draw((v) => { const x = at(v); return [m * x, map.Y(0), min(GRAPH[1] + 0.05, map.Y(sigma(x))), 0.02]; }); });
    const rim = Array.from({ length: 121 }, (_, i) => { const x = at(i / 120); return [x, min(GRAPH[1] + 0.05, map.Y(sigma(x))), 0.05]; });
    h.edge.draw([[a, map.Y(0), 0.05], ...rim], [[-a, map.Y(0), 0.05], ...rim.map(([x, y, z]) => [-x, y, z])]);
    h.far.draw(...Array.from({ length: 26 }, (_, i) => [[-HALF + (i * 2 * HALF) / 26, map.Y(S), 0.06], [-HALF + ((i + 0.55) * 2 * HALF) / 26, map.Y(S), 0.06]]));
    h.far.o.visible = !ctx.blind;
    h.rail.draw(...[a, -a].map((x) => [[x, Y, 0.02], [x, GRAPH[0], 0.02]]));
    h.cut.draw([[-side, Y, 0.08], [-a, Y, 0.08]], [[a, Y, 0.08], [side, Y, 0.08]]);
    h.peak.forEach((o, i) => o.position.set(i ? -a : a, min(GRAPH[1], map.Y(sigma(a))), 0.2));
    stage.say(tags.peak, s.us ? `${steady(c.peak / KSI, 50)} ksi` : `${steady(c.peak / 1e6, 50)} MPa`);
    tags.peak.position.set(a + (a > 1.9 ? -0.75 : 0.85), min(GRAPH[1] - 0.12, map.Y(top) + 0.02), 0.4);
    stage.say(tags.name, `stress on the middle line (${s.us ? 'ksi' : 'MPa'})`);
    tags.name.center.set(0, 0.5);
    tags.name.position.set(-HALF - 0.35, GRAPH[1] + 0.27, 0);
    stage.say(tags.far, thin ? 'with no hole' : 'far away');
    tags.far.position.set(-0, map.Y(S) + 0.2, 0.3);
    stage.show(tags.far, !ctx.blind && 2 * a > 1.1);
    stage.say(tags.size, thin ? `${len(s, s.d)} in ${len(s, s.w)}` : `${len(s, 2 * s.a)} long`);
    tags.size.position.set(0, Y - max(0.3, min(b, TALL) + 0.24), 0.4);
    stage.show(tags.size, tells(thin ? 'd' : 'a') && b < 0.75);

    h.top.position.set(0, Y + min(b, TALL), 0.4);
    h.tip.position.set(a, Y, 0.4);
    h.top.visible = h.holds[0].visible = !ctx.blind && !thin;
    h.tip.visible = h.holds[1].visible = !ctx.blind;
    stage.say(tags.hint, thin ? 'Pull the white dot out' : 'Push the top dot down');
    tags.hint.position.set(0, Y - TALL + 0.2, 0.5);
    stage.show(tags.hint, h.offered && !ctx.blind);
    h.was = s.scenarioId;
    return [];
  },
  law: (s) => (s && narrow(s) ? [String.raw`\sigma_{\text{net}}=\frac{P}{(w-d)\,t}`, String.raw`K_t=2+\left(1-\frac dw\right)^3`] : [String.raw`K_t=1+\frac{2a}{b}=1+2\sqrt{\frac a\rho}`]),
  liveRows: (s, c) => (narrow(s) ? term('with no hole, P/wt', str(s, c.gross)) + term('net, P/(w − d)t', str(s, c.nominal)) : term('far from the hole', str(s, s.S), CSS.yellow) + term('half-length a', len(s, c.a)) + term('radius at the end, ρ', len(s, c.rho))) + term('K<sub>t</sub>', fig(c.Kt)) + total('peak', str(s, c.peak)),
  coach(s, c) {
    if (narrow(s)) return { title: 'Two things happen at once', body: `The hole takes ${fig((100 * s.d) / s.w)}% of the width, so the metal left carries ${str(s, c.nominal)} on average. At the edge of the hole it is ${fig(c.Kt)} times that. A wider hole lowers K but raises the average faster.` };
    if (s.ratio > 12) return { title: 'A sharp end', body: `The far stress is ${str(s, s.S)}. At a tip of radius ${len(s, c.rho)} the elastic answer is ${str(s, c.peak)}. No sheet reaches that: a small spot yields and the crack grows. Drilling a round hole at each end blunts it.` };
    if (s.ratio < 0.7) return { title: 'Turned along the pull', body: `The lines hardly bend to pass it. K is ${fig(c.Kt)}, close to 1. The same slot turned across the pull has K = ${fig(1 + 2 / s.ratio)}.` };
    if (abs(s.ratio - 1) < 0.03) return { title: 'A round hole is always 3', body: `The edge carries ${str(s, c.peak)}, three times ${str(s, s.S)}. Drag the end out and make the hole bigger. The peak does not change, and it reaches further into the plate.` };
    return { title: 'The end sets the peak', body: `The hole is ${fig(s.ratio)} times longer than it is high, so K = 1 + 2 × ${fig(s.ratio)} = ${fig(c.Kt)}. The thin circle shows how round the end is. Its radius is ${len(s, c.rho)}.` };
  },
});

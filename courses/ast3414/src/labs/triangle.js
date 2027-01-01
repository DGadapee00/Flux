/**
 * A triangle on a curved surface. The learner pulls a corner out and bends the surface.
 */
import { off, triangle, triangleCheck, triangleEdge, triangleReach, wayRound } from '@flux/subjects/physics/cosmos.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, axes, begin, line, plotIn } from './diagram.js';
import { amount, bead, clamp, halves, ring, words } from './kit.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const { sqrt, sin, cos, tanh, atanh, asin, abs, PI, hypot, min, max } = Math;
const DEG = 180 / PI;
const SLIDERS = [
  { key: 'K', label: 'Curvature (1 = a ball of radius 1)', min: -1, max: 1, step: 0.01 },
  { key: 's', label: 'Side of the triangle', min: 0.2, max: 1.6, step: 0.01 },
];
const SCENARIOS = [
  { id: 'flat', name: 'A flat sheet', K: 0, s: 1 },
  { id: 'ball', name: 'A ball', K: 1, s: 1.5 },
  { id: 'eighth', name: 'An eighth of a ball', K: 1, s: PI / 2 },
  { id: 'saddle', name: 'Curved the other way', K: -1, s: 1.5 },
  { id: 'slight', name: 'Almost flat', K: 0.05, s: 1 },
];
const kind = (K) => (abs(K) < 0.005 ? 'flat' : K > 0 ? 'like a ball' : 'like a saddle');
/** How far from the middle of the picture a point at distance d is drawn. A ball is seen from above. The other surface is a map, true at its middle. */
const spread = (K, d) => { const k = sqrt(abs(K)); return k < 0.02 ? d : K > 0 ? sin(min(PI / 2, k * d)) / k : (2 * tanh((k * d) / 2)) / k; };
const gather = (K, r) => { const k = sqrt(abs(K)); return k < 0.02 ? r : K > 0 ? asin(min(1, k * r)) / k : (2 * atanh(min(0.999, (k * r) / 2))) / k; };
let S = null;
let P = null;
let held = 'corner';

export default defineLab({
  id: 'triangle',
  exam: 'u2',
  title: 'Triangles in curved space',
  app: false,
  hint: 'Drag a corner of the triangle. Bend the surface with the first slider.',
  gapLimit: 1e-4,
  defaultState: () => ({ K: 0, s: 1, scenarioId: 'flat' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) { const { K, s: side } = SCENARIOS.find((x) => x.id === id); Object.assign(s, { K, s: side, scenarioId: id }); },
  controls: () => `${sliders(SLIDERS, { K: 0, s: 1 })}<p class="tiny">Every side is the straightest line there is between its ends. The ball is seen from above. The saddle shape cannot be drawn flat without bending its lines, so that picture is a map.</p>`,
  bind: (api) => bindSliders(SLIDERS, api),
  syncControls: (s) => syncSliders(SLIDERS, s),
  compute(s) {
    const t = triangle(s.K, s.s);
    const u = triangleCheck(s.K, s.s);
    const sum = t.sum * DEG;
    return { angle: t.angle * DEG, sum, extra: sum - 180, area: t.area, flat: (sqrt(3) / 4) * s.s ** 2, radius: abs(s.K) < 1e-9 ? Infinity : 1 / sqrt(abs(s.K)), round: wayRound(s.K, s.s), plainRound: 2 * PI * s.s, gap: max(off(t.sum, u.sum), off(t.area, u.area)) };
  },
  hand: {
    near(s, x, y) {
      if (P && hypot(x - P.X(s.s), y - P.at) < 26) { held = 'chart'; return true; }
      held = 'corner';
      return !!S && S.corners.some(([u, v]) => hypot(x - u, y - v) < 28);
    },
    move(s, x, y) {
      if (held === 'chart') { s.s = clamp(P.X.invert(x), 0.2, 1.6); return; }
      const want = gather(s.K, hypot(x - S.mid[0], y - S.mid[1]) / S.k);
      let [lo, hi] = [0.2, 1.6];
      for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (triangleReach(s.K, m).corner < want) lo = m; else hi = m; }
      s.s = lo;
    },
  },
  predictions: [
    { id: 'triangle-small', scenario: 'ball', ask: 'Shrink this triangle until its sides are a fifth of the ball’s radius. What happens to the sum of its angles?', apply(s) { s.s = 0.2; }, watch: [{ id: 'a', label: 'sum of the angles', get: (c) => c.sum }], expect: { a: 'smaller' }, why: 'It falls toward 180°. A small piece of a ball is nearly flat. That is why people could live on Earth for so long without noticing.' },
    { id: 'triangle-flat', scenario: 'flat', ask: 'On the flat sheet, make the triangle 1.6 times as large. What happens to the sum of its angles?', apply(s) { s.s = 1.6; }, watch: [{ id: 'a', label: 'sum of the angles', get: (c) => c.sum }], expect: { a: 'same' }, why: 'On a flat sheet the sum is 180° for every triangle, large or small. Only curvature lets size matter.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.52);
    const mid = [(left.x0 + left.x1) / 2, (left.y0 + left.y1) / 2 - 4];
    const k = (min(left.x1 - left.x0, left.y1 - left.y0 - 26) / 2 - 6) / 1.12;
    const r = (d) => k * spread(s.K, d);
    ctx.save();
    ctx.beginPath(); ctx.rect(left.x0, left.y0, left.x1 - left.x0, left.y1 - left.y0 - 20); ctx.clip();
    const edge = s.K > 0.02 ? k / sqrt(s.K) : 4 * k;
    if (s.K > 0.02) { ctx.fillStyle = alpha(C.blue, 0.1); ctx.beginPath(); ctx.arc(...mid, edge, 0, 7); ctx.fill(); ring(ctx, ...mid, edge, alpha(C.blue, 0.6), [], 1.5); }
    const last = s.K > 0.02 ? PI / 2 / sqrt(s.K) : 4;
    for (let d = 0.25; d < last; d += 0.25) ring(ctx, ...mid, r(d), alpha(C.text, 0.13), [], 1);
    ctx.strokeStyle = alpha(C.text, 0.13); ctx.lineWidth = 1;
    for (let i = 0; i < 12; i++) { const a = (i * PI) / 6; ctx.beginPath(); ctx.moveTo(...mid); ctx.lineTo(mid[0] + r(last) * cos(a), mid[1] + r(last) * sin(a)); ctx.stroke(); }
    const reach = triangleReach(s.K, s.s);
    const path = [];
    for (let j = 0; j < 3; j++) for (let i = 0; i <= 24; i++) { const phi = -PI / 3 + (i / 24) * ((2 * PI) / 3); const a = PI / 2 + (j * 2 * PI) / 3 + phi + PI; const d = r(triangleEdge(s.K, reach.side, phi)); path.push([mid[0] + d * cos(a), mid[1] - d * sin(a)]); }
    ctx.beginPath(); path.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.closePath();
    ctx.fillStyle = alpha(C.gold, 0.2); ctx.fill(); ctx.strokeStyle = C.gold; ctx.lineWidth = 2.5; ctx.stroke();
    const corners = [0, 1, 2].map((j) => { const a = PI / 2 + (j * 2 * PI) / 3; const d = r(reach.corner); return [mid[0] + d * cos(a), mid[1] - d * sin(a)]; });
    S = { mid, k, corners };
    corners.forEach(([x, y]) => { ctx.fillStyle = C.yellow; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); });
    ctx.restore();
    if (!blind && s.s > 0.5) { const f = s.s > 0.9 && k > 90 ? 0.66 : 0.5; corners.forEach(([x, y]) => words(ctx, `${Math.round(c.angle)}°`, mid[0] + (x - mid[0]) * f, mid[1] + (y - mid[1]) * f, { color: C.text, bold: true, edge: alpha(C.bg, 0.8) })); }
    words(ctx, kind(s.K), mid[0], left.y1 - 9, { color: C.blue, bold: true });

    P = plotIn(B, right, { lo: 0, hi: 1.7 }, { lo: 120, hi: 290 }, { left: 44, right: 14, top: 30, bottom: 42 });
    P.at = -1e6;
    axes(P, { xLabel: 'side of the triangle', yLabel: 'sum of angles, degrees' });
    line(P, [[0, 180], [1.7, 180]], { color: alpha(C.text, 0.45), width: 1.2, dash: [4, 4] });
    if (blind) return;
    line(P, Array.from({ length: 50 }, (_, i) => [0.02 + i * 0.0343, triangle(s.K, 0.02 + i * 0.0343).sum * DEG]), { color: C.gold, width: 2.5 });
    bead(P, s.s, c.sum);
    P.at = P.Y(c.sum);
  },
  law: () => [String.raw`\text{angles}-\pi=K\times\text{area}`],
  liveRows: (s, c) => kv('Each angle', `${amount(c.angle)}°`) + kv('Sum of the angles', `${amount(c.sum)}°`) + kv('Away from 180°', `${c.extra > 0 ? '+' : ''}${amount(abs(c.extra) < 1e-6 ? 0 : c.extra)}°`) + kv('Area', amount(c.area)) + kv('Area if flat', amount(c.flat)) + kv('Way round a circle this far out', amount(c.round)),
  readout: (s, c) => cells([['Surface', kind(s.K)], ['Sum of angles', `${amount(c.sum)}°`], ['Area', amount(c.area)], ['Area if flat', amount(c.flat)]]),
  coach(s, c) {
    if (abs(s.K) < 0.005) return { title: 'School geometry', body: 'The angles add to 180° whatever the size. This is what "flat" means for space, in any number of directions.' };
    if (abs(c.extra) < 3) return { title: 'Too small to tell', body: 'The space is curved, but this triangle covers so little of it that you would need a fine instrument to see. To test the universe you need the largest triangle there is.' };
    if (s.K > 0) return { title: 'More than 180°', body: 'Lines that start out side by side draw together here, so the triangle is fat. You can tell from inside, with no view of the ball from outside.' };
    return { title: 'Less than 180°', body: 'Lines that start out side by side spread apart here, so the triangle is thin. A circle has a longer way round than you would expect.' };
  },
});

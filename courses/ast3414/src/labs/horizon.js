/**
 * Two patches of the microwave sky: could they ever have met? The learner sets their angle and adds inflation.
 */
import { meeting } from '@flux/subjects/physics/cosmos-growth.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, axes, begin, line, plotIn } from './diagram.js';
import { amount, bead, clamp, decade, halves, ring, words } from './kit.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const { hypot, min, max, abs, sin, cos, atan2, PI } = Math;
const SLIDERS = [
  { key: 'angle', label: 'Angle between the patches, degrees', min: 0.5, max: 180, step: 0.1 },
  { key: 'N', label: 'Inflation, in e-folds', min: 0, max: 70, step: 0.1 },
];
const SCENARIOS = [
  { id: 'apart', name: 'Two patches 60 degrees apart', angle: 60, N: 0 },
  { id: 'close', name: 'Two degrees apart', angle: 2, N: 0 },
  { id: 'inflated', name: 'With 65 e-folds of inflation', angle: 60, N: 65 },
  { id: 'opposite', name: 'Opposite ends of the sky', angle: 180, N: 0 },
];
const TRACK = Array.from({ length: 81 }, (_, i) => [50 + i / 4, meeting({ angle: 60, N: 50 + i / 4 }).reach]);
let P = null;
let S = null;

export default defineLab({
  id: 'horizon',
  exam: 'u8',
  title: 'Strangers in the sky',
  app: false,
  hint: 'Drag a patch round the sky, or the bead to add inflation.',
  gapLimit: 1e-3,
  defaultState: () => ({ angle: 60, N: 0, scenarioId: 'apart' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) { const { angle, N } = SCENARIOS.find((x) => x.id === id); Object.assign(s, { angle, N, scenarioId: id }); },
  controls: () => `${sliders(SLIDERS, { angle: 60, N: 0 })}<p class="tiny">One e-fold makes space 2.72 times longer. We take inflation to end at 10²⁸ K. Nobody has measured that. A cooler end needs fewer e-folds.</p>`,
  bind: (api) => bindSliders(SLIDERS, api),
  syncControls: (s) => syncSliders(SLIDERS, s),
  compute: (s) => { const m = meeting({ angle: s.angle, N: s.N }); return { ...m, times: m.apart / (2 * m.reach), half: m.apart / 2 }; },
  hand: {
    near: (s, x, y) => (!!S && S.at.some(([u, v]) => hypot(x - u, y - v) < 26)) || (!!P && P.at && hypot(x - P.at[0], y - P.at[1]) < 30),
    move(s, x, y) {
      if (P.at && x > P.box.x0 - 14 && y > P.box.y0 - 14 && y < P.box.y1 + 14 && x < P.box.x1 + 14) { const N = P.X.invert(x); s.N = N < 50.3 ? 0 : clamp(N, 50, 70); return; }
      // The patches sit evenly on both sides of the top.
      const t = abs(atan2(x - S.mid[0], S.mid[1] - y));
      s.angle = clamp((2 * t * 180) / PI, 0.5, 180);
    },
  },
  predictions: [
    { id: 'horizon-met', scenario: 'close', ask: 'Move the patches from 2 to 10 degrees apart, with no inflation. Could they have met before the light set out?', apply(s) { s.angle = 10; }, watch: [{ id: 'm', label: 'they could have met', mode: 'bool', get: (c) => c.met }], expect: { m: false }, why: 'By then light had crossed about 281 Mpc of today’s space. Patches over 2.3 degrees apart are farther than twice that. Yet they have the same temperature.' },
    { id: 'horizon-more', scenario: 'inflated', ask: 'Add 2.3 e-folds. By how much does the reach of each patch grow?', apply(s) { s.N += Math.LN10; }, watch: [{ id: 'r', label: 'reach of a patch', get: (c) => c.reach }], mode: 'factor', factors: [1, 2.3, 10, 100], expect: { r: 10 }, why: 'Each e-fold makes it 2.72 times longer, and 2.3 of them make ten times. That is what growing by steady doubling means.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.52);
    const mid = [(left.x0 + left.x1) / 2, (left.y0 + left.y1) / 2];
    const R = min(left.x1 - left.x0, left.y1 - left.y0) / 2 - 20;
    const px = R / c.since;
    const t = (s.angle * PI) / 360;
    const at = [-1, 1].map((k) => [mid[0] + k * R * sin(t), mid[1] - R * cos(t)]);
    S = { mid, at, R };
    const glow = ctx.createRadialGradient(...mid, R * 0.82, ...mid, R * 1.04);
    glow.addColorStop(0, 'rgba(255, 150, 80, 0)'); glow.addColorStop(0.85, 'rgba(255, 150, 80, 0.2)'); glow.addColorStop(1, 'rgba(255, 150, 80, 0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(...mid, R * 1.04, 0, 7); ctx.fill();
    ring(ctx, ...mid, R, alpha(C.gold, 0.7), [], 1.6);
    if (!blind) {
      ctx.save(); ctx.beginPath(); ctx.arc(...mid, R + 14, 0, 7); ctx.clip();
      at.forEach((p, i) => { const r = min(4 * R, max(2, c.reach * px)); ctx.fillStyle = alpha(i ? C.blue : C.green, 0.2); ctx.beginPath(); ctx.arc(...p, r, 0, 7); ctx.fill(); ring(ctx, ...p, r, i ? C.blue : C.green, [], 1.4); });
      ctx.restore();
    }
    at.forEach((p, i) => { ctx.strokeStyle = alpha(C.text, 0.3); ctx.setLineDash([3, 5]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(...mid); ctx.lineTo(...p); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = i ? C.blue : C.green; ctx.beginPath(); ctx.arc(...p, 5, 0, 7); ctx.fill(); });
    ctx.fillStyle = C.text; ctx.beginPath(); ctx.arc(...mid, 4, 0, 7); ctx.fill();
    words(ctx, 'we', mid[0], mid[1] + 16, { color: C.muted, edge: C.bg });
    words(ctx, blind ? 'the microwave sky' : c.met ? 'could have met' : 'never met', mid[0], mid[1] + R * 0.55, { color: blind ? C.muted : c.met ? C.green : C.red, edge: C.bg, bold: !blind });

    P = plotIn(B, right, { lo: 50, hi: 70 }, { lo: 100, hi: 1e9, log: true }, { left: 44, right: 16, top: 30, bottom: 42 });
    P.at = null;
    axes(P, { xLabel: 'e-folds of inflation', yLabel: 'reach of a patch, Mpc', yFmt: decade });
    if (blind) return;
    line(P, TRACK, { color: C.blue, width: 2.6 });
    line(P, [[50, max(100, c.half)], [70, max(100, c.half)]], { color: alpha(C.gold, 0.9), width: 1.4, dash: [6, 4] });
    words(ctx, 'needed', P.box.x1 - 4, P.Y(max(100, c.half)) - 10, { color: C.gold, align: 'right', edge: C.bg });
    bead(P, max(50, s.N), c.reach);
    P.at = [P.X(max(50, s.N)), P.Y(c.reach)];
  },
  law: () => [String.raw`\chi=c\int\frac{dt}{a}`, String.raw`a\propto e^{Ht}\ \ \text{during inflation}`],
  liveRows: (s, c) => kv('Patches apart', `${amount(c.apart)} Mpc`) + kv('Reach of each', `${amount(c.reach)} Mpc`) + kv('Without inflation', `${amount(c.early)} Mpc`) + kv('To us', `${amount(c.since)} Mpc`) + kv('E-folds needed', c.need ? amount(c.need) : 'none'),
  readout: (s, c) => cells([['Apart', `${amount(c.apart)} Mpc`], ['Two reaches', `${amount(2 * c.reach)} Mpc`], ['E-folds needed', c.need ? amount(c.need) : 'none']]),
  coach(s, c) {
    if (!c.met) return { title: 'Strangers with one temperature', body: 'Nothing could have gone from one patch to the other before their light set out. They agree to a few parts in 100,000. That asks for a reason.' };
    if (s.N < 1) return { title: 'Close neighbors', body: 'Heat could have gone from one of these to the other before the fog cleared. This needs no explanation.' };
    return { title: 'Once next to each other', body: 'Before inflation the two patches were part of one tiny spot with one temperature. Inflation pulled them out of each other’s sight.' };
  },
});

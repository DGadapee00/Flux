/**
 * Inflation flattens space. The learner picks how curved space was and how long inflation ran, and sees what is left today.
 */
import { LATER, flatTrack, flatten, laterCheck, off } from '@flux/subjects/physics/cosmos-growth.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, axes, begin, line, plotIn } from './diagram.js';
import { amount, bead, clamp, halves, words } from './kit.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const { log10, hypot, min, abs, sqrt, sign, max } = Math;
const SLIDERS = [
  { key: 'start', label: 'Density before, critical = 1', min: 0.1, max: 3, step: 0.01 },
  { key: 'N', label: 'Inflation, in e-folds', min: 50, max: 70, step: 0.1 },
];
const SCENARIOS = [
  { id: 'enough', name: 'Long enough', start: 0.5, N: 65 },
  { id: 'short', name: 'Too short', start: 0.5, N: 57 },
  { id: 'closed', name: 'Too dense, and too short', start: 2, N: 58 },
  { id: 'edge', name: 'At the edge of what we could see', start: 2, N: 62.7 },
];
const SEEN = 0.004;
const LATER2 = laterCheck();
let P = null;

export default defineLab({
  id: 'flat',
  exam: 'u8',
  title: 'Ironing space flat',
  app: false,
  hint: 'Drag the bead: more or less inflation.',
  gapLimit: 0.02,
  defaultState: () => ({ start: 0.5, N: 65, scenarioId: 'enough' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) { const { start, N } = SCENARIOS.find((x) => x.id === id); Object.assign(s, { start, N, scenarioId: id }); },
  controls: () => `${sliders(SLIDERS, { start: 0.5, N: 65 })}<p class="tiny">We take inflation to end at 10²⁸ K, which nobody has measured. Far from flat, the later growth would differ from ours, so large values are rough.</p>`,
  bind: (api) => bindSliders(SLIDERS, api),
  syncControls: (s) => syncSliders(SLIDERS, s),
  compute(s) {
    const start = abs(s.start - 1) < 0.005 ? 1.005 : s.start;
    const f = flatten({ start, N: s.N });
    return { ...f, off: abs(f.now), flat: abs(f.now) < SEEN, track: flatTrack({ start, N: s.N }), gap: max(off(f.now, f.before * Math.exp(-2 * s.N) * LATER2), off(LATER, LATER2)) };
  },
  hand: {
    near: (s, x, y) => !!P && P.at && hypot(x - P.at[0], y - P.at[1]) < 32,
    move(s, _x, y) { s.N = clamp(s.N + (y - P.at[1]) / P.drop, 50, 70); },
  },
  predictions: [
    { id: 'flat-more', scenario: 'enough', ask: 'Let inflation run 2.3 e-folds longer, so that space grows ten times more. How far from flat is space now?', apply(s) { s.N += Math.LN10; }, watch: [{ id: 'd', label: 'distance from flat today', get: (c) => c.off }], mode: 'factor', factors: [1, 0.1, 0.01, 0.001], expect: { d: 0.01 }, why: 'The curving goes as one over the size squared. Ten times the size leaves a hundredth.' },
    { id: 'flat-start', scenario: 'enough', ask: 'Begin with a much emptier universe, at 0.2 of the critical density. Is space still flat to us today?', apply(s) { s.start = 0.2; }, watch: [{ id: 'f', label: 'flat as far as we can measure', mode: 'bool', get: (c) => c.flat }], expect: { f: true }, why: 'The start hardly matters. Any fair start ends up flat. That is the appeal of the idea.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.44);
    // A sheet of space the size of what we can see, bent as it would be today.
    const mid = [(left.x0 + left.x1) / 2, (left.y0 + left.y1) / 2 - 6];
    const w = min((left.x1 - left.x0) / 2 - 4, (left.y1 - left.y0) * 0.62);
    const bendBy = blind ? 0 : -sign(c.now) * min(1, sqrt(c.off) * 1.3);
    const spot = (u, v) => { const z = bendBy > 0 ? 0.6 - (u * u + v * v) * 0.6 : (u * u - v * v) * 0.55; return [mid[0] + (u * 0.72 - v * 0.27) * w, mid[1] + (u * 0.1 + v * 0.3) * w - z * abs(bendBy) * w * 0.42]; };
    for (let i = -5; i <= 5; i++) for (const flip of [0, 1]) {
      ctx.strokeStyle = alpha(C.blue, blind ? 0.25 : 0.75); ctx.lineWidth = 1.2; ctx.beginPath();
      for (let j = 0; j <= 30; j++) { const q = -1 + j / 15; const p = flip ? spot(q, i / 5) : spot(i / 5, q); if (j) ctx.lineTo(...p); else ctx.moveTo(...p); }
      ctx.stroke();
    }
    const say = blind ? 'space today' : c.flat ? 'flat, as far as we can see' : c.now > 0 ? 'bent like a saddle' : 'bent like a ball';
    words(ctx, say, mid[0], left.y1 - 10, { color: blind ? C.muted : c.flat ? C.green : C.gold, edge: C.bg });

    P = plotIn(B, right, { lo: 0, hi: 60 }, { lo: -62, hi: 12 }, { left: 44, right: 16, top: 30, bottom: 42 });
    P.at = null;
    const ten = (v) => (v === 0 ? '1' : decade10(v));
    axes(P, { xLabel: 'growth in size, powers of ten', yLabel: 'distance from flat', yFmt: ten });
    line(P, [[0, log10(SEEN)], [60, log10(SEEN)]], { color: alpha(C.green, 0.8), width: 1.3, dash: [6, 4] });
    words(ctx, 'measured', P.X(30), P.Y(log10(SEEN)) + 12, { color: C.green, edge: C.bg });
    if (blind) return;
    line(P, c.track, { color: C.blue, width: 2.6 });
    const end = c.track.at(-1);
    const low = c.track[1];
    words(ctx, 'inflation', P.X(low[0] * 0.45) + 8, P.Y(low[1] * 0.38), { color: C.muted, align: 'left', edge: C.bg });
    bead(P, end[0], min(11, end[1]));
    P.at = [P.X(end[0]), P.Y(min(11, end[1]))];
    P.drop = (P.Y(-10) - P.Y(0)) / 10 / 1.1513;
  },
  law: () => [String.raw`\left|\frac1\Omega-1\right|\propto\frac{1}{\rho a^2}`, String.raw`\propto e^{-2N}\ \ \text{during inflation}`],
  liveRows: (s, c) => kv('Before', `density ${amount(s.start)}`) + kv('Space grew', `${amount(Math.exp(s.N))} times`) + kv('Off after inflation', amount(abs(c.end))) + kv('Off today', amount(c.off)) + kv('Density today', c.now <= -1 ? 'no such day' : amount(c.omegaNow)),
  readout: (s, c) => cells([['E-folds', amount(s.N)], ['Off flat today', amount(c.off)], ['Space looks', c.flat ? 'flat' : 'curved']]),
  coach(s, c) {
    if (c.flat) return { title: 'Flat for us', body: 'The whole may still be curved. We see a small piece of it, as we see a flat field on a round Earth.' };
    if (c.now <= -1) return { title: 'It fell back long ago', body: 'So much density left over would have ended this universe before today. There would be no one to look.' };
    if (c.now > 3) return { title: 'Empty too soon', body: 'Space would have thinned out before galaxies could form.' };
    return { title: 'We would see this', body: 'Triangles in the microwave sky would not close as flat ones do. Ours do, to within about 0.4%.' };
  },
});

function decade10(v) {
  return `10${String(v).replace('-', '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])}`;
}

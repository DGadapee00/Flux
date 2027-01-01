/**
 * Choose a universe. The learner drags a point over the chart of matter and dark energy and reads its history.
 */
import { ageAt, ageByHistory, destiny, history, hubbleTime, off } from '@flux/subjects/physics/cosmos.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, axes, begin, dot, line, plotIn } from './diagram.js';
import { ago, amount, bead, clamp, halves, words } from './kit.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const { hypot, abs } = Math;
const H = 67.7;
const TOP = 2.5;
const SLIDERS = [
  { key: 'm', label: 'Matter ÷ critical', min: 0.05, max: TOP, step: 0.01 },
  { key: 'L', label: 'Dark energy ÷ critical', min: -1, max: 2, step: 0.01 },
];
const SCENARIOS = [
  { id: 'ours', name: 'The measured mix', m: 0.31, L: 0.69 },
  { id: 'matter', name: 'Matter only, flat', m: 1, L: 0 },
  { id: 'light', name: 'Little matter, no dark energy', m: 0.3, L: 0 },
  { id: 'crunch', name: 'Twice the critical density', m: 2, L: 0 },
  { id: 'pull', name: 'Dark energy that pulls', m: 0.31, L: -0.5 },
];
/** Where a universe stops growing for ever, and where it could have had no start, by halving in the dark energy. */
const edges = (() => {
  const find = (m, test, lo, hi) => { let [a, b] = [lo, hi]; for (let i = 0; i < 22; i++) { const c = (a + b) / 2; if (test(destiny({ H, m, L: c }))) a = c; else b = c; } return (a + b) / 2; };
  let store = null;
  return () => (store ??= Array.from({ length: 26 }, (_, i) => { const m = 0.01 + (i * (TOP - 0.01)) / 25; return [m, find(m, (d) => d.turn != null, -1, 1), find(m, (d) => d.bounce == null, 0, 5)]; }));
})();
let P = null;

export default defineLab({
  id: 'fate',
  exam: 'u3',
  title: 'Choose a universe',
  app: false,
  hint: 'Drag the bead over the chart. Each point is a different universe.',
  gapLimit: 5e-3,
  defaultState: () => ({ m: 0.31, L: 0.69, scenarioId: 'ours' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) { const { m, L } = SCENARIOS.find((x) => x.id === id); Object.assign(s, { m, L, scenarioId: id }); },
  controls: () => `${sliders(SLIDERS, { m: 0.31, L: 0.69 })}<p class="tiny">All of these universes expand at 67.7 km/s per Mpc today. Light is left out. It matters only in the first million years.</p>`,
  bind: (api) => bindSliders(SLIDERS, api),
  syncControls: (s) => syncSliders(SLIDERS, s),
  compute(s) {
    const M = { H, m: s.m, r: 0, L: s.L };
    const d = destiny(M);
    const age = d.bounce != null ? Infinity : ageAt(1, M);
    const other = ageByHistory(M);
    return { ...d, age, total: s.m + s.L, back: hubbleTime(H), gap: age === Infinity ? 0 : other === Infinity ? 1 : off(age, other) };
  },
  hand: {
    near: (s, x, y) => !!P && hypot(x - P.X(s.m), y - P.Y(s.L)) < 30,
    move(s, x, y) { s.m = clamp(P.X.invert(x), 0.05, TOP); s.L = clamp(P.Y.invert(y), -1, 2); },
  },
  predictions: [
    { id: 'fate-age', scenario: 'matter', ask: 'Start from a flat universe of matter only. Swap 70% of the matter for dark energy. Is it older or younger today?', apply(s) { s.m = 0.3; s.L = 0.7; }, watch: [{ id: 'a', label: 'its age', get: (c) => c.age }], expect: { a: 'bigger' }, why: 'Less matter means less slowing, and dark energy speeds things up. So the expansion was slower in the past than a matter universe needs, and it took longer to get here.' },
    { id: 'fate-turn', scenario: 'light', ask: 'A universe has 0.3 of the critical matter and no dark energy. Raise the matter to twice critical. Will it grow for ever?', apply(s) { s.m = 2; }, watch: [{ id: 't', label: 'it grows for ever', mode: 'bool', get: (c) => c.turn == null }], expect: { t: false }, why: 'With more than the critical density and no dark energy, gravity stops the expansion and the universe falls back.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.5);
    P = plotIn(B, left, { lo: 0, hi: TOP }, { lo: -1, hi: 2 }, { left: 46, right: 10, top: 30, bottom: 42 });
    const { X, Y, box } = P;
    axes(P, { xLabel: 'matter', yLabel: 'dark energy' });
    if (!blind) {
      const E = edges();
      ctx.save(); ctx.beginPath(); ctx.rect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0); ctx.clip();
      ctx.fillStyle = alpha(C.red, 0.13); ctx.beginPath(); ctx.moveTo(X(0), Y(-1.1)); E.forEach(([m, a]) => ctx.lineTo(X(m), Y(a))); ctx.lineTo(X(TOP), Y(-1.1)); ctx.closePath(); ctx.fill();
      ctx.fillStyle = alpha(C.text, 0.1); ctx.beginPath(); ctx.moveTo(X(0), Y(2.1)); E.forEach(([m, , a]) => ctx.lineTo(X(m), Y(a))); ctx.lineTo(X(TOP), Y(2.1)); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    line(P, [[0, 1], [2, -1]], { color: alpha(C.blue, 0.9), width: 1.6, dash: [6, 4] });
    words(ctx, 'flat', X(1.62), Y(-0.45), { color: C.blue, edge: C.bg });
    if (!blind) {
      line(P, [[0, 0], [TOP, TOP / 2]], { color: alpha(C.green, 0.8), width: 1.4, dash: [2, 4] });
      words(ctx, 'speeds up', X(1.72), Y(1.18), { color: C.green, edge: C.bg });
      words(ctx, 'falls back', X(0.62), Y(-0.72), { color: C.red, edge: C.bg });
      words(ctx, 'no start', X(0.42), Y(1.8), { color: C.muted, edge: C.bg });
    }
    bead(P, s.m, s.L);

    const Q = plotIn(B, right, { lo: -16, hi: 30 }, { lo: 0, hi: 3.5 }, { left: 34, right: 12, top: 30, bottom: 42 });
    axes(Q, { xLabel: 'billions of years from now', yLabel: 'size (now = 1)' });
    if (blind) return;
    const tH = hubbleTime(H);
    const draw = (M, o) => { const h = history(M, { back: 1.2, ahead: 30 / tH, steps: 240 }); line(Q, [...h.past, [0, 1], ...h.future], o); };
    draw({ H, m: 0.31, r: 0, L: 0.69 }, { color: alpha(C.text, 0.45), width: 1.3, dash: [5, 4] });
    draw({ H, m: s.m, r: 0, L: s.L }, { color: C.yellow, width: 2.6 });
    dot(Q, 0, 1, { color: C.text, r: 4 });
    words(ctx, 'dashed: ours', Q.box.x1, Q.box.y1 - 10, { color: C.dim, align: 'right' });
  },
  law: () => [String.raw`\left(\frac{H}{H_0}\right)^{2}=\frac{\Omega_m}{a^3}+\frac{\Omega_k}{a^2}+\Omega_\Lambda`, String.raw`\Omega_k=1-\Omega_m-\Omega_\Lambda`],
  liveRows: (s, c) => kv('Matter and dark energy', amount(c.total)) + kv('Space', c.shape === 'flat' ? 'flat' : c.shape === 'closed' ? 'like a ball' : 'like a saddle') + kv('Age now', c.age === Infinity ? 'no start' : ago(c.age)) + kv('Now', c.q < 0 ? 'speeding up' : 'slowing down') + kv('In the end', c.turn ? `turns at ${amount(c.turn)} × now` : 'grows for ever'),
  readout: (s, c) => cells([['Age now', c.age === Infinity ? 'no start' : ago(c.age)], ['Space', c.shape === 'flat' ? 'flat' : c.shape === 'closed' ? 'like a ball' : 'like a saddle'], ['Now', c.q < 0 ? 'speeding up' : 'slowing down'], ['In the end', c.turn ? 'falls back' : 'grows for ever']]),
  coach(s, c) {
    if (c.bounce != null) return { title: 'No beginning', body: 'Run back in time, this universe shrinks to a smallest size and grows again. It was never hot and dense, so it cannot be ours. We have seen light from when distances were 1090 times smaller.' };
    if (c.turn) return { title: 'It turns round', body: 'The pull wins in the end. Distances shrink, redshifts turn to blueshifts, and everything runs together.' };
    if (abs(s.m - 0.31) < 0.04 && abs(s.L - 0.69) < 0.06) return { title: 'This is where the evidence points', body: 'Supernovae, the microwave sky and the spacing of galaxies each allow a different strip of this chart. The strips cross here.' };
    return { title: c.q < 0 ? 'Dark energy is winning' : 'Matter is winning today', body: c.q < 0 ? 'Above the green line the push is stronger than the pull, and the curve bends upward at today’s point.' : 'Below the green line the pull is stronger than the push, and the curve bends downward at today’s point.' };
  },
});

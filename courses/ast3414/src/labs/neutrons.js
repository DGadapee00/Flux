/**
 * The first minutes. The learner lets time run and follows the neutrons: first swapped, then left over, then dying.
 */
import { MEV_K, atHeat, equalShare, firstMinutes, off } from '@flux/subjects/physics/cosmos-hot.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, axes, begin, line, plotIn } from './diagram.js';
import { amount, bead, calm, clamp, decade, halves, words } from './kit.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const { log10, hypot, min, sqrt, cos, sin, round } = Math;
const SLIDERS = [
  { key: 'logt', label: 'Time since the start, s', min: -2, max: 3, step: 0.01, log: true },
  { key: 'tau', label: 'Life of a free neutron, s', min: 200, max: 1500, step: 0.1 },
  { key: 'kinds', label: 'Kinds of neutrino', min: 2, max: 5, step: 0.1 },
];
const SCENARIOS = [
  { id: 'early', name: 'A hundredth of a second', t: 0.01, tau: 878.4, kinds: 3 },
  { id: 'freeze', name: 'One second', t: 1, tau: 878.4, kinds: 3 },
  { id: 'start', name: 'When fusion starts, 223 s', t: 223.4, tau: 878.4, kinds: 3 },
  { id: 'short', name: 'Neutrons that live 300 s', t: 223.4, tau: 300, kinds: 3 },
  { id: 'four', name: 'A fourth kind of neutrino', t: 223.4, tau: 878.4, kinds: 4 },
];
/** The row at a time, found by halving in the temperature. */
function atTime(rows, t) {
  let [lo, hi] = [Math.log(rows[0].T), Math.log(rows[rows.length - 1].T)];
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (atHeat(rows, Math.exp(m)).t < t) lo = m; else hi = m; }
  return atHeat(rows, Math.exp((lo + hi) / 2));
}
const TIMES = Array.from({ length: 51 }, (_, i) => 10 ** (-2 + i / 10));
const SPOTS = Array.from({ length: 100 }, (_, i) => { const r = sqrt((i + 0.5) / 100); return [r * cos(i * 2.39996), r * sin(i * 2.39996), (i * 37) % 100]; });
const heat = (MeV) => `${amount(MeV * MEV_K)} K`;
let P = null;

export default defineLab({
  id: 'neutrons',
  exam: 'u6',
  title: 'Count the neutrons',
  app: false,
  hint: 'Drag the bead through the first minutes.',
  gapLimit: 0.02,
  defaultState: () => ({ logt: 0, tau: 878.4, kinds: 3, anim: false, scenarioId: 'freeze' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) { const { t, tau, kinds } = SCENARIOS.find((x) => x.id === id); Object.assign(s, { logt: log10(t), tau, kinds, anim: false, scenarioId: id }); },
  controls: () => `${sliders(SLIDERS, { logt: 0, tau: 878.4, kinds: 3 })}<button type="button" class="btn" id="run-neutrons">Let time run</button><p class="tiny">This lab never lets the neutrons fuse. The next one does.</p>`,
  bind(api) {
    bindSliders(SLIDERS, { ...api, slice: () => Object.assign(api.slice(), { anim: false }) });
    document.getElementById('run-neutrons')?.addEventListener('click', () => { const s = api.slice(); if (calm()) s.logt = s.logt > 2 ? -2 : 2.35; else { s.logt = -2; s.anim = true; } api.bump(); });
  },
  syncControls: (s) => syncSliders(SLIDERS, s),
  tick(dt, s) { s.logt = min(3, s.logt + 0.6 * dt); if (s.logt >= 3) s.anim = false; return true; },
  compute(s) {
    const rows = firstMinutes({ tau: s.tau, kinds: s.kinds });
    const at = atTime(rows, 10 ** s.logt);
    return { ...at, rows, even: equalShare(at.T), pn: (1 - at.X) / at.X, swaps: (at.down + at.up) / at.H, gap: off(at.X, at.Y) };
  },
  hand: {
    near: (s, x, y) => !!P && P.at && hypot(x - P.at[0], y - P.at[1]) < 32,
    move(s, x) { s.anim = false; s.logt = clamp(log10(P.X.invert(x)), -2, 3); },
  },
  predictions: [
    { id: 'n-short', scenario: 'start', ask: 'Fusion is about to start. Suppose a free neutron lived only 300 s instead of 878 s. How many neutrons are left at this moment?', apply(s) { s.tau = 300; }, watch: [{ id: 'x', label: 'share of neutrons', get: (c) => c.X }], expect: { x: 'smaller' }, why: 'Two things take them. More have decayed by now. And a neutron that decays fast also swaps fast, so the swapping went on longer and left fewer.' },
    { id: 'n-four', scenario: 'start', ask: 'Add a fourth kind of neutrino. Space then grows faster. How many neutrons are left at this moment?', apply(s) { s.kinds = 4; }, watch: [{ id: 'x', label: 'share of neutrons', get: (c) => c.X }], expect: { x: 'bigger' }, why: 'Faster growth stops the swapping sooner, while it was hotter and neutrons were more common.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.38);
    const mid = [(left.x0 + left.x1) / 2, (left.y0 + left.y1) / 2 - 16];
    const R = min(left.x1 - left.x0, left.y1 - left.y0 - 52) / 2 - 8;
    ctx.fillStyle = alpha(C.gold, 0.06); ctx.beginPath(); ctx.arc(...mid, R + 5, 0, 7); ctx.fill();
    if (blind) words(ctx, '?', ...mid, { color: C.muted, bold: true });
    else SPOTS.forEach(([x, y, rank]) => { ctx.fillStyle = rank < round(100 * c.X) ? C.blue : C.red; ctx.beginPath(); ctx.arc(mid[0] + x * R, mid[1] + y * R, clamp(R / 15, 2.4, 6), 0, 7); ctx.fill(); });
    const y = mid[1] + R + 18;
    for (const [dy, color, text] of [[0, C.blue, blind ? 'neutrons' : `${round(100 * c.X)} neutrons`], [16, C.red, blind ? 'protons' : `${100 - round(100 * c.X)} protons`]]) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(mid[0] - 42, y + dy, 4, 0, 7); ctx.fill(); words(ctx, text, mid[0] - 32, y + dy, { color: C.text, align: 'left' }); }

    P = plotIn(B, right, { lo: 0.01, hi: 1000, log: true }, { lo: 0, hi: 0.5 }, { left: 40, right: 16, top: 30, bottom: 42 });
    P.at = null;
    axes(P, { xLabel: 'seconds since the start', yLabel: 'share of neutrons', xFmt: decade });
    if (blind) return;
    const path = TIMES.map((t) => atTime(c.rows, t));
    line(P, path.map((a, i) => [TIMES[i], equalShare(a.T)]), { color: alpha(C.text, 0.5), width: 1.3, dash: [5, 4] });
    line(P, path.map((a, i) => [TIMES[i], a.X]), { color: C.blue, width: 2.6 });
    words(ctx, 'dashed: in balance', P.box.x1, P.box.y0 + 8, { color: C.dim, align: 'right', edge: C.bg });
    bead(P, 10 ** s.logt, c.X);
    P.at = [P.X(10 ** s.logt), P.Y(c.X)];
  },
  law: () => [String.raw`\frac{n}{p}=e^{-Q/kT},\ \ Q=1.293\ \text{MeV}`],
  liveRows: (s, c) => kv('Temperature', heat(c.T)) + kv('kT', `${amount(c.T)} MeV`) + kv('Protons for each neutron', amount(c.pn)) + kv('If they kept swapping', `${amount(100 * c.even)}% neutrons`) + kv('Swaps in the time 1/H', amount(c.swaps)),
  readout: (s, c) => cells([['Temperature', heat(c.T)], ['Neutrons', `${amount(100 * c.X)}%`], ['Protons for each neutron', amount(c.pn)]]),
  coach(s, c) {
    if (c.swaps > 5) return { title: 'In balance', body: 'Neutrons and protons turn into each other many times while space doubles. Protons are a bit lighter, so as it cools there are more of them.' };
    if (c.T > 0.25) return { title: 'The swapping stops', body: 'The neutrinos no longer meet anything in time. The share of neutrons comes off the dashed line and is left nearly where it is.' };
    return { title: 'The clock runs', body: 'The neutrons left over decay one by one, with a life of about a quarter of an hour. Whatever binds them soon will save them.' };
  },
});

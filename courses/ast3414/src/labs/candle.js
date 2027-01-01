/**
 * Brightness of one kind of explosion. The learner changes what fills the universe and sees how much fainter a far supernova looks.
 */
import { across, comoving, comovingCheck, modulus, off } from '@flux/subjects/physics/cosmos.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, axes, begin, line, plotIn } from './diagram.js';
import { amount, bead, clamp, disc, halves, words } from './kit.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const { hypot, min, sqrt, abs } = Math;
const H = 70;
/** Brightness a supernova of this type has at 10 parsecs, in magnitudes. */
const PEAK = -19.3;
const SLIDERS = [
  { key: 'z', label: 'Redshift of the supernova', min: 0.05, max: 1.8, step: 0.01 },
  { key: 'm', label: 'Matter ÷ critical', min: 0.1, max: 1.2, step: 0.01 },
  { key: 'L', label: 'Dark energy ÷ critical', min: -0.5, max: 1, step: 0.01 },
];
const SCENARIOS = [
  { id: 'ours', name: 'The measured mix, z = 0.5', z: 0.5, m: 0.31, L: 0.69 },
  { id: 'plain', name: 'Matter only, flat', z: 0.5, m: 1, L: 0 },
  { id: 'thin', name: 'Little matter, no dark energy', z: 0.5, m: 0.3, L: 0 },
  { id: 'far', name: 'The measured mix, z = 1.5', z: 1.5, m: 0.31, L: 0.69 },
  { id: 'near', name: 'A near one, z = 0.05', z: 0.05, m: 0.31, L: 0.69 },
];
const world = (m, L) => ({ H, m, r: 0, L });
const PLAIN = world(1, 0);
const reach = (z, M, from, n) => (1 + z) * across(z, M, from ? (a, b) => from(a, b, n) : undefined);
const fainter = (z, M, n = 60) => modulus(reach(z, M, comoving, n)) - modulus(reach(z, PLAIN, comoving, n));
const ZS = Array.from({ length: 37 }, (_, i) => 0.02 + (i * 1.98) / 36);
let P = null;

export default defineLab({
  id: 'candle',
  exam: 'u4',
  title: 'One lamp, far away',
  app: false,
  hint: 'Drag the bead: sideways for redshift, up for more dark energy.',
  gapLimit: 1e-3,
  defaultState: () => ({ z: 0.5, m: 0.31, L: 0.69, scenarioId: 'ours' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) { const { z, m, L } = SCENARIOS.find((x) => x.id === id); Object.assign(s, { z, m, L, scenarioId: id }); },
  controls: () => `${sliders(SLIDERS, { z: 0.5, m: 0.31, L: 0.69 })}<p class="tiny">H₀ is 70 km/s per Mpc here. The curves come from the model. No measured supernovae are drawn.</p>`,
  bind: (api) => bindSliders(SLIDERS, api),
  syncControls: (s) => syncSliders(SLIDERS, s),
  compute(s) {
    const M = world(s.m, s.L);
    const D = reach(s.z, M);
    const plain = reach(s.z, PLAIN);
    const mu = modulus(D);
    return { D, plain, mu, seen: mu + PEAK, extra: mu - modulus(plain), share: (plain / D) ** 2, now: D / (1 + s.z), gap: off(D, (1 + s.z) * across(s.z, M, comovingCheck)) };
  },
  hand: {
    near: (s, x, y) => !!P && P.at && hypot(x - P.at[0], y - P.at[1]) < 30,
    move(s, x, y) {
      s.z = clamp(P.X.invert(x), 0.05, 1.8);
      if (s.z < 0.12) return;
      const want = P.Y.invert(y);
      let [lo, hi] = [-0.5, 1];
      for (let i = 0; i < 16; i++) { const k = (lo + hi) / 2; if (fainter(s.z, world(s.m, k)) < want) lo = k; else hi = k; }
      s.L = Number(((lo + hi) / 2).toFixed(3));
    },
  },
  predictions: [
    { id: 'candle-swap', scenario: 'plain', ask: 'Start with a flat universe of matter only. Swap 70% of the matter for dark energy and keep the redshift. How bright is the supernova now?', apply(s) { s.m = 0.3; s.L = 0.7; }, watch: [{ id: 'b', label: 'brightness', get: (c) => c.share }], expect: { b: 'smaller' }, why: 'With less slowing it took longer to grow from that size to this. The light flew farther, so it is spread over a larger sphere.' },
    { id: 'candle-far', scenario: 'ours', ask: 'Look at a supernova at twice the redshift, in the same universe. How much light reaches us?', apply(s) { s.z = 1; }, watch: [{ id: 'd', label: 'light received', get: (c) => 1 / c.D ** 2 }], expect: { d: 'smaller' }, why: 'It is farther, and its photons are stretched more and arrive farther apart. All three make it fainter: 5.4 times in all.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.4);
    const w = left.x1 - left.x0;
    const big = min(w * 0.17, (left.y1 - left.y0) * 0.24);
    const y = (left.y0 + left.y1) / 2 - 12;
    const xs = [left.x0 + w * 0.27, left.x0 + w * 0.73];
    disc(ctx, xs[0], y, big * 0.8, [255, 226, 170]);
    if (blind) words(ctx, '?', xs[1], y, { color: C.muted, bold: true }); else disc(ctx, xs[1], y, big * 0.8 * sqrt(min(1.9, c.share)), [255, 226, 170]);
    const under = y + big * 1.1 + 22;
    words(ctx, 'matter only', xs[0], under, { color: C.muted });
    words(ctx, '100%', xs[0], under + 17, { color: C.text, bold: true });
    words(ctx, 'this one', xs[1], under, { color: C.muted });
    words(ctx, blind ? '?' : `${Math.round(100 * c.share)}%`, xs[1], under + 17, { color: C.yellow, bold: true });
    words(ctx, `both at z = ${amount(s.z)}`, left.x0 + w / 2, y - big * 1.1 - 20, { color: C.muted });

    P = plotIn(B, right, { lo: 0, hi: 2 }, { lo: -0.4, hi: 1.2 }, { left: 40, right: 14, top: 30, bottom: 42 });
    P.at = null;
    axes(P, { xLabel: 'redshift', yLabel: 'fainter by (magnitudes)' });
    line(P, [[0, 0], [2, 0]], { color: C.muted, width: 1.5 });
    if (blind) return;
    const edge = { color: C.dim, edge: C.bg };
    words(ctx, 'matter only', P.box.x1 - 4, P.Y(0) + 11, { ...edge, align: 'right' });
    const M = world(s.m, s.L);
    line(P, [[0, 0], ...ZS.map((z) => [z, fainter(z, world(1e-9, 0))])], { color: alpha(C.text, 0.5), width: 1.3, dash: [5, 4] });
    words(ctx, 'dashed: empty', P.box.x1, P.box.y0 + 8, { ...edge, align: 'right' });
    line(P, [[0, 0], ...ZS.map((z) => [z, fainter(z, M)])], { color: C.yellow, width: 2.6 });
    bead(P, s.z, c.extra);
    P.at = [P.X(s.z), P.Y(c.extra)];
  },
  law: () => [String.raw`F=\frac{L}{4\pi D_L^2}`, String.raw`m-M=5\log_{10}\frac{D_L}{10\ \text{pc}}`],
  liveRows: (s, c) => kv('Distance now', `${amount(c.now)} Mpc`) + kv('Distance by brightness', `${amount(c.D)} Mpc`) + kv('Magnitude seen', c.seen.toFixed(2)) + kv('Fainter than in a matter universe by', `${c.extra.toFixed(2)} magnitudes`),
  readout: (s, c) => cells([['Distance by brightness', `${amount(c.D)} Mpc`], ['Magnitude seen', c.seen.toFixed(2)], ['Brightness against matter only', `${Math.round(100 * c.share)}%`]]),
  coach(s, c) {
    if (s.z < 0.12) return { title: 'Too near to tell', body: 'Close by, every universe with the same rate today gives the same distance. Near supernovae measure the rate. Far ones measure what fills the universe.' };
    if (abs(c.extra) < 0.03) return { title: 'The reference', body: 'This is as bright as in a flat universe of matter only. Before 1998 many expected to find this line, or one a little above it.' };
    if (s.L > s.m / 2) return { title: 'Fainter: it speeds up', body: 'The light had farther to go. This is what the two teams of 1998 found. They had expected the far supernovae to be a little brighter than an even expansion gives.' };
    return { title: 'Slowing, but by less', body: 'With less matter there is less slowing, and the supernova is fainter than in a full universe. Without dark energy it never gets above the dashed line.' };
  },
});

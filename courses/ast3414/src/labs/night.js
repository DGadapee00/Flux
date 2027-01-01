/**
 * Why the night is dark. A forest seen from above. The learner drags how far the eye can see.
 */
import { cover, coverByRings, off } from '@flux/subjects/physics/cosmos.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, axes, begin, line, plotIn } from './diagram.js';
import { amount, bead, clamp, ring, words } from './kit.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const { hypot, min, max, PI, sin, cos, atan2, asin, log10 } = Math;
const SLIDERS = [
  { key: 'R', label: 'How far you can see, m', min: 2, max: 200, step: 1 },
  { key: 'w', label: 'Width of a trunk, m', min: 0.1, max: 1.5, step: 0.05 },
  { key: 'n', label: 'Trees in 100 m²', min: 0.5, max: 8, step: 0.1 },
];
const SCENARIOS = [
  { id: 'edge', name: 'A small wood', R: 30, w: 0.5, n: 2 },
  { id: 'deep', name: 'A deep forest', R: 180, w: 0.6, n: 3 },
  { id: 'thin', name: 'Thin trunks, far apart', R: 100, w: 0.2, n: 1 },
  { id: 'thick', name: 'Old, thick trees', R: 60, w: 1.3, n: 1 },
];
/** Trees at fixed places, drawn from a fixed sequence, in a square 400 m wide with up to 8 in each 100 m². */
const TREES = (() => {
  let u = 7;
  const next = () => { u = (u * 16807) % 2147483647; return u / 2147483647; };
  return Array.from({ length: 12800 }, () => [400 * next() - 200, 400 * next() - 200]).filter(([x, y]) => hypot(x, y) > 1.6);
})();
const near = (s) => TREES.slice(0, Math.round((TREES.length * s.n) / 8)).filter(([x, y]) => hypot(x, y) < s.R);
/** Walk every tree and mark the directions it blocks. */
function view(s) {
  const N = 720;
  const hit = new Array(N).fill(0);
  for (const [x, y] of near(s)) {
    const d = hypot(x, y);
    const half = asin(min(1, s.w / 2 / d));
    const mid = atan2(y, x);
    for (let i = Math.ceil(((mid - half) / (2 * PI)) * N); i <= ((mid + half) / (2 * PI)) * N; i++) { const j = ((i % N) + N) % N; hit[j] = hit[j] ? min(hit[j], d) : d; }
  }
  return hit;
}
let S = null;
let P = null;
let held = 'ring';

export default defineLab({
  id: 'night',
  exam: 'u1',
  title: 'Why the night is dark',
  app: false,
  hint: 'Drag the edge of what you can see outward.',
  gapLimit: 1e-4,
  defaultState: () => ({ R: 30, w: 0.5, n: 2, scenarioId: 'edge' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) { const { R, w, n } = SCENARIOS.find((x) => x.id === id); Object.assign(s, { R, w, n, scenarioId: id }); },
  controls: () => `${sliders(SLIDERS, { R: 30, w: 0.5, n: 2 })}<p class="tiny">Each trunk stands for a star. How far you can see stands for how long the light has had to travel.</p>`,
  bind: (api) => bindSliders(SLIDERS, api),
  syncControls: (s) => syncSliders(SLIDERS, s),
  compute(s) {
    const n = s.n / 100;
    const share = cover(n, s.w, s.R);
    return { share, gaps: 1 - share, free: 1 / (n * s.w), times: s.R * n * s.w, count: n * PI * s.R ** 2, gap: off(share, coverByRings(n, s.w, s.R)) };
  },
  hand: {
    near(s, x, y) {
      if (P && hypot(x - P.X(s.R), y - P.at) < 26) { held = 'chart'; return true; }
      held = 'ring';
      return !!S && Math.abs(hypot(x - S.mid[0], y - S.mid[1]) - S.r) < 24;
    },
    move(s, x, y) { s.R = clamp(held === 'chart' ? P.X.invert(x) : hypot(x - S.mid[0], y - S.mid[1]) / S.k, 2, 200); },
  },
  predictions: [
    { id: 'night-far', scenario: 'edge', ask: 'In the small wood 26% of the view is trunk. Now the wood goes on and you see 200 m, not 30 m. What happens to the gaps?', apply(s) { s.R = 200; }, watch: [{ id: 'g', label: 'the share of gaps', get: (c) => c.gaps }], expect: { g: 'smaller' }, why: 'Far trees look thin, but there are more of them. Each ring of forest blocks the same share of what is still open. So the gaps close.' },
    { id: 'night-width', scenario: 'edge', ask: 'Double the width of every trunk. By what factor does the distance to a typical trunk change?', apply(s) { s.w = 1; }, watch: [{ id: 'f', label: 'typical distance to a trunk', get: (c) => c.free }], mode: 'factor', factors: [2, 1, 0.5, 0.25], expect: { f: 0.5 }, why: 'A trunk twice as wide stops twice as many lines of sight. You see half as far before you meet one.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const W = free.x1 - free.x0;
    const H = free.y1 - free.y0;
    const wide = W > 1.3 * H;
    const strip = wide ? 64 : 46;
    const topH = H - strip - 26;
    const left = { x0: free.x0, x1: free.x0 + (wide ? 0.5 : 0.46) * W, y0: free.y0, y1: free.y0 + topH };
    const right = { ...left, x0: left.x1, x1: free.x1 };
    const r = min(left.x1 - left.x0, topH) / 2 - 10;
    const reach = max(40, min(205, s.R * 1.12));
    const k = r / reach;
    const mid = [(left.x0 + left.x1) / 2, (left.y0 + left.y1) / 2];
    S = { mid, k, r: s.R * k };
    ctx.save();
    ctx.beginPath(); ctx.arc(...mid, r, 0, 2 * PI); ctx.clip();
    ctx.fillStyle = alpha(C.green, 0.05); ctx.fillRect(mid[0] - r, mid[1] - r, 2 * r, 2 * r);
    const list = TREES.slice(0, Math.round((TREES.length * s.n) / 8));
    for (const [x, y] of list) {
      const d = hypot(x, y);
      if (d > reach) continue;
      ctx.fillStyle = d < s.R ? C.gold : alpha(C.dim, 0.35);
      ctx.beginPath(); ctx.arc(mid[0] + x * k, mid[1] - y * k, max(0.8, (s.w / 2) * k), 0, 7); ctx.fill();
    }
    ctx.restore();
    ring(ctx, ...mid, s.R * k, C.yellow, [], 2.5);
    ctx.fillStyle = C.blue; ctx.beginPath(); ctx.arc(...mid, 4, 0, 7); ctx.fill();
    words(ctx, 'you', mid[0], mid[1] - 13, { color: C.blue, edge: C.bg });

    P = plotIn(B, right, { lo: 0, hi: 200 }, { lo: 0, hi: 1 }, { left: 44, right: 14, top: 30, bottom: 42 });
    P.at = -1e6;
    axes(P, { xLabel: 'how far you see, m', yLabel: 'share blocked' });
    if (!blind) {
      line(P, Array.from({ length: 81 }, (_, i) => [i * 2.5, cover(s.n / 100, s.w, i * 2.5)]), { color: C.gold, width: 2.5 });
      bead(P, s.R, c.share);
      P.at = P.Y(c.share);
    }
    // What you see, all the way round.
    const y0 = free.y1 - strip;
    const x0 = free.x0 + 12;
    const wd = W - 24;
    words(ctx, 'What you see, turning all the way round', x0, y0 - 12, { color: C.muted, align: 'left' });
    ctx.fillStyle = '#10151d'; ctx.fillRect(x0, y0, wd, strip - 8);
    if (blind) { words(ctx, 'hidden while you work', x0 + wd / 2, y0 + strip / 2 - 4, { color: C.dim }); return; }
    view(s).forEach((d, i) => { if (!d) return; const u = clamp(1.05 - 0.5 * (log10(d) / 2.3), 0.45, 1); ctx.fillStyle = `rgba(240, 172, 95, ${u})`; ctx.fillRect(x0 + (i / 720) * wd, y0, wd / 720 + 0.6, strip - 8); });
  },
  law: () => [String.raw`\text{blocked}=1-e^{-R/\ell}`, String.raw`\ell=\frac{1}{n\,w}`],
  liveRows: (s, c) => kv('View blocked', `${amount(100 * c.share)}%`) + kv('Gaps left', `${amount(100 * c.gaps)}%`) + kv('Typical distance to a trunk', `${amount(c.free)} m`) + kv('Trees in reach', amount(c.count)),
  readout: (s, c) => cells([['You see', `${amount(s.R)} m`], ['Blocked', `${amount(100 * c.share)}%`], ['Typical distance', `${amount(c.free)} m`], ['Trees in reach', amount(c.count)]]),
  coach(s, c) {
    if (c.share > 0.95) return { title: 'No gaps left', body: 'Whichever way you look, you meet a trunk. A universe that was endless and always there would be like this: every line of sight would end on a star, and the whole sky would glow.' };
    if (c.share < 0.2) return { title: 'Mostly gaps', body: 'Light has reached you from a small region only, so most directions end on nothing. Our night sky is like this. The universe has an age, and far light has not had time to arrive.' };
    return { title: 'The gaps are closing', body: 'Far trees look thin, but each ring holds more of them. The two effects cancel, so every ring blocks the same share of what is open.' };
  },
});

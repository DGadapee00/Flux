/** Where is the middle? The learner drags the Sun through the Galaxy and sees the globular clusters bunch up on one side. */
import { CLUSTERS, census } from '@flux/subjects/physics/galaxy-inside.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, begin } from './diagram.js';
import { amount, bead, clamp, fits, graph, halves, handles, inside, middle, percent, shaft, slim, spiral, words } from './sky.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const SLIDERS = [{ key: 'd', label: 'Sun’s distance from the center (kpc)', min: 0, max: 18, step: 0.1 }];
const SCENARIOS = [
  { id: 'sun', name: 'Where the Sun is', d: 8.2 },
  { id: 'middle', name: 'At the center', d: 0 },
  { id: 'edge', name: 'Out near the edge', d: 15 },
  { id: 'near', name: 'A little off center', d: 3 },
];
const H = handles();

export default defineLab({
  id: 'center',
  exam: 'u1',
  title: 'Find the middle',
  hint: 'Drag the Sun out from the center. Watch which way the clusters lie.',
  gapLimit: 1e-6,
  defaultState: () => ({ d: 8.2, scenarioId: 'sun' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) { Object.assign(s, { d: SCENARIOS.find((x) => x.id === id).d, scenarioId: id }); },
  controls: () => `${sliders(SLIDERS, { d: 8.2 })}<p class="tiny">150 clusters, placed by a rule that fits the real ones: many near the center, few far out.</p>`,
  bind: (api) => bindSliders(SLIDERS, api),
  syncControls: (s) => syncSliders(SLIDERS, s),
  compute: (s) => census(s),
  hand: H.hand,
  predictions: [
    { id: 'center-move', scenario: 'sun', ask: 'Put the Sun at the center. What happens to the number of clusters on the crowded side?', apply(s) { s.d = 0; }, watch: [{ id: 'n', label: 'clusters on that side', get: (c) => c.toward }], expect: { n: 'smaller' }, why: 'From the center, half of the clusters lie each way. Any lean in the count means you are off center.' },
    { id: 'center-half', scenario: 'sun', ask: 'Put the Sun at half its distance from the center. By what factor does the average position of the clusters, measured from the Sun, change?', apply(s) { s.d /= 2; }, watch: [{ id: 'm', label: 'distance to the average', get: (c) => c.mean }], mode: 'factor', factors: [2, 1, 0.5, 0.25], expect: { m: 0.5 }, why: 'The clusters stay where they are. Their average is the center, so its distance from you is your distance from the center.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = blind ? [free, free] : halves(free, 0.58, 0.58);
    const mid = middle(left);
    const k = fits(left, 8) / 20;
    const sun = [mid[0] + s.d * k, mid[1]];
    inside(ctx, left, () => {
      spiral(ctx, ...mid, 15 * k, { fade: 0.45 });
      for (const [x, y] of CLUSTERS) {
        const ahead = x < s.d;
        ctx.fillStyle = blind ? C.muted : ahead ? '#ffc46b' : '#7fb8ff';
        ctx.beginPath(); ctx.arc(mid[0] + x * k, mid[1] - y * k, 2.6, 0, 7); ctx.fill();
      }
      if (blind) { words(ctx, 'Globular clusters round the Galaxy', mid[0], left.y0 + 14, { color: C.muted, within: left }); return; }
      ctx.strokeStyle = alpha(C.text, 0.35); ctx.setLineDash([4, 5]);
      ctx.beginPath(); ctx.moveTo(sun[0], left.y0 + 24); ctx.lineTo(sun[0], left.y1 - 24); ctx.stroke(); ctx.setLineDash([]);
      if (s.d * k > 26) shaft(ctx, sun[0] - 14, sun[1], mid[0] + 5, mid[1], C.text, 2);
      words(ctx, '+', ...mid, { bold: true, edge: '#121316' });
      bead(ctx, ...sun);
      words(ctx, 'Sun', sun[0], sun[1] + 22, { bold: true, color: C.yellow, edge: '#121316', within: left });
      words(ctx, `${c.toward} this side`, sun[0] - 8, left.y0 + 14, { color: '#ffc46b', align: 'right', edge: '#121316', within: left });
      words(ctx, `${c.away} behind`, sun[0] + 8, left.y1 - 12, { color: '#7fb8ff', align: 'left', edge: '#121316', within: left });
    });
    H.set(blind ? [] : [{ id: 'sun', x: sun[0], y: sun[1], r: 36, move(st, x) { st.d = clamp(Math.round(((x - mid[0]) / k) * 10) / 10, 0, 18); } }]);
    if (blind) return;
    const hi = Math.max(...c.bins) * 1.18;
    const P = graph(B, right, { lo: -195, hi: 165 }, { lo: 0, hi }, { xLabel: slim(right) ? 'direction' : 'direction, degrees from the center', yLabel: 'clusters seen', xFmt: (v) => ([-100, 0, 100].includes(v) ? `${v}°`.replace('-', '−') : '') });
    c.bins.forEach((n, i) => {
      const at = -180 + 30 * i;
      const [a, b] = [P.X(at - 14), P.X(at + 14)];
      ctx.fillStyle = Math.abs(at) < 90 ? alpha('#ffc46b', 0.85) : alpha('#7fb8ff', 0.85);
      ctx.fillRect(a, P.Y(n), b - a, P.Y(0) - P.Y(n));
    });
  },
  law: () => [String.raw`\vec r_{\text{center}} = \frac{1}{N}\sum_i \vec r_i`],
  liveRows: (s, c) => kv('On the center’s side', `${c.toward} of ${c.n}`) + kv('Behind you', `${c.away} of ${c.n}`) + kv('Average of all the clusters', `${amount(c.mean)} kpc away`) + kv('That is', `${amount(c.ly)} light-years`),
  readout: (s, c) => cells([['Ahead', `${c.toward}`], ['Behind', `${c.away}`], ['Share ahead', percent(c.share)], ['Average position', `${amount(c.mean)} kpc`]]),
  coach(s, c) {
    if (s.d < 0.5) return { title: 'The same every way', body: 'From the center, the counts are even. The real sky is nothing like this. Most globular clusters lie in the half of the sky round Sagittarius.' };
    if (s.d > 13) return { title: 'Out near the edge', body: `From here ${c.toward} of ${c.n} clusters lie ahead. Almost nothing is behind you. The sky would look even more one-sided than ours does.` };
    return { title: 'The clusters give you away', body: `${c.toward} of ${c.n} clusters lie on one side of you. Average all their positions and you land on the center, ${amount(c.mean)} kpc away. Dust cannot spoil this, because most clusters stand above or below the disc.` };
  },
});

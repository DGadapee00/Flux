/** How far can you see? The learner drags the rim of what a telescope reaches, through clear space and through dust. */
import { seen, sight } from '@flux/subjects/physics/galaxy-inside.js';
import { R0 } from '@flux/subjects/physics/galaxy-units.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, begin, dot, line } from './diagram.js';
import { amount, bead, clamp, fits, graph, halves, handles, inside, middle, percent, ring, slim, spiral, words } from './sky.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const SLIDERS = [
  { key: 'm', label: 'Faintest magnitude seen', min: 6, max: 28, step: 0.1 },
  { key: 'M', label: 'Star’s absolute magnitude', min: -6, max: 5, step: 0.1 },
  { key: 'A', label: 'Dust (magnitudes per kpc)', min: 0, max: 2, step: 0.05 },
];
const SCENARIOS = [
  { id: 'herschel', name: 'Herschel’s count', m: 13.2, M: 0, A: 1 },
  { id: 'clear', name: 'The same telescope, no dust', m: 13.2, M: 0, A: 0 },
  { id: 'big', name: 'A modern telescope, a bright giant', m: 26, M: -3, A: 1 },
  { id: 'sunlike', name: 'Stars like the Sun', m: 20, M: 4.8, A: 1 },
  { id: 'up', name: 'Looking up, out of the disc', m: 20, M: 0, A: 0.1 },
];
const H = handles();
const WIDE = 15;
const size = (d) => (d < 1 ? `${amount(d * 1000)} pc` : `${amount(d)} kpc`);

export default defineLab({
  id: 'reach',
  exam: 'u1',
  title: 'How far can you see?',
  hint: 'Drag the yellow bead out or in. It sets how faint a star your telescope can see.',
  gapLimit: 1e-6,
  defaultState: () => ({ ...SCENARIOS[0], scenarioId: 'herschel' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) { const { m, M, A } = SCENARIOS.find((x) => x.id === id); Object.assign(s, { m, M, A, scenarioId: id }); },
  controls: () => `${sliders(SLIDERS, SCENARIOS[0])}<p class="tiny">A big magnitude is a faint star. Real dust is patchy. The lab spreads it evenly.</p>`,
  bind: (api) => bindSliders(SLIDERS, api),
  syncControls: (s) => syncSliders(SLIDERS, s),
  compute: (s) => sight(s),
  hand: H.hand,
  predictions: [
    { id: 'reach-deep', scenario: 'clear', ask: 'There is no dust. Your new telescope sees stars 5 magnitudes fainter. By what factor does its reach grow?', apply(s) { s.m += 5; }, watch: [{ id: 'd', label: 'the reach', get: (c) => c.d }], mode: 'factor', factors: [2.5, 5, 10, 100], expect: { d: 10 }, why: 'Five magnitudes are a factor of 100 in light. Light thins as the square of distance, so the reach grows by the square root, 10.' },
    { id: 'reach-dust', scenario: 'herschel', ask: 'Now there is dust, 1 magnitude per kpc. The same new telescope sees 5 magnitudes fainter. Does its reach grow 10 times?', apply(s) { s.m += 5; }, watch: [{ id: 'd', label: 'it grows 10 times', get: (c, s) => c.d > 15 }], mode: 'bool', expect: { d: false }, why: 'Each extra kpc costs distance and dust too. The reach goes from 1.9 to 4.8 kpc. Dust beats big mirrors.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = blind ? [free, free] : halves(free, 0.56, 0.54);
    const box = { ...left, y0: left.y0 + 4, y1: left.y1 - 4 };
    const mid = middle(box);
    const R = fits(box, 16);
    const k = R / WIDE;
    inside(ctx, left, () => {
      spiral(ctx, ...mid, 15 * k, { turn: 0.6 });
      const sun = [mid[0], mid[1] + R0 * k];
      if (!blind) {
        // What you cannot reach stays in the dark.
        ctx.fillStyle = 'rgba(12, 13, 16, 0.72)';
        ctx.beginPath(); ctx.rect(left.x0, left.y0, left.x1 - left.x0, left.y1 - left.y0); ctx.arc(...sun, Math.max(3, c.d * k), 0, 2 * Math.PI, true); ctx.fill('evenodd');
        ring(ctx, ...sun, c.clear * k, alpha(C.blue, 0.8), [5, 5]);
        ring(ctx, ...sun, Math.max(3, c.d * k), C.yellow, [], 2);
      }
      ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(...sun, 4, 0, 7); ctx.fill();
      words(ctx, 'Sun', sun[0], sun[1] + 15, { edge: '#121316', within: left });
      words(ctx, 'center', mid[0] - 14, mid[1] - 12, { color: C.muted, align: 'right', edge: '#121316' });
      if (!blind) {
        const r = clamp(c.d * k, 14, mid[1] + R0 * k - left.y0 - 14);
        const at = [sun[0], sun[1] - r];
        bead(ctx, ...at);
        words(ctx, size(c.d), sun[0] + 16, at[1] + (r > 40 ? 2 : -10), { align: 'left', bold: true, color: C.yellow, edge: '#121316', within: left });
        if (c.clear * k < R && c.A > 0 && (c.clear - c.d) * k > 24 && c.clear * k > 46) words(ctx, 'with no dust', sun[0], sun[1] + c.clear * k - 12, { color: C.blue, edge: '#121316', within: left });
        H.set([{ id: 'rim', x: at[0], y: at[1], r: 34, move(st, x, y) { const d = clamp(Math.hypot(x - sun[0], y - sun[1]) / k, 0.02, 60); st.m = clamp(seen(st.M, d, st.A), 6, 28); } }]);
      } else H.set([]);
    });
    if (blind) return;
    const top = Math.max(s.m + 3, seen(s.M, 4, s.A));
    const P = graph(B, right, { lo: 0.05, hi: 50, log: true }, { lo: Math.min(s.m - 8, 4), hi: top }, { xLabel: 'distance, kpc', yLabel: 'magnitude seen', yFmt: (v) => String(v), xFmt: (v) => ([0.1, 1, 10].includes(v) ? String(v) : '') });
    const xs = Array.from({ length: 120 }, (_, i) => 0.05 * 1000 ** (i / 119));
    line(P, xs.map((d) => [d, seen(s.M, d, 0)]), { color: C.blue, dash: [5, 5], width: 1.5 });
    line(P, xs.map((d) => [d, seen(s.M, d, s.A)]), { color: C.text, width: 2.5 });
    line(P, [[0.05, s.m], [50, s.m]], { color: alpha(C.yellow, 0.7), width: 1.5 });
    if (!slim(right)) words(ctx, 'faintest you see', P.box.x1 - 4, P.Y(s.m) + 11, { color: C.yellow, align: 'right', edge: '#121316' });
    dot(P, clamp(c.d, 0.05, 50), s.m, { color: C.yellow, r: 6, ring: alpha(C.yellow, 0.5) });
    if (s.A > 0.02 && !slim(right)) { words(ctx, 'dust and distance', P.box.x1 - 4, P.box.y1 - 27, { align: 'right' }); words(ctx, 'distance alone (dashed)', P.box.x1 - 4, P.box.y1 - 10, { color: C.blue, align: 'right' }); }
  },
  law: () => [String.raw`m - M = 5\log_{10}\frac{d}{10\ \text{pc}} + A`],
  liveRows: (s, c) => kv('You see it out to', size(c.d)) + kv('That is', `${amount(c.ly)} light-years`) + kv('With no dust', size(c.clear)) + kv('Dust on the way', `${amount(c.dust)} magnitudes`) + kv('Light that gets through', percent(c.left)),
  readout: (s, c) => cells([['Reach', size(c.d)], ['Without dust', size(c.clear)], ['Dust', `${amount(c.dust)} mag`], ['Light through', percent(c.left)]]),
  coach(s, c) {
    if (c.dust > 3) return { title: 'The dust wins', body: `Dust removes ${amount(c.dust)} magnitudes here. Only ${percent(c.left)} of the light gets through. A bigger mirror helps little, so people turn to infrared and radio.` };
    if (s.A < 0.02) return { title: 'Clear space', body: 'With no dust, 5 more magnitudes take you 10 times farther. That holds when you look up, out of the disc.' };
    if (s.A < 0.25) return { title: 'Up, out of the dust', body: `The dust is a thin layer. Look up and you leave it soon, so there is little in the way. You reach ${size(c.d)}. Along the disc, with the same telescope, you would see far less.` };
    return { title: 'A false middle', body: 'Dust stops your view at about the same distance in every direction along the disc. So the counts look even, and you seem to be in the middle. Herschel was fooled by this in 1785.' };
  },
});

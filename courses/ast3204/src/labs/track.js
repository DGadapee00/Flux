/** A young star shrinks. The learner drags its age, and it walks down and across the H–R diagram. */
import { road, young } from '@flux/subjects/physics/starbirth.js';
import { starColor } from '@flux/subjects/physics/starlight.js';
import { MAIN, leak } from '@flux/subjects/physics/stellar.js';
import { C, alpha, amount, bead, begin, cells, clamp, curve, disc, halves, kelvin, kv, makeLab, near, ring, suns, trace, words } from './kit.js';
import { plotIn } from './diagram.js';
import { hrAxes } from './hr.js';

const SLIDERS = [
  { key: 'logT', label: 'Age (years)', min: 4.5, max: 8.2, step: 0.01, log: true },
  { key: 'logM', label: 'Mass (Suns)', min: -0.39, max: 0.69, step: 0.01, log: true },
];
const years = (t) => (t >= 1e6 ? `${amount(t / 1e6)} million years` : `${amount(t / 1000)} thousand years`);
const STAGE = { down: 'shrinking and fading', across: 'shrinking and warming', done: 'on the main sequence' };
let P = null;

export default makeLab({
  id: 'track', exam: 'u8', title: 'Shrinking to a star',
  hint: 'Drag the yellow bead along the road.',
  gapLimit: 5e-3,
  sliders: SLIDERS,
  scenarios: [
    { id: 'sun', name: 'The young Sun', logT: 5, logM: 0 },
    { id: 'heavy', name: 'A young star of 3 Suns', logT: 4.7, logM: Math.log10(3) },
    { id: 'small', name: 'A young star of half a Sun', logT: 6, logM: Math.log10(0.5) },
  ],
  tip: 'Two rules make the road: first down at a steady heat, then across at a steady light.',
  compute: young,
  hand: {
    near: (s, x, y) => !!P && near(x, y, P.X(P.at[0]), P.Y(P.at[1])),
    move(s, x, y) {
      let best = [Infinity, s.logT];
      for (let t = 4.5; t <= 8.2; t += 0.01) { const c = young({ ...s, logT: t }); const d = Math.hypot(P.X(c.T) - x, P.Y(c.L) - y); if (d < best[0] - 1e-6) best = [d, t]; }
      s.logT = Math.round(best[1] * 100) / 100;
    },
  },
  predictions: [
    { id: 'track-fade', scenario: 'sun', ask: 'The Sun is 100,000 years old and as red as it will ever be. Let it age to a million years. What happens to its light?', apply(s) { s.logT = 6; }, watch: [{ id: 'L', label: 'its light', get: (c) => c.L }], expect: { L: 'smaller' }, why: 'Its surface stays near 4,000 K while it shrinks. Less surface at the same heat gives less light. So the star fades as it grows up.' },
    { id: 'track-heavy', scenario: 'sun', ask: 'Take a star of 3 Suns. Does it reach the main sequence sooner or later than the Sun?', apply(s) { s.logM = Math.log10(3); }, watch: [{ id: 't', label: 'the time it needs', get: (c) => c.total }], expect: { t: 'smaller' }, why: 'It has about 9 times the energy to give away as it shrinks, but it gives it away some 47 times as fast. Heavy stars hurry from the start.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.42);
    const [w, h] = [left.x1 - left.x0, left.y1 - left.y0];
    const cx = (left.x0 + left.x1) / 2; const cy = (left.y0 + left.y1) / 2;
    const first = young({ ...s, logT: 4.5 }).R;
    const k = (Math.min(w, h - 46) / 2 - 6) / (first * 1.2);
    disc(ctx, cx, cy, Math.max(1.5, (blind ? first : c.R) * k), blind ? [255, 190, 130] : starColor(c.T));
    ring(ctx, cx, cy, first * k, alpha(C.muted, 0.7));
    words(ctx, blind ? 'a star is born' : STAGE[c.stage], cx, left.y0 + 8, { color: blind ? C.muted : C.yellow, bold: !blind });
    words(ctx, blind ? `mass ${suns(c.M, amount)}` : `radius ${suns(c.R, amount)}`, cx, left.y1 - 6, { color: C.muted });
    if (blind) { P = null; return; }
    P = plotIn(B, right, { lo: 14000, hi: 3000, log: true }, { lo: 0.03, hi: 3000, log: true }, { left: 46, right: 14, top: 38, bottom: 42 });
    hrAxes(P, { temps: [10000, 6000, 4000], powers: [-1, 0, 1, 2, 3] });
    const inBox = (pts) => pts.filter(([T, L]) => T <= 14000 && T >= 3000 && L >= 0.03 && L <= 3000);
    trace(P, inBox(MAIN.map(([M, T]) => [T, leak(M)])), { color: alpha(C.blue, 0.8), width: 2, dash: [6, 4] });
    for (const M of [0.5, 1, 3]) if (Math.abs(M / c.M - 1) > 0.1) trace(P, inBox(walk(M)), { color: alpha(C.text, 0.25), width: 1.5 });
    trace(P, inBox(walk(c.M)), { color: C.red, width: 2.5 });
    ctx.save(); ctx.fillStyle = C.blue; ctx.beginPath(); const e = c.end; ctx.arc(P.X(e.T), P.Y(e.L), 4, 0, 2 * Math.PI); ctx.fill(); ctx.restore();
    P.at = [c.T, c.L];
    bead(P, c.T, c.L);
  },
  law: () => [String.raw`t\approx\frac{GM^2}{28\pi\sigma T^4R^3}`, String.raw`L=4\pi R^2\sigma T^4`],
  liveRows: (s, c) => kv('Mass', suns(c.M, amount)) + kv('Age', years(c.t)) + kv('Surface', kelvin(c.T)) + kv('Light', suns(c.L, amount)) + kv('Radius', suns(c.R, amount)) + kv('Reaches the main sequence after', years(c.total)),
  readout: (s, c) => cells([['Age', years(c.t)], ['Surface', kelvin(c.T)], ['Light', suns(c.L, amount)], ['Radius', suns(c.R, amount)]]),
  coach(s, c) {
    if (c.stage === 'done') return { title: 'Fusion has taken over', body: 'The core is hot enough to fuse hydrogen, and that pays for all the light. The star stops shrinking and stays here for most of its life.' };
    if (c.stage === 'across') return { title: 'Light finds a way through', body: 'The inside has grown hot and clear, and light carries the energy out. The star gives a steady light and keeps shrinking, so its surface must get hotter.' };
    return { title: 'Living on its fall', body: 'There is no fusion yet. The star shrinks, and half of the energy set free leaves as light. The whole star turns over like boiling water.' };
  },
});
function walk(M) { const w = road(M); return [...curve((t) => t, 3e4, w.total * 1.01, 80, true).map(([t]) => { const c = young({ logM: Math.log10(M), logT: Math.log10(t) }); return [c.T, c.L]; })]; }

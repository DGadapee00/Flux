/**
 * Down to a black hole. The learner squeezes a mass, and the speed needed to leave it climbs to the speed of light.
 */
import { escape, squeeze } from '@flux/subjects/physics/remnants.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, begin, dot, line, plotIn } from './diagram.js';
import { power } from './hr.js';
import { amount, clamp, disc, halves, ring, words } from './star.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const { log10, max, min } = Math;
const RANGE = [0, 6.2];
const SLIDERS = [
  { key: 'logM', label: 'Mass (Suns)', min: -0.3, max: 1.5, step: 0.01, log: true },
  { key: 'logR', label: 'Radius (km)', min: RANGE[0], max: RANGE[1], step: 0.001, log: true },
];
const SCENARIOS = [
  { id: 'sun', name: 'The Sun', M: 1, km: 695700 },
  { id: 'dwarf', name: 'A white dwarf', M: 0.6, km: 8840 },
  { id: 'neutron', name: 'A neutron star', M: 1.5, km: 10 },
  { id: 'hole', name: 'The dark mass in Cygnus X-1', M: 19.5, km: 50 },
];
const share = (v) => (v > 0.01 ? `${amount(100 * v)}% of light` : `${amount(299792.458 * v)} km/s`);
const kmText = (x) => `${amount(x)} km`;
let P = null;

export default defineLab({
  id: 'squeeze',
  exam: 'u4',
  title: 'Down to a black hole',
  app: false,
  hint: 'Drag the yellow bead left to squeeze the star.',
  gapLimit: 1e-6,
  defaultState: () => ({ logM: 0, logR: log10(695700), scenarioId: 'sun' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) {
    const { M, km } = SCENARIOS.find((x) => x.id === id);
    Object.assign(s, { logM: log10(M), logR: log10(km), scenarioId: id });
  },
  controls: () => `${sliders(SLIDERS, { logM: 0, logR: log10(695700) })}<p class="tiny">The mass stays the same while you squeeze. Far away, its gravity does not change.</p>`,
  bind: (api) => bindSliders(SLIDERS, api),
  syncControls: (s) => syncSliders(SLIDERS, s),
  compute: (s) => squeeze(s),
  hand: {
    near: (s, x, y) => !!P && Math.hypot(x - P.X(10 ** s.logR), y - P.at) < 30,
    move(s, x) { s.logR = clamp(log10(P.X.invert(x)), ...RANGE); },
  },
  predictions: [
    { id: 'squeeze-hundred', scenario: 'sun', ask: 'Squeeze the Sun to a hundredth of its radius, about the size of Earth. By what factor does its escape speed change?', apply(s) { s.logR -= 2; }, watch: [{ id: 'v', label: 'Escape speed', get: (c) => c.v }], mode: 'factor', factors: [10000, 100, 10, 1], expect: { v: 10 }, why: 'The energy needed to leave goes as one over the radius, so it grows 100 times. Energy goes as speed squared, so the speed grows 10 times.' },
    { id: 'squeeze-mass', scenario: 'hole', ask: 'Double the mass of this black hole. By what factor does the radius of no return change?', apply(s) { s.logM += log10(2); }, watch: [{ id: 'r', label: 'Radius of no return', get: (c) => c.rs }], mode: 'factor', factors: [8, 4, 2, 1.41], expect: { r: 2 }, why: 'The radius of no return is 2GM/c². It grows in step with the mass.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.4);
    const mid = [(left.x0 + left.x1) / 2, (left.y0 + left.y1) / 2 - 14];
    const r = min(left.x1 - left.x0, left.y1 - left.y0 - 70) / 2 / 1.3;
    if (!blind) {
      if (c.trapped) {
        ctx.save();
        const glow = ctx.createRadialGradient(...mid, r * 0.98, ...mid, r * 1.28);
        glow.addColorStop(0, 'rgba(255, 190, 120, 0.85)'); glow.addColorStop(1, 'rgba(255, 150, 80, 0)');
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(...mid, r * 1.28, 0, 2 * Math.PI); ctx.fill();
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(...mid, r, 0, 2 * Math.PI); ctx.fill();
        ctx.restore();
      } else {
        const fade = max(0.25, c.clock);
        disc(ctx, ...mid, r, [255, 240, 225].map((v, i) => Math.round(v * (i === 0 ? 1 : fade))));
        const hole = (r * c.rs) / c.km;
        if (hole > 1) { ctx.fillStyle = 'rgba(10, 11, 14, 0.8)'; ctx.beginPath(); ctx.arc(...mid, hole, 0, 2 * Math.PI); ctx.fill(); if (hole > 5) ring(ctx, ...mid, hole, C.red, [4, 3], 1.5); }
      }
      words(ctx, c.trapped ? 'nothing leaves' : `${kmText(c.km)} in radius`, mid[0], left.y1 - 28, { color: C.text, bold: true });
      words(ctx, c.trapped ? `hole: ${kmText(c.rs)} in radius` : (r * c.rs) / c.km > 5 ? `dark: ${amount(c.rs)} km, no return` : `no return: ${kmText(c.rs)}`, mid[0], left.y1 - 11, { color: c.trapped ? C.muted : C.red });
    }
    P = plotIn(B, right, { lo: 0.8, hi: 2e6, log: true }, { lo: 1e-3, hi: 4, log: true }, { left: 50, right: 14, top: 34, bottom: 42 });
    const { X, Y, box } = P;
    for (const e of [0, 2, 4, 6]) { ctx.fillStyle = C.grid; ctx.fillRect(X(10 ** e), box.y0, 1, box.y1 - box.y0); words(ctx, power(e), X(10 ** e), box.y1 + 12, { color: C.dim }); }
    for (const [v, name] of [[0.001, '0.1%'], [0.01, '1%'], [0.1, '10%'], [1, '100%']]) { ctx.fillStyle = C.grid; ctx.fillRect(box.x0, Y(v), box.x1 - box.x0, 1); words(ctx, name, box.x0 - 6, Y(v), { color: C.dim, align: 'right' }); }
    words(ctx, 'Escape speed, share of light speed', box.x0 - 40, box.y0 - 14, { color: C.muted, align: 'left' });
    words(ctx, 'Radius, km', box.x1, box.y1 + 30, { color: C.muted, align: 'right' });
    const edge = 'rgba(14, 15, 18, 0.9)';
    for (const [name, km] of [['Sun', 695700], ['Earth', 6371], ['a city', 12]]) {
      ctx.fillStyle = alpha(C.text, 0.25); ctx.fillRect(X(km), box.y1 - 24, 1, 24);
      words(ctx, name, X(km), box.y1 - 31, { color: C.muted, edge });
    }
    P.at = -99;
    if (blind) return;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(box.x0, box.y0, X(c.rs) - box.x0, box.y1 - box.y0);
    line(P, [[0.8, 1], [2e6, 1]], { color: alpha(C.red, 0.9), width: 1.5, dash: [5, 4] });
    words(ctx, 'speed of light', box.x1 - 4, Y(1) - 10, { color: C.red, align: 'right' });
    line(P, [[c.rs, 1], [2e6, escape(c.M, 2e6)]], { color: C.text, width: 2.5 });
    const y = min(1, c.v);
    P.at = Y(y);
    dot(P, c.km, y, { color: C.yellow, r: 7, ring: alpha(C.yellow, 0.45) });
  },
  law: () => [String.raw`v_{\text{esc}}=\sqrt{\frac{2GM}{R}}`, String.raw`R_S=\frac{2GM}{c^2}=2.95\ \text{km}\times M`],
  liveRows: (s, c) => kv('Escape speed', c.trapped ? 'light cannot leave' : share(c.v)) + kv('Radius of no return', kmText(c.rs)) + kv('A clock on the surface runs at', c.trapped ? 'no meaning here' : `${(100 * c.clock).toFixed(c.clock > 0.999 ? 4 : 1)}%`),
  readout: (s, c) => cells([['Mass', `${amount(c.M)} ${amount(c.M) === '1' ? 'Sun' : 'Suns'}`], ['Radius', c.trapped ? 'unknown' : kmText(c.km)], ['Escape speed', c.trapped ? 'over light' : share(c.v)], ['No return', kmText(c.rs)]]),
  coach(s, c) {
    if (c.trapped) return { title: 'A black hole', body: 'Light itself cannot leave, so no news comes out. Nothing known can stop the fall inside. From outside you can still measure its mass, by what orbits it.' };
    if (c.v > 0.3) return { title: 'A neutron star', body: 'A few kilometres more and it would vanish. Clocks here run slow beside yours, and light climbs out redder than it started.' };
    if (c.km < 30000 && c.v > 0.005) return { title: 'White dwarf country', body: 'Leaving takes thousands of kilometres a second. Light still gets out easily, and it loses a little of its energy on the way.' };
    return { title: 'Same mass, smaller ball', body: 'You add nothing. You only get closer to all of the mass at once. That is what makes gravity at the surface so strong.' };
  },
});

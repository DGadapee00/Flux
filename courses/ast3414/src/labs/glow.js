/**
 * The glow that fills space. The learner squeezes the universe back to its youth and watches the light turn from microwaves to visible.
 */
import { T_NOW, lightEnergy, off, peakMm, photons, photonsCheck } from '@flux/subjects/physics/cosmos-hot.js';
import { starColor } from '@flux/subjects/physics/starlight.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, axes, begin, line, plotIn } from './diagram.js';
import { amount, bead, clamp, css, decade, halves, kelvin, ring, words } from './kit.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const { log10, hypot, min, sqrt, expm1, cos, sin } = Math;
const SLIDERS = [{ key: 'logA', label: 'Size of the universe (now = 1)', min: -3.5, max: 0.3, step: 0.01, log: true }];
const SCENARIOS = [
  { id: 'now', name: 'Today', a: 1 },
  { id: 'mol', name: 'Seen from z = 2.34', a: 1 / 3.34 },
  { id: 'warm', name: 'The sky at body temperature', a: T_NOW / 310 },
  { id: 'clear', name: 'The fog clears, z = 1089', a: 1 / 1090 },
  { id: 'later', name: 'Twice today', a: 2 },
];
const DOTS = Array.from({ length: 150 }, (_, i) => { const r = sqrt((i + 0.5) / 150); return [r * cos(i * 2.39996), r * sin(i * 2.39996)]; });
/** Brightness of a black body at a wavelength in mm, with the peak of today's light as 1. */
const raw = (mm, T) => 1 / (mm ** 5 * expm1(min(600, 14.387769 / (mm * T))));
const UNIT = raw(peakMm(T_NOW), T_NOW);
/** The hue of glowing matter, faded out below the heat at which an eye sees anything. */
const hue = (T) => { const k = clamp((T - 700) / 900, 0, 1); return [...starColor(clamp(T, 1000, 12000))].map((v) => Math.round(v * k + 8 * (1 - k))); };
let P = null;

export default defineLab({
  id: 'glow',
  exam: 'u5',
  title: 'Glow in all of space',
  app: false,
  hint: 'Drag the bead left: back to a smaller, hotter universe.',
  gapLimit: 1e-4,
  defaultState: () => ({ logA: 0, scenarioId: 'now' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) { Object.assign(s, { logA: log10(SCENARIOS.find((x) => x.id === id).a), scenarioId: id }); },
  controls: () => `${sliders(SLIDERS, { logA: 0 })}<p class="tiny">The disc shows the color an eye would see if the whole sky glowed at this temperature. Below about 700 K it sees nothing.</p>`,
  bind: (api) => bindSliders(SLIDERS, api),
  syncControls: (s) => syncSliders(SLIDERS, s),
  compute(s) {
    const a = 10 ** s.logA;
    const T = T_NOW / a;
    const n = photons(T);
    return { a, T, z: 1 / a - 1, peak: peakMm(T), cc: n / 1e6, u: lightEnergy(T), each: lightEnergy(T) / n / 1.602176634e-19, gap: off(n, photonsCheck(T)) };
  },
  hand: {
    near: (s, x, y) => !!P && P.at && hypot(x - P.at[0], y - P.at[1]) < 32,
    move(s, x) { s.logA = clamp(log10((P.X.invert(x) * T_NOW) / peakMm(1)), -3.5, 0.3); },
  },
  predictions: [
    { id: 'glow-count', scenario: 'now', ask: 'Go back to when all distances were half of today’s. How many photons are in each cubic centimetre?', apply(s) { s.logA = log10(0.5); }, watch: [{ id: 'n', label: 'photons in 1 cm³', get: (c) => c.cc }], mode: 'factor', factors: [2, 4, 8, 16], expect: { n: 8 }, why: 'The same photons sat in one eighth of the volume. None have been lost on the way.' },
    { id: 'glow-peak', scenario: 'clear', ask: 'Start when the fog cleared and double the size of the universe. Where does the peak of the light go?', apply(s) { s.logA += log10(2); }, watch: [{ id: 'p', label: 'wavelength of the peak', get: (c) => c.peak }], expect: { p: 'bigger' }, why: 'Every wave is stretched to twice its length, the one at the peak too. So the light looks like that of a body half as hot.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.36);
    const mid = [(left.x0 + left.x1) / 2, (left.y0 + left.y1) / 2 - 8];
    const R = min(left.x1 - left.x0, left.y1 - left.y0 - 34) / 2 - 6;
    const rgb = blind ? [8, 8, 12] : hue(c.T);
    ctx.fillStyle = css(rgb); ctx.beginPath(); ctx.arc(...mid, R, 0, 7); ctx.fill();
    ring(ctx, ...mid, R, C.muted, [], 1.5);
    if (blind) words(ctx, '?', ...mid, { color: C.muted, bold: true });
    else if (c.T < 900) {
      // Galaxies as specks: they ride with space, so they stand closer when it was smaller.
      const k = R * clamp(c.a, 0.12, 1.6);
      ctx.save(); ctx.beginPath(); ctx.arc(...mid, R, 0, 7); ctx.clip();
      if (c.a > 0.07) DOTS.forEach(([x, y], i) => { ctx.fillStyle = alpha(C.text, 0.35 + 0.5 * ((i * 7) % 10) / 10); ctx.beginPath(); ctx.arc(mid[0] + 1.6 * k * x, mid[1] + 1.6 * k * y, 1.3, 0, 7); ctx.fill(); });
      ctx.restore();
    }
    words(ctx, blind ? 'the sky' : c.T < 700 ? 'dark to the eye' : 'the whole sky glows', mid[0], mid[1] + R + 15, { color: C.muted });

    P = plotIn(B, right, { lo: 2e-4, hi: 20, log: true }, { lo: 1e-3, hi: 1e18, log: true }, { left: 46, right: 14, top: 30, bottom: 42 });
    P.at = null;
    const { X, box } = P;
    const [v0, v1] = [X(3.8e-4), X(7.5e-4)];
    const rainbow = ctx.createLinearGradient(v0, 0, v1, 0);
    [['#6a3df0', 0], ['#2f7bff', 0.25], ['#27c26a', 0.5], ['#f2d13c', 0.65], ['#ee4b32', 1]].forEach(([k, at]) => rainbow.addColorStop(at, k));
    ctx.save(); ctx.globalAlpha = 0.3; ctx.fillStyle = rainbow; ctx.fillRect(v0, box.y0, v1 - v0, box.y1 - box.y0); ctx.restore();
    axes(P, { xLabel: 'wavelength, mm', yLabel: 'brightness (today’s peak = 1)', xFmt: decade, yFmt: (v) => (Math.round(log10(v)) % 3 ? '' : decade(v)) });
    words(ctx, 'visible', v1 + 4, box.y1 - 12, { color: C.muted, align: 'left', edge: C.bg });
    const curve = (T) => Array.from({ length: 121 }, (_, i) => { const mm = 2e-4 * 10 ** ((i * 5) / 120); return [mm, raw(mm, T) / UNIT]; }).filter(([, y]) => y > 1e-3);
    line(P, curve(T_NOW), { color: alpha(C.text, 0.5), width: 1.3, dash: [5, 4] });
    words(ctx, 'dashed: now', box.x1, box.y0 + 8, { color: C.dim, align: 'right' });
    if (blind) return;
    line(P, curve(c.T), { color: C.gold, width: 2.6 });
    const y = raw(c.peak, c.T) / UNIT;
    bead(P, c.peak, y);
    P.at = [P.X(c.peak), P.Y(y)];
  },
  law: () => [String.raw`T=\frac{2.7255\ \text{K}}{a}`, String.raw`\lambda_{\text{peak}}=\frac{2.898\ \text{mm K}}{T}`],
  liveRows: (s, c) => kv('Redshift', s.logA > 0.001 ? 'in the future' : amount(Math.max(0, c.z))) + kv('Peak', c.peak >= 0.1 ? `${amount(c.peak)} mm` : `${amount(c.peak * 1e6)} nm`) + kv('Photons in 1 cm³', amount(c.cc)) + kv('Energy of a typical photon', `${amount(c.each)} eV`) + kv('Energy in 1 m³', `${amount(c.u)} J`),
  readout: (s, c) => cells([['Temperature', c.T < 100 ? `${amount(c.T)} K` : kelvin(c.T)], ['Peak', c.peak >= 0.1 ? `${amount(c.peak)} mm` : `${amount(c.peak * 1e6)} nm`], ['Photons in 1 cm³', amount(c.cc)]]),
  coach(s, c) {
    if (c.T > 2400) return { title: 'The sky is a furnace', body: 'All of space glows like the filament of a lamp. Near 3000 K the gas lets go of the light. What we measure today left at this moment.' };
    if (c.T > 700) return { title: 'A dull red sky', body: 'The peak is in the infrared, but the tail reaches the eye. The gas is already clear and no star has lit up yet.' };
    if (c.T > 200) return { title: 'Warm in every direction', body: 'For a time all of space was as warm as a room. It was about 14 million years old and held no stars.' };
    if (c.T < 2) return { title: 'Colder still', body: 'The light goes on stretching. In the far future it will be too faint and too long to detect.' };
    if (c.z > 0.05) return { title: 'Warmer than now', body: 'The light was denser and its waves were shorter. Gas clouds seen at high redshift feel this warmer light, and it has been measured there.' };
    if (c.z < -0.02) return { title: 'A little colder', body: 'The same photons are spread over more space, and each wave is longer.' };
    return { title: 'Microwaves from everywhere', body: 'About 411 photons of this light are in every cubic centimetre, in front of your eyes too. They come from every direction alike.' };
  },
});

/** A glowing ball. Slide its peak along the spectrum and watch the classical line miss. */
import { blackbody, classical, planck } from '@flux/subjects/physics/modern-light.js';
import { lab } from './kit.js';
import { C, alpha, amount, ball, bead, clamp, graph, halves, hue, log10, max, path, power, small, snap, words } from './paint.js';

const at = (T, um) => ({ T, logL: log10(um) });
const length = (um) => (um < 1 ? `${amount(um * 1000)} nm` : `${amount(um)} µm`);
/** The look of a hot body, between a few set colors. */
const LOOKS = [[700, '#1c0f0c'], [900, '#5a1206'], [1200, '#c22a08'], [2000, '#ff8420'], [2800, '#ffae62'], [4000, '#ffd3a8'], [5800, '#fff3e6'], [7500, '#e4eaff'], [12000, '#bcd0ff']];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function look(T) {
  const i = LOOKS.findIndex(([t]) => t >= T);
  if (i <= 0) return (i === 0 ? LOOKS[0] : LOOKS.at(-1))[1];
  const [[t0, a], [t1, b]] = [LOOKS[i - 1], LOOKS[i]];
  const q = (T - t0) / (t1 - t0);
  return `#${rgb(a).map((v, j) => Math.round(v + q * (rgb(b)[j] - v)).toString(16).padStart(2, '0')).join('')}`;
}
export default lab({
  id: 'blackbody', exam: 'u2', title: 'Glow of a hot body',
  hint: 'Drag the yellow peak left for hotter, right for colder. Drag the green probe along the curve.',
  note: 'Both axes go in steps of ten. Each square metre of a black body gives this light, whatever it is made of.',
  controls: [
    { key: 'T', label: 'Temperature (K)', min: 300, max: 12000, step: 1 },
    { key: 'logL', label: 'Wavelength of the probe (µm)', min: -1, max: 2, step: 0.01, log: true },
  ],
  scenarios: [
    { id: 'sun', name: 'The Sun’s surface, 5772 K', v: at(5772, 0.25) },
    { id: 'lamp', name: 'A lamp filament, 2700 K', v: at(2700, 0.55) },
    { id: 'body', name: 'Your skin, 306 K', v: at(306, 10) },
    { id: 'iron', name: 'Iron from the forge, 1300 K', v: at(1300, 0.65) },
    { id: 'hot', name: 'A hot blue star, 11000 K', v: at(11000, 0.3) },
  ],
  compute: (s) => blackbody({ T: s.T, um: 10 ** s.logL }),
  gap: 2e-4,
  predictions: [
    { id: 'blackbody-0', scenario: 'lamp', ask: 'The filament is at 2700 K. Double its temperature. By what factor does the power from each square metre change?', apply(s) { s.T = 5400; }, watch: [{ id: 'p', label: 'Power from each m²', get: (c) => c.total }], mode: 'factor', factors: [16, 8, 4, 2], expect: { p: 16 }, why: 'The power goes as the fourth power of the temperature, and 2⁴ is 16.' },
    { id: 'blackbody-1', scenario: 'iron', ask: 'The iron cools from 1300 K to 650 K. What happens to the wavelength where it glows the most?', apply(s) { s.T = 650; }, watch: [{ id: 'l', label: 'Peak wavelength', get: (c) => c.peak }], expect: { l: 'bigger' }, why: 'Peak wavelength times temperature stays the same. Half the temperature gives twice the wavelength, far into the infrared.' },
  ],
  draw({ B, ctx, free, s, c, blind, hold }) {
    const [left, right] = halves(free, free.y1 - free.y0 > 440 ? 0.28 : 0.3);
    const cx = (left.x0 + left.x1) / 2;
    const r = Math.min((left.x1 - left.x0) * 0.36, (left.y1 - left.y0) * 0.33);
    const cy = left.y0 + 12 + r + (left.y1 - left.y0 - 2 * r) * 0.2;
    const shade = look(s.T);
    ball(ctx, cx, cy, r, shade, { glow: s.T > 900 ? r * 0.35 : 0, edge: alpha(C.muted, 0.5) });
    words(ctx, `${amount(s.T, 4)} K`, cx, cy + r + 20, { color: C.text, bold: true });
    if (!blind && !small(free)) words(ctx, `${amount(c.total)} W from each m²`, cx, cy + r + 40);
    const P = graph(B, right, [0.1, 100, true], [1, 1e10, true], { xl: 'wavelength, µm', yl: small(free) ? 'W per m² per µm' : 'power, W per m² for each µm', yf: (v) => (Math.round(log10(v)) % 2 === 0 ? power(v) : '') });
    for (let x = P.X(0.38); x < P.X(0.75); x += 1) { ctx.fillStyle = alpha(hue(P.X.invert(x) * 1000), 0.3); ctx.fillRect(x, P.box.y0, 1.5, P.box.y1 - P.box.y0); }
    const um = 10 ** s.logL;
    const fit = (v) => Math.min(1e10, max(1, v));
    if (blind) { const x = P.X(um); path(ctx, [[x, P.box.y0], [x, P.box.y1]], { color: C.green, dash: [4, 4], width: 1.5 }); bead(ctx, x, P.box.y1 - 30); hold('probe', x, P.box.y1 - 30, (st, px) => { st.logL = clamp(log10(P.X.invert(px)), -1, 2); }); return; }
    const pts = (f) => { const out = []; for (let i = 0; i <= 240; i++) { const l = 0.1 * 1000 ** (i / 240); const v = f(l, s.T); if (v >= 1 && v <= 1e10) out.push([P.X(l), P.Y(v)]); } return out; };
    path(ctx, pts(classical), { color: alpha(C.muted, 0.9), dash: [5, 5], width: 1.5 });
    path(ctx, pts(planck), { color: C.pink, width: 2.5 });
    words(ctx, small(free) ? 'dashed: old theory' : 'dashed: classical theory', P.box.x1 - 2, P.box.y0 + 10, { align: 'right', edge: true });
    const [px, py] = [P.X(um), P.Y(fit(c.here))];
    path(ctx, [[px, P.Y(fit(c.old))], [px, py]], { color: C.green, width: 2 });
    ball(ctx, px, py, 6, C.green, { edge: C.text });
    hold('probe', px, py, (st, x) => { st.logL = clamp(log10(P.X.invert(x)), -1, 2); }, 24);
    const [mx, my] = [P.X(c.peak), P.Y(fit(planck(c.peak, s.T)))];
    bead(ctx, mx, my);
    words(ctx, `peak ${length(c.peak)}`, Math.max(mx, P.box.x0 + 48, px < mx && Math.abs(py - my - 29) < 16 ? px + 56 : 0), my + 40 > P.box.y1 ? my - 18 : my + 29, { color: C.yellow, bold: true, edge: true });
    hold('peak', mx, my, (st, x) => { st.T = snap(clamp(2897.77 / P.X.invert(x), 300, 12000), 1); });
  },
  law: () => [String.raw`\lambda_{\text{peak}}\,T=2898\ \text{µm K}`, String.raw`\frac{P}{A}=\sigma T^4`],
  rows: (s, c) => [['Peak wavelength', length(c.peak)], ['Power from each m²', `${amount(c.total)} W`], ['In visible light', `${amount(100 * c.visible)}%`], ['Photon at the probe', `${amount(c.E)} eV`], ['kT', `${amount(c.kT)} eV`], ['Planck ÷ classical there', amount(c.share)]],
  cells: (s, c) => [['Peak', length(c.peak)], ['Each m²', `${amount(c.total)} W`], ['Visible', `${amount(100 * c.visible)}%`], ['Photon ÷ kT', amount(c.x)]],
  coach(s, c) {
    if (c.x > 5) return { title: 'Too dear to send', body: `One photon at the probe costs ${amount(c.x)} times kT. Heat rarely has that much in one place, so this light is almost missing. The classical line knows nothing of this.` };
    if (c.x < 0.3) return { title: 'Here the old theory works', body: 'These photons are cheap beside kT. Energy in small steps looks smooth, and the two curves meet.' };
    return { title: 'Close to the peak', body: 'The curve peaks where one photon costs about 5 kT. Hotter means dearer photons, so the peak moves to shorter waves.' };
  },
});

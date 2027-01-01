/** A semiconductor: two bands and the gap between them. Warm it, shine on it, or add a few foreign atoms. */
import { pairs, semi } from '@flux/subjects/physics/modern-many.js';
import { lab } from './kit.js';
import { C, alpha, amount, ball, bead, clamp, graph, halves, hue, log10, lightName, path, power, ring, seeded, small, snap, wave, words } from './paint.js';

const at = (what, T, hf, logN = 0) => ({ what, T, hf, logN });
const NAME = { germanium: 'germanium', silicon: 'silicon', gallium: 'gallium arsenide' };
const R = seeded(21);
const SEAT = Array.from({ length: 40 }, () => [R(), R()]);
export default lab({
  id: 'bands', exam: 'u7', title: 'The gap',
  hint: 'Drag the photon’s bead to change its energy. Drag the bead on the graph to change the temperature.',
  note: 'n and p come from a rule that is good to about a factor of two. The gap is kept fixed. The dots in the bands go by the power of ten and not by the true number.',
  controls: [
    { key: 'hf', label: 'Energy of the light (eV)', min: 0.3, max: 3, step: 0.01 },
    { key: 'T', label: 'Temperature (K)', min: 200, max: 500, step: 5 },
    { key: 'what', label: 'Crystal', options: Object.entries(NAME) },
    { key: 'logN', label: 'Foreign atoms with one electron more', options: [[0, 'none'], [14, '10¹⁴ in a cm³'], [15, '10¹⁵ in a cm³'], [16, '10¹⁶ in a cm³']] },
  ],
  scenarios: [
    { id: 'pure', name: 'Pure silicon at 300 K', v: at('silicon', 300, 1.5) },
    { id: 'infra', name: 'Silicon in infrared light', v: at('silicon', 300, 0.8) },
    { id: 'doped', name: 'Silicon with phosphorus', v: at('silicon', 300, 1.5, 16) },
    { id: 'ge', name: 'Germanium', v: at('germanium', 300, 0.8) },
    { id: 'gaas', name: 'Gallium arsenide', v: at('gallium', 300, 1.5) },
  ],
  motion: 4,
  compute: (s) => semi({ ...s, logN: Number(s.logN) }),
  gap: 2e-2,
  predictions: [
    { id: 'bands-0', scenario: 'pure', ask: 'Warm pure silicon from 300 K to 350 K. What happens to the number of free electrons?', apply(s) { s.T = 350; }, watch: [{ id: 'n', label: 'Free electrons in a cm³', get: (c) => c.n }], expect: { n: 'bigger' }, why: 'The number goes as e^(−gap/2kT), and the gap is 44 times kT. Look at the step: 50 degrees make about 30 times more. In a metal, warming makes the current smaller.' },
    { id: 'bands-1', scenario: 'pure', ask: 'Add 10¹⁶ atoms of phosphorus to each cm³. That is one for every five million of silicon. What happens to the number of holes?', apply(s) { s.logN = 16; }, watch: [{ id: 'p', label: 'Holes in a cm³', get: (c) => c.p }], expect: { p: 'smaller' }, why: 'Each phosphorus atom gives one electron to the upper band. So many electrons fill up almost all the holes. The product np stays the same.' },
  ],
  draw({ B, ctx, free, s, c, blind, hold, t }) {
    const [left, right] = halves(free, 0.56);
    const phone = small(free);
    const x0 = left.x0 + 8; const x1 = left.x1 - (phone ? 6 : 14);
    const room = left.y1 - left.y0;
    const floor = left.y1 - room * 0.27;
    const k = (room * 0.52) / 3;
    const roof = floor - c.Eg * k;
    const deep = left.y1 - 4; const high = left.y0 + 4;
    ctx.fillStyle = alpha(C.blue, 0.3); ctx.fillRect(x0, floor, x1 - x0, deep - floor);
    ctx.fillStyle = alpha(C.muted, 0.13); ctx.fillRect(x0, high, x1 - x0, roof - high);
    path(ctx, [[x0, floor], [x1, floor]], { color: C.blue, width: 2 });
    path(ctx, [[x0, roof], [x1, roof]], { color: C.text, width: 2 });
    words(ctx, phone ? 'empty band' : 'upper band, almost empty', x1 - 6, high + 9, { align: 'right', color: C.text, edge: true });
    words(ctx, phone ? 'full band' : 'lower band, almost full', x1 - 6, deep - 9, { align: 'right', color: C.text, edge: true });
    if (!phone) words(ctx, 'no states here', x1 - 6, (floor + roof) / 2, { align: 'right' });
    const lo = x0 + 18; const wide = x1 - x0 - 30;
    if (!blind) {
      const many = (v) => clamp(Math.round(log10(v + 1) - 3), 0, 16);
      SEAT.slice(0, many(c.n)).forEach(([x, y]) => ball(ctx, lo + x * wide, roof - 6 - y * Math.min(26, roof - high - 30), 3.4, C.green));
      SEAT.slice(20, 20 + many(c.p)).forEach(([x, y]) => ring(ctx, lo + x * wide, floor + 7 + y * (deep - floor - 30), 3.4, C.text));
    }
    if (Number(s.logN)) { const d = roof + 0.045 * k + 4; for (let i = 0; i < 9; i++) { const x = x0 + 24 + (i * (x1 - x0 - 40)) / 9; path(ctx, [[x, d], [x + 9, d]], { color: C.red, width: 2 }); } }
    // The photon and what it does.
    const px = x0 + (x1 - x0) * 0.4;
    const tip = floor - s.hf * k;
    const light = 1240 / s.hf;
    const color = light > 380 && light < 750 ? hue(light) : light > 750 ? '#b0655a' : '#a795e6';
    path(ctx, [[px, floor], [px, Math.max(high, tip)]], { color, width: 3, dash: [6, 4] });
    bead(ctx, px, Math.max(high + 6, tip));
    hold('photon', px, Math.max(high + 6, tip), (st, x, y, { dy }) => { st.hf = clamp(st.hf - dy / k, 0.3, 3); });
    words(ctx, `${amount(s.hf)} eV`, px - 12, Math.max(high + 12, tip) + (Math.abs(tip - roof) < 9 ? 14 : 2), { color: C.yellow, align: 'right', edge: true });
    if (!blind) {
      const q = (t / 4) % 1;
      const gy = floor - 10;
      if (c.takes) { const u = clamp((q - 0.35) / 0.3, 0, 1); ring(ctx, px + 14, floor + 8, 5, C.text); ball(ctx, px + 14, floor + 8 - u * (floor + 8 - Math.min(roof - 6, Math.max(high + 8, tip))), 5, C.green, { glow: 6 }); if (q < 0.35) wave(ctx, x0 + 4 + q * 20, gy, x0 + 34 + q * (px - x0) * 2, gy, color, { wl: 9, amp: 4 }); }
      else { const X = x0 + q * (x1 - x0 - 40); wave(ctx, X, gy, X + 34, gy, color, { wl: 9, amp: 4 }); }
    }
    const P = graph(B, right, [200, 500], [1, 1e18, 'log'], { xl: 'temperature, K', yl: phone ? 'free, per cm³' : 'free electrons in a cm³', yf: (v) => (Math.round(log10(v)) % 3 ? '' : power(v)) });
    if (blind) { path(ctx, [[P.X(s.T), P.box.y0], [P.X(s.T), P.box.y1]], { color: C.yellow, dash: [4, 4] }); return; }
    const line = (logN, style) => path(ctx, Array.from({ length: 61 }, (_, i) => { const T = 200 + 5 * i; const ni = pairs(s.what, T); const d = logN ? 10 ** logN : 0; return [P.X(T), P.Y(Math.max(1, d / 2 + Math.sqrt((d / 2) ** 2 + ni * ni)))]; }), style);
    if (Number(s.logN)) line(0, { color: alpha(C.muted, 0.6), width: 1.5, dash: [5, 4] });
    line(Number(s.logN), { color: C.green, width: 2.5 });
    bead(ctx, P.X(s.T), P.Y(Math.max(1, c.n)));
    hold('graph', P.X(s.T), P.Y(Math.max(1, c.n)), (st, x) => { st.T = snap(clamp(P.X.invert(x), 200, 500), 5); });
  },
  law: () => [String.raw`hf\gt E_{\text{gap}}`, String.raw`n\,p=n_i^2\propto T^3e^{-E_{\text{gap}}/kT}`],
  rows: (s, c) => [['Gap', `${amount(c.Eg)} eV`], ['Longest wave it takes in', `${amount(c.nm)} nm`], ['This light', `${amount(c.light)} nm, ${lightName(c.light)}`], ['Taken in?', c.takes ? 'yes' : 'no, it goes through'], ['Free electrons', `${amount(c.n)} per cm³`], ['Holes', `${amount(c.p)} per cm³`]],
  cells: (s, c) => [['Gap', `${amount(c.Eg)} eV`], ['Light', c.takes ? 'taken in' : 'goes through'], ['Electrons', amount(c.n, 2)], ['Holes', amount(c.p, 2)]],
  coach(s, c) {
    if (Number(s.logN)) return { title: 'A pinch of phosphorus', body: 'The short red lines are the places of the extra electrons, close below the upper band. Warmth at room temperature sets them all free. Now we decide how well it conducts, and not the weather.' };
    if (!c.takes) return { title: 'Clear as glass', body: 'This light lacks the energy to lift an electron over the gap. There are no states in between. So the crystal lets it through.' };
    return { title: 'Light makes a pair', body: `Each photon lifts an electron and leaves a hole. ${amount(c.left)} eV is left over and turns to heat. This is how a solar cell begins.` };
  },
});

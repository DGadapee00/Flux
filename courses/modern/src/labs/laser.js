/** A rod of atoms between two mirrors. Lift enough atoms, and the light grows with every trip. */
import { laser } from '@flux/subjects/physics/modern-many.js';
import { lab } from './kit.js';
import { C, alpha, amount, ball, bead, clamp, graph, halves, path, power, seeded, shaft, small, snap, words } from './paint.js';

const at = (up, L = 8, R = 50) => ({ up, L, R });
const ORDER = (() => { const R = seeded(3); return Array.from({ length: 60 }, (_, i) => [R(), i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i); })();
export default lab({
  id: 'laser', exam: 'u7', title: 'Light that breeds light',
  hint: 'Drag the bead on the meter to lift more atoms. Drag the right end of the rod to make it longer.',
  note: 'A model rod: with every atom lifted, light grows by the factor e^0.4 per cm. The left mirror sends back everything. We follow the light only until it starts to use up the lifted atoms.',
  controls: [
    { key: 'up', label: 'Atoms in the upper level (%)', min: 0, max: 100, step: 1 },
    { key: 'L', label: 'Length of the rod (cm)', min: 2, max: 15, step: 0.5 },
    { key: 'R', label: 'Light that the right mirror sends back (%)', min: 10, max: 98, step: 1 },
  ],
  scenarios: [
    { id: 'works', name: 'Sixty percent lifted', v: at(60) },
    { id: 'half', name: 'Half and half', v: at(50) },
    { id: 'rest', name: 'No atom lifted', v: at(0) },
    { id: 'strong', name: 'Seventy percent, short rod', v: at(70, 4) },
  ],
  motion: 6,
  compute: laser,
  gap: 1e-3,
  predictions: [
    { id: 'laser-0', scenario: 'half', ask: 'Exactly half the atoms are in the upper level. Make the rod longer, from 8 to 12 cm. By what factor does the growth in one pass change?', apply(s) { s.L = 12; }, watch: [{ id: 'p', label: 'Factor for one pass', get: (c) => c.pass }], mode: 'factor', factors: [2, 1.5, 1, 0.67], expect: { p: 1 }, why: 'A photon is as likely to be taken in by a low atom as to set off a high one. Gain and loss cancel in every slice, so length does not matter.' },
    { id: 'laser-1', scenario: 'works', ask: 'Let more light out: a right mirror that sends back only 20% in place of 50%. What happens to the share of lifted atoms that the laser needs?', apply(s) { s.R = 20; }, watch: [{ id: 'n', label: 'Share needed', get: (c) => c.need }], expect: { n: 'bigger' }, why: 'More is lost on each round trip. So the rod must give back more, and that takes more lifted atoms.' },
  ],
  draw({ B, ctx, free, s, c, blind, hold, t }) {
    const [left, right] = halves(free, 0.5);
    const phone = small(free);
    const mx = left.x1 - (phone ? 22 : 34);
    const rx0 = left.x0 + 14;
    const k = (mx - 34 - rx0) / 15;
    const rx1 = rx0 + s.L * k;
    const cy = (left.y0 + left.y1) / 2 - 2;
    const H = Math.min(56, (left.y1 - left.y0) * 0.26);
    ctx.fillStyle = alpha(C.red, 0.13); ctx.fillRect(rx0, cy - H, rx1 - rx0, 2 * H);
    path(ctx, [[rx0, cy - H], [rx1, cy - H], [rx1, cy + H], [rx0, cy + H]], { color: alpha(C.red, 0.6), close: true, width: 1.5 });
    const lifted = Math.round((60 * s.up) / 100);
    ORDER.forEach((id, i) => { const col = id % 15; const row = Math.floor(id / 15); const on = i < lifted; ball(ctx, rx0 + ((col + 0.5) / 15) * (rx1 - rx0), cy - H + ((row + 0.5) / 4) * 2 * H, phone ? 2.4 : 4, on ? C.yellow : alpha(C.muted, 0.5)); });
    // The mirrors.
    path(ctx, [[rx0 - 6, cy - H - 10], [rx0 - 6, cy + H + 10]], { color: C.text, width: 5 });
    path(ctx, [[mx - 16, cy - H - 10], [mx - 16, cy + H + 10]], { color: alpha(C.text, 0.25 + (0.7 * s.R) / 100), width: 5 });
    words(ctx, `sends back ${amount(s.R)}%`, mx - 8, cy - H - 22, { align: 'right', color: C.text, edge: true });
    if (!blind) {
      // Light to and fro: its width shows how strong it is.
      const trip = t * 0.9; const q = trip % 1; const k0 = Math.floor(trip);
      const size = clamp(1.5 + 2.2 * Math.log10(Math.max(1e-3, 10 * c.round ** k0)), 0.6, 16);
      const out = q < 0.5;
      const x = out ? rx0 + 2 * q * (mx - 18 - rx0) : mx - 18 - 2 * (q - 0.5) * (mx - 18 - rx0);
      shaft(ctx, clamp(x - (out ? 34 : -34), rx0, mx - 18), cy, x, cy, C.red, size);
      if (q > 0.5 && q < 0.8) shaft(ctx, mx - 12, cy, mx + (phone ? 20 : 30), cy, C.red, Math.max(0.6, size * (1 - s.R / 100)));
    }
    bead(ctx, rx1, cy + H);
    hold('rod', rx1, cy + H, (st, x) => { st.L = snap(clamp((x - rx0) / k, 2, 15), 0.5); });
    words(ctx, `${amount(s.L)} cm`, (rx0 + rx1) / 2, cy + H + 14, { color: C.text, edge: true });
    // The meter of lifted atoms.
    const my = left.y1 - 12;
    const [m0, m1] = [left.x0 + 14, left.x1 - 20];
    const M = (v) => m0 + ((m1 - m0) * v) / 100;
    path(ctx, [[m0, my], [m1, my]], { color: alpha(C.muted, 0.6), width: 4 });
    if (!blind) { path(ctx, [[M(c.need), my - 10], [M(c.need), my + 8]], { color: C.green, width: 2.5 }); if (c.need <= 100) words(ctx, 'needed', M(c.need), my - 18, { color: C.green, edge: true }); }
    bead(ctx, M(s.up), my);
    hold('lifted', M(s.up), my, (st, x) => { st.up = Math.round(clamp(((x - m0) / (m1 - m0)) * 100, 0, 100)); });
    const P = graph(B, right, [0, 12], [1e-6, 1e6, 'log'], { xl: 'round trips', yl: 'light', yf: power });
    path(ctx, [[P.X(0), P.Y(1)], [P.X(12), P.Y(1)]], { color: alpha(C.text, 0.35), dash: [4, 4], width: 1.2 });
    if (blind) return;
    for (let i = 0; i <= 12; i++) { const v = c.round ** i; if (v > 1e-6 && v < 1e6) ball(ctx, P.X(i), P.Y(v), 4, c.works ? C.red : C.blue); }
    words(ctx, c.works ? 'it grows' : 'it dies out', (P.box.x0 + P.box.x1) / 2, P.box.y0 + 10, { color: c.works ? C.red : C.blue, bold: true, edge: true });
  },
  law: () => [String.raw`\text{one pass: }e^{gL},\quad g\propto N_2-N_1`, String.raw`R\,e^{2gL}\gt 1`],
  rows: (s, c) => [['Gain in each cm, g', `${amount(c.g)} per cm`], ['Factor for one pass', amount(c.pass)], ['Factor for a round trip', amount(c.round)], ['Lifted atoms needed', c.need > 100 ? 'more than all' : `${amount(c.need)}%`], ['Lifted by warmth at 300 K', `1 in ${amount(1 / c.warm)}`]],
  cells: (s, c) => [['Lifted', `${amount(s.up)}%`], ['One pass', `×${amount(c.pass)}`], ['Round trip', `×${amount(c.round)}`], ['Needed', c.need > 100 ? 'over 100%' : `${amount(c.need)}%`]],
  coach(s, c) {
    if (s.up < 50) return { title: 'The rod drinks light', body: 'More atoms are low than high. A photon is more likely to be taken in than to set off a second one.' };
    if (s.up < 50.5) return { title: 'Even', body: 'As many atoms are high as low. The rod gives as much as it takes, and the mirror still lets light out. So the light dies.' };
    if (!c.works) return { title: 'Not quite a laser', body: 'The rod adds light, but the mirror lets more go than the rod gives. Lift more atoms, or use a longer rod.' };
    return { title: 'It is a laser', body: 'Every photon that passes a lifted atom may set off a twin: same color, same direction, in step. With each round trip there are more of them.' };
  },
});

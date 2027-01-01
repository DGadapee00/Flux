/** A needle above a metal. No contact, and still a current. Move the needle by less than an atom. */
import { bump, stm } from '@flux/subjects/physics/modern-wells.js';
import { lab } from './kit.js';
import { C, alpha, amount, ball, bead, clamp, graph, halves, mark, path, power, seeded, words } from './paint.js';

const at = (z, x = 1, phi = 4.5) => ({ z, x, phi });
const PITCH = 0.25;
export default lab({
  id: 'stm', exam: 'u6', title: 'A needle that feels atoms',
  hint: 'Drag the needle: up and down, and sideways over the extra atom.',
  note: 'The electrons have 5 eV. The gap is a wall of even height. The current is set against the current at a gap of 0.5 nm over the flat part.',
  controls: [
    { key: 'z', label: 'Height above the flat surface (nm)', min: 0.45, max: 1.2, step: 0.005 },
    { key: 'x', label: 'Place, from the extra atom (nm)', min: -1.2, max: 1.2, step: 0.01 },
    { key: 'phi', label: 'Height of the wall above the electrons (eV)', min: 2, max: 6, step: 0.1 },
  ],
  scenarios: [
    { id: 'flat', name: 'Over the flat part, 0.5 nm', v: at(0.5) },
    { id: 'up', name: 'A tenth of a nanometre higher', v: at(0.6) },
    { id: 'atom', name: 'Over the extra atom', v: at(0.7, 0) },
    { id: 'beside', name: 'The same height, beside it', v: at(0.7, 1) },
  ],
  motion: 4,
  compute: stm,
  gap: 1e-3,
  predictions: [
    { id: 'stm-0', scenario: 'flat', ask: 'Raise the needle from 0.5 nm to 0.6 nm. That is less than half an atom. Roughly by what factor does the current change?', apply(s) { s.z = 0.6; }, watch: [{ id: 'I', label: 'Current', get: (c) => c.I }], mode: 'factor', factors: [0.83, 0.5, 0.114, 0.01], tol: 0.02, expect: { I: 0.114 }, why: 'The wave fades by the same share in each slice of the gap. Here a tenth of a nanometre takes away almost nine tenths of the chance.' },
    { id: 'stm-1', scenario: 'beside', ask: 'Keep the height at 0.7 nm, and slide the needle from the flat part to the extra atom. What happens to the current?', apply(s) { s.x = 0; }, watch: [{ id: 'I', label: 'Current', get: (c) => c.I }], expect: { I: 'bigger' }, why: 'The atom stands 0.2 nm high, so the gap shrinks from 0.7 to 0.5 nm. The current grows about 80 times. That is how the needle sees an atom.' },
  ],
  draw({ B, ctx, free, s, c, blind, hold, t }) {
    const [left, right] = halves(free, 0.56);
    const k = Math.min((left.x1 - left.x0) / 2.8, (left.y1 - left.y0 - 20) / 2.0);
    const cx = (left.x0 + left.x1) / 2;
    const ground = left.y1 - 0.34 * k;
    const X = (x) => cx + x * k;
    const Y = (z) => ground - z * k;
    ctx.save(); ctx.beginPath(); ctx.rect(left.x0, left.y0, left.x1 - left.x0, left.y1 - left.y0); ctx.clip();
    const r = PITCH / 2;
    for (let row = 0; row < 2; row++) for (let i = -7; i <= 7; i++) ball(ctx, X((i + row / 2) * PITCH), Y(-r - row * PITCH * 0.87), r * k * 0.97, row ? '#8a6a2c' : '#c89a45');
    ball(ctx, X(0), Y(r * 0.6), r * k * 0.97, '#ffcf6b');
    // The needle: one atom at its end.
    const [nx, ny] = [X(s.x), Y(s.z)];
    path(ctx, [[nx - 0.1 * k, ny - 0.2 * k], [nx - 0.55 * k, left.y0 - 20], [nx + 0.55 * k, left.y0 - 20], [nx + 0.1 * k, ny - 0.2 * k]], { color: null, fill: '#4c5668', close: true });
    ball(ctx, nx, ny - r * k, r * k, '#8d9bb5');
    const low = Y(bump(s.x));
    if (!blind) {
      const N = clamp(Math.round(6 + 4 * Math.log10(c.I + 1e-9)), 1, 16);
      const R = seeded(5);
      for (let i = 0; i < N; i++) { const q = (R() + t / 2) % 1; ball(ctx, nx + (R() - 0.5) * 7, low + (ny - low) * q, 2.4, C.blue); }
    }
    ctx.restore();
    if (ny < low - 14) path(ctx, [[nx + 0.2 * k, ny], [nx + 0.2 * k, low]], { color: C.text, width: 1.6 });
    const side = nx + 0.2 * k + 76 > left.x1 ? -1 : 1;
    words(ctx, blind ? `height ${amount(s.z)} nm` : `gap ${amount(c.d)} nm`, nx + side * 0.27 * k, Math.min((ny + low) / 2, ny + 8), { color: C.text, align: side > 0 ? 'left' : 'right', bold: true, edge: true });
    bead(ctx, nx, ny - r * k);
    hold('needle', nx, ny - r * k, (st, x, y, { dx, dy }) => { st.z = clamp(st.z - dy / k, 0.45, 1.2); st.x = clamp(st.x + dx / k, -1.2, 1.2); });
    const P = graph(B, right, [0.2, 1.2], [1e-6, 1e3, 'log'], { xl: 'gap, nm', yl: 'current', yf: power });
    if (blind) return;
    path(ctx, Array.from({ length: 60 }, (_, i) => { const d = 0.25 + (0.95 * i) / 59; return [P.X(d), P.Y(Math.max(1e-6, stm({ z: d, x: 50, phi: s.phi }).I))]; }).filter(([, y]) => y >= P.box.y0 && y < P.box.y1), { color: C.pink, width: 2.5 });
    if (c.I > 1e-6 && c.I < 1e3) mark(P, c.d, c.I);
    path(ctx, [[P.X(0.5), P.Y(1)], [P.X(0.5), P.box.y1]], { color: alpha(C.muted, 0.5), dash: [3, 4], width: 1 });
  },
  law: () => [String.raw`T\propto e^{-2\kappa d}`, String.raw`\kappa=\frac{\sqrt{2m\,\varphi}}{\hbar}`],
  rows: (s, c) => [['Gap', `${amount(c.d)} nm`], ['Current, against a 0.5 nm gap', amount(c.I)], ['Chance for one electron', amount(c.T)], ['κ', `${amount(c.q)} per nm`], ['Gap that costs a factor of 10', `${amount(c.tenfold)} nm`]],
  cells: (s, c) => [['Gap', `${amount(c.d)} nm`], ['Current', `${amount(c.I)}`], ['Chance each', amount(c.T)], ['Factor 10 per', `${amount(c.tenfold)} nm`]],
  coach(s, c) {
    if (Math.abs(s.x) < 0.3) return { title: 'It feels the atom', body: 'The needle never touches. The current alone tells it that something stands 0.2 nm higher here. Scan line by line, and you get a picture of atoms.' };
    return { title: 'A current through nothing', body: `The electrons lack ${amount(s.phi)} eV to leave the metal. Yet the wave does not stop at the edge. A little of it is left on the far side, and so a few electrons turn up there.` };
  },
});

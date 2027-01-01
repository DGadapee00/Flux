/** An electron tube with a graphite foil. The rings on its screen give the wavelength. */
import { ROWS, rings, waveOf } from '@flux/subjects/physics/modern-waves.js';
import { lab } from './kit.js';
import { C, alpha, amount, ball, bead, clamp, curve, graph, halves, mark, path, ring, small, snap, words } from './paint.js';

const at = (kV, L = 140) => ({ kV, L });
export default lab({
  id: 'matter-wave', exam: 'u3', title: 'Electrons make rings',
  hint: 'Drag the outer ring. Smaller rings need faster electrons. Or drag the bead on the graph.',
  note: 'The foil has many tiny crystals of graphite, turned every way. Each set of rows makes one ring. The screen is drawn 100 mm wide.',
  controls: [
    { key: 'kV', label: 'Voltage (kV)', min: 1.5, max: 10, step: 0.1 },
    { key: 'L', label: 'Foil to screen (mm)', min: 80, max: 200, step: 1 },
  ],
  scenarios: [
    { id: 'base', name: 'A classroom tube at 5 kV', v: at(5) },
    { id: 'slow', name: 'Slower electrons, 2.5 kV', v: at(2.5) },
    { id: 'fast', name: 'Faster electrons, 10 kV', v: at(10) },
  ],
  compute: rings,
  gap: 1e-6,
  predictions: [
    { id: 'matter-wave-0', scenario: 'slow', ask: 'The voltage goes from 2.5 kV to 10 kV, four times as much. By what factor does the wavelength change, to the nearest choice?', apply(s) { s.kV = 10; }, watch: [{ id: 'l', label: 'Wavelength', get: (c) => c.lam }], mode: 'factor', factors: [4, 2, 0.5, 0.25], tol: 0.02, expect: { l: 0.5 }, why: 'Four times the energy is twice the momentum. And λ is h over the momentum, so it halves.' },
    { id: 'matter-wave-1', scenario: 'base', ask: 'Raise the voltage from 5 kV to 8 kV. What happens to the rings?', apply(s) { s.kV = 8; }, watch: [{ id: 'r', label: 'Radius of the outer ring', get: (c) => c.radii[1] }], expect: { r: 'smaller' }, why: 'Faster electrons have a shorter wave. A shorter wave bends by smaller angles at the same rows of atoms.' },
  ],
  draw({ B, ctx, free, s, c, blind, hold }) {
    const [left, right] = halves(free, 0.52);
    const cx = (left.x0 + left.x1) / 2;
    const cy = (left.y0 + left.y1) / 2;
    const R = Math.min(left.x1 - left.x0, left.y1 - left.y0) / 2 - 14;
    const k = R / 50;
    ball(ctx, cx, cy, R, '#0b1512', { edge: alpha(C.muted, 0.5) });
    ball(ctx, cx, cy, 5, '#9dffc4', { glow: 16 });
    const glow = '#6ff0a4';
    if (!blind) {
      c.radii.forEach((r, i) => { if (r < 50) for (let j = -2; j <= 2; j++) ring(ctx, cx, cy, r * k + j * 1.6, alpha(glow, (i ? 0.28 : 0.4) * (1 - Math.abs(j) / 3)), [], 2); });
      const r = Math.min(c.radii[1], 49) * k;
      bead(ctx, cx + r, cy);
      hold('ring', cx + r, cy, (st, x, y) => {
        // Run the rule backward: radius, angle, wavelength, energy.
        const a = Math.atan(clamp(Math.hypot(x - cx, y - cy) / k, 1, 60) / st.L) / 2;
        const pc = 1239.842 / (2 * ROWS[1] * Math.sin(a));
        st.kV = snap(clamp((Math.hypot(pc, 510998.95) - 510998.95) / 1000, 1.5, 10), 0.1);
      });
      c.radii.forEach((q, i) => { if (q < 46 && (i || (c.radii[1] - q) * k > 20)) words(ctx, `${amount(q)} mm`, cx, cy - q * k - 10, { color: C.text, edge: true }); });
    }
    words(ctx, '100 mm', cx, cy + R - 10, { size: 11, edge: true });
    const P = graph(B, right, [0, 11], [0, 45], { xl: 'voltage, kV', yl: 'wavelength, pm' });
    if (blind) { path(ctx, [[P.X(s.kV), P.box.y0], [P.X(s.kV), P.box.y1]], { color: C.yellow, dash: [4, 4], width: 1.5 }); bead(ctx, P.X(s.kV), P.box.y1 - 24); hold('graph', P.X(s.kV), P.box.y1 - 24, (st, x) => { st.kV = snap(clamp(P.X.invert(x), 1.5, 10), 0.1); }); return; }
    curve(P, (v) => waveOf(v * 1000) * 1000, { lo: 0.75, color: C.pink, width: 2.5 });
    mark(P, s.kV, c.pm);
    words(ctx, `${amount(c.pm)} pm`, P.X(s.kV) + (small(free) ? 0 : 8), P.Y(c.pm) - 20, { color: C.yellow, bold: true, edge: true, align: s.kV > 7 ? 'right' : 'left' });
    hold('graph', P.X(s.kV), P.Y(c.pm), (st, x) => { st.kV = snap(clamp(P.X.invert(x), 1.5, 10), 0.1); });
  },
  law: () => [String.raw`\lambda=\frac{h}{p}`, String.raw`2d\sin\theta=\lambda,\quad R=L\tan2\theta`],
  rows: (s, c) => [['Wavelength', `${amount(c.pm)} pm`], ['Speed', `${amount(c.beta)}c`], ['Inner ring, rows 0.213 nm', `${amount(c.radii[0])} mm`], ['Outer ring, rows 0.123 nm', `${amount(c.radii[1])} mm`]],
  cells: (s, c) => [['Voltage', `${amount(s.kV)} kV`], ['Wavelength', `${amount(c.pm)} pm`], ['Inner ring', `${amount(c.radii[0])} mm`], ['Outer ring', `${amount(c.radii[1])} mm`]],
  coach: (s, c) => (c.radii[1] > 50 ? { title: 'The outer ring is off the screen', body: 'Slow electrons have a long wave, and it bends far. Raise the voltage to bring the ring back.' } : { title: 'Things that make rings are waves', body: 'This is the X-ray diffraction of PHY 2049, done with electrons. The ratio of the two radii does not change with voltage. It belongs to the crystal.' }),
});

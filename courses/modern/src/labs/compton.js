/** An X-ray photon bounces off an electron. Turn the detector and watch its wavelength grow. */
import { LC, compton } from '@flux/subjects/physics/modern-light.js';
import { lab } from './kit.js';
import { C, alpha, amount, ball, bead, clamp, curve, graph, halves, log10, mark, path, ring, shaft, small, snap, wave, words } from './paint.js';

const at = (keV, deg) => ({ logE: log10(keV), deg });
export default lab({
  id: 'compton', exam: 'u2', title: 'A photon bounces',
  hint: 'Drag the detector round the electron. The pink wave is the photon after the hit.',
  note: 'The electron is free and at rest before the hit. The arrow shows its momentum after it.',
  controls: [
    { key: 'deg', label: 'Detector angle (degrees)', min: 0, max: 180, step: 1 },
    { key: 'logE', label: 'Photon energy (keV)', min: 0, max: 3.4, step: 0.01, log: true },
  ],
  scenarios: [
    { id: 'moly', name: 'Compton’s X-rays, 17.5 keV', v: at(17.5, 90) },
    { id: 'pet', name: 'A 511 keV photon from a PET scan', v: at(511, 60) },
    { id: 'back', name: 'A gamma ray sent straight back', v: at(662, 180) },
    { id: 'chest', name: 'A hospital X-ray, 60 keV', v: at(60, 120) },
  ],
  motion: 4,
  compute: (s) => compton({ keV: 10 ** s.logE, deg: s.deg }),
  gap: 1e-9,
  predictions: [
    { id: 'compton-0', scenario: 'moly', ask: 'Keep the detector at 90°. Use photons with ten times the energy. What happens to the shift in wavelength?', apply(s) { s.logE += 1; }, watch: [{ id: 'd', label: 'Shift in wavelength', get: (c) => c.shift }], expect: { d: 'same' }, why: 'The shift is h/mc times (1 − cos θ). The photon’s own energy is not in it. But as a share of a short wave, the same shift is a bigger loss.' },
    { id: 'compton-1', scenario: 'moly', ask: 'Turn the detector from 90° to 180°. By what factor does the shift change?', apply(s) { s.deg = 180; }, watch: [{ id: 'd', label: 'Shift in wavelength', get: (c) => c.shift }], mode: 'factor', factors: [4, 2, 1.41, 1], expect: { d: 2 }, why: '1 − cos θ is 1 at 90° and 2 at 180°. Straight back is the largest shift there is.' },
  ],
  draw({ B, ctx, free, s, c, blind, hold, t }) {
    const [left, right] = halves(free, 0.55);
    const cx = left.x0 + (left.x1 - left.x0) * 0.47;
    const R = Math.min((left.y1 - left.y0) * 0.72, (left.x1 - left.x0) * 0.4);
    const cy = left.y0 + R + 16 + Math.max(0, (left.y1 - left.y0 - 1.35 * R - 16) * 0.3);
    const a = (s.deg * Math.PI) / 180;
    const dir = [Math.cos(a), -Math.sin(a)];
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, 0); ctx.strokeStyle = alpha(C.muted, 0.35); ctx.lineWidth = 1.5; ctx.setLineDash([3, 5]); ctx.stroke(); ctx.restore();
    path(ctx, [[cx, cy], [cx + R, cy]], { color: alpha(C.muted, 0.4), dash: [3, 5], width: 1.2 });
    // The waves are drawn with a true ratio of lengths, and not at true size.
    const w0 = clamp(9 + 5 * (2 - s.logE), 6, 17);
    const ratio = c.pm1 / c.pm;
    // Straight back, the two waves would lie on each other.
    const lift = s.deg > 165 ? 15 : 0;
    wave(ctx, cx - R * 1.05, cy, cx - 12, cy, C.blue, { wl: w0, amp: 6, phase: -t * 7 });
    words(ctx, 'photon in', cx - R * 0.95, cy + 20, { color: C.blue, align: 'left' });
    if (blind) path(ctx, [[cx, cy], [cx + dir[0] * (R - 14), cy + dir[1] * (R - 14)]], { color: alpha(C.pink, 0.5), dash: [4, 4], width: 1.5 });
    else wave(ctx, cx + dir[0] * 12, cy + dir[1] * 12 - lift, cx + dir[0] * (R - 13), cy + dir[1] * (R - 13) - lift, C.pink, { wl: Math.min(w0 * ratio, 45), amp: 6, phase: -t * 7 });
    ball(ctx, cx, cy, 7, C.green);
    words(ctx, 'electron', cx, cy + (small(free) ? 38 : 22), { color: C.green, align: 'right' });
    if (!blind && s.deg > 0) {
      const e = (c.phi * Math.PI) / 180;
      const L = 24 + 0.34 * R * (c.pe / (2 * 10 ** s.logE));
      shaft(ctx, cx + 9 * Math.cos(e), cy + 9 * Math.sin(e), cx + L * Math.cos(e), cy + L * Math.sin(e), C.green, 3);
    }
    const [hx, hy] = [cx + dir[0] * R, cy + dir[1] * R];
    ring(ctx, hx, hy, 13, C.text, [], 1.5);
    bead(ctx, hx, hy);
    words(ctx, `${amount(s.deg)}°`, cx + 30 * Math.cos(a / 2) + 8, cy - 30 * Math.sin(a / 2) - 4, { color: C.text, edge: true });
    hold('detector', hx, hy, (st, x, y) => { st.deg = snap(clamp((Math.atan2(Math.max(0, cy - y), x - cx) * 180) / Math.PI, 0, 180), 1); });
    const P = graph(B, right, [0, 180], [0, 5], { xl: 'angle, degrees', yl: small(free) ? 'shift, pm' : 'growth of the wavelength, pm' });
    if (blind) return;
    curve(P, (d) => LC * (1 - Math.cos((d * Math.PI) / 180)), { color: C.pink, width: 2.5 });
    mark(P, s.deg, c.shift);
    words(ctx, `${amount(c.shift)} pm`, clamp(P.X(s.deg), P.box.x0 + 34, P.box.x1 - 34), P.Y(c.shift) + (s.deg > 120 ? 24 : -20), { color: C.yellow, bold: true, edge: true });
    hold('graph', P.X(s.deg), P.Y(c.shift), (st, x) => { st.deg = snap(clamp(P.X.invert(x), 0, 180), 1); });
  },
  law: () => [String.raw`\lambda'-\lambda=\frac{h}{m_ec}\,(1-\cos\theta)`, String.raw`\frac{h}{m_ec}=2.426\ \text{pm}`],
  rows: (s, c) => [['Wavelength before', `${amount(c.pm)} pm`], ['Wavelength after', `${amount(c.pm1, 4)} pm`], ['Shift', `${amount(c.shift)} pm`], ['Photon after', `${amount(c.E1)} keV`], ['Electron gets', `${amount(c.K)} keV`], ['Electron goes at', s.deg === 0 ? 'no angle' : `${amount(Number(c.phi.toFixed(2)))}° below`]],
  cells: (s, c) => [['Shift', `${amount(c.shift)} pm`], ['Photon after', `${amount(c.E1)} keV`], ['To the electron', `${amount(c.K)} keV`], ['Share lost', `${amount(100 * c.share)}%`]],
  coach(s, c) {
    if (c.share < 0.05) return { title: 'Hardly a dent', body: 'The shift is a few picometres at most. For a long wave that is a small change, so for visible light nobody ever saw it.' };
    if (s.deg === 180) return { title: 'Straight back', body: 'The largest shift, 4.85 pm. However hard the photon comes in, it goes back with less than 256 keV.' };
    return { title: 'Billiards with light', body: 'Energy and momentum are both kept. The photon gives some of each to the electron. Less energy means a longer wave.' };
  },
});

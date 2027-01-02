import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, axes, dot, label, line, plotIn, seg } from './diagram.js';
import { drawHandle, flatLab } from './flat.js';
import { clamp } from './widgets.js';
import { channelFlow, hydraulicJump, specificEnergy } from '@flux/subjects/mechanics/eml3015-channel.js';

/**
 * Open channel: specific energy E(y), critical depth y_c, Froude number, and Belanger hydraulic jump.
 * Drag the gold dot vertically along the specific-energy curve to change upstream depth y.
 */
const SCENARIOS = [
  { id: 'super', name: 'Supercritical flow (y = 0.40 m)', q: 2.5, y: 0.4, slope: 0.002 },
  { id: 'crit', name: 'Critical depth (Fr = 1)', q: 2.5, y: 0.86, slope: 0.002 },
  { id: 'sub', name: 'Subcritical flow (y = 1.40 m)', q: 2.5, y: 1.4, slope: 0.002 },
  { id: 'jump', name: 'Strong hydraulic jump (q = 3.5 m²/s)', q: 3.5, y: 0.45, slope: 0.003 },
];

export default flatLab({
  id: 'channel',
  exam: 'u8',
  title: 'Open channel',
  hint: 'Drag the gold dot along the E(y) curve across y_c: supercritical flow jumps up to sequent depth y₂ while dissipating energy ΔE.',
  gapLimit: 1e-6,
  scenarios: SCENARIOS,
  sliders: [
    { key: 'q', label: 'unit discharge q = Q/b (m²/s)', min: 0.8, max: 5, step: 0.1 },
    { key: 'y', label: 'flow depth y (m)', min: 0.25, max: 2.5, step: 0.01 },
    { key: 'slope', label: 'bed slope S₀', min: 0.0005, max: 0.01, step: 0.0005 },
  ],
  tiny: 'Rectangular channel (b = 3 m, Manning n = 0.014). Dashed diagonal is y = E (zero-velocity asymptote).',
  sweep: () => ({ key: 'y', lo: 0.25, hi: 2.5 }),
  compute(state) {
    const f = channelFlow({ q: state.q, y: state.y, b: 3, n: 0.014, slope: state.slope });
    const j = hydraulicJump({ q: state.q, y1: state.y });
    return { ...f, jump: j, gap: Math.max(f.gap, j.gap) };
  },
  draw(B, state, c, { blind, hold }) {
    const eMax = 4.2;
    const yMax = 2.6;
    const P = plotIn(B, B.free, { lo: 0, hi: eMax }, { lo: 0, hi: yMax }, { left: 48, right: 16, top: 22, bottom: 36 });
    axes(P, { xLabel: 'specific energy E (m)', yLabel: 'depth y (m)' });
    seg(P, [0, 0], [yMax, yMax], { color: alpha(C.text, 0.25), width: 1, dash: [4, 4] });
    if (!blind) {
      const ys = Array.from({ length: 80 }, (_, i) => 0.2 + (2.35 * i) / 79);
      const pts = ys.map((y) => [specificEnergy(y, state.q), y]).filter(([e]) => e <= eMax);
      line(P, pts, { color: C.teal, width: 2.3 });
      seg(P, [0, c.yc], [eMax, c.yc], { color: alpha(C.blue, 0.45), width: 1.2, dash: [3, 3] });
      label(P, 'y_c', [eMax - 0.15, c.yc], { color: C.blue, align: 'right', dy: -8 });
      const ex = clamp(c.E, 0, eMax);
      dot(P, ex, state.y, { color: c.regime === 'supercritical' ? C.red : C.gold, r: 6, ring: C.text });
      if (c.jump.possible && c.jump.y2 <= yMax) {
        dot(P, clamp(c.jump.E2, 0, eMax), c.jump.y2, { color: C.blue, r: 5 });
        seg(P, [ex, state.y], [clamp(c.jump.E2, 0, eMax), c.jump.y2], { color: alpha(C.red, 0.55), width: 1.3, dash: [3, 2] });
      }
      const hx = P.X(ex);
      const hy = P.Y(state.y);
      drawHandle(P.ctx, hx, hy, c.regime === 'supercritical' ? C.red : C.gold, 7);
      hold(hx, hy, (st, _px, py) => {
        st.y = Math.round(clamp(P.Y.invert(py), 0.25, 2.5) * 100) / 100;
      });
      label(P, `Fr ${fig(c.Fr)}`, [ex, state.y], { color: c.regime === 'supercritical' ? C.red : C.gold, align: ex > eMax * 0.65 ? 'right' : 'left', dx: ex > eMax * 0.65 ? -10 : 10, dy: -8 });
    } else {
      label(P, 'E(y) hidden', [eMax * 0.5, yMax * 0.5], { color: alpha(C.text, 0.5) });
    }
  },
  law() {
    return [String.raw`E = y + \frac{q^2}{2gy^2}, \quad y_c = \left(\frac{q^2}{g}\right)^{1/3}`, String.raw`\frac{y_2}{y_1} = \frac{1}{2}\!\left(\sqrt{1 + 8\mathrm{Fr}_1^2} - 1\right)`];
  },
  liveRows(s, c) {
    return cells([
      ['regime', c.regime],
      ['Fr', fig(c.Fr)],
      ['y_c', `${fig(c.yc)} m`],
      ['E', `${fig(c.E)} m`],
      ['y₂ (jump)', c.jump.possible ? `${fig(c.jump.y2)} m` : 'none'],
      ['ΔE loss', c.jump.possible ? `${fig(c.jump.dE)} m` : '0 m'],
    ]);
  },
  readout(s, c) {
    return [
      kv('Regime', c.regime),
      kv('Froude number Fr', fig(c.Fr)),
      kv('Critical depth y_c / E_c', `${fig(c.yc)} m / ${fig(c.Ec)} m`),
      kv('Specific energy E', `${fig(c.E)} m`),
      kv('Manning uniform Q (b = 3 m)', `${fig(c.Qmanning)} m³/s`),
      kv('Hydraulic jump', c.jump.possible ? `y₂ = ${fig(c.jump.y2)} m, ΔE = ${fig(c.jump.dE)} m` : 'not possible (Fr₁ ≤ 1)'),
      kv('Specific force M₁ vs M₂ gap', c.gap.toExponential(1)),
    ].join('');
  },
  coach(s, c) {
    if (c.jump.possible) {
      return { title: 'Supercritical: hydraulic jump possible', body: `Fr₁ = ${fig(c.Fr)} > 1. Flow can jump to y₂ = ${fig(c.jump.y2)} m, conserving momentum flux M while dissipating ΔE = ${fig(c.jump.dE)} m as turbulence.` };
    }
    if (c.regime === 'critical') {
      return { title: 'Critical flow: minimum energy', body: `Depth equals y_c = ${fig(c.yc)} m (Fr ≈ 1), giving the minimum specific energy E_c = 1.5 y_c = ${fig(c.Ec)} m.` };
    }
    return { title: 'Subcritical: calm and deep', body: `Fr = ${fig(c.Fr)} < 1. Waves travel faster than the current, and no hydraulic jump can form from here.` };
  },
});

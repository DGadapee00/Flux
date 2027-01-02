import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, axes, dot, label, line, plotIn, poly, seg } from './diagram.js';
import { drawHandle, flatLab } from './flat.js';
import { clamp } from './widgets.js';
import { FLUIDS, RE_LAMINAR, headLoss } from '@flux/subjects/mechanics/headloss.js';

/**
 * Head loss: Darcy-Weisbach head loss over 10 m of straight pipe vs flow rate, laminar to turbulent.
 * Drag the gold dot along the curve to change log10(Q).
 */
const SCENARIOS = [
  { id: 'laminar', name: 'Oil at 1 L/s in a 5 cm pipe: laminar', fluid: 'oil', Q: 1, Dcm: 5, emm: 0.045 },
  { id: 'smooth', name: 'Water at 2 L/s in 5 cm steel', fluid: 'water', Q: 2, Dcm: 5, emm: 0.045 },
  { id: 'rough', name: 'The same pipe, rough: ε = 1 mm', fluid: 'water', Q: 2, Dcm: 5, emm: 1 },
  { id: 'small', name: 'Water at 0.5 L/s in 2 cm tubing', fluid: 'water', Q: 0.5, Dcm: 2, emm: 0.0015 },
];
const L = 10;
const params = (s, Qls) => ({ fluid: s.fluid, Q: Qls / 1000, D: s.Dcm / 100, eps: s.emm / 1000, L });

export default flatLab({
  id: 'headloss',
  exam: 'u6',
  title: 'Head loss',
  hint: 'Drag the gold dot along the curve to sweep flow rate from laminar (h_L ∝ Q) into rough turbulent (h_L ∝ Q²).',
  gapLimit: 1e-10,
  scenarios: SCENARIOS,
  selects: [
    { key: 'fluid', label: 'Fluid', options: Object.entries(FLUIDS).map(([id, f]) => [id, f.name]) },
  ],
  sliders: [
    { key: 'lQ', label: 'Flow rate, log₁₀ Q (L/s)', min: -2, max: 1.7, step: 0.01 },
    { key: 'Dcm', label: 'Pipe diameter (cm)', min: 1, max: 10, step: 0.1 },
    { key: 'emm', label: 'Wall roughness ε (mm)', min: 0, max: 1, step: 0.005 },
  ],
  tiny: '10 m of straight pipe. Laminar below Re = 2300. Dashed: smooth pipe (ε = 0).',
  sweep: () => ({ key: 'lQ', lo: -2, hi: 1.7 }),
  applyScenario(id, state) {
    const sc = SCENARIOS.find((s) => s.id === id) || SCENARIOS[0];
    Object.assign(state, { scenarioId: sc.id, fluid: sc.fluid, lQ: Math.log10(sc.Q), Dcm: sc.Dcm, emm: sc.emm });
  },
  compute(state) {
    const Qls = 10 ** state.lQ;
    const r = headLoss(params(state, Qls));
    const curve = [];
    const smooth = [];
    for (let i = 0; i <= 120; i++) {
      const q = 10 ** (-2 + (3.7 * i) / 120);
      curve.push([q, headLoss(params(state, q)).hL]);
      smooth.push([q, headLoss({ ...params(state, q), eps: 0 }).hL]);
    }
    const Qlam = ((RE_LAMINAR * Math.PI * (state.Dcm / 100) * FLUIDS[state.fluid].nu) / 4) * 1000;
    return { ...r, Qls, curve, smooth, Qlam };
  },
  draw(B, state, c, { blind, hold }) {
    const ys = c.curve.map(([, h]) => h).filter((h) => h > 0);
    const lo = Math.max(1e-7, Math.min(...ys) / 2);
    const hi = Math.max(...ys) * 2;
    const P = plotIn(B, B.free, { lo: 0.01, hi: 50, log: true }, { lo, hi, log: true }, { left: 48, right: 16, top: 22, bottom: 36 });
    axes(P, {
      xLabel: 'flow rate Q (L/s)',
      yLabel: 'head loss h_L (m)',
      xFmt: (v) => (v === 0.01 || v === 0.1 || v === 1 || v === 10 ? String(v) : ''),
      yFmt: (v) => {
        const e = Math.round(Math.log10(v));
        return Math.abs(Math.log10(v) - e) < 0.05 && e % 2 === 0 ? `10^${e}` : '';
      },
    });
    if (c.Qlam > 0.01) poly(P, [[0.01, lo], [Math.min(c.Qlam, 50), lo], [Math.min(c.Qlam, 50), hi], [0.01, hi]], { fill: alpha(C.teal, 0.08), stroke: null });
    if (c.Qlam > 0.02 && c.Qlam < 40) {
      seg(P, [c.Qlam, lo], [c.Qlam, hi], { color: alpha(C.teal, 0.6), width: 1, dash: [3, 3] });
    }
    if (!blind) {
      line(P, c.smooth, { color: alpha(C.text, 0.45), width: 1.4, dash: [5, 4] });
      line(P, c.curve, { color: C.gold, width: 2.3 });
      dot(P, c.Qls, c.hL, { color: C.gold, r: 6, ring: C.text });
      const hx = P.X(c.Qls);
      const hy = P.Y(c.hL);
      drawHandle(P.ctx, hx, hy, C.gold, 7);
      hold(hx, hy, (st, px) => {
        const q = clamp(P.X.invert(px), 0.01, 50);
        st.lQ = Math.round(clamp(Math.log10(q), -2, 1.7) * 100) / 100;
      });
      label(P, `${fig(c.hL)} m`, [c.Qls, c.hL], { color: C.gold, align: c.Qls > 2 ? 'right' : 'left', dx: c.Qls > 2 ? -10 : 10, dy: -10 });
    } else {
      label(P, 'loss curve hidden', [0.7, Math.sqrt(lo * hi)], { color: alpha(C.text, 0.5) });
    }
  },
  law: () => [String.raw`h_L = f\,\frac{L}{D}\,\frac{V^2}{2g}, \qquad f_\text{lam} = \frac{64}{\text{Re}}`, String.raw`\frac{1}{\sqrt f} = -2\log_{10}\left(\frac{\varepsilon/D}{3.7} + \frac{2.51}{\text{Re}\sqrt f}\right)`],
  liveRows(state, c) {
    return [
      kv('Speed, Reynolds number', `${fig(c.V)} m/s, ${fig(c.Re)}`),
      kv('Regime', c.laminar ? 'laminar' : 'turbulent'),
      kv('Relative roughness ε/D', c.rel.toExponential(1)),
      kv('Friction factor f', fig(c.f)),
      kv('Head loss', `${fig(c.hL)} m`),
      kv(c.laminar ? 'By Hagen-Poiseuille' : 'By Colebrook (Lambert W)', `${fig(c.hLcheck)} m`),
      kv('Two methods differ by', c.gap.toExponential(1)),
    ].join('');
  },
  readout(state, c) {
    return cells([
      ['h_L', `${fig(c.hL)} m`],
      ['Re', fig(c.Re)],
      ['f', fig(c.f)],
      ['regime', c.laminar ? 'laminar' : 'turbulent'],
    ]);
  },
  coach(state, c) {
    if (c.laminar) {
      return { title: 'Laminar: loss scales as Q', body: `At Re = ${fig(c.Re)}, f = 64/Re and roughness cancels out: h_L = ${fig(c.hL)} m over 10 m.` };
    }
    return { title: 'Turbulent: loss scales nearly as Q²', body: `At Re = ${fig(c.Re)}, wall roughness (ε/D = ${c.rel.toExponential(1)}) sets f = ${fig(c.f)} and h_L = ${fig(c.hL)} m.` };
  },
});

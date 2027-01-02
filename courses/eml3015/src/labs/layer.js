import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, arrow, axes, dot, label, line, plotIn, poly, seg } from './diagram.js';
import { drawHandle, flatLab } from './flat.js';
import { clamp } from './widgets.js';
import { FLUIDS } from '@flux/subjects/mechanics/couette.js';
import { profileAt, plate } from '@flux/subjects/mechanics/blasius.js';

/**
 * Boundary layer: Blasius laminar flat-plate boundary layer δ, displacement thickness δ*,
 * momentum thickness θ, and transition x_tr at Re_x = 5×10⁵.
 * Drag the gold dot at the trailing edge to change free-stream speed U.
 */
const SCENARIOS = [
  { id: 'air', name: 'Air at 5 m/s along a 1 m plate', fluid: 'air', U: 5, L: 1 },
  { id: 'faster', name: 'The same at 10 m/s: transition on the plate', fluid: 'air', U: 10, L: 1 },
  { id: 'water', name: 'Water at 0.5 m/s', fluid: 'water', U: 0.5, L: 0.5 },
  { id: 'oil', name: 'Olive oil at 1 m/s: a thick layer', fluid: 'oil', U: 1, L: 1 },
];

export default flatLab({
  id: 'layer',
  exam: 'u7',
  title: 'Boundary layer',
  hint: 'Drag the gold dot at the end of the laminar edge up or down to change free-stream speed U and watch δ, δ*, and θ scale as 1/√U.',
  gapLimit: 1e-3,
  scenarios: SCENARIOS,
  selects: [
    { key: 'fluid', label: 'Fluid', options: ['air', 'water', 'oil', 'glycerol'].map((id) => [id, FLUIDS[id].name]) },
  ],
  sliders: [
    { key: 'U', label: 'Free-stream speed U (m/s)', min: 0.2, max: 20, step: 0.1 },
    { key: 'L', label: 'Plate length L (m)', min: 0.1, max: 3, step: 0.05 },
  ],
  tiny: 'Vertical axis stretched to show δ (blue), displacement thickness δ* (gold dashed), and profiles.',
  sweep: () => ({ key: 'U', lo: 0.2, hi: 20 }),
  compute(state) {
    const f = FLUIDS[state.fluid] || FLUIDS.air;
    const nu = f.mu / f.rho;
    const p = plate({ U: state.U, L: state.L, nu, rho: f.rho });
    const xEnd = p.laminarAll ? state.L : p.xTr;
    const deltaEnd = p.delta(xEnd);
    const reEnd = (state.U * xEnd) / nu;
    const deltaStar = (1.7208 * xEnd) / Math.sqrt(reEnd);
    const theta = (0.664 * xEnd) / Math.sqrt(reEnd);
    return { ...p, nu, rho: f.rho, fluidName: f.name, xEnd, deltaEnd, deltaStar, theta, deltaHalf: p.delta(xEnd / 2) };
  },
  draw(B, state, c, { blind, hold }) {
    const L = state.L;
    const hMax = Math.max(1, 1.55 * c.delta(L) * 1000);
    const P = plotIn(B, B.free, { lo: 0, hi: L }, { lo: 0, hi: hMax }, { left: 48, right: 16, top: 22, bottom: 36 });
    axes(P, { xLabel: 'x along plate (m)', yLabel: 'y (mm)' });
    poly(P, [[0, 0], [L, 0], [L, -hMax * 0.03], [0, -hMax * 0.03]], { fill: alpha(C.text, 0.5), stroke: null });
    if (!blind) {
      const edge = [];
      const dStarLine = [];
      for (let i = 0; i <= 100; i++) {
        const x = (c.xEnd * i) / 100;
        const re = x > 0 ? (state.U * x) / c.nu : 0;
        edge.push([x, c.delta(x) * 1000]);
        dStarLine.push([x, x > 0 ? (1.7208 * x * 1000) / Math.sqrt(re) : 0]);
      }
      poly(P, [[0, 0], ...edge, [c.xEnd, 0]], { fill: alpha(C.blue, 0.14), stroke: null });
      line(P, edge, { color: C.blue, width: 2.3 });
      line(P, dStarLine, { color: C.gold, width: 1.5, dash: [4, 3] });
      if (!c.laminarAll) {
        seg(P, [c.xTr, 0], [c.xTr, hMax * 0.92], { color: C.pink, width: 1.4, dash: [3, 3] });
        label(P, 'Re = 5e5', [c.xTr, hMax * 0.93], { color: C.pink, align: c.xTr > 0.65 * L ? 'right' : 'left', dx: c.xTr > 0.65 * L ? -5 : 5 });
      }
      for (const frac of [0.25, 0.55]) {
        const x = frac * c.xEnd;
        const d = c.delta(x) * 1000;
        const w = 0.12 * L;
        const prof = [];
        for (let k = 0; k <= 24; k++) {
          const y = (1.15 * d * k) / 24;
          const eta = (y / 1000) * Math.sqrt(state.U / (c.nu * x));
          prof.push([x + w * profileAt(eta), y]);
        }
        line(P, prof, { color: C.teal, width: 1.8 });
        arrow(P, [x, 0.5 * d], 0, 10, { color: alpha(C.teal, 0.6), width: 1.2, head: 5 });
      }
      const hx = P.X(c.xEnd);
      const hy = P.Y(c.deltaEnd * 1000);
      dot(P, c.xEnd, c.deltaEnd * 1000, { color: C.gold, r: 5.5, ring: C.text });
      drawHandle(P.ctx, hx, hy, C.gold, 7);
      hold(hx, hy, (st, _px, py) => {
        const dTargetMm = Math.max(0.4, P.Y.invert(py));
        const dM = dTargetMm / 1000;
        const uNew = (4.91 * 4.91 * c.nu * c.xEnd) / (dM * dM);
        st.U = Math.round(clamp(uNew, 0.2, 20) * 10) / 10;
      });
      label(P, `δ ${fig(c.deltaEnd * 1000)} mm`, [0.04 * L, hMax * 0.85], { color: C.blue, align: 'left' });
    } else {
      label(P, 'layer hidden', [L * 0.5, hMax * 0.5], { color: alpha(C.text, 0.5) });
    }
  },
  law: () => [String.raw`\delta = \frac{4.91\,x}{\sqrt{\mathrm{Re}_x}}, \quad \delta^* = \frac{1.72\,x}{\sqrt{\mathrm{Re}_x}}, \quad \theta = \frac{0.664\,x}{\sqrt{\mathrm{Re}_x}}`],
  liveRows(state, c) {
    return [
      kv('Re_L at plate end', fig(c.ReL)),
      kv('δ (99% thickness)', `${fig(c.deltaEnd * 1000)} mm at x = ${fig(c.xEnd)} m`),
      kv('δ* (displacement)', `${fig(c.deltaStar * 1000)} mm`),
      kv('θ (momentum)', `${fig(c.theta * 1000)} mm`),
      kv('Laminar to', c.laminarAll ? 'the whole plate' : `${fig(c.xTr)} m`),
      kv('Skin friction C_f', fig(c.Cf)),
      kv('Blasius shooting gap', c.gap.toExponential(1)),
    ].join('');
  },
  readout(state, c) {
    return cells([
      ['δ', `${fig(c.deltaEnd * 1000)} mm`],
      ['δ*', `${fig(c.deltaStar * 1000)} mm`],
      ['θ', `${fig(c.theta * 1000)} mm`],
      ['C_f', fig(c.Cf)],
    ]);
  },
  coach(state, c) {
    if (!c.laminarAll) {
      return { title: 'Faster flow: thinner, transitions sooner', body: `Re_x reaches 5×10⁵ at x = ${fig(c.xTr)} m. Beyond that point the layer turns turbulent and grows much faster.` };
    }
    return { title: 'Laminar thickness grows as √x', body: `At x = ${fig(c.xEnd)} m: δ = ${fig(c.deltaEnd * 1000)} mm, δ* = ${fig(c.deltaStar * 1000)} mm, θ = ${fig(c.theta * 1000)} mm.` };
  },
});

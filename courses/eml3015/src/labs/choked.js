import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, axes, dot, label, line, plotIn, seg } from './diagram.js';
import { drawHandle, flatLab } from './flat.js';
import { clamp } from './widgets.js';
import { isentropicRatios, machFromAreaRatio, normalShock, nozzleFlow } from '@flux/subjects/mechanics/eml3015-compressible.js';

/**
 * Compressible CD nozzle: isentropic area-Mach, choking at M = 1, normal shock inside diverging
 * section, and exit regimes as back-pressure ratio p_b/p_0 varies.
 * Drag the gold dot horizontally to change p_b/p_0.
 */
const SCENARIOS = [
  { id: 'subsonic', name: 'Subsonic unchoked (p_b/p₀ = 0.96)', backRatio: 0.96, areaExitRatio: 2.0 },
  { id: 'shock', name: 'Shock inside nozzle (p_b/p₀ = 0.72)', backRatio: 0.72, areaExitRatio: 2.0 },
  { id: 'design', name: 'Design supersonic (p_b/p₀ = 0.094)', backRatio: 0.094, areaExitRatio: 2.0 },
  { id: 'under', name: 'Underexpanded jet (p_b/p₀ = 0.05)', backRatio: 0.05, areaExitRatio: 2.0 },
];

export default flatLab({
  id: 'choked',
  exam: 'u8',
  title: 'CD nozzle & shocks',
  hint: 'Drag the gold dot left to lower back pressure p_b/p₀. Past the dashed choke line the throat locks at M = 1 and mass flow freezes.',
  gapLimit: 1e-5,
  scenarios: SCENARIOS,
  sliders: [
    { key: 'backRatio', label: 'back-pressure ratio p_b / p₀', min: 0.04, max: 0.99, step: 0.01 },
    { key: 'areaExitRatio', label: 'exit area ratio A_e / A_t', min: 1.2, max: 4, step: 0.1 },
  ],
  tiny: 'Ideal air (γ = 1.4). Shows choked mass flow ratio ṁ/ṁ* vs back-pressure ratio p_b/p₀.',
  sweep: () => ({ key: 'backRatio', lo: 0.04, hi: 0.99 }),
  compute(state) {
    const nf = nozzleFlow({ backRatio: state.backRatio, areaExitRatio: state.areaExitRatio, gamma: 1.4 });
    const shockRef = normalShock(machFromAreaRatio(state.areaExitRatio, 'supersonic', 1.4), 1.4);
    const crit = isentropicRatios(1, 1.4);
    return { ...nf, shockRef, crit };
  },
  draw(B, state, c, { blind, hold }) {
    const P = plotIn(B, B.free, { lo: 0, hi: 1 }, { lo: 0, hi: 1.22 }, { left: 48, right: 16, top: 22, bottom: 36 });
    axes(P, { xLabel: 'back-pressure ratio p_b / p₀', yLabel: 'ṁ / ṁ*' });
    if (!blind) {
      const pts = [];
      for (let i = 0; i <= 60; i++) {
        const pr = 0.04 + (0.95 * i) / 60;
        const r = nozzleFlow({ backRatio: pr, areaExitRatio: state.areaExitRatio, gamma: 1.4 });
        pts.push([pr, r.massRatio]);
      }
      line(P, pts, { color: C.teal, width: 2.3 });
      seg(P, [c.pSubCrit, 0], [c.pSubCrit, 1.2], { color: alpha(C.gold, 0.5), width: 1.2, dash: [3, 3] });
      label(P, 'chokes', [c.pSubCrit, 1.12], { color: C.gold, align: 'right', dx: -4 });
      seg(P, [c.pExitShock, 0], [c.pExitShock, 1.05], { color: alpha(C.red, 0.45), width: 1.1, dash: [3, 3] });
      dot(P, state.backRatio, c.massRatio, { color: c.choked ? C.red : C.gold, r: 6, ring: C.text });
      const hx = P.X(state.backRatio);
      const hy = P.Y(c.massRatio);
      drawHandle(P.ctx, hx, hy, c.choked ? C.red : C.gold, 7);
      hold(hx, hy, (st, px) => {
        st.backRatio = Math.round(clamp(P.X.invert(px), 0.04, 0.99) * 100) / 100;
      });
      label(P, c.regime, [state.backRatio, c.massRatio], {
        color: c.choked ? C.red : C.gold,
        align: state.backRatio > 0.5 ? 'right' : 'left',
        dx: state.backRatio > 0.5 ? -10 : 10,
        dy: -12,
      });
    } else {
      label(P, 'choking curve hidden', [0.5, 0.6], { color: alpha(C.text, 0.5) });
    }
  },
  law() {
    return [String.raw`\frac{p^*}{p_0} = \left(\frac{2}{\gamma+1}\right)^{\frac{\gamma}{\gamma-1}} = 0.528`, String.raw`\frac{A}{A^*} = \frac{1}{M}\left[\frac{2}{\gamma+1}\left(1+\frac{\gamma-1}{2}M^2\right)\right]^{\frac{\gamma+1}{2(\gamma-1)}}`];
  },
  liveRows(s, c) {
    return cells([
      ['regime', c.regime],
      ['choked?', c.choked ? 'yes (M_t = 1)' : 'no'],
      ['M_exit', fig(c.Mexit)],
      ['ṁ / ṁ*', fig(c.massRatio)],
      ['p_design/p₀', fig(c.pDesign)],
      ['p_shock/p₀', fig(c.pExitShock)],
    ]);
  },
  readout(s, c) {
    return [
      kv('Flow regime', c.regime),
      kv('Throat Mach / choked', `${fig(c.Mthroat)} / ${c.choked ? 'yes' : 'no'}`),
      kv('Exit Mach M_e', fig(c.Mexit)),
      kv('Mass flow ratio ṁ / ṁ*', fig(c.massRatio)),
      kv('Choke / exit-shock / design ratios', `${fig(c.pSubCrit)} / ${fig(c.pExitShock)} / ${fig(c.pDesign)}`),
      kv('Stagnation pressure ratio p₀₂/p₀₁', fig(c.p0Loss)),
      kv('Area-Mach / RH check gap', c.gap.toExponential(1)),
    ].join('');
  },
  coach(s, c) {
    if (!c.choked) return { title: 'Subsonic and unchoked', body: `Back pressure (${fig(s.backRatio)} p₀) sits above ${fig(c.pSubCrit)} p₀. Lowering back pressure still increases mass flow.` };
    if (c.regime === 'shock-inside') return { title: 'Choked with normal shock', body: `Throat is locked at M = 1 (ṁ/ṁ* = 1). A normal shock sits inside the diverging section, compressing back to subsonic exit (M_e = ${fig(c.Mexit)}).` };
    return { title: `Choked supersonic (${c.regime})`, body: `Flow accelerates smoothly to M_e = ${fig(c.Mexit)} at the exit. Lowering back pressure cannot change mass flow or throat conditions.` };
  },
});

import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, axes, dot, label, line, plotIn, split } from './diagram.js';
import { drawHandle, flatLab } from './flat.js';
import { clamp } from './widgets.js';
import { PI_CASES, PI_FLUIDS, collapseData } from '@flux/subjects/mechanics/eml3015-pi.js';

/**
 * Buckingham Pi: watch separate raw drag curves for water, air, and oil collapse onto one
 * dimensionless C_D(Re) curve. Drag the gold marker along the collapsed curve.
 */
const SCENARIOS = [
  { id: 'sphere', name: 'Sphere drag: collapse to C_D(Re)', caseId: 'sphere-drag', fluid: 'water', Dcm: 5, logV: 0 },
  { id: 'air', name: 'Large ball in air', caseId: 'sphere-drag', fluid: 'air', Dcm: 20, logV: 0.7 },
  { id: 'oil', name: 'Small bead in oil', caseId: 'sphere-drag', fluid: 'oil', Dcm: 2, logV: 0.2 },
  { id: 'pipe', name: 'Pipe drop Pi groups (n=6, r=3)', caseId: 'pipe-drop', fluid: 'water', Dcm: 5, logV: 0.3 },
];

export default flatLab({
  id: 'pi-groups',
  exam: 'u5',
  title: 'Buckingham Pi',
  hint: 'Drag the gold dot along the collapsed curve: changing fluid or size splits raw forces wide apart, yet leaves C_D(Re) on one line.',
  gapLimit: 1e-6,
  scenarios: SCENARIOS,
  selects: [
    { key: 'caseId', label: 'System', options: Object.values(PI_CASES).map((c) => [c.id, c.name]) },
    { key: 'fluid', label: 'Highlighted fluid', options: Object.values(PI_FLUIDS).map((f) => [f.id, f.name]) },
  ],
  sliders: [
    { key: 'Dcm', label: 'diameter D (cm)', min: 1, max: 25, step: 1 },
    { key: 'logV', label: 'speed log₁₀(V in m/s)', min: -0.7, max: 1.3, step: 0.05 },
  ],
  tiny: 'Left: raw drag force F(V) for three fluids (different scales). Right: collapsed dimensionless C_D(Re).',
  sweep: () => ({ key: 'Dcm', lo: 1, hi: 25 }),
  compute(state) {
    const D = state.Dcm / 100;
    const V = 10 ** state.logV;
    const data = collapseData({ caseId: state.caseId, fluid: state.fluid, D });
    const Re = (data.fluid.rho * V * D) / data.fluid.mu;
    const Cd = data.master(Re);
    const F = 0.5 * Cd * data.fluid.rho * V * V * ((Math.PI * D * D) / 4);
    return { ...data, V, Re, Cd, F, numGroups: data.spec.n - data.spec.r };
  },
  draw(B, state, c, { blind, hold }) {
    const [left, right] = split(B.free, 0.48);
    // Left: raw dimensional F(V) for all 3 fluids
    const cols = { water: C.blue, air: C.teal, oil: C.gold };
    const curves = Object.keys(PI_FLUIDS).map((id) => ({ id, ...collapseData({ caseId: state.caseId, fluid: id, D: state.Dcm / 100 }) }));
    const PL = plotIn(B, left, { lo: 0.2, hi: 20, log: true }, { lo: 1e-4, hi: 1e4, log: true }, { left: 48, right: 10, top: 20, bottom: 34 });
    axes(PL, { xLabel: 'V (m/s)', yLabel: 'F (N)', xFmt: (v) => (v === 0.2 || v === 1 || v === 10 ? String(v) : ''), yFmt: (v) => { const e = Math.round(Math.log10(v)); return e === -4 || e === 0 || e === 4 ? `10^${e}` : ''; } });
    if (!blind) {
      for (const cv of curves) {
        const pts = cv.raw.map((p) => [clamp(p.V, 0.2, 20), clamp(p.F, 1e-4, 1e4)]);
        line(PL, pts, { color: cols[cv.id], width: cv.id === state.fluid ? 2.5 : 1.3 });
      }
      dot(PL, clamp(c.V, 0.2, 20), clamp(c.F, 1e-4, 1e4), { color: C.gold, r: 5 });
    } else {
      label(PL, 'raw curves', [2, 1], { color: alpha(C.text, 0.5) });
    }

    // Right: collapsed C_D(Re) curve with draggable dot
    const PR = plotIn(B, right, { lo: 10, hi: 1e6, log: true }, { lo: 0.1, hi: 10, log: true }, { left: 44, right: 12, top: 20, bottom: 34 });
    axes(PR, { xLabel: 'Re', yLabel: 'C_D', xFmt: (v) => `10^${Math.round(Math.log10(v))}`, yFmt: (v) => (v === 0.1 || v === 1 || v === 10 ? String(v) : '') });
    if (!blind) {
      const res = Array.from({ length: 48 }, (_, i) => 10 ** (1 + (5 * i) / 47));
      line(PR, res.map((re) => [re, clamp(c.master(re), 0.1, 10)]), { color: C.teal, width: 2.5 });
      const rx = clamp(c.Re, 10, 1e6);
      const ry = clamp(c.Cd, 0.1, 10);
      dot(PR, rx, ry, { color: C.gold, r: 6, ring: C.text });
      const hx = PR.X(rx);
      const hy = PR.Y(ry);
      drawHandle(PR.ctx, hx, hy, C.gold, 7);
      hold(hx, hy, (st, px) => {
        const reTarget = clamp(PR.X.invert(px), 10, 1e6);
        const vTarget = (reTarget * c.fluid.mu) / (c.fluid.rho * (st.Dcm / 100));
        st.logV = Math.round(clamp(Math.log10(Math.max(0.2, vTarget)), -0.7, 1.3) / 0.05) * 0.05;
      });
      label(PR, `${c.numGroups} Π groups`, [1e4, 5], { color: C.teal });
    } else {
      label(PR, `${c.numGroups} groups`, [1e3, 1], { color: alpha(C.text, 0.5) });
    }
  },
  law() {
    return [String.raw`k = n - r`, String.raw`C_D = f(\mathrm{Re}), \quad \mathrm{Re} = \frac{\rho V D}{\mu}`];
  },
  liveRows(s, c) {
    return cells([
      ['n vars', `${c.spec.n}`],
      ['r dims', `${c.spec.r}`],
      ['Π groups', `${c.numGroups}`],
      ['Re', `${c.Re.toExponential(2)}`],
      ['C_D', `${fig(c.Cd)}`],
      ['gap', `${fig(c.gap)}`],
    ]);
  },
  readout(s, c) {
    return [
      kv('System', c.spec.name),
      kv('Dimensionless groups', c.spec.piGroups.map((g) => g.name).join(' · ')),
      kv('Speed V', `${fig(c.V)} m/s`),
      kv('Reynolds number Re', `${c.Re.toExponential(3)}`),
      kv('Drag coefficient C_D', `${fig(c.Cd)}`),
      kv('Dimension residual & round-trip gap', `${fig(c.gap)}`),
    ].join('');
  },
  coach(s, c) {
    return {
      title: `${c.spec.n} variables in ${c.spec.r} dimensions make ${c.numGroups} Π groups`,
      body: `Water, air, and oil trace completely different force curves on the left, yet every single point lands on the one dimensionless C_D(Re) line on the right.`,
    };
  },
});

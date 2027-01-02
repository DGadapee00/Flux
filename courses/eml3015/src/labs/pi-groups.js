import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, axes, dot, label, line, plotIn, split } from './diagram.js';
import { drawHandle, flatLab } from './flat.js';
import { clamp } from './widgets.js';
import { PI_CASES, PI_FLUIDS, collapseData } from '@flux/subjects/mechanics/eml3015-pi.js';

/**
 * Buckingham Pi: watch separate raw curves for water, air, and oil collapse onto one
 * dimensionless master curve for sphere drag, pipe pressure drop, or ship wave resistance.
 */
const SCENARIOS = [
  { id: 'sphere', name: 'Sphere drag: collapse to C_D(Re)', caseId: 'sphere-drag', fluid: 'water', Dcm: 5, logV: 0 },
  { id: 'air', name: 'Large ball in air', caseId: 'sphere-drag', fluid: 'air', Dcm: 20, logV: 0.7 },
  { id: 'oil', name: 'Small bead in oil', caseId: 'sphere-drag', fluid: 'oil', Dcm: 2, logV: 0.2 },
  { id: 'pipe', name: 'Pipe drop Pi groups (n=6, r=3)', caseId: 'pipe-drop', fluid: 'water', Dcm: 5, logV: 0.3 },
];

const CASE_UI = {
  'sphere-drag': {
    rawLabel: 'F (N)',
    rawLo: 1e-4,
    rawHi: 1e4,
    xLabel: 'Re',
    xLo: 10,
    xHi: 1e6,
    xLog: true,
    yLabel: 'C_D',
    yLo: 0.1,
    yHi: 10,
    yLog: true,
    groupName: 'C_D',
    law: [String.raw`k = n - r`, String.raw`C_D = f(\mathrm{Re}), \quad \mathrm{Re} = \frac{\rho V D}{\mu}`],
  },
  'pipe-drop': {
    rawLabel: 'Δp/L (Pa/m)',
    rawLo: 1e-1,
    rawHi: 1e6,
    xLabel: 'Re',
    xLo: 10,
    xHi: 1e6,
    xLog: true,
    yLabel: 'f',
    yLo: 0.01,
    yHi: 10,
    yLog: true,
    groupName: 'f',
    law: [String.raw`k = n - r = 3`, String.raw`f = f(\mathrm{Re}, \varepsilon/D)`],
  },
  'wave-hull': {
    rawLabel: 'R (N)',
    rawLo: 1e-5,
    rawHi: 1e2,
    xLabel: 'Fr',
    xLo: 0.1,
    xHi: 4,
    xLog: false,
    yLabel: 'C_w',
    yLo: 0,
    yHi: 0.02,
    yLog: false,
    groupName: 'C_w',
    law: [String.raw`k = n - r = 3`, String.raw`C_w = f(\mathrm{Fr}, \mathrm{Re})`],
  },
};

export default flatLab({
  id: 'pi-groups',
  exam: 'u5',
  title: 'Buckingham Pi',
  hint: 'Drag the gold dot along the collapsed curve: changing fluid or size splits raw curves apart, yet leaves the dimensionless Π curve on one line.',
  gapLimit: 1e-6,
  scenarios: SCENARIOS,
  selects: [
    { key: 'caseId', label: 'System', options: Object.values(PI_CASES).map((c) => [c.id, c.name]) },
    { key: 'fluid', label: 'Highlighted fluid', options: Object.values(PI_FLUIDS).map((f) => [f.id, f.name]) },
  ],
  sliders: [
    { key: 'Dcm', label: 'length scale D or L (cm)', min: 1, max: 25, step: 1 },
    { key: 'logV', label: 'speed log₁₀(V in m/s)', min: -0.7, max: 1.3, step: 0.05 },
  ],
  tiny: 'Raw dimensional response for three fluids alongside the collapsed dimensionless master curve.',
  sweep: () => ({ key: 'Dcm', lo: 1, hi: 25 }),
  compute(state) {
    const D = state.Dcm / 100;
    const V = 10 ** state.logV;
    const data = collapseData({ caseId: state.caseId, fluid: state.fluid, D });
    const Re = (data.fluid.rho * V * D) / data.fluid.mu;
    const Fr = V / Math.sqrt(9.80665 * D);
    const xVal = state.caseId === 'wave-hull' ? Fr : Re;
    const Cd = data.master(xVal);
    let F;
    if (state.caseId === 'pipe-drop') F = (Cd * 0.5 * data.fluid.rho * V * V) / D;
    else if (state.caseId === 'wave-hull') F = Cd * data.fluid.rho * V * V * D * D;
    else F = 0.5 * Cd * data.fluid.rho * V * V * ((Math.PI * D * D) / 4);
    return { ...data, V, Re, Fr, xVal, Cd, F, numGroups: data.spec.n - data.spec.r };
  },
  draw(B, state, c, { blind, hold }) {
    const ui = CASE_UI[state.caseId] || CASE_UI['sphere-drag'];
    const W = B.free.x1 - B.free.x0;
    const H = B.free.y1 - B.free.y0;
    const both = W >= 420 && H >= 340;
    const [left, right] = both ? split(B.free, 0.48) : [null, B.free];
    if (both) {
      const cols = { water: C.blue, air: C.teal, oil: C.gold };
      const curves = Object.keys(PI_FLUIDS).map((id) => ({ id, ...collapseData({ caseId: state.caseId, fluid: id, D: state.Dcm / 100 }) }));
      const PL = plotIn(B, left, { lo: 0.2, hi: 20, log: true }, { lo: ui.rawLo, hi: ui.rawHi, log: true }, { left: 48, right: 12, top: 20, bottom: 34 });
      axes(PL, {
        xLabel: 'V (m/s)',
        yLabel: ui.rawLabel,
        xFmt: (v) => (v === 0.2 || v === 1 || v === 10 ? String(v) : ''),
        yFmt: (v) => {
          const e = Math.round(Math.log10(v));
          const loE = Math.round(Math.log10(ui.rawLo));
          const hiE = Math.round(Math.log10(ui.rawHi));
          const midE = Math.round((loE + hiE) / 2);
          return e === loE || e === midE || e === hiE ? `10^${e}` : '';
        },
      });
      if (!blind) {
        for (const cv of curves) {
          const pts = cv.raw.map((p) => [clamp(p.V, 0.2, 20), clamp(p.F, ui.rawLo, ui.rawHi)]);
          line(PL, pts, { color: cols[cv.id], width: cv.id === state.fluid ? 2.5 : 1.3 });
        }
        dot(PL, clamp(c.V, 0.2, 20), clamp(c.F, ui.rawLo, ui.rawHi), { color: C.gold, r: 5 });
      } else {
        label(PL, 'raw curves', [2, Math.sqrt(ui.rawLo * ui.rawHi)], { color: alpha(C.text, 0.5) });
      }
    }

    const PR = plotIn(B, right, { lo: ui.xLo, hi: ui.xHi, log: ui.xLog }, { lo: ui.yLo, hi: ui.yHi, log: ui.yLog }, { left: 48, right: 14, top: 20, bottom: 34 });
    axes(PR, {
      xLabel: ui.xLabel,
      yLabel: ui.yLabel,
      xFmt: (v) => (ui.xLog ? (Math.round(Math.log10(v)) % 2 === 1 ? `10^${Math.round(Math.log10(v))}` : '') : String(v)),
      yFmt: (v) => {
        if (ui.yLog) return v === ui.yLo || v === 1 || v === ui.yHi || (v === 0.1 && ui.yLo <= 0.1) ? String(v) : '';
        return v === 0 || v === 0.01 || v === 0.02 ? v.toFixed(2) : '';
      },
    });
    if (!blind) {
      const xs = Array.from({ length: 48 }, (_, i) => (ui.xLog ? 10 ** (Math.log10(ui.xLo) + ((Math.log10(ui.xHi) - Math.log10(ui.xLo)) * i) / 47) : ui.xLo + ((ui.xHi - ui.xLo) * i) / 47));
      line(PR, xs.map((x) => [x, clamp(c.master(x), ui.yLo, ui.yHi)]), { color: C.teal, width: 2.5 });
      const rx = clamp(c.xVal, ui.xLo, ui.xHi);
      const ry = clamp(c.Cd, ui.yLo, ui.yHi);
      dot(PR, rx, ry, { color: C.gold, r: 6, ring: C.text });
      const hx = PR.X(rx);
      const hy = PR.Y(ry);
      drawHandle(PR.ctx, hx, hy, C.gold, 7);
      hold(hx, hy, (st, px) => {
        const target = clamp(PR.X.invert(px), ui.xLo, ui.xHi);
        const D = st.Dcm / 100;
        const vTarget = st.caseId === 'wave-hull' ? target * Math.sqrt(9.80665 * D) : (target * c.fluid.mu) / (c.fluid.rho * D);
        st.logV = Math.round(clamp(Math.log10(Math.max(0.2, vTarget)), -0.7, 1.3) / 0.05) * 0.05;
      });
      label(PR, `${c.numGroups} Π groups`, [ui.xLog ? 10 ** (Math.log10(ui.xLo) + 0.65 * (Math.log10(ui.xHi) - Math.log10(ui.xLo))) : 2.5, ui.yLog ? ui.yHi * 0.45 : ui.yHi * 0.85], { color: C.teal });
    } else {
      label(PR, `${c.numGroups} groups`, [ui.xLog ? Math.sqrt(ui.xLo * ui.xHi) : 2, ui.yLog ? Math.sqrt(ui.yLo * ui.yHi) : ui.yHi * 0.5], { color: alpha(C.text, 0.5) });
    }
  },
  law(state) {
    return (CASE_UI[state.caseId] || CASE_UI['sphere-drag']).law;
  },
  readout(s, c) {
    const ui = CASE_UI[s.caseId] || CASE_UI['sphere-drag'];
    return cells([
      ['Π groups', `${c.numGroups}`],
      [ui.xLabel, ui.xLog ? `${c.xVal.toExponential(1)}` : `${fig(c.xVal)}`],
      [ui.groupName, `${fig(c.Cd)}`],
      ['n, r', `${c.spec.n}, ${c.spec.r}`],
    ]);
  },
  liveRows(s, c) {
    const ui = CASE_UI[s.caseId] || CASE_UI['sphere-drag'];
    return [
      kv('System', c.spec.name),
      kv('Dimensionless groups', c.spec.piGroups.map((g) => g.name).join(' · ')),
      kv('Speed V', `${fig(c.V)} m/s`),
      kv(`${ui.xLabel}`, ui.xLog ? `${c.xVal.toExponential(3)}` : `${fig(c.xVal)}`),
      kv(`Dimensionless output ${ui.groupName}`, `${fig(c.Cd)}`),
      kv('Dimension residual & scaling gap', `${fig(c.gap)}`),
    ].join('');
  },
  coach(s, c) {
    const ui = CASE_UI[s.caseId] || CASE_UI['sphere-drag'];
    return {
      title: `${c.spec.n} variables in ${c.spec.r} dimensions make ${c.numGroups} Π groups`,
      body: `Water, air, and oil trace different raw curves on the left, yet every point collapses onto the single ${ui.groupName}(${ui.xLabel}) master curve on the right.`,
    };
  },
});

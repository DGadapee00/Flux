import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, axes, dot, label, line, plotIn, poly, split } from './diagram.js';
import { drawHandle, flatLab } from './flat.js';
import { clamp } from './widgets.js';
import { METER_DEFAULTS, flowMeter } from '@flux/subjects/mechanics/eml3015-bernoulli.js';

/**
 * Flowmeter: compare Venturi meter, orifice plate, and Pitot-static probe.
 * Drag the marker dot along the pressure-drop vs beta curve.
 */
const SCENARIOS = [
  { id: 'venturi', name: 'Venturi meter, β = 0.5', type: 'venturi', QLs: 15, beta: 0.5 },
  { id: 'orifice', name: 'Orifice plate, β = 0.5', type: 'orifice', QLs: 15, beta: 0.5 },
  { id: 'pitot', name: 'Pitot-static probe', type: 'pitot', QLs: 15, beta: 0.5 },
  { id: 'tight-orifice', name: 'Narrow orifice, β = 0.35', type: 'orifice', QLs: 15, beta: 0.35 },
];

export default flatLab({
  id: 'flowmeter',
  exam: 'u4',
  title: 'Flow meters',
  hint: 'Drag the gold dot left to shrink the throat ratio β and watch pressure drop and permanent loss climb.',
  gapLimit: 1e-5,
  scenarios: SCENARIOS,
  selects: [
    { key: 'type', label: 'Meter type', options: Object.values(METER_DEFAULTS).map((m) => [m.id, m.name]) },
  ],
  sliders: [
    { key: 'QLs', label: 'flow rate Q (L/s)', min: 2, max: 30, step: 1 },
    { key: 'beta', label: 'diameter ratio β = d/D', min: 0.3, max: 0.8, step: 0.05 },
  ],
  tiny: 'Water 998 kg/m³ in a D = 10 cm pipe. Left: Δp comparison vs β. Right: permanent head-loss bar.',
  sweep: () => ({ key: 'beta', lo: 0.3, hi: 0.8 }),
  compute(state) {
    return flowMeter({ type: state.type, D: 0.1, beta: state.beta, Q: state.QLs / 1000, rho: 998 });
  },
  draw(B, state, c, { blind, hold }) {
    const [left, right] = split(B.free, 0.58);
    const betas = Array.from({ length: 26 }, (_, i) => 0.3 + (0.5 * i) / 25);
    const vMax = flowMeter({ type: 'orifice', D: 0.1, beta: 0.3, Q: state.QLs / 1000, rho: 998 }).dp / 1000;
    const yMax = Math.max(10, Math.min(200, vMax * 1.1));
    const PL = plotIn(B, left, { lo: 0.25, hi: 0.85 }, { lo: 0, hi: yMax }, { left: 48, right: 10, top: 20, bottom: 34 });
    axes(PL, { xLabel: 'β = d/D', yLabel: 'Δp (kPa)' });
    if (!blind) {
      for (const [id, col] of [['orifice', C.red], ['venturi', C.teal], ['pitot', C.blue]]) {
        const pts = betas.map((b) => [b, clamp(flowMeter({ type: id, D: 0.1, beta: b, Q: state.QLs / 1000, rho: 998 }).dp / 1000, 0, yMax)]);
        line(PL, pts, { color: col, width: id === state.type ? 2.6 : 1.3, dash: id === state.type ? null : [4, 3] });
      }
      const py = clamp(c.dp / 1000, 0, yMax);
      dot(PL, state.beta, py, { color: C.gold, r: 6, ring: C.text });
      const hx = PL.X(state.beta);
      const hy = PL.Y(py);
      drawHandle(PL.ctx, hx, hy, C.gold, 7);
      hold(hx, hy, (st, px) => {
        st.beta = Math.round(clamp(PL.X.invert(px), 0.3, 0.8) / 0.05) * 0.05;
      });
    } else {
      label(PL, `β = ${fig(state.beta)}`, [0.55, yMax * 0.55], { color: alpha(C.text, 0.55) });
    }

    // Right: permanent head loss comparison across the 3 meters
    const losses = ['venturi', 'orifice', 'pitot'].map((t) => flowMeter({ type: t, D: 0.1, beta: state.beta, Q: state.QLs / 1000, rho: 998 }).lossPermanent);
    const lMax = Math.max(0.5, ...losses) * 1.25;
    const PR = plotIn(B, right, { lo: 0, hi: 4 }, { lo: 0, hi: lMax * 1.15 }, { left: 48, right: 12, top: 20, bottom: 32 });
    axes(PR, {
      xLabel: 'meter',
      yLabel: 'loss (m)',
      xFmt: (v) => ({ 1: 'Ven', 2: 'Ori', 3: 'Pit' }[Math.round(v)] || ''),
      yFmt: () => '',
    });
    if (!blind) {
      const cols = [C.teal, C.red, C.blue];
      const names = ['venturi', 'orifice', 'pitot'];
      losses.forEach((lv, i) => {
        const hi = names[i] === state.type;
        poly(PR, [[i + 0.72, 0], [i + 1.28, 0], [i + 1.28, lv], [i + 0.72, lv]], { fill: alpha(cols[i], hi ? 0.75 : 0.25), stroke: cols[i], width: hi ? 2 : 1 });
        label(PR, `${fig(lv)}`, [i + 1, lv], { color: cols[i], dy: -7 });
      });
    } else {
      label(PR, 'hidden', [2, lMax * 0.5], { color: alpha(C.text, 0.5) });
    }
  },
  law() {
    return [String.raw`Q = C_d A_2 \sqrt{\frac{2\Delta p}{\rho(1 - \beta^4)}}`, String.raw`V_{\text{pitot}} = C_d\sqrt{\frac{2\Delta p}{\rho}}`];
  },
  liveRows(s, c) {
    return cells([
      ['C_d', `${fig(c.cd)}`],
      ['Δp', `${fig(c.dp / 1000)} kPa`],
      ['V₁', `${fig(c.V1)} m/s`],
      ['V₂', `${fig(c.V2)} m/s`],
      ['h_loss', `${fig(c.lossPermanent)} m`],
      ['gap', `${fig(c.gap)}`],
    ]);
  },
  readout(s, c) {
    return [
      kv('Meter', `${METER_DEFAULTS[c.type].name} (C_d = ${c.cd})`),
      kv('Pressure drop Δp', `${fig(c.dp / 1000)} kPa`),
      kv('Permanent head loss', `${fig(c.lossPermanent)} m (${Math.round(c.lossRatio * 100)}% of Δp/ρg)`),
      kv('Round-trip Q check', `${fig(c.Qcheck * 1000)} L/s`),
      kv('Gap', `${fig(c.gap)}`),
    ].join('');
  },
  coach(s, c) {
    return {
      title: `${METER_DEFAULTS[c.type].name}: Δp vs permanent loss`,
      body: `An orifice plate is cheap and gives a big Δp, yet wastes ${Math.round(c.lossRatio * 100)}% of that differential head in downstream eddies. A Venturi diffuser recovers most of the pressure.`,
    };
  },
});

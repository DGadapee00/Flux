import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, axes, circle, dot, label, line, plotIn, poly, sceneIn, seg, split } from './diagram.js';
import { drawHandle, flatLab } from './flat.js';
import { clamp } from './widgets.js';
import { MANO_LIQUIDS, manometerBalance } from '@flux/subjects/mechanics/eml3015-manometer.js';

/**
 * Manometer: a tank connected to a U-tube or inclined tube filled with gauge liquid.
 * Drag the open-leg meniscus dot to tilt or read the pressure balance, or slide tank pressure.
 */
const SCENARIOS = [
  { id: 'water-hg', name: 'Water tank, mercury U-tube', pKpa: 15, f1: 'water', f2: 'mercury', h1: 0.25, theta: 90 },
  { id: 'air-oil', name: 'Air duct, inclined oil tube', pKpa: 0.8, f1: 'air', f2: 'oil', h1: 0.05, theta: 30 },
  { id: 'vacuum', name: 'Partial vacuum, mercury', pKpa: -10, f1: 'air', f2: 'mercury', h1: 0.1, theta: 90 },
  { id: 'oil-water', name: 'Oil line, water U-tube', pKpa: 6, f1: 'oil', f2: 'water', h1: 0.2, theta: 90 },
];

export default flatLab({
  id: 'manometer',
  exam: 'u2',
  title: 'Manometer',
  hint: 'Drag the gold meniscus dot up or down to change tank pressure, or tilt the right leg to amplify small gas pressures.',
  gapLimit: 1e-6,
  scenarios: SCENARIOS,
  selects: [
    { key: 'f1', label: 'Tank fluid', options: Object.values(MANO_LIQUIDS).map((f) => [f.id, f.name]) },
    { key: 'f2', label: 'Gauge fluid', options: Object.values(MANO_LIQUIDS).filter((f) => f.id !== 'air').map((f) => [f.id, f.name]) },
  ],
  sliders: [
    { key: 'pKpa', label: 'tank gauge pressure (kPa)', min: -20, max: 30, step: 0.2 },
    { key: 'h1', label: 'tank-leg drop h₁ (m)', min: 0, max: 0.6, step: 0.05 },
    { key: 'theta', label: 'tube angle θ (°)', min: 15, max: 90, step: 5 },
  ],
  tiny: 'Left: tank and manometer tube with equal-pressure datum dashed. Right: vertical rise h₂ and slant reading L₂ against pressure.',
  sweep: () => ({ key: 'pKpa', lo: -20, hi: 30 }),
  compute(state) {
    const F1 = MANO_LIQUIDS[state.f1] || MANO_LIQUIDS.water;
    const F2 = MANO_LIQUIDS[state.f2] || MANO_LIQUIDS.mercury;
    const b = manometerBalance({ pGauge: state.pKpa * 1000, rho1: F1.rho, h1: state.h1, rho2: F2.rho, thetaDeg: state.theta });
    return { F1, F2, ...b, ampFactor: 1 / b.sinT };
  },
  draw(B, state, c, { blind, hold }) {
    const [left, right] = split(B.free, 0.5);
    const S = sceneIn(B, left, { x0: -0.9, x1: 1.5, y0: -0.75, y1: 1.1 }, 18);

    // Tank circle on left
    const PAL = { muted: C.muted, teal: C.teal, gold: C.gold, blue: C.blue, copper: C.red };
    const f1Col = c.F1.id === 'air' ? alpha(C.text, 0.14) : alpha(PAL[c.F1.color] || C.blue, 0.35);
    const f2Col = alpha(PAL[c.F2.color] || C.red, 0.68);
    circle(S, [-0.55, 0.45], 0.22, { fill: f1Col, stroke: C.text, width: 2 });
    label(S, 'tank', [-0.55, 0.45], { color: C.text });

    // Tube geometry
    const xL = -0.2;
    const xR = 0.2;
    const yBase = -0.5;
    const yInt = 0.0;
    seg(S, [-0.33, 0.45], [xL, 0.45], { color: C.text, width: 2 });
    seg(S, [xL, 0.45], [xL, yBase], { color: C.text, width: 2 });
    seg(S, [xL, yBase], [xR, yBase], { color: C.text, width: 2 });
    const rad = (state.theta * Math.PI) / 180;
    const tubeLen = 1.05;
    const tipX = xR + tubeLen * Math.cos(rad);
    const tipY = yInt + tubeLen * Math.sin(rad);
    seg(S, [xR, yBase], [xR, yInt], { color: C.text, width: 2 });
    seg(S, [xR, yInt], [tipX, tipY], { color: C.text, width: 2 });

    // Equal-pressure datum line
    seg(S, [xL - 0.1, yInt], [xR + 0.35, yInt], { color: alpha(C.teal, 0.55), width: 1, dash: [4, 4] });
    label(S, 'datum', [xL - 0.12, yInt], { color: C.teal, align: 'right', dy: -4 });

    // Gauge fluid column shown when open
    if (!blind) {
      const disp = clamp(c.h2, -0.35, 0.78);
      const menX = xR + (disp / Math.sin(rad)) * Math.cos(rad);
      const menY = yInt + disp;
      seg(S, [xL, yInt], [xL, yBase], { color: f2Col, width: 7 });
      seg(S, [xL, yBase], [xR, yBase], { color: f2Col, width: 7 });
      seg(S, [xR, yBase], [xR, Math.min(yInt, menY)], { color: f2Col, width: 7 });
      if (disp >= 0) seg(S, [xR, yInt], [menX, menY], { color: f2Col, width: 7 });
      dot(S, menX, menY, { color: C.gold, r: 5, ring: C.text });
      const hx = S.X(menX);
      const hy = S.Y(menY);
      drawHandle(S.ctx, hx, hy, C.gold, 7);
      hold(hx, hy, (st, px, py) => {
        const yWorld = S.Y.invert(py);
        const h2Target = clamp(yWorld - yInt, -0.35, 0.78);
        const pNew = (h2Target * c.F2.rho * 9.81 - c.F1.rho * 9.81 * st.h1) / 1000;
        st.pKpa = Math.round(clamp(pNew, -20, 30) / 0.2) * 0.2;
      });
    } else {
      label(S, `θ = ${state.theta}°`, [0.65, 0.65], { color: alpha(C.text, 0.7) });
    }

    // Right chart: L2 and h2 vs pGauge
    const P = plotIn(B, right, { lo: -20, hi: 30 }, { lo: -0.6, hi: 1.2 }, { left: 46, right: 12, top: 20, bottom: 36 });
    axes(P, { xLabel: 'p_gauge (kPa)', yLabel: 'length (m)' });
    seg(P, [-20, 0], [30, 0], { color: alpha(C.text, 0.35), width: 1 });
    if (!blind) {
      const ps = Array.from({ length: 40 }, (_, i) => -20 + (50 * i) / 39);
      const hPts = ps.map((p) => [p, clamp(manometerBalance({ pGauge: p * 1000, rho1: c.F1.rho, h1: state.h1, rho2: c.F2.rho, thetaDeg: state.theta }).h2, -0.6, 1.2)]);
      const lPts = ps.map((p) => [p, clamp(manometerBalance({ pGauge: p * 1000, rho1: c.F1.rho, h1: state.h1, rho2: c.F2.rho, thetaDeg: state.theta }).L2, -0.6, 1.2)]);
      line(P, hPts, { color: C.blue, width: 2 });
      line(P, lPts, { color: C.gold, width: 2, dash: [4, 3] });
      dot(P, state.pKpa, clamp(c.L2, -0.6, 1.2), { color: C.gold, r: 5, ring: C.text });
      label(P, 'L₂', [20, 0.95], { color: C.gold });
      label(P, 'h₂', [-12, -0.42], { color: C.blue });
    } else {
      label(P, 'hidden', [5, 0.3], { color: alpha(C.text, 0.5) });
    }
  },
  law() {
    return [
      String.raw`p_{\text{tank}} + \rho_1 g h_1 = \rho_2 g h_2`,
      String.raw`L_2 = \frac{h_2}{\sin\theta}`,
    ];
  },
  liveRows(s, c) {
    return cells([
      ['p_tank', `${fig(s.pKpa)} kPa`],
      ['p_int', `${fig(c.pInterface / 1000)} kPa`],
      ['h₂', `${fig(c.h2 * 100)} cm`],
      ['L₂', `${fig(c.L2 * 100)} cm`],
      ['amp', `${fig(c.ampFactor)}×`],
      ['gap', `${fig(c.gap)}`],
    ]);
  },
  readout(s, c) {
    return [
      kv('Tank fluid', `${c.F1.name} (${c.F1.rho} kg/m³)`),
      kv('Gauge fluid', `${c.F2.name} (${c.F2.rho} kg/m³)`),
      kv('Interface pressure', `${fig(c.pInterface / 1000)} kPa`),
      kv('Vertical rise h₂', `${fig(c.h2)} m (${fig(c.h2 * 100)} cm)`),
      kv('Slant tube reading L₂', `${fig(c.L2)} m (${fig(c.L2 * 100)} cm)`),
      kv('Amplification 1/sin θ', `${fig(c.ampFactor)}×`),
      kv('Closed form vs slice check gap', `${fig(c.gap)}`),
    ].join('');
  },
  coach(s, c) {
    return {
      title: `Balancing ${c.F1.name} against ${c.F2.name}`,
      body: `Start at the tank and walk along the tube: go down h₁ adds ρ₁gh₁, step horizontally across the same fluid at constant pressure, then go up h₂ subtracts ρ₂gh₂. Tilting the open leg to ${s.theta}° stretches the reading length L₂ by ${fig(c.ampFactor)}×.`,
    };
  },
});

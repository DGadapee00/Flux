import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, axes, dot, label, line, plotIn, seg, split } from './diagram.js';
import { drawHandle, flatLab } from './flat.js';
import { clamp } from './widgets.js';
import { vaneForce } from '@flux/subjects/mechanics/vane.js';

/**
 * Vane: a water jet deflected by a curved vane, fixed or moving away from the nozzle.
 * Drag the operating point dot along the power-vs-speed curve to find peak power at U/V = 1/3.
 */
const SCENARIOS = [
  { id: 'fixed90', name: 'Fixed 90° vane', V: 20, u: 0, theta: 90, dcm: 2 },
  { id: 'fixed180', name: 'Fixed 180° vane', V: 20, u: 0, theta: 180, dcm: 2 },
  { id: 'moving', name: '180° vane at half jet speed', V: 20, u: 0.5, theta: 180, dcm: 2 },
  { id: 'best', name: '165° vane at a third of jet speed', V: 20, u: 1 / 3, theta: 165, dcm: 2 },
];

const params = (s) => ({ V: s.V, U: s.u * s.V, theta: s.theta, d: s.dcm / 100 });

export default flatLab({
  id: 'vane',
  exam: 'u3',
  title: 'Vane',
  hint: 'Drag the gold dot along the power curve: a single moving vane peaks at U = V/3, not V/2.',
  gapLimit: 1e-8,
  scenarios: SCENARIOS,
  sliders: [
    { key: 'V', label: 'jet speed V (m/s)', min: 5, max: 30, step: 0.5 },
    { key: 'u', label: 'vane speed ratio U/V', min: 0, max: 0.9, step: 0.01 },
    { key: 'theta', label: 'turning angle θ (°)', min: 10, max: 180, step: 1 },
    { key: 'dcm', label: 'jet diameter (cm)', min: 1, max: 5, step: 0.1 },
  ],
  tiny: 'Water 998 kg/m³, atmospheric pressure all round, frictionless vane. Drag the dot on the chart.',
  sweep: () => ({ key: 'u', lo: 0, hi: 0.9 }),
  compute(state) {
    const p = params(state);
    const r = vaneForce(p);
    const curve = [];
    for (let i = 0; i <= 90; i++) {
      const u = i / 100;
      const q = vaneForce({ ...p, U: u * p.V });
      curve.push([u, q.Fx, q.power]);
    }
    return { ...r, p, curve, Fmax: curve[0][1], Pmax: Math.max(...curve.map((c) => c[2])) };
  },
  draw(B, state, c, { blind, hold }) {
    const [top, bottom] = split(B.free, 0.5);
    // Top: force vs U/V
    const PF = plotIn(B, top, { lo: 0, hi: 0.95 }, { lo: 0, hi: Math.max(c.Fmax * 1.15, 1) }, { left: 48, right: 14, top: 18, bottom: 28 });
    axes(PF, { xLabel: 'U/V', yLabel: 'F_x (N)' });
    if (!blind) {
      line(PF, c.curve.map(([u, f]) => [u, f]), { color: C.teal, width: 2.2 });
      dot(PF, state.u, c.Fx, { color: C.teal, r: 5, ring: C.text });
      label(PF, `F = ${fig(c.Fx)} N`, [0.6, c.Fmax * 0.84], { color: C.teal });
    } else {
      label(PF, 'hidden', [0.47, c.Fmax * 0.55], { color: alpha(C.text, 0.5) });
    }

    // Bottom: power vs U/V with draggable handle
    const PP = plotIn(B, bottom, { lo: 0, hi: 0.95 }, { lo: 0, hi: Math.max(c.Pmax * 1.2, 1) }, { left: 48, right: 14, top: 18, bottom: 32 });
    axes(PP, { xLabel: 'U/V', yLabel: 'Power (W)' });
    if (!blind) {
      line(PP, c.curve.map(([u, , p]) => [u, p]), { color: C.gold, width: 2.4 });
      seg(PP, [1 / 3, 0], [1 / 3, c.Pmax], { color: alpha(C.gold, 0.4), width: 1, dash: [3, 3] });
      dot(PP, state.u, c.power, { color: C.gold, r: 6, ring: C.text });
      const hx = PP.X(state.u);
      const hy = PP.Y(c.power);
      drawHandle(PP.ctx, hx, hy, C.gold, 7);
      hold(hx, hy, (st, px) => {
        st.u = Math.round(clamp(PP.X.invert(px), 0, 0.9) / 0.01) * 0.01;
      });
      label(PP, 'peak at 1/3', [1 / 3, c.Pmax * 1.05], { color: C.gold });
    } else {
      label(PP, `θ = ${state.theta}°`, [0.47, c.Pmax * 0.55], { color: alpha(C.text, 0.5) });
    }
  },
  law() {
    return [String.raw`F_x = \rho A (V - U)^2 (1 - \cos\theta)`, String.raw`P = F_x U`];
  },
  liveRows(s, c) {
    return cells([
      ['ṁ rel', `${fig(c.mdot)} kg/s`],
      ['w = V−U', `${fig(c.p.V - c.p.U)} m/s`],
      ['F_x', `${fig(c.Fx)} N`],
      ['Power', `${fig(c.power)} W`],
      ['U/V', `${fig(s.u)}`],
      ['gap', `${fig(c.gap)}`],
    ]);
  },
  readout(s, c) {
    return [
      kv('Relative jet speed V − U', `${fig(c.p.V - c.p.U)} m/s`),
      kv('Mass flow meeting vane', `${fig(c.mdot)} kg/s`),
      kv('Force along jet F_x', `${fig(c.Fx)} N`),
      kv('Power extracted F_x U', `${fig(c.power)} W`),
      kv('Peak power (single vane, U=V/3)', `${fig(c.Pmax)} W`),
      kv('Closed form vs arc integral gap', `${fig(c.gap)}`),
    ].join('');
  },
  coach(s, c) {
    return {
      title: `Deflecting a jet ${s.theta}° at U/V = ${fig(s.u)}`,
      body: `Relative speed enters twice (mass flow and velocity change), so F_x = ${fig(c.Fx)} N scales as (V − U)². Power U(V − U)² peaks at U/V = 1/3.`,
    };
  },
});

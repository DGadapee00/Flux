import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, axes, dot, label, line, plotIn, seg } from './diagram.js';
import { drawHandle, flatLab } from './flat.js';
import { clamp } from './widgets.js';
import { operatingPoint, pumpHead, systemHead } from '@flux/subjects/mechanics/eml3015-pump.js';

/**
 * Pump: centrifugal pump curve vs pipe system curve (static lift + major Colebrook + minor K_L),
 * with NPSHa cavitation check. Drag the gold operating-point marker up/down to change static lift Δz.
 */
const SCENARIOS = [
  { id: 'normal', name: 'Normal delivery (Δz = 10 m)', H0: 36, dz: 10, Dcm: 8, KL: 6, zSuction: 2 },
  { id: 'high-lift', name: 'High static lift (Δz = 24 m)', H0: 36, dz: 24, Dcm: 8, KL: 6, zSuction: 2 },
  { id: 'cavitate', name: 'High suction lift: cavitation risk', H0: 36, dz: 10, Dcm: 8, KL: 6, zSuction: 6.5 },
  { id: 'stalled', name: 'Stalled: lift exceeds shut-off head', H0: 20, dz: 24, Dcm: 8, KL: 6, zSuction: 2 },
];

const KPUMP = 45000;
const L = 120;
const EPS = 0.00015;

export default flatLab({
  id: 'pump',
  exam: 'u6',
  title: 'Pump & system',
  hint: 'Drag the gold dot vertically to change static lift Δz. When Δz climbs above the pump shut-off head, flow stalls at zero.',
  gapLimit: 1e-6,
  scenarios: SCENARIOS,
  sliders: [
    { key: 'H0', label: 'shut-off head H₀ (m)', min: 15, max: 50, step: 1 },
    { key: 'dz', label: 'static lift Δz (m)', min: 0, max: 35, step: 1 },
    { key: 'Dcm', label: 'pipe diameter D (cm)', min: 4, max: 14, step: 1 },
    { key: 'KL', label: 'minor loss ΣK_L', min: 0, max: 20, step: 1 },
    { key: 'zSuction', label: 'suction lift z_s (m)', min: 0, max: 8, step: 0.5 },
  ],
  tiny: 'Water (ρ = 998 kg/m³), L = 120 m, ε = 0.15 mm, pump curve H_p = H₀ − 45,000 Q² (SI).',
  sweep: () => ({ key: 'dz', lo: 0, hi: 35 }),
  compute(state) {
    const hLossSuction = state.zSuction > 5 ? 1.5 : 0.8;
    return operatingPoint({
      H0: state.H0,
      Kpump: KPUMP,
      dz: state.dz,
      L,
      D: state.Dcm / 100,
      eps: EPS,
      KL: state.KL,
      zSuction: state.zSuction,
      hLossSuction,
    });
  },
  draw(B, state, c, { blind, hold }) {
    const qMaxLs = Math.max(20, Math.ceil(Math.sqrt(state.H0 / KPUMP) * 1000 * 1.15));
    const hMax = Math.max(40, Math.ceil(Math.max(state.H0, state.dz) * 1.18));
    const P = plotIn(B, B.free, { lo: 0, hi: qMaxLs }, { lo: 0, hi: hMax }, { left: 48, right: 16, top: 22, bottom: 36 });
    axes(P, { xLabel: 'flow rate Q (L/s)', yLabel: 'head H (m)' });
    const sys = { dz: state.dz, L, D: state.Dcm / 100, eps: EPS, KL: state.KL, rho: 998, mu: 0.001002 };
    const qs = Array.from({ length: 48 }, (_, i) => (qMaxLs * i) / 47);
    const pumpPts = qs.map((q) => [q, pumpHead(q / 1000, state.H0, KPUMP)]).filter(([, h]) => h >= 0);
    const sysPts = qs.map((q) => [q, systemHead(q / 1000, sys).total]).filter(([, h]) => h <= hMax);
    line(P, pumpPts, { color: C.gold, width: 2.3 });
    if (!blind) {
      line(P, sysPts, { color: C.teal, width: 2.3 });
      const opQ = c.Q * 1000;
      const opH = c.stalled ? state.dz : c.H;
      if (!c.stalled) {
        seg(P, [opQ, 0], [opQ, opH], { color: alpha(C.gold, 0.4), width: 1.2, dash: [3, 3] });
      }
      dot(P, opQ, clamp(opH, 0, hMax), { color: c.stalled ? C.red : C.gold, r: 6, ring: C.text });
      const hx = P.X(opQ);
      const hy = P.Y(clamp(opH, 0, hMax));
      drawHandle(P.ctx, hx, hy, c.stalled ? C.red : C.gold, 7);
      hold(hx, hy, (st, _px, py) => {
        st.dz = Math.round(clamp(P.Y.invert(py), 0, 35));
      });
      label(P, 'pump', [qMaxLs * 0.14, Math.min(hMax - 3, state.H0 + 2.5)], { color: C.gold, align: 'left' });
      label(P, c.stalled ? 'stalled' : `${fig(opQ)} L/s`, [clamp(opQ, 4, qMaxLs - 5), clamp(opH, 4, hMax - 6)], {
        color: c.stalled ? C.red : C.gold,
        align: opQ > qMaxLs * 0.55 ? 'right' : 'left',
        dx: opQ > qMaxLs * 0.55 ? -10 : 10,
        dy: -10,
      });
      if (c.cavitating) {
        label(P, 'NPSHa low!', [qMaxLs * 0.96, hMax - 5], { color: C.red, align: 'right' });
      }
    } else {
      label(P, 'system hidden', [qMaxLs * 0.5, hMax * 0.5], { color: alpha(C.text, 0.5) });
    }
  },
  law() {
    return [String.raw`H_p(Q) = H_0 - K Q^2 = \Delta z + \left(f\frac{L}{D} + \Sigma K_L\right)\frac{V^2}{2g}`, String.raw`\mathrm{NPSH}_a = \frac{p_{\text{atm}} - p_v}{\rho g} - z_s - h_{L,s}`];
  },
  liveRows(s, c) {
    return cells([
      ['status', c.stalled ? 'stalled' : c.cavitating ? 'cavitation risk' : 'ok'],
      ['flow Q', `${fig(c.Q * 1000)} L/s`],
      ['head H', `${fig(c.H)} m`],
      ['major / minor', `${fig(c.major)} / ${fig(c.minor)} m`],
      ['fluid power', `${fig(c.powerW / 1000)} kW`],
      ['NPSHa', `${fig(c.NPSHa)} m`],
    ]);
  },
  readout(s, c) {
    return [
      kv('Operating flow Q', c.stalled ? '0 L/s (stalled)' : `${fig(c.Q * 1000)} L/s`),
      kv('Operating head H', `${fig(c.H)} m`),
      kv('Major / minor losses', `${fig(c.major)} m / ${fig(c.minor)} m`),
      kv('Fluid power (ρgQH)', `${fig(c.powerW / 1000)} kW`),
      kv('Brake power (η = 72%)', `${fig(c.brakePowerW / 1000)} kW`),
      kv('NPSHa', `${fig(c.NPSHa)} m (${c.cavitating ? 'cavitation risk' : 'safe'})`),
      kv('Bisection vs secant gap', c.gap.toExponential(1)),
    ].join('');
  },
  coach(s, c) {
    if (c.stalled) {
      return {
        title: 'Stalled: zero flow',
        body: `Static lift (${s.dz} m) exceeds the pump shut-off head (${s.H0} m). The pump cannot push liquid to the upper tank.`,
      };
    }
    if (c.cavitating) {
      return {
        title: 'Suction cavitation risk',
        body: `NPSHa dropped to ${fig(c.NPSHa)} m (< 3 m typical NPSHr). Lower the pump or shrink suction losses.`,
      };
    }
    return {
      title: 'Pump meets system curve',
      body: `Flow settles at ${fig(c.Q * 1000)} L/s and ${fig(c.H)} m, supplying ${fig(c.powerW / 1000)} kW to the fluid (${fig(c.brakePowerW / 1000)} kW shaft power at η = 72%).`,
    };
  },
});

import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, arrow, dot, label, poly, sceneIn, seg } from './diagram.js';
import { drawHandle, flatLab } from './flat.js';
import { clamp } from './widgets.js';
import { LIQUIDS, gateForce, gateForceSlices } from '@flux/subjects/mechanics/pressure-fields.js';

/**
 * Gate: a flat rectangular gate in the wall of a tank, hinged at its top edge.
 * Drag the gate's bottom corner to tilt it or drag vertically to change submergence depth d.
 */
const SCENARIOS = [
  { id: 'surface', name: 'Vertical gate at the surface', fluid: 'water', d: 0, L: 2, b: 1, theta: 90 },
  { id: 'deep', name: 'The same gate 8 m down', fluid: 'water', d: 8, L: 2, b: 1, theta: 90 },
  { id: 'sloped', name: 'Sloped gate, 45°', fluid: 'water', d: 1, L: 2, b: 1, theta: 45 },
  { id: 'lock', name: 'Seawater lock gate', fluid: 'seawater', d: 0, L: 4, b: 3, theta: 90 },
];

export default flatLab({
  id: 'gate',
  exam: 'u2',
  title: 'Gate',
  hint: 'Drag the top hinge up or down to change depth d, or drag the bottom edge to tilt the gate back.',
  gapLimit: 1e-6,
  scenarios: SCENARIOS,
  selects: [
    { key: 'fluid', label: 'Liquid', options: Object.values(LIQUIDS).map((f) => [f.id, f.name]) },
  ],
  sliders: [
    { key: 'd', label: 'depth of top edge d (m)', min: 0, max: 10, step: 0.1 },
    { key: 'L', label: 'gate length L (m)', min: 0.5, max: 5, step: 0.1 },
    { key: 'b', label: 'gate width b (m)', min: 0.5, max: 4, step: 0.1 },
    { key: 'theta', label: 'tilt from horizontal θ (°)', min: 20, max: 90, step: 1 },
  ],
  tiny: 'Gauge pressure: air pushes on both sides. Hinged at the top edge. Drag either end of the gold gate.',
  sweep: () => ({ key: 'd', lo: 0, hi: 10 }),
  compute(state) {
    const f = LIQUIDS[state.fluid] || LIQUIDS.water;
    const spec = { rho: f.rho, d: state.d, L: state.L, b: state.b, theta: state.theta };
    const g = gateForce(spec);
    const n = gateForceSlices(spec);
    const gap = Math.max(Math.abs(n.F - g.F) / g.F, Math.abs(n.ycp - g.ycp) / state.L, Math.abs(n.hold - g.hold) / g.hold);
    const pTop = f.rho * 9.81 * state.d;
    const pBot = f.rho * 9.81 * (state.d + state.L * g.s);
    return { fluid: f, rho: f.rho, ...g, pTop, pBot, depthC: g.hc, depthCp: g.hcp, Fnum: n.F, gap };
  },
  draw(B, state, c, { blind, hold }) {
    const th = (state.theta * Math.PI) / 180;
    const T = [0, -state.d];
    const Bt = [state.L * Math.cos(th), -state.d - state.L * Math.sin(th)];
    const zB = Bt[1];
    const span = Math.max(2, state.d + state.L);
    const xR = Math.max(Bt[0], 0) + 0.72 * span;
    const P = sceneIn(B, B.free, { x0: -0.5 * span, x1: xR, y0: zB - 0.1 * span, y1: 0.15 * span }, 22);
    poly(P, [[0, 0], T, Bt, [xR, zB], [xR, 0]], { fill: alpha(C.blue, 0.16), stroke: null });
    seg(P, [0, 0.08 * span], T, { color: C.muted, width: 3 });
    seg(P, Bt, [xR, zB], { color: C.muted, width: 3 });
    seg(P, [0, 0], [xR, 0], { color: alpha(C.blue, 0.75), width: 1.5 });
    label(P, 'free surface', [xR, 0], { color: alpha(C.blue, 0.95), align: 'right', dy: -8 });
    seg(P, T, Bt, { color: C.gold, width: 5 });

    if (!blind) {
      const ang = Math.atan2(-Math.cos(th), -Math.sin(th));
      const pMax = Math.max(c.pBot, 1);
      const pw = (p) => (0.3 * span * p) / pMax;
      // Pressure trapezoid
      poly(
        P,
        [
          T,
          [T[0] + pw(c.pTop) * Math.sin(th), T[1] + pw(c.pTop) * Math.cos(th)],
          [Bt[0] + pw(c.pBot) * Math.sin(th), Bt[1] + pw(c.pBot) * Math.cos(th)],
          Bt,
        ],
        { fill: alpha(C.teal, 0.22), stroke: alpha(C.teal, 0.75), width: 1.2 },
      );
      const xc = (T[0] + Bt[0]) / 2;
      const zc = (T[1] + Bt[1]) / 2;
      const dCp = c.ycp - c.yc;
      const xcp = xc + dCp * Math.cos(th);
      const zcp = zc - dCp * Math.sin(th);
      dot(P, xc, zc, { color: C.muted, r: 4 });
      dot(P, xcp, zcp, { color: C.red, r: 5 });
      const arrowLen = 0.24 * span;
      arrow(P, [xcp + arrowLen * Math.sin(th), zcp + arrowLen * Math.cos(th)], [xcp, zcp], { color: C.red, width: 2.2 });
      label(P, `F = ${fig(c.F / 1000)} kN`, [xcp + arrowLen * Math.sin(th), zcp + arrowLen * Math.cos(th)], { color: C.red, align: 'left', dx: 6, dy: -4 });
      label(P, 'cp', [xcp, zcp], { color: C.red, align: 'right', dx: -8, dy: 4 });
      void ang;

      const thx = P.X(T[0]);
      const thy = P.Y(T[1]);
      const bhx = P.X(Bt[0]);
      const bhy = P.Y(Bt[1]);
      drawHandle(P.ctx, thx, thy, C.gold, 6);
      drawHandle(P.ctx, bhx, bhy, C.teal, 6);
      hold(thx, thy, (st, px, py) => {
        st.d = Math.round(clamp(-P.Y.invert(py), 0, 10) / 0.1) * 0.1;
      });
      hold(bhx, bhy, (st, px, py) => {
        const dx = P.X.invert(px) - T[0];
        const dy = T[1] - P.Y.invert(py);
        const angDeg = (Math.atan2(Math.max(0.1, dy), Math.max(0, dx)) * 180) / Math.PI;
        st.theta = Math.round(clamp(angDeg, 20, 90));
      });
    } else {
      label(P, `d = ${fig(state.d)} m, θ = ${state.theta}°`, [xR * 0.55, zB * 0.5], { color: alpha(C.text, 0.7) });
    }
  },
  law() {
    return [String.raw`F = \rho g h_c A`, String.raw`y_{cp} = y_c + \frac{I_c}{y_c A}`];
  },
  liveRows(s, c) {
    return cells([
      ['F', `${fig(c.F / 1000)} kN`],
      ['h_c', `${fig(c.depthC)} m`],
      ['y_cp − y_c', `${fig((c.ycp - c.yc) * 100)} cm`],
      ['hold', `${fig(c.hold / 1000)} kN`],
      ['θ', `${s.theta}°`],
      ['gap', `${fig(c.gap)}`],
    ]);
  },
  readout(s, c) {
    return [
      kv('Liquid', `${c.fluid.name} (ρ = ${c.rho} kg/m³)`),
      kv('Resultant force F', `${fig(c.F / 1000)} kN`),
      kv('Centroid depth h_c', `${fig(c.depthC)} m`),
      kv('Center of pressure y_cp', `${fig(c.ycp)} m along plane`),
      kv('Offset below centroid', `${fig((c.ycp - c.yc) * 100)} cm`),
      kv('Bottom latch force (hinged at top)', `${fig(c.hold / 1000)} kN`),
      kv('Closed form vs slices gap', `${fig(c.gap)}`),
    ].join('');
  },
  coach(s, c) {
    return {
      title: `Hydrostatic force on a ${s.theta}° gate`,
      body: `Force F = ${fig(c.F / 1000)} kN depends on centroid depth h_c = ${fig(c.depthC)} m. It acts ${fig((c.ycp - c.yc) * 100)} cm below the centroid because the bottom half feels higher pressure than the top half.`,
    };
  },
});

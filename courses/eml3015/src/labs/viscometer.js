import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, axes, circle, dot, label, line, plotIn, poly, sceneIn, seg, split } from './diagram.js';
import { drawHandle, flatLab } from './flat.js';
import { clamp } from './widgets.js';
import { RHEOLOGY_FLUIDS, apparentViscosity, viscometerTorque } from '@flux/subjects/mechanics/eml3015-viscometer.js';

/**
 * Viscometer: concentric rotating cylinders and non-Newtonian flow curves.
 * Drag the yellow shaft handle on the cylinder cross-section to change angular speed omega
 * or gap thickness h = R2 - R1, and watch the operating point move along the tau(gammaDot) curve.
 */
const R2_MM = 50;
const L_M = 0.12;

const SCENARIOS = [
  { id: 'oil', name: 'Motor oil (Newtonian)', fluid: 'oil', omega: 12, gapMm: 4 },
  { id: 'paint', name: 'Latex paint (shear-thinning)', fluid: 'paint', omega: 12, gapMm: 4 },
  { id: 'starch', name: 'Starch (shear-thickening)', fluid: 'starch', omega: 12, gapMm: 4 },
  { id: 'bingham', name: 'Paste (Bingham yield)', fluid: 'toothpaste', omega: 10, gapMm: 4 },
  { id: 'wide', name: 'Oil, wide gap (12 mm)', fluid: 'oil', omega: 15, gapMm: 12 },
];

export default flatLab({
  id: 'viscometer',
  exam: 'u1',
  title: 'Viscometer & rheology',
  hint: 'Drag the inner cylinder dot to change gap or rotation rate, and watch exact torque diverge from the narrow-gap formula as the gap widens.',
  gapLimit: 1e-3,
  scenarios: SCENARIOS,
  selects: [
    {
      key: 'fluid',
      label: 'Fluid',
      options: Object.values(RHEOLOGY_FLUIDS).map((f) => [f.id, f.name]),
    },
  ],
  sliders: [
    { key: 'omega', label: 'inner speed ω (rad/s)', min: 1, max: 30, step: 0.5 },
    { key: 'gapMm', label: 'radial gap h (mm)', min: 1, max: 15, step: 0.5 },
  ],
  tiny: 'Outer cylinder radius R₂ = 50 mm, wetted length L = 12 cm. Left: cylinder cross-section. Right: shear stress τ against shear rate.',
  sweep: () => ({ key: 'gapMm', lo: 1, hi: 15 }),
  compute(state) {
    const fl = RHEOLOGY_FLUIDS[state.fluid] || RHEOLOGY_FLUIDS.oil;
    const R2 = R2_MM / 1000;
    const R1 = (R2_MM - state.gapMm) / 1000;
    const gammaApprox = (state.omega * R1) / (R2 - R1);
    const rheo = apparentViscosity({ K: fl.K, n: fl.n, tau0: fl.tau0, gammaDot: gammaApprox });
    const vis = viscometerTorque({ mu: rheo.muApp, omega: state.omega, R1, R2, L: L_M, rho: fl.rho });
    const gap = Math.max(vis.gap, rheo.gap);
    return { fluid: fl, R1, R2, gammaApprox, rheo, ...vis, gap };
  },
  draw(B, state, c, { blind, hold }) {
    const [left, right] = split(B.free, 0.44);
    const S = sceneIn(B, left, { x0: -64, x1: 64, y0: -62, y1: 62 }, 12);
    const r1Mm = R2_MM - state.gapMm;

    // Outer fixed cup and fluid annulus
    circle(S, [0, 0], R2_MM, { fill: alpha(C.blue, 0.2), stroke: C.text, width: 2 });
    // Inner rotating spindle
    circle(S, [0, 0], r1Mm, { fill: alpha(C.gold, 0.28), stroke: C.gold, width: 2 });
    // Rotation arrow on inner wall
    const ang = -0.35 + (state.omega / 30) * 1.1;
    const hx = S.X(r1Mm * Math.cos(ang));
    const hy = S.Y(r1Mm * Math.sin(ang));
    if (!blind) {
      seg(S, [0, 0], [r1Mm * Math.cos(ang), r1Mm * Math.sin(ang)], { color: alpha(C.gold, 0.7), width: 1.2, dash: [3, 3] });
      drawHandle(S.ctx, hx, hy, C.gold, 7);
      hold(hx, hy, (st, px, py) => {
        const dx = S.X.invert(px);
        const dy = S.Y.invert(py);
        const r = Math.hypot(dx, dy);
        st.gapMm = Math.round(clamp(R2_MM - r, 1, 15) / 0.5) * 0.5;
        const theta = Math.atan2(dy, dx);
        st.omega = Math.round(clamp(1 + ((theta + 0.4) / 1.2) * 29, 1, 30) / 0.5) * 0.5;
      });
    }
    label(S, `R₂ = 50 mm`, [0, -R2_MM - 8], { color: alpha(C.text, 0.75) });
    label(S, `h = ${fig(state.gapMm)} mm`, [0, 0], { color: C.text });

    // Right: flow curve tau vs gammaDot
    const gMax = 400;
    const tauMax = Math.max(100, c.rheo.tau * 1.35, apparentViscosity({ K: c.fluid.K, n: c.fluid.n, tau0: c.fluid.tau0, gammaDot: gMax }).tau * 1.05);
    const P = plotIn(B, right, { lo: 0, hi: gMax }, { lo: 0, hi: tauMax }, { left: 50, right: 14, top: 20, bottom: 38 });
    axes(P, { xLabel: 'shear rate (s⁻¹)', yLabel: 'τ (Pa)' });
    if (!blind) {
      const pts = Array.from({ length: 80 }, (_, i) => {
        const g = (gMax * i) / 79;
        return [g, apparentViscosity({ K: c.fluid.K, n: c.fluid.n, tau0: c.fluid.tau0, gammaDot: g }).tau];
      });
      line(P, pts, { color: C.teal, width: 2.4 });
      const gx = clamp(c.gammaApprox, 0, gMax);
      dot(P, gx, c.rheo.tau, { color: C.gold, r: 6, ring: C.text });
      label(P, `n = ${c.fluid.n}`, [gMax * 0.72, tauMax * 0.85], { color: C.teal });
      void poly;
    } else {
      label(P, 'hidden in practice', [gMax * 0.5, tauMax * 0.5], { color: alpha(C.text, 0.5) });
    }
  },
  law() {
    return [
      String.raw`T = \frac{4\pi\mu\omega L R_1^2 R_2^2}{R_2^2 - R_1^2}`,
      String.raw`\tau = \tau_0 + K\,\dot\gamma^{\,n}, \qquad \mu_{\text{app}} = \frac{\tau}{\dot\gamma}`,
    ];
  },
  liveRows(state, c) {
    return cells([
      ['μ_app', `${fig(c.rheo.muApp)} Pa·s`],
      ['τ_wall', `${fig(c.tauWall)} Pa`],
      ['T exact', `${fig(c.torqueExact * 1000)} mN·m`],
      ['T approx', `${fig(c.torqueApprox * 1000)} mN·m`],
      ['Re_gap', `${fig(c.ReGap)}`],
      ['Power', `${fig(c.powerW)} W`],
    ]);
  },
  readout(state, c) {
    const diffPct = (Math.abs(c.torqueApprox - c.torqueExact) / Math.max(1e-12, c.torqueExact)) * 100;
    return [
      kv('Fluid model', `${c.fluid.name} (n = ${c.fluid.n})`),
      kv('Shear rate γ̇ ≈ ωR₁/h', `${fig(c.gammaApprox)} s⁻¹`),
      kv('Apparent viscosity τ/γ̇', `${fig(c.rheo.muApp)} Pa·s`),
      kv('Exact concentric torque', `${fig(c.torqueExact * 1000)} mN·m`),
      kv('Narrow-gap Couette error', `${fig(diffPct)}%`),
      kv('Taylor number', `${fig(c.Ta)}${c.taylorRisk ? ' (vortex risk)' : ''}`),
      kv('Exact vs shell check gap', `${fig(c.gap)}`),
    ].join('');
  },
  coach(state, c) {
    const diffPct = (Math.abs(c.torqueApprox - c.torqueExact) / Math.max(1e-12, c.torqueExact)) * 100;
    const typeNote =
      c.fluid.n < 1 ? 'As you spin faster, shear-thinning paint drops its apparent viscosity.' :
      c.fluid.n > 1 ? 'As you spin faster, shear-thickening starch stiffens sharply.' :
      c.fluid.tau0 > 0 ? `Below τ₀ = ${c.fluid.tau0} Pa the paste holds still like a solid.` :
      'For a Newtonian fluid, τ rises linearly with shear rate so μ stays constant.';
    return {
      title: `${c.fluid.name} in a concentric gap`,
      body: `${typeNote} With a ${fig(state.gapMm)} mm gap, the narrow-gap formula differs from exact cylindrical Couette by ${fig(diffPct)}%.`,
    };
  },
});

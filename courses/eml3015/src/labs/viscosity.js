import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, axes, dot, label, line, plotIn, poly, sceneIn, seg } from './diagram.js';
import { drawHandle, flatLab } from './flat.js';
import { clamp } from './widgets.js';
import { FLUIDS, couetteStress, marchStartup, settlingTime, startupProfile, startupStress } from '@flux/subjects/mechanics/couette.js';

/**
 * Viscosity: a plate dragged over a thin layer of fluid, from rest to steady shear.
 * Drag the moving plate horizontally to change U or vertically to change the gap h.
 */
const AREA = 0.1;

const SCENARIOS = [
  { id: 'water', name: 'Water, 2 mm gap', fluid: 'water', U: 0.5, h: 2, tFrac: 0.3 },
  { id: 'mercury', name: 'Mercury: dense but runny', fluid: 'mercury', U: 0.5, h: 2, tFrac: 0.3 },
  { id: 'glycerol', name: 'Glycerol: thick and quick to settle', fluid: 'glycerol', U: 0.5, h: 2, tFrac: 0.3 },
  { id: 'oil', name: 'Olive oil, 1 mm gap', fluid: 'oil', U: 1, h: 1, tFrac: 0.5 },
  { id: 'air', name: 'Air, 2 mm gap', fluid: 'air', U: 2, h: 2, tFrac: 0.3 },
];

export default flatLab({
  id: 'viscosity',
  exam: 'u1',
  title: 'Viscosity',
  hint: 'Drag the gold plate handle sideways for speed U or up and down for gap h. Swap fluids to see why viscosity, not density, sets the stress.',
  gapLimit: 2e-3,
  scenarios: SCENARIOS,
  selects: [
    {
      key: 'fluid',
      label: 'Fluid',
      options: Object.values(FLUIDS).map((f) => [f.id, f.name]),
    },
  ],
  sliders: [
    { key: 'U', label: 'plate speed U (m/s)', min: 0.05, max: 2, step: 0.05 },
    { key: 'h', label: 'gap h (mm)', min: 0.5, max: 10, step: 0.5 },
    { key: 'tFrac', label: 'time (settling times)', min: 0.03, max: 1.5, step: 0.01 },
  ],
  tiny: 'Plate area 0.1 m². The lower wall is still. Drag the plate handle directly.',
  sweep: () => ({ key: 'tFrac', lo: 0.03, hi: 1.5 }),
  compute(state) {
    const f = FLUIDS[state.fluid] || FLUIDS.water;
    const h = state.h / 1000;
    const U = state.U;
    const nu = f.mu / f.rho;
    const t1 = settlingTime(nu, h);
    const t = state.tFrac * t1;
    const tau = couetteStress(f.mu, U, h);
    const tauNow = startupStress(f.mu, f.rho, U, h, t);
    const N = 80;
    const fd = marchStartup(t, nu, h, N);
    const profile = [];
    let gap = 0;
    for (let i = 0; i <= N; i++) {
      const series = startupProfile(i / N, t, nu, h);
      profile.push([series * U, (i / N) * state.h]);
      gap = Math.max(gap, Math.abs(series - fd[i]));
    }
    return { fluid: f, mu: f.mu, rho: f.rho, nu, U, h, t, t1, tau, tauNow, force: tau * AREA, forceNow: tauNow * AREA, profile, fdTop: fd[Math.round(N / 2)] * U, gap };
  },
  draw(B, state, c, { blind, hold }) {
    const P = plotIn(B, B.free, { lo: 0, hi: 2.2 }, { lo: 0, hi: 11.2 }, { left: 48, right: 16, top: 22, bottom: 38 });
    axes(P, { xLabel: 'u (m/s)', yLabel: 'y (mm)' });
    // Still lower floor
    line(P, [[0, 0], [2.2, 0]], { color: alpha(C.text, 0.5), width: 2 });
    // Fluid band between floor and plate
    poly(P, [[0, 0], [2.2, 0], [2.2, state.h], [0, state.h]], { fill: alpha(C.blue, 0.14), stroke: null });
    // Moving plate
    line(P, [[0, state.h], [2.2, state.h]], { color: C.gold, width: 3 });
    const plateLabelY = state.h > 9 ? state.h - 0.85 : state.h + 0.55;
    label(P, `plate: U = ${fig(state.U)} m/s`, [0.06, plateLabelY], { color: C.gold, align: 'left', dy: state.h > 9 ? 6 : -6 });

    if (!blind) {
      // Steady linear profile
      line(P, [[0, 0], [c.U, state.h]], { color: alpha(C.teal, 0.75), width: 1.4, dash: [4, 4] });
      // Transient velocity profile
      line(P, c.profile, { color: C.blue, width: 2.4 });
      // Velocity arrows at quarter, half, three-quarter heights
      for (const f of [0.25, 0.5, 0.75]) {
        const idx = Math.round(f * (c.profile.length - 1));
        const [u, y] = c.profile[idx];
        if (u > 0.06) seg(P, [0, y], [u, y], { color: alpha(C.blue, 0.55), width: 1 });
      }
      dot(P, c.U, state.h, { color: C.gold, r: 5 });
      const hx = P.X(c.U);
      const hy = P.Y(state.h);
      drawHandle(P.ctx, hx, hy, C.gold, 7);
      const stressY = Math.max(0.9, state.h * 0.45);
      const stressX = Math.min(1.65, c.U + 0.15);
      label(P, `steady τ = ${fig(c.tau)} Pa`, [stressX, stressY], { color: C.teal, align: stressX > 1.25 ? 'right' : 'left', dx: 0, dy: 0 });
      hold(hx, hy, (st, px, py) => {
        st.U = Math.round(clamp(P.X.invert(px), 0.05, 2) / 0.05) * 0.05;
        st.h = Math.round(clamp(P.Y.invert(py), 0.5, 10) / 0.5) * 0.5;
      });
    } else {
      label(P, `h = ${fig(state.h)} mm`, [1.1, Math.max(0.8, state.h * 0.5)], { color: alpha(C.text, 0.7) });
    }
    void sceneIn;
  },
  law() {
    return [
      String.raw`\tau = \mu \frac{du}{dy}`,
      String.raw`\frac{\partial u}{\partial t} = \nu \frac{\partial^2 u}{\partial y^2}, \quad \nu = \frac{\mu}{\rho}`,
    ];
  },
  liveRows(state, c) {
    return cells([
      ['μ', `${fig(c.mu)} Pa·s`],
      ['ρ', `${fig(c.rho)} kg/m³`],
      ['ν', `${fig(c.nu)} m²/s`],
      ['steady τ', `${fig(c.tau)} Pa`],
      ['now τ', `${fig(c.tauNow)} Pa`],
      ['t₁ (1%)', `${fig(c.t1)} s`],
    ]);
  },
  readout(state, c) {
    return [
      kv('Fluid', c.fluid.name),
      kv('Steady shear stress μU/h', `${fig(c.tau)} Pa`),
      kv('Steady force (0.1 m²)', `${fig(c.force)} N`),
      kv('Force at t', `${fig(c.forceNow)} N`),
      kv('Time to settle within 1%', `${fig(c.t1)} s`),
      kv('Series vs finite diff gap', `${fig(c.gap)}`),
    ].join('');
  },
  coach(state, c) {
    const gapPct = state.tFrac >= 1 ? 'The profile is within 1% of its straight line.' : `At ${fig(state.tFrac)} settling times, motion is still diffusing down from the plate.`;
    return {
      title: `${c.fluid.name} under a moving plate`,
      body: `Steady stress is ${fig(c.tau)} Pa, set by viscosity μ = ${fig(c.mu)} Pa·s and gradient U/h = ${fig(c.U / c.h)} s⁻¹. Density enters only the settling time t₁ = ${fig(c.t1)} s through ν = μ/ρ. ${gapPct}`,
    };
  },
});

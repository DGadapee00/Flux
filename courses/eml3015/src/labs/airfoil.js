import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, axes, dot, label, line, plotIn, seg } from './diagram.js';
import { drawHandle, flatLab } from './flat.js';
import { clamp } from './widgets.js';
import { AIRFOIL_PROFILES, airfoilPerformance } from '@flux/subjects/mechanics/eml3015-airfoil.js';

/**
 * Airfoil: finite-wing lift coefficient C_L, induced + parasitic drag C_D, stall, and L/D ratio.
 * Drag the gold dot along the C_L(α) polar to sweep angle of attack α.
 */
const SCENARIOS = [
  { id: 'cruise', name: 'Cambered wing at cruise (α = 4°)', profile: 'cambered', alphaDeg: 4, V: 40, AR: 8.3 },
  { id: 'sym0', name: 'Symmetric airfoil at α = 0°', profile: 'symmetric', alphaDeg: 0, V: 40, AR: 8.3 },
  { id: 'flap', name: 'Landing flaps deployed (α = 6°)', profile: 'flapped', alphaDeg: 6, V: 30, AR: 8.3 },
  { id: 'stall', name: 'Stalled wing (α = 20°)', profile: 'cambered', alphaDeg: 20, V: 40, AR: 8.3 },
];

const CHORD = 1.2;

export default flatLab({
  id: 'airfoil',
  exam: 'u7',
  title: 'Airfoil & lift',
  hint: 'Drag the gold dot along the C_L(α) curve to pitch the wing past stall and watch drag spike while L/D collapses.',
  gapLimit: 1e-6,
  scenarios: SCENARIOS,
  selects: [
    { key: 'profile', label: 'Airfoil', options: Object.values(AIRFOIL_PROFILES).map((p) => [p.id, p.name]) },
  ],
  sliders: [
    { key: 'alphaDeg', label: 'angle of attack α (°)', min: -8, max: 24, step: 0.5 },
    { key: 'V', label: 'airspeed V (m/s)', min: 15, max: 70, step: 1 },
    { key: 'AR', label: 'aspect ratio AR = b/c', min: 3, max: 14, step: 0.5 },
  ],
  tiny: 'Air at ρ = 1.225 kg/m³, chord c = 1.2 m, Oswald e = 0.85. Induced drag scales as C_L²/(πeAR).',
  sweep: () => ({ key: 'alphaDeg', lo: -8, hi: 24 }),
  compute(state) {
    return airfoilPerformance({
      profile: state.profile,
      alphaDeg: state.alphaDeg,
      V: state.V,
      chord: CHORD,
      span: state.AR * CHORD,
    });
  },
  draw(B, state, c, { blind, hold }) {
    const P = plotIn(B, B.free, { lo: -8, hi: 24 }, { lo: -0.6, hi: 2.3 }, { left: 48, right: 16, top: 22, bottom: 36 });
    axes(P, { xLabel: 'angle of attack α (°)', yLabel: 'C_L', xFmt: (v) => String(Math.round(v)), yFmt: (v) => v.toFixed(1) });
    seg(P, [-8, 0], [24, 0], { color: alpha(C.text, 0.3), width: 1 });
    if (!blind) {
      const alphas = Array.from({ length: 65 }, (_, i) => -8 + 0.5 * i);
      const pts = alphas.map((a) => [a, airfoilPerformance({ profile: state.profile, alphaDeg: a, V: state.V, chord: CHORD, span: state.AR * CHORD }).CL]);
      line(P, pts, { color: C.teal, width: 2.3 });
      const pf = AIRFOIL_PROFILES[state.profile] || AIRFOIL_PROFILES.cambered;
      seg(P, [pf.stallDeg, -0.6], [pf.stallDeg, 2.3], { color: alpha(C.red, 0.5), width: 1.2, dash: [3, 3] });
      label(P, 'stall', [pf.stallDeg, 2.08], { color: C.red, align: 'left', dx: 4 });
      dot(P, state.alphaDeg, clamp(c.CL, -0.6, 2.3), { color: c.stalled ? C.red : C.gold, r: 6, ring: C.text });
      const hx = P.X(state.alphaDeg);
      const hy = P.Y(clamp(c.CL, -0.6, 2.3));
      drawHandle(P.ctx, hx, hy, c.stalled ? C.red : C.gold, 7);
      hold(hx, hy, (st, px) => {
        st.alphaDeg = Math.round(clamp(P.X.invert(px), -8, 24) * 2) / 2;
      });
      label(P, `L/D ${fig(c.LoverD)}`, [state.alphaDeg, clamp(c.CL, -0.4, 2.0)], {
        color: c.stalled ? C.red : C.gold,
        align: state.alphaDeg > 10 ? 'right' : 'left',
        dx: state.alphaDeg > 10 ? -10 : 10,
        dy: -12,
      });
    } else {
      label(P, 'C_L(α) hidden', [8, 0.85], { color: alpha(C.text, 0.5) });
    }
  },
  law() {
    return [String.raw`L = \tfrac12 C_L \rho V^2 S = \rho V \Gamma b`, String.raw`C_D = C_{D0} + \frac{C_L^2}{\pi e \mathrm{AR}}`];
  },
  liveRows(s, c) {
    return cells([
      ['status', c.stalled ? 'stalled' : 'attached'],
      ['C_L', fig(c.CL)],
      ['C_D (C_D0+C_Di)', `${fig(c.CD)}`],
      ['L / D', fig(c.LoverD)],
      ['lift', `${fig(c.lift / 1000)} kN`],
      ['drag', `${fig(c.drag)} N`],
    ]);
  },
  readout(s, c) {
    return [
      kv('Profile', c.profileName),
      kv('Lift coefficient C_L', fig(c.CL)),
      kv('Parasitic / induced C_D', `${fig(c.CD0)} / ${fig(c.CDi)}`),
      kv('Total C_D', fig(c.CD)),
      kv('Lift / drag forces', `${fig(c.lift / 1000)} kN / ${fig(c.drag)} N`),
      kv('Circulation Γ', `${fig(c.gamma)} m²/s`),
      kv('Kutta-Joukowski check gap', c.gap.toExponential(1)),
    ].join('');
  },
  coach(s, c) {
    if (c.stalled) {
      return { title: 'Stalled: separation spikes drag', body: `Past critical α, the upper-surface boundary layer separates. Drag jumps to ${fig(c.drag)} N and L/D collapses to ${fig(c.LoverD)}.` };
    }
    return { title: 'Higher aspect ratio cuts induced drag', body: `Induced drag C_Di = C_L²/(πeAR) = ${fig(c.CDi)}. Raising AR lowers wingtip vortex losses and boosts L/D (currently ${fig(c.LoverD)}).` };
  },
});

import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, axes, dot, label, line, plotIn, poly, split } from './diagram.js';
import { drawHandle, flatLab } from './flat.js';
import { clamp } from './widgets.js';
import { bendPressure, bendPressureSteps } from '@flux/subjects/mechanics/flowfields.js';

/**
 * Bend: Euler's equation across curved streamlines, ∂p/∂r = ρu²/r.
 * Drag the speed/radius dot on the pressure-difference curve.
 */
const FLUIDS = {
  water: { id: 'water', name: 'Water', rho: 998 },
  air: { id: 'air', name: 'Air', rho: 1.2 },
};

const SCENARIOS = [
  { id: 'elbow', name: 'Water elbow', fluid: 'water', V: 2, R: 0.3, w: 0.2, profile: 'vortex' },
  { id: 'tight', name: 'A tight bend', fluid: 'water', V: 2, R: 0.15, w: 0.2, profile: 'vortex' },
  { id: 'wide', name: 'A wide sweep', fluid: 'water', V: 2, R: 1, w: 0.2, profile: 'vortex' },
  { id: 'uniform', name: 'Uniform profile', fluid: 'water', V: 2, R: 0.3, w: 0.2, profile: 'uniform' },
  { id: 'duct', name: 'Air duct', fluid: 'air', V: 10, R: 0.5, w: 0.25, profile: 'vortex' },
];

const params = (s) => ({ rho: (FLUIDS[s.fluid] || FLUIDS.water).rho, V: s.V, R: s.R, w: s.w, profile: s.profile });

export default flatLab({
  id: 'bend',
  exam: 'u4',
  title: 'Bend',
  hint: 'Drag the gold dot along the pressure curve to change speed V and watch Δp grow as V².',
  gapLimit: 1e-6,
  scenarios: SCENARIOS,
  selects: [
    { key: 'fluid', label: 'Fluid', options: Object.values(FLUIDS).map((f) => [f.id, f.name]) },
    { key: 'profile', label: 'Speed profile', options: [['vortex', 'Free vortex: faster inside'], ['uniform', 'Uniform']] },
  ],
  sliders: [
    { key: 'V', label: 'mean speed V (m/s)', min: 0.5, max: 10, step: 0.1 },
    { key: 'R', label: 'centerline radius R (m)', min: 0.15, max: 1, step: 0.01 },
    { key: 'w', label: 'channel width w (m)', min: 0.05, max: 0.25, step: 0.01 },
  ],
  tiny: 'Left: radial pressure rise across the bend. Right: outer-minus-inner Δp vs speed V.',
  sweep: () => ({ key: 'V', lo: 0.5, hi: 10 }),
  compute(state) {
    const p = params(state);
    const { speed, ...a } = bendPressure(p);
    const n = bendPressureSteps(p, 60);
    const gap = Math.abs(n.dp - a.dp) / Math.max(1e-12, Math.abs(a.dp));
    const estimate = (p.rho * p.V * p.V * p.w) / p.R;
    return { rho: p.rho, ...a, uMid: speed(p.R), profileR: n.r, profileP: n.p, estimate, gap, dynamic: 0.5 * p.rho * p.V * p.V };
  },
  draw(B, state, c, { blind, hold }) {
    const [left, right] = split(B.free, 0.48);
    // Left: p(r) - p_inner across channel width
    const rIn = c.profileR[0];
    const rOut = c.profileR[c.profileR.length - 1];
    const pMax = Math.max(c.dp / 1000, 0.05) * 1.25;
    const PL = plotIn(B, left, { lo: rIn, hi: rOut }, { lo: 0, hi: pMax }, { left: 46, right: 22, top: 20, bottom: 34 });
    axes(PL, { xLabel: 'r (m)', yLabel: 'Δp (kPa)' });
    if (!blind) {
      const pts = c.profileR.map((r, i) => [r, c.profileP[i] / 1000]);
      line(PL, pts, { color: C.teal, width: 2.3 });
      dot(PL, rOut, c.dp / 1000, { color: C.teal, r: 5 });
      label(PL, 'outer wall', [rOut, pMax * 0.92], { color: C.teal, align: 'right' });
    } else {
      label(PL, 'hidden', [(rIn + rOut) / 2, pMax * 0.5], { color: alpha(C.text, 0.5) });
    }

    // Right: dp vs V with draggable dot
    const vPts = Array.from({ length: 40 }, (_, i) => {
      const v = 0.5 + (9.5 * i) / 39;
      return [v, bendPressure({ ...params(state), V: v }).dp / 1000];
    });
    const yMax = Math.max(...vPts.map((q) => q[1]), 0.1) * 1.15;
    const PR = plotIn(B, right, { lo: 0, hi: 10.5 }, { lo: 0, hi: yMax }, { left: 48, right: 12, top: 20, bottom: 34 });
    axes(PR, { xLabel: 'V (m/s)', yLabel: 'Δp (kPa)' });
    if (!blind) {
      line(PR, vPts, { color: C.gold, width: 2.2 });
      const py = c.dp / 1000;
      dot(PR, state.V, py, { color: C.gold, r: 6, ring: C.text });
      const hx = PR.X(state.V);
      const hy = PR.Y(py);
      drawHandle(PR.ctx, hx, hy, C.gold, 7);
      hold(hx, hy, (st, px) => {
        st.V = Math.round(clamp(PR.X.invert(px), 0.5, 10) / 0.1) * 0.1;
      });
    } else {
      label(PR, `R = ${fig(state.R)} m`, [5.2, yMax * 0.5], { color: alpha(C.text, 0.5) });
    }
    void poly;
  },
  law() {
    return [String.raw`\frac{\partial p}{\partial r} = \frac{\rho u^2}{r}`];
  },
  liveRows(s, c) {
    return cells([
      ['u_in', `${fig(c.uIn)} m/s`],
      ['u_out', `${fig(c.uOut)} m/s`],
      ['Δp', `${fig(c.dp / 1000)} kPa`],
      ['ρV²w/R', `${fig(c.estimate / 1000)} kPa`],
      ['R', `${fig(s.R)} m`],
      ['gap', `${fig(c.gap)}`],
    ]);
  },
  readout(s, c) {
    return [
      kv('Inner wall speed', `${fig(c.uIn)} m/s`),
      kv('Outer wall speed', `${fig(c.uOut)} m/s`),
      kv('Outer − inner pressure Δp', `${fig(c.dp)} Pa (${fig(c.dp / 1000)} kPa)`),
      kv('Thin-bend estimate ρV²w/R', `${fig(c.estimate)} Pa`),
      kv('Closed form vs Simpson gap', `${fig(c.gap)}`),
    ].join('');
  },
  coach(s, c) {
    return {
      title: `Outer wall feels higher pressure`,
      body: `Turning the stream needs an inward push ρu²/r, so pressure climbs ${fig(c.dp / 1000)} kPa from inner to outer wall. Faster flow inside a free vortex sharpens the climb.`,
    };
  },
});

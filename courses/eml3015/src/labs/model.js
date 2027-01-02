import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, axes, dot, label, line, plotIn, poly, sceneIn, split } from './diagram.js';
import { drawHandle, flatLab } from './flat.js';
import { clamp } from './widgets.js';
import { FLUIDS } from '@flux/subjects/mechanics/couette.js';
import { modelTest } from '@flux/subjects/mechanics/similitude.js';

/**
 * Model: scale testing of ships (match Froude) and submarines (match Reynolds).
 * Drag the marker along the required model speed vs scale 1:N curve.
 */
const SCENARIOS = [
  { id: 'tank', name: '100 m ship, 1/25 model in water', mode: 'surface', fluid: 'water', inv: 25, Lp: 100, Vp: 10 },
  { id: 'mercury', name: 'Same model in mercury', mode: 'surface', fluid: 'mercury', inv: 25, Lp: 100, Vp: 10 },
  { id: 'small', name: '1/100 model in water', mode: 'surface', fluid: 'water', inv: 100, Lp: 100, Vp: 10 },
  { id: 'sub', name: 'Deep submarine: match Re', mode: 'submerged', fluid: 'water', inv: 20, Lp: 80, Vp: 8 },
];

const nu = (id) => FLUIDS[id].mu / FLUIDS[id].rho;
const sci = (v) => v.toExponential(2);

export default flatLab({
  id: 'model',
  exam: 'u5',
  title: 'Model',
  hint: 'Drag the gold dot along the speed curve to change scale 1:N and watch required speed climb for Re vs drop for Fr.',
  gapLimit: 1e-9,
  scenarios: SCENARIOS,
  selects: [
    { key: 'mode', label: 'Real thing', options: [['surface', 'Ship on surface: match Fr'], ['submerged', 'Submarine deep down: match Re']] },
    { key: 'fluid', label: 'Test fluid', options: Object.values(FLUIDS).map((f) => [f.id, f.name]) },
  ],
  sliders: [
    { key: 'inv', label: 'Scale 1 : N', min: 5, max: 100, step: 1 },
    { key: 'Vp', label: 'Full-size speed (m/s)', min: 2, max: 15, step: 0.5 },
  ],
  tiny: 'Full-size vessel runs in water at 20 °C. Drag the gold dot on the chart.',
  sweep: () => ({ key: 'inv', lo: 5, hi: 100 }),
  compute(state) {
    const r = modelTest({ mode: state.mode, Lp: state.Lp, Vp: state.Vp, lambda: 1 / state.inv, nuP: nu('water'), nuM: nu(state.fluid) });
    const thinnest = Math.min(...Object.keys(FLUIDS).map(nu));
    return { ...r, nuM: nu(state.fluid), nuP: nu('water'), fluidName: FLUIDS[state.fluid].name, thinnest };
  },
  draw(B, state, c, { blind, hold }) {
    const [top, bottom] = split(B.free, 0.42);
    const S = sceneIn(B, top, { x0: -0.05, x1: 1.05, y0: -0.26, y1: 0.26 }, 12);
    const hull = (x0, len, y, color) => {
      const d = Math.max(0.018, 0.08 * len);
      poly(S, [[x0, y], [x0 + len, y], [x0 + 0.9 * len, y - d], [x0 + 0.08 * len, y - d]], { fill: alpha(color, 0.5), stroke: color, width: 1.5 });
    };
    hull(0, 1, 0.14, C.blue);
    const mLen = Math.max(0.04, 1 / state.inv);
    hull(0, mLen, -0.06, C.gold);
    label(S, `full ${state.Lp} m`, [0.55, 0.19], { color: C.blue });
    label(S, `model 1:${state.inv}`, [Math.max(0.18, mLen + 0.06), -0.08], { color: C.gold, align: 'left' });

    // Bottom: required model speed Vm vs N
    const ns = Array.from({ length: 40 }, (_, i) => 5 + (95 * i) / 39);
    const vAt = (N) => modelTest({ mode: state.mode, Lp: state.Lp, Vp: state.Vp, lambda: 1 / N, nuP: nu('water'), nuM: nu(state.fluid) }).Vm;
    const pts = ns.map((N) => [N, vAt(N)]);
    const yMax = Math.max(10, ...pts.map((q) => q[1])) * 1.15;
    const P = plotIn(B, bottom, { lo: 0, hi: 105 }, { lo: 0, hi: yMax }, { left: 48, right: 12, top: 18, bottom: 34 });
    axes(P, { xLabel: 'scale N (1:N)', yLabel: 'V_m (m/s)' });
    if (!blind) {
      line(P, pts, { color: C.gold, width: 2.3 });
      dot(P, state.inv, c.Vm, { color: C.gold, r: 6, ring: C.text });
      const hx = P.X(state.inv);
      const hy = P.Y(c.Vm);
      drawHandle(P.ctx, hx, hy, C.gold, 7);
      hold(hx, hy, (st, px) => {
        st.inv = Math.round(clamp(P.X.invert(px), 5, 100));
      });
    } else {
      label(P, 'hidden', [52, yMax * 0.5], { color: alpha(C.text, 0.5) });
    }
  },
  law() {
    return [String.raw`\mathrm{Fr} = \frac{V}{\sqrt{gL}}`, String.raw`\mathrm{Re} = \frac{VL}{\nu}`];
  },
  liveRows(s, c) {
    return cells([
      ['mode', s.mode === 'surface' ? 'match Fr' : 'match Re'],
      ['V_m', `${fig(c.Vm)} m/s`],
      ['Re_m', `${sci(c.ReM)}`],
      ['Re_p', `${sci(c.ReP)}`],
      ['ν needed', `${sci(c.nuNeeded)} m²/s`],
      ['gap', `${fig(c.gap)}`],
    ]);
  },
  readout(s, c) {
    return [
      kv('Test mode', s.mode === 'surface' ? 'Surface ship (Froude)' : 'Submerged (Reynolds)'),
      kv('Required model speed V_m', `${fig(c.Vm)} m/s`),
      kv('Model / ship Re', `${sci(c.ReM)} vs ${sci(c.ReP)}`),
      kv('Fluid ν to match both Re & Fr', `${sci(c.nuNeeded)} m²/s`),
      kv('Closed form vs bisection gap', `${fig(c.gap)}`),
    ].join('');
  },
  coach(s, c) {
    return {
      title: s.mode === 'surface' ? 'Why ship tanks cannot match both' : 'Why sub models run much faster',
      body: s.mode === 'surface'
        ? `Froude matching sets V_m = ${fig(c.Vm)} m/s. Matching Re simultaneously demands ν = ${sci(c.nuNeeded)} m²/s, far thinner than any real liquid.`
        : `Without surface waves, only Re matters: V_m scales as 1/λ = ${s.inv}× faster (in the same fluid).`,
    };
  },
});

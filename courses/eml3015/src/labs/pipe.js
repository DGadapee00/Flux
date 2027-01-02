import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, arrow, axes, dot, label, line, plotIn, poly, sceneIn, split } from './diagram.js';
import { drawHandle, flatLab } from './flat.js';
import { clamp } from './widgets.js';
import { FLUIDS } from '@flux/subjects/mechanics/couette.js';
import { poiseuille, poiseuilleNumeric, reynolds } from '@flux/subjects/mechanics/poiseuille.js';

/**
 * Pipe: Hagen-Poiseuille laminar flow in a round pipe or slot, checked against finite volumes.
 * Drag the gold dot on the peak velocity horizontally to scale pressure drop Δp.
 */
const SCENARIOS = [
  { id: 'oil', name: 'Olive oil in a 4 mm tube', geom: 'pipe', fluid: 'oil', size: 2, dp: 10, L: 1 },
  { id: 'oil-wide', name: 'The same, twice the radius', geom: 'pipe', fluid: 'oil', size: 4, dp: 10, L: 1 },
  { id: 'capillary', name: 'Water in a 1 mm capillary', geom: 'pipe', fluid: 'water', size: 0.5, dp: 1, L: 0.1 },
  { id: 'slot', name: 'Glycerol through a 1 mm slot', geom: 'slot', fluid: 'glycerol', size: 1, dp: 10, L: 0.1 },
  { id: 'too-fast', name: 'Water in a 1 cm pipe: no longer laminar', geom: 'pipe', fluid: 'water', size: 5, dp: 1, L: 1 },
];

const mLs = (Q) => `${fig(Q * 1e6)} mL/s`;
const RE_LAMINAR = 2300;

export default flatLab({
  id: 'pipe',
  exam: 'u6',
  title: 'Pipe',
  hint: 'Drag the gold dot at the centerline to change Δp, or double R and watch flow jump 16×.',
  gapLimit: 1e-4,
  scenarios: SCENARIOS,
  selects: [
    { key: 'geom', label: 'Duct', options: [['pipe', 'A round pipe'], ['slot', 'A slot between two plates']] },
    { key: 'fluid', label: 'Fluid', options: Object.values(FLUIDS).map((f) => [f.id, f.name]) },
  ],
  sliders: [
    { key: 'size', label: 'Radius R or slot gap h (mm)', min: 0.2, max: 10, step: 0.1 },
    { key: 'dp', label: 'Pressure drop Δp (kPa)', min: 0.1, max: 100, step: 0.1 },
    { key: 'L', label: 'Length L (m)', min: 0.1, max: 5, step: 0.1 },
  ],
  tiny: 'Fully developed laminar flow. Slot flow rate is per metre of width.',
  sweep: () => ({ key: 'size', lo: 0.2, hi: 10 }),
  compute(state) {
    const f = FLUIDS[state.fluid] || FLUIDS.water;
    const flow = { geom: state.geom, size: state.size * 1e-3, G: (state.dp * 1e3) / state.L, mu: f.mu };
    const a = poiseuille(flow);
    const n = poiseuilleNumeric(flow);
    const gap = Math.max(Math.abs(n.Q - a.Q) / a.Q, Math.abs(n.umax - a.umax) / a.umax);
    const Re = reynolds(f.rho, a.V, a.Dh, f.mu);
    return { geom: a.geom, fluidName: f.name, mu: f.mu, Q: a.Q, V: a.V, umax: a.umax, tauWall: a.tauWall, Re, laminar: Re < RE_LAMINAR, numeric: n, gap, profile: a.profile };
  },
  draw(B, state, c, { blind, hold }) {
    const [left, right] = split(B.free, 0.42);
    const S = sceneIn(B, left, { x0: -0.2, x1: 1.6, y0: -1.32, y1: 1.32 }, 12);
    poly(S, [[-0.1, 1], [1.5, 1], [1.5, 1.08], [-0.1, 1.08]], { fill: alpha(C.text, 0.35), stroke: null });
    poly(S, [[-0.1, -1], [1.5, -1], [1.5, -1.08], [-0.1, -1.08]], { fill: alpha(C.text, 0.35), stroke: null });
    const across = (y) => (c.geom === 'pipe' ? Math.abs(y) : (y + 1) / 2);
    if (!blind) {
      const pts = [];
      for (let i = 0; i <= 40; i++) {
        const y = -1 + i / 20;
        pts.push([0.2 + 1.1 * c.profile(across(y)), y]);
      }
      line(S, pts, { color: C.blue, width: 2.3 });
      for (let i = 1; i < 8; i++) {
        const y = -1 + i / 4;
        const len = 1.1 * c.profile(across(y)) * S.k;
        if (len > 4) arrow(S, [0.2, y], 0, len, { color: alpha(C.blue, 0.75), width: 1.4, head: 6 });
      }
    }
    label(S, c.geom === 'pipe' ? `R = ${fig(state.size)} mm` : `h = ${fig(state.size)} mm`, [0.7, 1.24], { color: C.muted });
    label(S, `${fig(state.dp)} kPa / ${fig(state.L)} m`, [0.7, -1.24], { color: C.muted });

    const k = c.umax < 0.1 ? 1000 : 1;
    const xHi = Math.max(1e-6, 1.15 * c.umax * k);
    const P = plotIn(B, right, { lo: 0, hi: xHi }, { lo: 0, hi: 1.08 }, { left: 40, right: 12, top: 20, bottom: 34 });
    axes(P, { xLabel: k === 1 ? 'u (m/s)' : 'u (mm/s)', yLabel: c.geom === 'pipe' ? 'r/R' : 'y/h' });
    if (!blind) {
      const exact = [];
      for (let i = 0; i <= 50; i++) {
        const eta = i / 50;
        exact.push([k * c.umax * c.profile(eta), eta]);
      }
      line(P, exact, { color: C.blue, width: 2.3 });
      c.numeric.eta.forEach((eta, i) => {
        if (i % 40 === 20) dot(P, k * c.numeric.u[i], eta, { color: C.gold, r: 3 });
      });
      const yPeak = c.geom === 'pipe' ? 0 : 0.5;
      const hx = P.X(k * c.umax);
      const hy = P.Y(yPeak);
      drawHandle(P.ctx, hx, hy, C.gold, 7);
      hold(hx, hy, (st, px) => {
        const uTarget = clamp(P.X.invert(px), 0, xHi) / k;
        const ratio = c.umax > 0 ? uTarget / c.umax : 1;
        st.dp = Math.round(clamp(st.dp * Math.max(0.2, ratio), 0.1, 100) * 10) / 10;
      });
    } else {
      label(P, 'profile hidden', [xHi * 0.5, 0.54], { color: alpha(C.text, 0.5) });
    }
  },
  law: (state) =>
    state.geom === 'slot'
      ? [String.raw`\mu\frac{d^2u}{dy^2} = -\frac{\Delta p}{L}`, String.raw`u = \frac{\Delta p}{2\mu L}\,y(h-y), \qquad q = \frac{\Delta p\,h^3}{12\mu L}`]
      : [String.raw`\frac{\mu}{r}\frac{d}{dr}\Big(r\frac{du}{dr}\Big) = -\frac{\Delta p}{L}`, String.raw`u = \frac{\Delta p}{4\mu L}(R^2 - r^2), \qquad Q = \frac{\pi R^4\,\Delta p}{8\mu L}`],
  liveRows(state, c) {
    return [
      kv(c.geom === 'pipe' ? 'Flow rate Q' : 'Flow rate per metre', mLs(c.Q)),
      kv('Second route: finite volumes', mLs(c.numeric.Q)),
      kv('Peak speed', `${fig(c.umax)} m/s`),
      kv('Mean speed', `${fig(c.V)} m/s`),
      kv('Wall shear stress', `${fig(c.tauWall)} Pa`),
      kv('Reynolds number', `${fig(c.Re)}: ${c.laminar ? 'laminar' : 'turbulent'}`),
      kv('Largest difference', c.gap.toExponential(1)),
    ].join('');
  },
  readout(state, c) {
    return cells([
      [c.geom === 'pipe' ? 'flow rate' : 'flow per m', mLs(c.Q)],
      ['peak speed', `${fig(c.umax)} m/s`],
      ['wall stress', `${fig(c.tauWall)} Pa`],
      ['Reynolds', fig(c.Re)],
    ]);
  },
  coach(state, c) {
    if (!c.laminar) {
      return { title: 'Too fast to stay laminar', body: `Re = ${fig(c.Re)} exceeds 2300. Turbulence mixes the pipe and raises head loss sharply.` };
    }
    if (c.geom === 'slot') {
      return { title: 'Slot flow scales as h³', body: `q = Δp h³/(12μL) = ${mLs(c.Q)} per metre at Re = ${fig(c.Re)}.` };
    }
    return { title: 'Twice the radius, 16× the flow', body: `Q = πR⁴Δp/(8μL) = ${mLs(c.Q)} at Re = ${fig(c.Re)}, well inside laminar flow.` };
  },
});

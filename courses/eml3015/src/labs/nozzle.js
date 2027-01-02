import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, axes, dot, label, line, plotIn, poly, sceneIn, split } from './diagram.js';
import { drawHandle, flatLab } from './flat.js';
import { clamp } from './widgets.js';
import { nozzleParticle, nozzleTransit, trackParticle } from '@flux/subjects/mechanics/flowfields.js';

/**
 * Nozzle: particles carried through a duct that narrows, with the inflow steady or ramping up.
 * Drag the gold probe dot along the nozzle to inspect acceleration at x/L.
 */
const SCENARIOS = [
  { id: 'steady', name: 'Steady flow, 4 to 1', u0: 1, L: 0.5, CR: 4, ramp: 0, xf: 0.8 },
  { id: 'ramp', name: 'Inflow ramping up 40% a second', u0: 1, L: 0.5, CR: 4, ramp: 0.4, xf: 0.8 },
  { id: 'gentle', name: 'Long gentle taper, 2 to 1', u0: 1, L: 1, CR: 2, ramp: 0, xf: 0.8 },
  { id: 'jet', name: 'Short sharp jet, 6 to 1', u0: 2, L: 0.3, CR: 6, ramp: 0, xf: 0.8 },
];

const params = (s) => ({ u0: s.u0, L: s.L, CR: s.CR, ramp: s.ramp });

export default flatLab({
  id: 'nozzle',
  exam: 'u3',
  title: 'Nozzle',
  hint: 'Drag the gold particle probe along the nozzle to watch convective acceleration climb sharply toward the exit.',
  gapLimit: 1e-4,
  scenarios: SCENARIOS,
  sliders: [
    { key: 'u0', label: 'inlet speed u₀ (m/s)', min: 0.2, max: 2, step: 0.05 },
    { key: 'L', label: 'nozzle length L (m)', min: 0.2, max: 1, step: 0.05 },
    { key: 'CR', label: 'area ratio inlet/exit', min: 1.5, max: 6, step: 0.1 },
    { key: 'ramp', label: 'inflow ramp r (1/s)', min: 0, max: 0.5, step: 0.01 },
    { key: 'xf', label: 'read point x/L', min: 0.05, max: 1, step: 0.01 },
  ],
  tiny: 'Area falls linearly along the nozzle. Inflow is u₀(1 + rt). Drag the gold probe dot along the duct.',
  sweep: () => ({ key: 'xf', lo: 0.05, hi: 1 }),
  compute(state) {
    const p = params(state);
    const xp = state.xf * state.L;
    const a = nozzleParticle(p, xp);
    const n = trackParticle(p, xp, { marks: 12 });
    const T = nozzleTransit(p);
    const exit = nozzleParticle(p, state.L);
    const gap = Math.max(Math.abs(n.t - a.t) / T, Math.abs(n.accel - a.accel) / Math.max(Math.abs(a.accel), 1e-9));
    const path = Array.from({ length: 50 }, (_, i) => {
      const q = nozzleParticle(p, (i / 49) * state.L);
      return [q.t, q.u];
    });
    return { ...a, xp, T, exitSpeed: exit.u, exitAccel: exit.accel, marks: n.marks, path, gap, numAccel: n.accel };
  },
  draw(B, state, c, { blind, hold }) {
    const [top, bottom] = split(B.free, 0.44);
    const L = state.L;
    const hAt = (x) => 0.2 * L * (1 + (1 / state.CR - 1) * (x / L));
    const S = sceneIn(B, top, { x0: -0.08 * L, x1: 1.08 * L, y0: -0.28 * L, y1: 0.28 * L }, 14);
    const h0 = hAt(0);
    const h1 = hAt(L);
    poly(S, [[0, h0], [L, h1], [L, -h1], [0, -h0]], { fill: alpha(C.blue, 0.18), stroke: C.text, width: 2 });

    if (!blind) {
      for (const m of c.marks) {
        if (m.x >= 0 && m.x <= L) dot(S, m.x, 0, { color: alpha(C.teal, 0.7), r: 2.5 });
      }
      dot(S, c.xp, 0, { color: C.gold, r: 5 });
      const hx = S.X(c.xp);
      const hy = S.Y(0);
      drawHandle(S.ctx, hx, hy, C.gold, 7);
      hold(hx, hy, (st, px) => {
        st.xf = Math.round(clamp(S.X.invert(px) / st.L, 0.05, 1) / 0.01) * 0.01;
      });
      label(S, `a = ${fig(c.accel)} m/s²`, [L * 0.5, 0.22 * L], { color: C.gold });
    } else {
      label(S, `x/L = ${fig(state.xf)}`, [L * 0.5, 0.22 * L], { color: alpha(C.text, 0.65) });
    }

    const uMax = Math.max(c.exitSpeed * 1.15, state.u0 * 2);
    const P = plotIn(B, bottom, { lo: 0, hi: Math.max(c.T * 1.08, 0.1) }, { lo: 0, hi: uMax }, { left: 46, right: 12, top: 18, bottom: 32 });
    axes(P, { xLabel: 't (s)', yLabel: 'u (m/s)' });
    if (!blind) {
      line(P, c.path, { color: C.teal, width: 2.4 });
      dot(P, c.t, c.u, { color: C.gold, r: 5, ring: C.text });
    } else {
      label(P, 'hidden', [c.T * 0.5, uMax * 0.5], { color: alpha(C.text, 0.5) });
    }
  },
  law() {
    return [String.raw`a = \frac{Du}{Dt} = \frac{\partial u}{\partial t} + u\,\frac{\partial u}{\partial x}`];
  },
  liveRows(s, c) {
    return cells([
      ['u', `${fig(c.u)} m/s`],
      ['local', `${fig(c.local)} m/s²`],
      ['conv', `${fig(c.convective)} m/s²`],
      ['total a', `${fig(c.accel)} m/s²`],
      ['transit T', `${fig(c.T)} s`],
      ['gap', `${fig(c.gap)}`],
    ]);
  },
  readout(s, c) {
    return [
      kv('Speed u at probe', `${fig(c.u)} m/s`),
      kv('Local acceleration ∂u/∂t', `${fig(c.local)} m/s²`),
      kv('Convective acceleration u ∂u/∂x', `${fig(c.convective)} m/s²`),
      kv('Total material acceleration Du/Dt', `${fig(c.accel)} m/s²`),
      kv('Transit time T', `${fig(c.T)} s`),
      kv('Closed form vs RK4 gap', `${fig(c.gap)}`),
    ].join('');
  },
  coach(s, c) {
    const share = c.accel !== 0 ? Math.round((c.convective / c.accel) * 100) : 0;
    return {
      title: s.ramp === 0 ? 'Steady flow still accelerates particles' : 'Local and convective terms add',
      body: `At x/L = ${fig(s.xf)}, the particle speeds up at ${fig(c.accel)} m/s². ${share}% comes from moving into a narrower part of the nozzle (convective acceleration).`,
    };
  },
});

import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, arrow, label, poly, sceneIn } from './diagram.js';
import { drawHandle, flatLab } from './flat.js';
import { clamp } from './widgets.js';
import { FIELDS, cvClosed, cvNumeric } from '@flux/subjects/mechanics/continuity.js';

/**
 * Continuity: drag the square control volume anywhere in a 2D flow field.
 */
const SCENARIOS = [
  { id: 'corner', name: 'Water into a corner', field: 'corner', a: 2, x0: 0.6, y0: 0.6, h: 0.3 },
  { id: 'shear', name: 'Water in shear', field: 'shear', a: 2, x0: 0, y0: 0.5, h: 0.3 },
  { id: 'piston', name: 'Air squeezed by a piston', field: 'piston', a: 2, x0: 0.5, y0: 0, h: 0.3 },
  { id: 'heated', name: 'Air expanding as it heats', field: 'heated', a: 0.5, x0: 0.5, y0: 0.5, h: 0.3 },
];

export default flatLab({
  id: 'continuity',
  exam: 'u3',
  title: 'Continuity',
  hint: 'Drag the gold box anywhere in the flow: for incompressible water, mass in always equals mass out.',
  gapLimit: 1e-9,
  scenarios: SCENARIOS,
  selects: [
    { key: 'field', label: 'Flow', options: Object.entries(FIELDS).map(([id, f]) => [id, f.name]) },
  ],
  sliders: [
    { key: 'a', label: 'strength a (1/s)', min: 0.2, max: 5, step: 0.1 },
    { key: 'x0', label: 'box centre x (m)', min: -0.8, max: 0.8, step: 0.01 },
    { key: 'y0', label: 'box centre y (m)', min: -0.8, max: 0.8, step: 0.01 },
    { key: 'h', label: 'box side h (m)', min: 0.05, max: 0.6, step: 0.01 },
  ],
  tiny: 'Per metre of depth. Water 1000 kg/m³, air 1.2 kg/m³. Drag the square control volume.',
  sweep: () => ({ key: 'x0', lo: -0.8, hi: 0.8 }),
  compute(state) {
    const a = cvClosed(state);
    const n = cvNumeric(state);
    const scale = Math.max(n.in + n.out, 1e-12);
    return { ...n, closedNet: a.net, dRhoDt: a.dRhoDt, rho: FIELDS[state.field].rho, gap: Math.abs(n.net - a.net) / scale };
  },
  draw(B, state, c, { blind, hold }) {
    const P = sceneIn(B, B.free, { x0: -1.1, x1: 1.1, y0: -1.1, y1: 1.1 }, 16);
    const f = FIELDS[state.field];
    let vmax = 1e-9;
    const pts = [];
    for (let i = -4; i <= 4; i++) {
      for (let j = -4; j <= 4; j++) {
        const x = i * 0.24;
        const y = j * 0.24;
        const v = f.v(x, y, state.a);
        vmax = Math.max(vmax, Math.hypot(v[0], v[1]));
        pts.push([x, y, v]);
      }
    }
    for (const [x, y, v] of pts) {
      const m = Math.hypot(v[0], v[1]);
      if (m < 1e-6) continue;
      const s = 0.17 / vmax;
      arrow(P, [x, y], [x + v[0] * s, y + v[1] * s], { color: alpha(C.teal, 0.45), width: 1.1 });
    }
    const r = state.h / 2;
    const x0 = state.x0;
    const y0 = state.y0;
    poly(P, [[x0 - r, y0 - r], [x0 + r, y0 - r], [x0 + r, y0 + r], [x0 - r, y0 + r]], { fill: alpha(C.gold, 0.14), stroke: C.gold, width: 2 });
    if (!blind) {
      const hx = P.X(x0);
      const hy = P.Y(y0);
      drawHandle(P.ctx, hx, hy, C.gold, 7);
      hold(hx, hy, (st, px, py) => {
        st.x0 = Math.round(clamp(P.X.invert(px), -0.8, 0.8) / 0.01) * 0.01;
        st.y0 = Math.round(clamp(P.Y.invert(py), -0.8, 0.8) / 0.01) * 0.01;
      });
      const ly = y0 > 0.6 ? y0 - r - 0.12 : y0 + r + 0.1;
      label(P, `net = ${fig(c.net)} kg/(s·m)`, [clamp(x0, -0.5, 0.5), clamp(ly, -0.95, 0.95)], { color: C.gold });
    } else {
      label(P, 'CV box', [x0, y0], { color: alpha(C.gold, 0.8) });
    }
  },
  law() {
    return [String.raw`\frac{\partial \rho}{\partial t} + \nabla\cdot(\rho \mathbf{v}) = 0`];
  },
  liveRows(s, c) {
    return cells([
      ['in', `${fig(c.in)} kg/(s·m)`],
      ['out', `${fig(c.out)} kg/(s·m)`],
      ['net out', `${fig(c.net)} kg/(s·m)`],
      ['dρ/dt', `${fig(c.dRhoDt)} kg/(m³·s)`],
      ['ρ', `${fig(c.rho)} kg/m³`],
      ['gap', `${fig(c.gap)}`],
    ]);
  },
  readout(s, c) {
    return [
      kv('Mass flow in', `${fig(c.in)} kg/(s·m)`),
      kv('Mass flow out', `${fig(c.out)} kg/(s·m)`),
      kv('Net mass outflow', `${fig(c.net)} kg/(s·m)`),
      kv('Density rate ∂ρ/∂t', `${fig(c.dRhoDt)} kg/(m³·s)`),
      kv('Divergence vs face integral gap', `${fig(c.gap)}`),
    ].join('');
  },
  coach(s, c) {
    const inc = Math.abs(c.dRhoDt) < 1e-6;
    return {
      title: inc ? 'Incompressible: mass in equals mass out' : 'Compressible: density changes inside',
      body: inc
        ? 'Even though fluid speeds up and turns, ∇·v = 0 so the net outflow stays zero wherever you drag the box.'
        : `Net outflow is ${fig(c.net)} kg/(s·m), so density inside changes at ${fig(c.dRhoDt)} kg/(m³·s).`,
    };
  },
});

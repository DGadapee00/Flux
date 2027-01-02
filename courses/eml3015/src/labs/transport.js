import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, axes, label, line, plotIn, poly, sceneIn, seg, split } from './diagram.js';
import { drawHandle, flatLab } from './flat.js';
import { clamp } from './widgets.js';
import { DUCT, DUCTS, PROPERTIES, followSystem, rateScale, transport } from '@flux/subjects/mechanics/transport.js';

/**
 * Transport: Reynolds transport theorem linking system rate to CV storage + net flux.
 * Drag the fixed control-volume box horizontally along the duct.
 */
const SCENARIOS = [
  { id: 'blob', name: 'A dye blob entering the box', duct: 'straight', prop: 'dye', k: 0, t: 1, xb: 0.75 },
  { id: 'nozzle', name: 'Steady flow through a nozzle: momentum', duct: 'nozzle', prop: 'momentum', k: 0, t: 1, xb: 0.75 },
  { id: 'surge', name: 'A straight pipe whose flow is growing', duct: 'straight', prop: 'momentum', k: 0.5, t: 1, xb: 0.75 },
  { id: 'both', name: 'A nozzle whose flow is growing', duct: 'nozzle', prop: 'momentum', k: 0.5, t: 1, xb: 0.75 },
];

const params = (s) => ({ duct: s.duct, prop: s.prop, k: s.k, t: s.t, xb: s.xb });

export default flatLab({
  id: 'transport',
  exam: 'u3',
  title: 'Transport',
  hint: 'Drag the dashed control-volume box downstream along the duct and watch the storage and flux terms shift while still summing to the system rate.',
  gapLimit: 1e-5,
  scenarios: SCENARIOS,
  selects: [
    { key: 'duct', label: 'Duct', options: Object.entries(DUCTS).map(([id, v]) => [id, v.name]) },
    { key: 'prop', label: 'Property B', options: Object.entries(PROPERTIES).map(([id, v]) => [id, v.name]) },
  ],
  sliders: [
    { key: 'k', label: 'inflow growth k (1/s)', min: 0, max: 1, step: 0.05 },
    { key: 't', label: 'time t (s)', min: 0, max: 3, step: 0.05 },
    { key: 'xb', label: 'box start x (m)', min: 0.1, max: 1.4, step: 0.05 },
  ],
  tiny: 'Water 1000 kg/m³, 2 m duct. The box is 0.5 m long. Drag the box along the duct.',
  sweep: () => ({ key: 't', lo: 0, hi: 3 }),
  compute(state) {
    const p = params(state);
    const r = transport(p);
    const follow = followSystem(p);
    const followRate = typeof follow === 'number' ? follow : follow.sysRate;
    const scale = rateScale({ prop: p.prop, ...r });
    const gap = Math.abs(followRate - r.sysRate) / Math.max(scale, 1e-6);
    const unit = PROPERTIES[p.prop].unit;
    const changes = Math.abs(r.sysRate) > 1e-5 * scale;
    const fixed = p.prop === 'dye';
    const steady = Math.abs(r.boxRate) < 1e-5 * scale;
    const noFlux = Math.abs(r.outflow) < 1e-5 * scale;
    return { ...r, followRate, scale, gap, unit, changes, fixed, steady, noFlux };
  },
  draw(B, state, c, { blind, hold }) {
    const [top, bottom] = split(B.free, 0.52);
    const L = DUCT.L;
    const S = sceneIn(B, top, { x0: -0.08, x1: L + 0.08, y0: -0.35, y1: 0.35 }, 14);
    const wAt = (x) => (state.duct === 'nozzle' ? 0.24 * (1 - 0.3 * x) : 0.24);
    poly(S, [[0, wAt(0)], [L, wAt(L)], [L, -wAt(L)], [0, -wAt(0)]], { fill: alpha(C.blue, 0.16), stroke: C.text, width: 1.8 });
    const x1 = state.xb;
    const x2 = state.xb + DUCT.w;
    poly(S, [[x1, wAt(x1) + 0.03], [x2, wAt(x2) + 0.03], [x2, -wAt(x2) - 0.03], [x1, -wAt(x1) - 0.03]], { fill: alpha(C.gold, 0.12), stroke: C.gold, width: 2, dash: [4, 3] });

    if (!blind) {
      const hx = S.X((x1 + x2) / 2);
      const hy = S.Y(0);
      drawHandle(S.ctx, hx, hy, C.gold, 7);
      hold(hx, hy, (st, px) => {
        st.xb = Math.round(clamp(S.X.invert(px) - DUCT.w / 2, 0.1, 1.4) / 0.05) * 0.05;
      });
      label(S, `CV [${fig(x1)}, ${fig(x2)}] m`, [(x1 + x2) / 2, 0.28], { color: C.gold });
    } else {
      label(S, 'CV box', [(x1 + x2) / 2, 0], { color: alpha(C.gold, 0.8) });
    }

    // Bottom bar chart comparing storage, flux, and total system rate
    const maxV = Math.max(Math.abs(c.boxRate), Math.abs(c.outflow), Math.abs(c.sysRate), 1);
    const P = plotIn(B, bottom, { lo: 0, hi: 4 }, { lo: -maxV * 1.25, hi: maxV * 1.25 }, { left: 48, right: 12, top: 18, bottom: 38 });
    axes(P, {
      xLabel: 'RTT term',
      yLabel: c.unit,
      xFmt: (v) => ({ 1: 'store', 2: 'flux', 3: 'sum' }[Math.round(v)] || ''),
    });
    seg(P, [0, 0], [4, 0], { color: alpha(C.text, 0.4), width: 1 });
    if (!blind) {
      const bars = [[1, c.boxRate, C.blue], [2, c.outflow, C.teal], [3, c.sysRate, C.gold]];
      for (const [x, val, col] of bars) {
        poly(P, [[x - 0.28, 0], [x + 0.28, 0], [x + 0.28, val], [x - 0.28, val]], { fill: alpha(col, 0.65), stroke: col, width: 1.4 });
      }
      void line;
    } else {
      label(P, 'hidden', [2, maxV * 0.4], { color: alpha(C.text, 0.5) });
    }
  },
  law() {
    return [String.raw`\frac{dB_{\text{sys}}}{dt} = \frac{\partial}{\partial t}\int_{CV}\rho b\,dV + \int_{CS}\rho b(\mathbf{v}\cdot\mathbf{n})\,dA`];
  },
  liveRows(s, c) {
    return cells([
      ['store ∂/∂t', `${fig(c.boxRate)} ${c.unit}`],
      ['flux out−in', `${fig(c.outflow)} ${c.unit}`],
      ['system sum', `${fig(c.sysRate)} ${c.unit}`],
      ['u_in', `${fig(c.uIn)} m/s`],
      ['u_out', `${fig(c.uOut)} m/s`],
      ['gap', `${fig(c.gap)}`],
    ]);
  },
  readout(s, c) {
    return [
      kv('Unsteady storage inside CV', `${fig(c.boxRate)} ${c.unit}`),
      kv('Net outflow across CS', `${fig(c.outflow)} ${c.unit}`),
      kv('Total system rate dB/dt', `${fig(c.sysRate)} ${c.unit}`),
      kv('Follow-the-system check', `${fig(c.followRate)} ${c.unit}`),
      kv('Gap', `${fig(c.gap)}`),
    ].join('');
  },
  coach(s, c) {
    return {
      title: 'Two viewpoints, one rate',
      body: `Inside the fixed box: storage = ${fig(c.boxRate)} ${c.unit}, net outflow = ${fig(c.outflow)} ${c.unit}. Their sum (${fig(c.sysRate)} ${c.unit}) matches following the fluid parcel itself.`,
    };
  },
});

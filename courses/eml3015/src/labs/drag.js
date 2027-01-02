import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, axes, dot, label, line, plotIn } from './diagram.js';
import { drawHandle, flatLab } from './flat.js';
import { clamp } from './widgets.js';
import { BALLS, cd, dragChecked, force } from '@flux/subjects/mechanics/spheredrag.js';

/**
 * Drag: sphere drag crisis (smooth vs dimpled). Drag the gold dot along the F_D(V) curve to sweep speed V.
 */
const SCENARIOS = [
  { id: 'football', name: 'A smooth football at 15 m/s', ball: 'football', surface: 'smooth', V: 15 },
  { id: 'crisis', name: 'The same at 25 m/s', ball: 'football', surface: 'smooth', V: 25 },
  { id: 'golf', name: 'A dimpled golf ball at 40 m/s', ball: 'golf', surface: 'dimpled', V: 40 },
  { id: 'smoothgolf', name: 'A smooth golf ball at 40 m/s', ball: 'golf', surface: 'smooth', V: 40 },
];

function cdPlot(B, rect, state, c) {
  const P = plotIn(B, rect, { lo: 1e3, hi: 1e6, log: true }, { lo: 0.03, hi: 1, log: true }, { left: 48, right: 14, top: 20, bottom: 34 });
  axes(P, {
    xLabel: 'Re',
    yLabel: 'C_D',
    xFmt: (v) => { const e = Math.round(Math.log10(v)); return e === 3 || e === 5 ? `10^${e}` : ''; },
    yFmt: (v) => (v === 0.1 || v === 1 ? String(v) : ''),
  });
  const res = Array.from({ length: 120 }, (_, i) => 1e3 * 1e3 ** (i / 119));
  line(P, res.map((r) => [r, cd(r, 'smooth')]), { color: C.blue, width: state.surface === 'smooth' ? 2.3 : 1.3 });
  line(P, res.map((r) => [r, cd(r, 'dimpled')]), { color: C.gold, width: state.surface === 'dimpled' ? 2.3 : 1.3, dash: [5, 3] });
  dot(P, c.Re, c.cd, { color: C.pink, r: 5.5, ring: C.text });
}

function fPlot(B, rect, state, c, { blind, hold }) {
  const vs = Array.from({ length: 120 }, (_, i) => 2 + (78 * i) / 119);
  const fs = vs.map((v) => [force(v, 'smooth', state.ball), force(v, 'dimpled', state.ball)]);
  const hi = Math.max(0.5, ...fs.flat()) * 1.15;
  const P = plotIn(B, rect, { lo: 0, hi: 80 }, { lo: 0, hi }, { left: 48, right: 16, top: 22, bottom: 36 });
  axes(P, { xLabel: 'speed V (m/s)', yLabel: 'drag F_D (N)' });
  if (!blind) {
    line(P, vs.map((v, i) => [v, fs[i][0]]), { color: C.blue, width: state.surface === 'smooth' ? 2.3 : 1.4 });
    line(P, vs.map((v, i) => [v, fs[i][1]]), { color: C.gold, width: state.surface === 'dimpled' ? 2.3 : 1.4, dash: [5, 3] });
    dot(P, state.V, c.F, { color: C.gold, r: 6, ring: C.text });
    const hx = P.X(state.V);
    const hy = P.Y(c.F);
    drawHandle(P.ctx, hx, hy, C.gold, 7);
    hold(hx, hy, (st, px) => {
      st.V = Math.round(clamp(P.X.invert(px), 2, 80) * 2) / 2;
    });
    label(P, `${fig(c.F)} N`, [state.V, c.F], { color: C.gold, align: state.V > 40 ? 'right' : 'left', dx: state.V > 40 ? -10 : 10, dy: -10 });
  } else {
    label(P, 'drag hidden', [40, hi * 0.5], { color: alpha(C.text, 0.5) });
  }
}

export default flatLab({
  id: 'drag',
  exam: 'u7',
  title: 'Drag',
  hint: 'Drag the gold dot across the drag crisis: a smooth football drops from 2.0 N at 15 m/s to 1.5 N at 25 m/s.',
  gapLimit: 1e-6,
  scenarios: SCENARIOS,
  selects: [
    { key: 'ball', label: 'Ball', options: Object.entries(BALLS).map(([id, b]) => [id, b.name]) },
    { key: 'surface', label: 'Surface', options: [['smooth', 'Smooth'], ['dimpled', 'Dimpled or rough']] },
  ],
  sliders: [
    { key: 'V', label: 'Speed V (m/s)', min: 2, max: 80, step: 0.5 },
  ],
  tiny: 'Air at ρ = 1.2 kg/m³, ν = 1.5×10⁻⁵ m²/s. Solid blue: smooth. Dashed gold: dimpled/rough.',
  sweep: () => ({ key: 'V', lo: 2, hi: 80 }),
  compute(state) {
    return dragChecked(state);
  },
  draw(B, state, c, opts) {
    const W = B.free.x1 - B.free.x0;
    const H = B.free.y1 - B.free.y0;
    const both = (W > 1.5 * H && W > 560) || H > 420;
    if (!both) {
      fPlot(B, B.free, state, c, opts);
      return;
    }
    const a = { ...B.free, y1: B.free.y0 + 0.48 * H };
    const b = { ...B.free, y0: a.y1 };
    if (!opts.blind) cdPlot(B, a, state, c);
    fPlot(B, b, state, c, opts);
  },
  law: () => [String.raw`F_D = \tfrac12\,C_D\,\rho V^2 A, \qquad \mathrm{Re} = \frac{VD}{\nu}`],
  liveRows(state, c) {
    return [
      kv('Reynolds number', c.Re.toExponential(2)),
      kv('C_D', fig(c.cd)),
      kv('Drag force', `${fig(c.F)} N`),
      kv('Coasts to half speed', `${fig(c.coast)} m`),
      kv('Time march vs integral gap', c.gap.toExponential(0)),
    ].join('');
  },
  readout(state, c) {
    return cells([['drag', `${fig(c.F)} N`], ['C_D', fig(c.cd)], ['Re', c.Re.toExponential(1)], ['coast', `${fig(c.coast)} m`]]);
  },
  coach(state, c) {
    if (c.cd < 0.3) return { title: 'Past the crisis: narrow wake', body: `Turbulent boundary layer clings farther back, dropping C_D to ${fig(c.cd)} and extending coast to ${fig(c.coast)} m.` };
    return { title: 'Before the crisis: wide wake', body: `Laminar separation leaves a wide wake (C_D = ${fig(c.cd)}, drag ${fig(c.F)} N). Faster or rougher flow can cross the crisis.` };
  },
});

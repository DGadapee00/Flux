import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, axes, dot, label, line, plotIn, poly, seg, split } from './diagram.js';
import { drawHandle, flatLab } from './flat.js';
import { clamp } from './widgets.js';
import { BARGE, floatChecked, rightingArm } from '@flux/subjects/mechanics/floating.js';

/**
 * Floating: a box barge heeled 15° with G, B, and metacentre M beside its righting-arm curve.
 * Drag the red G handle up or down to move KG and watch stability flip sign.
 */
const SCENARIOS = [
  { id: 'wide', name: 'Wide barge, G well above B', b: 4, KG: 1.5 },
  { id: 'tall', name: '3 m wide, G at 1.6 m', b: 3, KG: 1.6 },
  { id: 'narrow', name: 'Narrow, G at 1 m', b: 1.5, KG: 1 },
  { id: 'ballast', name: 'Narrow, ballasted to 0.5 m', b: 1.5, KG: 0.5 },
];

function square(r) {
  const s = Math.min(r.x1 - r.x0, r.y1 - r.y0);
  const cx = (r.x0 + r.x1) / 2;
  const cy = (r.y0 + r.y1) / 2;
  return { ...r, x0: cx - s / 2, x1: cx + s / 2, y0: cy - s / 2, y1: cy + s / 2 };
}

export default flatLab({
  id: 'float',
  exam: 'u2',
  title: 'Floating',
  hint: 'Drag the red G dot up until GM turns negative and the barge capsizes, or narrow the beam.',
  gapLimit: 1e-8,
  scenarios: SCENARIOS,
  sliders: [
    { key: 'b', label: 'Width b (m)', min: 1, max: 4, step: 0.05 },
    { key: 'KG', label: 'G above keel, KG (m)', min: 0.3, max: 2.4, step: 0.05 },
  ],
  tiny: 'Box barge 6 m long, 2.5 m deep, 12 t in fresh water. Left: heeled 15°. Right: righting arm GZ vs heel angle.',
  sweep: () => ({ key: 'KG', lo: 0.3, hi: 2.4 }),
  compute(state) {
    return floatChecked(state);
  },
  draw(B, state, c, { blind, hold }) {
    const [left, right] = split(B.free, 0.48);
    const phi = (15 * Math.PI) / 180;
    const r = rightingArm(state, phi);
    const S = plotIn(B, square(left), { lo: -3, hi: 3 }, { lo: -1.5, hi: 4.5 }, { left: 32, right: 10, top: 24, bottom: 28 });
    axes(S, { xLabel: 'm', yLabel: 'm' });
    poly(S, [[-3, -1.5], [3, -1.5], [3, r.wl], [-3, r.wl]], { fill: alpha(C.blue, 0.12), stroke: null });
    seg(S, [-3, r.wl], [3, r.wl], { color: alpha(C.blue, 0.8), width: 1.5 });
    line(S, [...r.sec, r.sec[0]], { color: C.text, width: 2 });
    poly(S, r.sub, { fill: alpha(C.blue, 0.35), stroke: null });

    if (!blind) {
      const M = [-c.KM * Math.sin(phi), Math.min(4.2, c.KM * Math.cos(phi))];
      seg(S, [0, 0], [-4.1 * Math.sin(phi), 4.1 * Math.cos(phi)], { color: alpha(C.muted, 0.6), width: 1, dash: [4, 4] });
      seg(S, r.B, [r.B[0], 4.2], { color: alpha(C.blue, 0.65), width: 1, dash: [3, 3] });
      dot(S, ...r.B, { color: C.blue, r: 5 });
      dot(S, ...M, { color: C.gold, r: 5, ring: C.text });
      dot(S, ...r.G, { color: C.red, r: 6 });
      const gx = S.X(r.G[0]);
      const gy = S.Y(r.G[1]);
      drawHandle(S.ctx, gx, gy, C.red, 6);
      hold(gx, gy, (st, px, py) => {
        st.KG = Math.round(clamp(S.Y.invert(py), 0.3, 2.4) / 0.05) * 0.05;
      });
      label(S, 'G', r.G, { color: C.red, align: 'left', dx: 12, dy: -6 });
      label(S, 'B', r.B, { color: C.blue, align: 'right', dx: -10, dy: 8 });
      label(S, 'M', M, { color: C.gold, align: 'right', dx: -10, dy: 0 });
    } else {
      dot(S, ...r.G, { color: C.red, r: 5 });
      label(S, 'G', r.G, { color: C.red, align: 'left', dx: 8 });
    }

    // Right: righting arm GZ
    const angs = Array.from({ length: 61 }, (_, i) => i);
    const pts = angs.map((a) => [a, a === 0 ? 0 : rightingArm(state, (a * Math.PI) / 180).GZ]);
    const lo = Math.min(-0.3, ...pts.map((p) => p[1])) * 1.15;
    const hi = Math.max(0.3, ...pts.map((p) => p[1])) * 1.18;
    const P = plotIn(B, right, { lo: 0, hi: 60 }, { lo, hi }, { left: 46, right: 12, top: 20, bottom: 34 });
    axes(P, { xLabel: 'heel (°)', yLabel: 'GZ (m)', yFmt: (v) => (Math.abs(v) < 1e-6 ? '0' : Number(v.toFixed(2)).toString()) });
    seg(P, [0, 0], [60, 0], { color: alpha(C.text, 0.4), width: 1 });
    if (!blind) {
      line(P, pts, { color: c.stable ? C.green : C.red, width: 2.5 });
      const t = Math.min(26, 57.3 * Math.abs((hi * 0.6) / (Math.abs(c.GM) || 1)));
      seg(P, [0, 0], [t, (c.GM * t) / 57.3], { color: alpha(C.gold, 0.8), width: 1.5, dash: [4, 4] });
      label(P, `GM = ${fig(c.GM)} m`, [30, hi * 0.78], { color: C.gold });
    } else {
      label(P, 'hidden', [30, 0.05], { color: alpha(C.text, 0.5) });
    }
  },
  law() {
    return [String.raw`BM = \frac{I_{wp}}{V_{\text{sub}}}`, String.raw`GM = KB + BM - KG`];
  },
  liveRows(s, c) {
    return cells([
      ['draft', `${fig(c.d)} m`],
      ['KB', `${fig(c.KB)} m`],
      ['BM', `${fig(c.BM)} m`],
      ['KM', `${fig(c.KM)} m`],
      ['GM', `${fig(c.GM)} m`],
      ['state', c.stable ? 'stable' : 'capsizes'],
    ]);
  },
  readout(s, c) {
    return [
      kv('Mass / water density', `${BARGE.m / 1000} t in ${BARGE.rho} kg/m³`),
      kv('Draft d', `${fig(c.d)} m`),
      kv('KB (d/2)', `${fig(c.KB)} m`),
      kv('BM (b²/12d)', `${fig(c.BM)} m`),
      kv('Metacentre KM', `${fig(c.KM)} m`),
      kv('Metacentric height GM', `${fig(c.GM)} m (${c.stable ? 'upright' : 'unstable'})`),
      kv('Metacentric vs heeled slice gap', `${fig(c.gap)}`),
    ].join('');
  },
  coach(s, c) {
    return {
      title: c.stable ? 'Stable: M sits above G' : 'Unstable: M sits below G',
      body: `With b = ${fig(s.b)} m and KG = ${fig(s.KG)} m, GM = ${fig(c.GM)} m. A floating hull does not need G below B: a wide waterplane lifts M high above G.`,
    };
  },
});

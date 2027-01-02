import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, arrow, axes, dot, label, line, plotIn, sceneIn } from './diagram.js';
import { drawHandle, flatLab } from './flat.js';
import { clamp } from './widgets.js';
import { NET, curves, networkChecked } from '@flux/subjects/mechanics/pipenet.js';

/**
 * Network: pump feeding an upstairs shower through two parallel pipes A and B, with a shared trunk
 * and downstairs tap. Drag the gold pump handle vertically to change pump shut-off head H0.
 */
const SCENARIOS = [
  { id: 'shower', name: 'The shower alone', DB: 10, open: 0, H0: 45 },
  { id: 'tap', name: 'The tap half open', DB: 10, open: 0.5, H0: 45 },
  { id: 'wide', name: 'A wide bypass, 25 mm', DB: 25, open: 0, H0: 45 },
  { id: 'weak', name: 'A weak pump and the tap full open', DB: 10, open: 1, H0: 25 },
];

const params = (s) => ({ DB: s.DB / 1000, open: s.open, H0: s.H0 });
const lps = (Q) => `${fig(Q * 1000)} L/s`;
const pct = (x) => `${fig(100 * x)}%`;

function schematic(B, rect, state, c, { blind, hold }) {
  const S = sceneIn(B, rect, { x0: -0.9, x1: 8.6, y0: -2.1, y1: 3.6 }, 12);
  const big = Math.max(c.Q, 1e-6);
  const w = (Q) => 1.5 + 8 * Math.sqrt(Math.max(Q, 0) / big);
  const pipeLine = (pts, Q, color) => line(S, pts, { color: Q > 1e-7 && !blind ? color : alpha(C.muted, 0.4), width: blind ? 3 : w(Q) });
  line(S, [[-0.9, -1.6], [8.6, -1.6]], { color: alpha(C.muted, 0.5), width: 1 });
  pipeLine([[0, -1.5], [0, 0]], c.Q, C.teal);
  dot(S, 0, 0, { color: C.gold, r: 9, ring: C.text });
  label(S, 'pump', [0, 0], { color: C.gold, dy: -16 });
  pipeLine([[0, 0], [2.5, 0]], c.Q, C.teal);
  pipeLine([[2.5, 0], [3.5, 0]], c.Qs, C.teal);
  dot(S, 2.5, 0, { color: C.text, r: 3.5 });
  pipeLine([[2.5, 0], [2.5, -1.2]], c.Qt, C.blue);
  if (c.Qt > 1e-7 && !blind) arrow(S, [2.5, -1.2], -Math.PI / 2, 12, { color: C.blue, width: 1.8, head: 6 });
  pipeLine([[3.5, 0], [3.5, 0.9], [6.5, 0.9], [6.5, 0]], c.QA, C.green);
  pipeLine([[3.5, 0], [3.5, -0.9], [6.5, -0.9], [6.5, 0]], c.QB, C.pink);
  pipeLine([[6.5, 0], [7.5, 0], [7.5, 3.0]], c.Qs, C.teal);
  if (!blind) {
    label(S, `A: ${lps(c.QA)}`, [5, 0.9], { color: C.green, dy: -13 });
    label(S, `B: ${lps(c.QB)}`, [5, -0.9], { color: C.pink, dy: 14 });
    label(S, c.Qs > 1e-7 ? `shower ${lps(c.Qs)}` : 'dry', [7.5, 3.0], { color: c.Qs > 1e-7 ? C.teal : C.red, dy: -12, align: 'right', dx: 8 });
    label(S, state.open > 0 ? `tap ${lps(c.Qt)}` : 'tap shut', [2.5, -1.2], { color: C.blue, align: 'right', dx: -8 });
    const hx = S.X(0);
    const hy = S.Y(0);
    drawHandle(S.ctx, hx, hy, C.gold, 8);
    hold(hx, hy, (st, _px, py) => {
      st.H0 = Math.round(clamp(45 - (py - hy) * 0.25, 20, 60));
    });
  } else {
    label(S, 'flows hidden', [5, 0], { color: alpha(C.text, 0.5) });
  }
}

function curvePlot(B, rect, state, c) {
  const cv = curves(params(state));
  const P = plotIn(B, rect, { lo: 0, hi: NET.Qmax * 1000 }, { lo: 0, hi: 1.12 * state.H0 }, { left: 46, right: 14, top: 20, bottom: 34 });
  axes(P, { xLabel: 'pump Q (L/s)', yLabel: 'head (m)' });
  line(P, cv.map((p) => [p.Q * 1000, p.pump]), { color: C.gold, width: 2.2 });
  line(P, cv.filter((p) => p.system <= 1.12 * state.H0).map((p) => [p.Q * 1000, p.system]), { color: C.teal, width: 2.2 });
  dot(P, c.Q * 1000, c.Hpump, { color: C.pink, r: 5, ring: C.text });
}

export default flatLab({
  id: 'network',
  exam: 'u6',
  title: 'Network',
  hint: 'Drag the gold pump handle up or down to change shut-off head H₀, or open the tap to watch the shower fade.',
  gapLimit: 1e-8,
  scenarios: SCENARIOS,
  sliders: [
    { key: 'DB', label: 'Diameter of bypass B (mm)', min: 6, max: 25, step: 0.5 },
    { key: 'open', label: 'Tap opening (0 shut, 1 open)', min: 0, max: 1, step: 0.01 },
    { key: 'H0', label: 'Pump shut-off head (m)', min: 20, max: 60, step: 1 },
  ],
  tiny: `Water in copper; trunk 20 mm × 20 m, A 15 mm × 10 m, B 2 m, shower ${NET.zs} m above pump.`,
  sweep: () => ({ key: 'open', lo: 0, hi: 1 }),
  compute(state) {
    const r = networkChecked(params(state));
    return { ...r, n: undefined };
  },
  draw(B, state, c, opts) {
    const W = B.free.x1 - B.free.x0;
    const H = B.free.y1 - B.free.y0;
    const both = (W > 1.5 * H && W > 560) || H > 420;
    if (!both) {
      schematic(B, B.free, state, c, opts);
      return;
    }
    const a = { ...B.free, y1: B.free.y0 + 0.52 * H };
    const b = { ...B.free, y0: a.y1 };
    schematic(B, a, state, c, opts);
    if (!opts.blind) curvePlot(B, b, state, c);
  },
  law: () => [String.raw`h_\text{pump}(Q) = \Delta z + \sum h_L(Q)`, String.raw`\text{parallel: } h_{L,A} = h_{L,B}, \quad Q = Q_A + Q_B`],
  liveRows(state, c) {
    return [
      kv('Pump: flow and head', `${lps(c.Q)}, ${fig(c.Hpump)} m`),
      kv('Head at J, trunk loss', `${fig(c.HJ)} m, ${fig(c.trunkLoss)} m`),
      kv('Shower, tap', `${lps(c.Qs)}, ${lps(c.Qt)}`),
      kv('A share of shower flow', c.Qs > 0 ? pct(c.shareA) : '–'),
      kv('…by area / evenly', `${pct(c.areaShare)}, 50%`),
      kv('Shared loss across A and B', `${fig(c.hp)} m`),
      kv('Two solvers gap', c.gap.toExponential(0)),
    ].join('');
  },
  readout(state, c) {
    return cells([
      ['shower', lps(c.Qs)],
      ['tap', lps(c.Qt)],
      ['A share', c.Qs > 0 ? pct(c.shareA) : '–'],
      ['pump head', `${fig(c.Hpump)} m`],
    ]);
  },
  coach(state, c) {
    if (c.Qs <= 0) return { title: 'The shower runs dry', body: `Trunk loss pulls J down to ${fig(c.HJ)} m, below the shower (${NET.zs} m).` };
    if (state.open > 0) return { title: 'The tap starves the shower', body: `Tap pulls ${lps(c.Qt)} through J, leaving only ${lps(c.Qs)} for the shower.` };
    return { title: 'Parallel pipes match head losses', body: `A carries ${pct(c.shareA)} of ${lps(c.Qs)}, not the ${pct(c.areaShare)} its area suggests, because B is shorter.` };
  },
});

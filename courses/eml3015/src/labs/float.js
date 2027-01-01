/** Floating: whether a box barge rights itself. A tilted section checks the metacentre formula. */
import { floatChecked, rightingArm } from '@flux/subjects/mechanics/floating.js';
import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, INK, alpha, chart, dot, line, range, rect, scene, shaft, shape, surface } from './pic.js';

const { PI, cos, max, min, sin } = Math;

export default defineLab({
  id: 'float',
  exam: 'u2',
  title: 'Floating',
  hint: 'Drag G up the mast. Drag the side of the barge to widen it. Drag the graph to heel it.',
  gapLimit: 1e-8,
  knobs: [
    { key: 'b', label: 'Width of the barge (m)', min: 1, max: 5, step: 0.05 },
    { key: 'KG', label: 'Height of G above the keel (m)', min: 0.1, max: 2.4, step: 0.02 },
    { key: 'heel', label: 'Heel (°)', min: 0, max: 40, step: 1 },
  ],
  note: 'A box 6 m long with a mass of 12 t, in fresh water.',
  scenarios: [
    { id: 'wide', name: 'Wide barge, G well above B', b: 4, KG: 1.5, heel: 15 },
    { id: 'tall', name: '3 m wide, G at 1.6 m', b: 3, KG: 1.6, heel: 15 },
    { id: 'narrow', name: 'Narrow, G at 1 m', b: 1.5, KG: 1, heel: 15 },
    { id: 'ballast', name: 'Narrow, ballasted to 0.5 m', b: 1.5, KG: 0.5, heel: 15 },
  ],
  sweep: () => ({ key: 'KG', lo: 0.1, hi: 2.4 }),
  compute(state) {
    return floatChecked(state);
  },
  paint(B, s, c) {
    const [a, b] = B.split(0.54, 0.56);
    const phi = (max(s.heel, 0.5) * PI) / 180;
    const r = rightingArm(s, B.blind ? 0.001 : phi);
    const S = scene(B, a, { x0: -3.4, x1: 3.4, y0: -1.9, y1: 3.6 });
    const [L, R] = [S.x(a.x0 + 3), S.x(a.x1 - 3)];
    rect(S, L, S.y(a.y1 - 3), R, r.wl, alpha(C.blue, 0.16));
    shape(S, r.sec, '#3a3c43', C.text, 2);
    shape(S, r.sub, alpha(C.blue, 0.35));
    surface(S, L, R, r.wl, { mark: L + 0.5 });
    const t = B.blind ? 0 : phi;
    const up = (k) => [-k * sin(t), k * cos(t)];
    line(S, [[0, 0], up(3.2)], { color: INK.ghost, width: 1, dash: [4, 4] });
    dot(S, r.G, { color: C.red });
    B.say(S, 'G', r.G, { color: C.red, side: 'l', d: 11, bold: true });
    if (!B.blind) {
      dot(S, r.B, { color: C.blue });
      B.say(S, 'B', r.B, { color: C.blue, side: 'b', bold: true });
      const M = up(min(c.KM, 3.3));
      dot(S, M, { color: C.gold });
      B.say(S, c.KM > 3.3 ? 'M, higher up' : 'M', M, { color: C.gold, side: 'l', d: 10, bold: true });
      // Weight down through G, buoyancy up through B.
      const k = B.small ? 26 : 50;
      shaft(B.ctx, S.X(r.G[0]), S.Y(r.G[1]), S.X(r.G[0]), S.Y(r.G[1]) + k, C.red, 3);
      shaft(B.ctx, S.X(r.B[0]), S.Y(r.B[1]), S.X(r.B[0]), S.Y(r.B[1]) - k, C.blue, 3);
      B.text(r.GZ > 0 ? 'turns it back' : 'tips it over', a.x0 + 6, a.y0 + 12, { color: r.GZ > 0 ? C.green : C.red, side: 'r', d: 0, bold: true, within: a });
    }
    B.say(S, `${fig(s.b)} m wide`, [0, S.y(a.y1 - 3)], { color: C.muted, side: 't', d: 3 });
    const side = [(s.b / 2) * cos(t) - 2.1 * sin(t), (s.b / 2) * sin(t) + 2.1 * cos(t)];
    B.bead(S.X(side[0]), S.Y(side[1]), (x, y, st) => { st.b = 2 * (S.x(x) * cos(t) + S.y(y) * sin(t)); });
    B.bead(S.X(r.G[0]), S.Y(r.G[1]), (x, y, st) => { st.KG = -S.x(x) * sin(t) + S.y(y) * cos(t); });

    const at = (deg) => (deg ? rightingArm(s, (deg * PI) / 180).GZ : 0);
    const P = chart(B, b, { lo: 0, hi: 40, label: 'heel (°)' }, { lo: -0.6, hi: 1, label: 'righting arm (m)' });
    line(P, [[0, 0], [40, 0]], { color: INK.ghost, width: 1 });
    if (B.blind) return;
    line(P, range(0, 40, 40).map((d) => [d, at(d)]), { color: c.stable ? C.green : C.red, width: 2.5 });
    const k = PI / 180;
    line(P, [[0, 0], [40, c.GM * k * 40]], { color: alpha(C.gold, 0.8), width: 1.3, dash: [5, 4] });
    B.say(P, 'first slope is GM', [22, c.GM * k * 22], { color: C.gold, side: c.GM > 0 ? 't' : 'b', d: 12, opt: true });
    B.bead(P.X(s.heel), P.Y(at(s.heel)), (x, y, st) => { st.heel = P.x(x); });
  },
  law: () => [String.raw`\overline{BM} = \frac{I_\text{wp}}{V_\text{sub}} = \frac{b^2}{12\,d}`, String.raw`\overline{GM} = \overline{KB} + \overline{BM} - \overline{KG} > 0\ \text{(stable)}`],
  liveRows(state, c) {
    return [
      kv('Draft', `${fig(c.d)} m`),
      kv('KB, BM, KM', `${fig(c.KB)}, ${fig(c.BM)}, ${fig(c.KM)} m`),
      kv('KG', `${fig(state.KG)} m`),
      kv('GM', `${fig(c.GM)} m, ${c.stable ? 'stable' : 'unstable'}`),
      kv('Formula against the tilted section', c.gap.toExponential(0)),
    ].join('');
  },
  readout(state, c) {
    return cells([['GM', `${fig(c.GM)} m`], ['KM', `${fig(c.KM)} m`], ['KG', `${fig(state.KG)} m`], ['upright', c.stable ? 'stable' : 'capsizes']]);
  },
  coach(state, c) {
    const leavesOut = String.raw`<b>What the model leaves out.</b> Liquid sloshing inside a hull shifts G as it heels, the free-surface effect, which lowers the effective GM; and at large angles the deck edge goes under and the righting arm falls.`;
    if (!c.stable) return { title: 'M below G: it capsizes', body: `The metacentre is ${fig(c.KM)} m above the keel, below G at ${fig(state.KG)} m: GM = ${fig(c.GM)} m. Heeled, the buoyancy acts on the wrong side of G and turns it further. Widen the barge or lower the weight. ${leavesOut}` };
    if (state.KG > c.KB) return { title: 'G above B, and still stable', body: `G sits ${fig(state.KG - c.KB)} m above B, but heeling swings B toward the low side so far that the metacentre is at ${fig(c.KM)} m: GM = ${fig(c.GM)} m. That is how every ship floats. ${leavesOut}` };
    return { title: 'Stable, with G below B', body: `G is below B, so the barge rights itself whatever its width: GM = ${fig(c.GM)} m. ${leavesOut}` };
  },
});

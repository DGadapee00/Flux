/** A wall that curves into the floor through a quarter circle: the force sideways and the force down. Slices of the arc check both. */
import { roundWall } from '@flux/subjects/mechanics/fluid-rest.js';
import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, INK, alpha, chart, dot, line, measure, range, scene, shaft, shape, surface } from './pic.js';

const { PI, cos, sin } = Math;
const calc = (s) => roundWall({ rho: 998, d: s.d, R: s.R, b: s.b });

export default defineLab({
  id: 'round-wall',
  exam: 'u2',
  title: 'Curved wall',
  hint: 'Drag the water level up and down. Drag the middle of the curve to change its radius.',
  gapLimit: 1e-6,
  knobs: [
    { key: 'd', label: 'Water above the curve (m)', min: 0, max: 5, step: 0.05 },
    { key: 'R', label: 'Radius of the curve (m)', min: 0.3, max: 3, step: 0.05 },
    { key: 'b', label: 'Length into the page (m)', min: 1, max: 10, step: 0.5 },
  ],
  scenarios: [
    { id: 'tank', name: 'A tank 3 m deep with a 1 m curve', d: 2, R: 1, b: 1 },
    { id: 'pool', name: 'A skate bowl filled to its rim', d: 0, R: 2, b: 4 },
    { id: 'dam', name: 'The foot of a dam', d: 5, R: 2.5, b: 10 },
  ],
  sweep: () => ({ key: 'd', lo: 0, hi: 5 }),
  compute: calc,
  paint(B, s, c) {
    const [a, b] = B.split(0.56, 0.58);
    const S = scene(B, a, { x0: -1.2, x1: 5.6, y0: -0.9, y1: 8.4 }, { align: 1 });
    // The wall is on the left. The curve runs from the wall at height R to the floor at x = R.
    const arc = range(PI, 1.5 * PI, 30).map((t) => [s.R + s.R * cos(t), s.R + s.R * sin(t)]);
    const right = S.x(a.x1 - 3);
    const top = s.R + s.d;
    const high = S.y(a.y0 + 4);
    shape(S, [[0, top], ...arc, [right, 0], [right, top]], INK.water);
    shape(S, [[0, high], ...arc, [right, 0], [right, -0.5], [-0.5, -0.5], [-0.5, high]], '#3a3c43', INK.wall, 1);
    surface(S, 0, right, top, { mark: right * 0.8 });
    if (!B.blind) {
      // The block of water that stands on the curve, and the curve's upright shadow.
      shape(S, [[0, top], ...arc, [s.R, top]], alpha(C.gold, 0.16), alpha(C.gold, 0.6), 1);
      line(S, [[s.R, 0], [s.R, s.R]], { color: C.teal, width: 3 });
      for (const t of range(PI + 0.12, 1.5 * PI - 0.12, 5)) {
        const len = ((B.small ? 20 : 34) * (s.d - s.R * sin(t))) / (s.d + s.R);
        const [x, y] = [S.X(s.R + s.R * cos(t)), S.Y(s.R + s.R * sin(t))];
        shaft(B.ctx, x - len * cos(t), y + len * sin(t), x, y, alpha(C.teal, 0.8), 1.5);
      }
      const t = PI + (c.angle * PI) / 180;
      const [x, y] = [S.X(s.R + s.R * cos(t)), S.Y(s.R + s.R * sin(t))];
      const L = B.small ? 36 : 62;
      shaft(B.ctx, x, y, x + L * cos(t), y - L * sin(t), C.red, 3.5);
      B.text(`${fig(c.F / 1000)} kN`, x + L * cos(t), y - L * sin(t), { color: C.red, side: 'l', bold: true, within: a });
    }
    line(S, arc, { color: C.gold, width: 4 });
    const q = [s.R - s.R * cos(PI / 4), s.R - s.R * sin(PI / 4)];
    measure(S, [s.R, s.R], [0, s.R], `${fig(s.R)} m`, { side: 't', color: C.gold });
    if (s.d > 0.3) measure(S, [right * 0.62, s.R], [right * 0.62, top], `${fig(s.d)} m`, { side: 'r' });
    B.bead(S.X(right * 0.45), S.Y(top), (x, y, st) => { st.d = S.y(y) - st.R; });
    B.bead(S.X(q[0]), S.Y(q[1]), (x, y, st) => { st.R = Math.max(S.x(x), S.y(y), 0) / (1 - cos(PI / 4)); });

    const all = range(0, 5, 20).map((d) => [d, calc({ ...s, d })]);
    const hi = Math.max(all[20][1].FH, all[20][1].FV) / 1000;
    const P = chart(B, b, { lo: 0, hi: 5, label: 'water above the curve (m)' }, { lo: 0, hi: hi * 1.08, label: 'force on the curve (kN)' });
    if (B.blind) return;
    line(P, all.map(([d, r]) => [d, r.FH / 1000]), { color: C.teal, width: 2.5 });
    line(P, all.map(([d, r]) => [d, r.FV / 1000]), { color: C.gold, width: 2.5, dash: [6, 4] });
    dot(P, [s.d, c.FH / 1000], { color: C.teal });
    dot(P, [s.d, c.FV / 1000], { color: C.gold });
    B.say(P, 'down', [3.4, calc({ ...s, d: 3.4 }).FV / 1000], { color: C.gold, side: 'tl', opt: true });
    B.say(P, 'sideways', [3.4, calc({ ...s, d: 3.4 }).FH / 1000], { color: C.teal, side: 'br', opt: true });
  },
  law: () => [String.raw`F_H = \rho g\,h_c\,A_\text{upright}`, String.raw`F_V = \rho g\,\mathcal V_\text{above}`, String.raw`F = \sqrt{F_H^2 + F_V^2}`],
  liveRows: (s, c) => [
    kv('Sideways, on the upright shadow', `${fig(c.FH / 1000)} kN`),
    kv('Down, the weight of water above', `${fig(c.FV / 1000)} kN`),
    kv('Both together', `${fig(c.F / 1000)} kN`),
    kv('Angle below level', `${fig(c.angle)}°`),
    kv('Closed form against slices', c.gap.toExponential(0)),
  ].join(''),
  readout: (s, c) => cells([['sideways', `${fig(c.FH / 1000)} kN`], ['down', `${fig(c.FV / 1000)} kN`], ['total', `${fig(c.F / 1000)} kN`], ['below level', `${fig(c.angle)}°`]]),
  coach(s, c) {
    const out = '<b>What the model leaves out.</b> The water is still, and the air pushes the same on both faces of the wall.';
    if (s.d === 0) return { title: 'Filled to the rim', body: `The sideways force is the one on a flat wall ${fig(s.R)} m tall. The water above the curve is a full quarter circle, which weighs π/2 times as much as that force. ${out}` };
    return { title: 'Split it into two easy forces', body: `Sideways, the curve feels what its upright shadow would: ${fig(c.FH / 1000)} kN. Downward, it carries the water that stands on it: ${fig(c.FV / 1000)} kN. Every push points through the centre of the circle, so the total does too. ${out}` };
  },
  predictions: [
    { id: 'rw-rise', scenario: 'pool', ask: 'Raise the water 1 m above the rim of the 2 m curve. Which force grows by the larger factor?', apply(s) { s.d = 1; }, watch: [{ id: 'h', label: 'the sideways force', get: (c) => c.FH }, { id: 'v', label: 'the force down', get: (c) => c.FV }], mode: 'factor', factors: [1.64, 2, 3], expect: { h: 2, v: 1.64 }, why: 'The centroid of the shadow goes from 1 m deep to 2 m, so the sideways force doubles. The water above was a quarter circle of area π. It gains 2 m² and grows by 1.64.' },
    { id: 'rw-long', scenario: 'tank', ask: 'Make the wall twice as long into the page. Does the angle of the total force change?', apply(s) { s.b = 2; }, watch: [{ id: 'a', label: 'the angle', get: (c) => c.angle }], mode: 'dir', expect: { a: 'same' }, why: 'Both forces double, so their ratio stays.' },
  ],
});

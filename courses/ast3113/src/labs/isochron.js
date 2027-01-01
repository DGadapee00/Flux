/** The age of a rock. Four minerals of one rock, and the line they lie on. Drag any of them to age the rock. */
import { LAMBDA, isochron } from '@flux/subjects/physics/planets/surface.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, line } from './diagram.js';
import { flatLab } from './flat.js';
import { amount, bead, chart, clamp, halves, middle, mix, rgba, trace, words } from './paint.js';

const { expm1, log1p, min, max } = Math;
const AGES = [0, 4.57];
const NAMES = ['A', 'B', 'C', 'D'];
/** Four patches that fill a slab, on a 10 × 10 square. */
const PATCH = [[[0.4, 0.6], [5.1, 0.2], [4.6, 3.1], [3.2, 5], [0.2, 4.4]], [[5.1, 0.2], [9.7, 0.8], [9.8, 5.6], [6.3, 4.9], [4.6, 3.1]], [[0.2, 4.4], [3.2, 5], [4.6, 3.1], [6.3, 4.9], [5.2, 9.7], [0.6, 9.2]], [[6.3, 4.9], [9.8, 5.6], [9.4, 9.4], [5.2, 9.7]]];
const HEART = [[2.5, 2.5], [7.2, 2.7], [3.1, 7], [7.7, 7.5]];
const four = (y) => y.toFixed(4);

export default flatLab({
  id: 'isochron',
  exam: 'u3',
  title: 'The age of a rock',
  hint: 'Drag any of the four minerals up or down. They age together.',
  sliders: [
    { key: 'T', label: 'Time since it set hard (billion years)', min: AGES[0], max: AGES[1], step: 0.01 },
    { key: 'start', label: 'Strontium ratio at the start', min: 0.698, max: 0.72, step: 0.0001 },
  ],
  scenarios: [
    { id: 'meteorite', name: 'A stony meteorite', T: 4.55, start: 0.699, rich: 1.5 },
    { id: 'moon', name: 'Lava from the Sea of Tranquility', T: 3.6, start: 0.6993, rich: 0.3 },
    { id: 'granite', name: 'A young granite', T: 0.3, start: 0.708, rich: 12 },
    { id: 'fresh', name: 'The same granite on its first day', T: 0, start: 0.708, rich: 12 },
  ],
  tiny: 'The four minerals are made up, in ranges that real rocks show. Each dashed track is what one mineral does as it ages.',
  compute: (s) => isochron(s),
  predictions: [
    { id: 'iso-start', scenario: 'moon', ask: 'Suppose the melt began with a little more strontium-87. What happens to the slope of the line?', apply(s) { s.start = 0.705; }, watch: [{ id: 'm', label: 'Slope', get: (c) => c.slope }], expect: { m: 'same' }, why: 'Every mineral starts higher by the same amount. The whole line moves up and keeps its tilt. So you need not know the starting mix. The line tells you.' },
    { id: 'iso-age', scenario: 'moon', ask: 'Make the rock about half as old. By what factor does the slope change?', apply(s) { s.T = 1.825; }, watch: [{ id: 'm', label: 'Slope', get: (c) => c.slope }], mode: 'factor', factors: [0.1, 0.25, 0.5, 1], expect: { m: 0.5 }, why: 'Rubidium-87 has a half-life of 49 billion years. Over the age of any rock almost none has gone, so the slope grows nearly in step with time.' },
  ],
  draw(B, s, c, { blind, hold }) {
    const { ctx } = B;
    const [left, right, slim] = halves(B.free, 0.44, 0.36);
    const [cx, my] = middle(left);
    const side = min(left.x1 - left.x0 - 10, left.y1 - left.y0 - 46);
    const at = ([x, y]) => [cx - side / 2 + (x * side) / 10, my - side / 2 - 4 + (y * side) / 10];
    const top = s.start + s.rich * expm1(LAMBDA * AGES[1]) * 1.06;
    PATCH.forEach((p, i) => {
      const t = blind ? 0.25 : (c.grains[i][1] - s.start) / (top - s.start);
      const pts = p.map(at);
      trace(ctx, [...pts, pts[0]], '#0e0f12', 2.5, [], rgba(mix([96, 108, 132], [226, 92, 178], t)));
      words(ctx, NAMES[i], ...at(HEART[i]), { bold: true, edge: '#0e0f12' });
    });
    words(ctx, slim ? 'one rock' : 'one rock, four minerals', cx, at([5, 10])[1] + 16, { color: C.muted });
    if (blind) return;
    if (!slim) words(ctx, 'pinker: more strontium-87', cx, at([5, 0])[1] - 12, { color: C.pink });
    const xs = { 0.3: [0, 0.1, 0.2, 0.3], 1.5: [0, 0.5, 1, 1.5], 12: [0, 4, 8, 12] }[s.rich];
    const lo = s.start - (top - s.start) * 0.08;
    const mid = (s.start + top) / 2;
    const P = chart(B, right, { lo: 0, hi: s.rich * 1.08, ticks: xs, label: slim ? 'Rb-87 ÷ Sr-86' : 'Rubidium-87 ÷ strontium-86' }, { lo, hi: top, ticks: [s.start, mid].map((v) => [v, v.toFixed(3)]), label: slim ? 'Sr-87 ÷ Sr-86' : 'Strontium-87 ÷ strontium-86' });
    line(P, [[0, s.start], [s.rich * 1.06, s.start]], { color: alpha(C.muted, 0.8), width: 1.5, dash: [4, 4] });
    line(P, [[0, s.start], [s.rich * 1.06, s.start + s.rich * 1.06 * c.slope]], { color: C.yellow, width: 2.2 });
    c.grains.forEach(([x, y], i) => {
      const full = s.start + x * expm1(LAMBDA * AGES[1]);
      trace(ctx, [[P.X(x), P.Y(s.start)], [P.X(x), P.Y(full)]], alpha(C.pink, 0.45), 1.3, [2, 4]);
      bead(ctx, P.X(x), P.Y(y), slim ? 5 : 7);
      words(ctx, NAMES[i], P.X(x) - (slim ? 11 : 14), P.Y(y) - (slim ? 9 : 11), { bold: true, edge: '#0e0f12' });
      if (i) hold(P.X(x), P.Y(y), (st, px, py) => { st.T = clamp(log1p(max(0, P.Y.invert(py) - st.start) / x) / LAMBDA, ...AGES); });
    });
  },
  law: () => [String.raw`y=y_0+x\left(e^{\lambda t}-1\right)`, String.raw`t=\frac{\ln(1+\text{slope})}{\lambda}`],
  liveRows: (s, c) => kv('Slope of the line', amount(c.slope)) + kv('Age from the slope', c.T < 0.005 ? 'none yet' : `${amount(c.age)} billion years`) + kv('Line meets the axis at', four(c.cut)) + kv('Rubidium-87 still left', `${amount(100 * c.left)}%`),
  readout: (s, c) => cells([['Age', c.T < 0.005 ? 'new' : `${amount(c.T)} Gyr`], ['Slope', c.slope < 1e-6 ? '0' : amount(c.slope)], ['Start ratio', four(c.start)], ['Mineral D now', four(c.grains[3][1])]]),
  coach(s, c) {
    if (c.T < 0.02) return { title: 'A flat line', body: 'In the melt the two kinds of strontium were well mixed, and crystals cannot tell them apart. So every mineral starts at the same height. Some take in more rubidium than others.' };
    if (c.T > 4.4) return { title: 'As old as the Solar System', body: 'Meteorites give lines this steep, and nothing found so far is much steeper. This is how we know when the planets formed.' };
    if (s.rich > 5) return { title: 'Rich in rubidium', body: 'This rock holds much more rubidium than strontium. So even a short time shows up, and a young rock can be dated well.' };
    return { title: 'The line tilts as the rock ages', body: 'A mineral with more rubidium gains more strontium-87. The points stay on one line, and its slope is the clock. If the rock is melted again, the strontium mixes and the clock starts over.' };
  },
});

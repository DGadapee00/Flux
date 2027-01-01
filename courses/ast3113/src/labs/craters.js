/** A plain that collects craters. The learner drags its age and the size of crater that is worth counting. */
import { FIELD, craters, plain } from '@flux/subjects/physics/planets/surface.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, line } from './diagram.js';
import { flatLab } from './flat.js';
import { amount, bead, chart, clamp, halves, middle, ring, words, within } from './paint.js';

const { min, hypot, round, PI } = Math;
const AGES = [0.1, 4.1];
const SIZES = [1, 12];
const CURVE = Array.from({ length: 81 }, (_, i) => AGES[0] + (i * (AGES[1] - AGES[0])) / 80);
const old = (T) => (T < 1 ? `${round(T * 1000)} million years` : `${amount(T)} billion years`);
const many = (n) => (n < 10 ? amount(n, 2) : amount(n));

export default flatLab({
  id: 'craters',
  exam: 'u3',
  title: 'Craters as a clock',
  hint: 'Drag the yellow bead to age the plain. Drag the blue ring to choose which craters count.',
  sliders: [
    { key: 'T', label: 'Age of the plain (billion years)', min: AGES[0], max: AGES[1], step: 0.01 },
    { key: 'D', label: 'Count craters at least this wide (km)', min: SIZES[0], max: SIZES[1], step: 0.1 },
  ],
  scenarios: [
    { id: 'tranquil', name: 'Sea of Tranquility, 3.6 billion years', T: 3.6, D: 1 },
    { id: 'late', name: 'A young lava plain, 2.0 billion years', T: 2, D: 1 },
    { id: 'old', name: 'Old highlands, 4.1 billion years', T: 4.1, D: 3 },
    { id: 'venus', name: 'As young as Venus, 0.5 billion years', T: 0.5, D: 1 },
  ],
  tiny: 'The plain is 100 km on a side. The rate is the Moon’s. Each crater’s place is random, and the same each time.',
  compute: (s) => plain(s),
  predictions: [
    { id: 'craters-half', scenario: 'late', ask: 'Let this plain be half as old. What happens to the number of craters?', apply(s) { s.T = 1; }, watch: [{ id: 'n', label: 'Craters', get: (c) => c.n }], mode: 'factor', factors: [0.1, 0.25, 0.5, 1], expect: { n: 0.5 }, why: 'For the last three billion years rocks have fallen at a nearly steady rate. Half the time gives half the craters.' },
    { id: 'craters-early', scenario: 'tranquil', ask: 'Now go back a little, from 3.6 to about 3.9 billion years. What happens to the number?', apply(s) { s.T = 3.903; }, watch: [{ id: 'n', label: 'Craters', get: (c) => c.n }], mode: 'factor', factors: [1.1, 2, 5, 20], expect: { n: 5 }, why: 'Early on, far more rocks were flying about. Three hundred million extra years in that storm gave five times the craters.' },
  ],
  draw(B, s, c, { blind, hold }) {
    const { ctx } = B;
    const [left, right, slim] = halves(B.free, 0.55, 0.53);
    const [cx, my] = middle(left);
    const side = min(left.x1 - left.x0 - 8, left.y1 - left.y0 - 40);
    const x0 = cx - side / 2;
    const y0 = my - side / 2 - 8;
    const box = { x0, y0, x1: x0 + side, y1: y0 + side };
    const k = side / 100;
    ctx.fillStyle = '#4a4844'; ctx.fillRect(x0, y0, side, side);
    const undo = within(ctx, box);
    for (const [x, y, d] of FIELD.slice(0, blind ? 9 : c.born)) {
      const r = (k * d) / 2;
      const px = x0 + k * x;
      const py = y0 + k * y;
      const counts = !blind && d >= s.D;
      ctx.beginPath(); ctx.arc(px, py, r, 0, 2 * PI); ctx.fillStyle = '#35332f'; ctx.fill();
      if (r > 2.5) { ctx.beginPath(); ctx.arc(px + r * 0.12, py + r * 0.12, r * 0.78, 0, 2 * PI); ctx.fillStyle = '#57544e'; ctx.fill(); }
      ctx.lineWidth = r > 4 ? 1.5 : 0.9; ctx.strokeStyle = counts ? alpha(C.teal, 0.95) : '#8a867d';
      ctx.beginPath(); ctx.arc(px, py, r, 0, 2 * PI); ctx.stroke();
    }
    undo();
    words(ctx, blind ? 'a plain on the Moon' : slim ? `${c.seen} counted` : `${c.seen} craters at least ${amount(s.D)} km wide`, cx, y0 + side + 15, { color: blind ? C.muted : C.teal, bold: !blind });
    if (blind) return;
    // The gauge: a ring as wide as the smallest crater that counts, drawn larger than life.
    const gx = x0 + side * 0.5;
    const gy = y0 + side * 0.5;
    const grow = slim ? 5 : 6;
    const reach = (side * s.D * grow) / 200;
    ring(ctx, gx, gy, reach, C.blue, [5, 4], 2);
    ring(ctx, gx + reach, gy, 6, C.yellow, [], 2);
    hold(gx + reach, gy, (st, px, py) => { st.D = clamp((hypot(px - gx, py - gy) * 200) / (side * grow), ...SIZES); }, 40);
    const P = chart(B, right, { lo: 0, hi: 4.2, ticks: [0, 1, 2, 3, 4], label: slim ? 'Age, Gyr' : 'Age, billion years' }, { lo: 0.01, hi: 3000, log: true, ticks: [[0.1, '0.1'], [1, '1'], [10, '10'], [100, '100'], [1000, '1000']], label: slim ? 'Craters' : 'Craters on the plain' });
    line(P, CURVE.map((T) => [T, 1e4 * craters(T, s.D)]), { color: C.teal, width: 2.5 });
    bead(ctx, P.X(s.T), P.Y(c.count));
    hold(P.X(s.T), P.Y(c.count), (st, px) => { st.T = clamp(P.X.invert(px), ...AGES); });
  },
  law: () => [String.raw`N(\ge D)\propto\frac{1}{D^2}`, String.raw`\text{old plains: } N\approx 8.4\,T`],
  liveRows: (s, c) => kv('Age', old(c.T)) + kv('Craters expected', many(c.count)) + kv('Craters in the picture', String(c.seen)) + kv('Rate then, against now', `${amount(c.older, 2)} ×`),
  readout: (s, c) => cells([['Age', c.T < 1 ? `${round(c.T * 1000)} Myr` : `${amount(c.T)} Gyr`], ['Counting', `over ${amount(c.D)} km`], ['Expected', many(c.count)], ['Counted', String(c.seen)]]),
  coach(s, c) {
    if (c.count < 10) return { title: 'Too few to trust', body: 'With a handful of craters, one more or less changes the age a lot. Count smaller ones, or look at a wider piece of ground.' };
    if (s.T > 3.85) return { title: 'In the early storm', body: 'Craters came hundreds of times faster than today. A small step in age makes a big change in the count, so old surfaces are dated well. Here new craters also begin to wipe out old ones.' };
    if (s.T < 3.2) return { title: 'A steady rain', body: 'The count grows in step with the age. Twice the craters means twice the age.' };
    return { title: 'The curve turns up', body: 'The plain caught the end of the early storm. The dates that fix this curve come from rocks that Apollo crews brought home.' };
  },
});

/** A glowing ball of gas. The learner drags its rim, or the density, and sees a hot star's light used up. */
import { bubble, stromgren } from '@flux/subjects/physics/galaxy-gas.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, begin, dot, line } from './diagram.js';
import { makeLab } from './make.js';
import { amount, bead, calm, clamp, disc, fits, graph, halves, inside, middle, percent, ring, seeded, slim, suns, tenths, words } from './sky.js';

const u = seeded(11);
const ATOMS = Array.from({ length: 420 }, () => [2 * u() - 1, 2 * u() - 1]);
const pc = (x) => `${amount(x)} pc`;
/** Pixels per parsec: a window that holds the full ball in steps of two, and a drag keeps the one it began with. */
const windowFor = (full) => 2 ** Math.ceil(Math.log2(full * 1.15));

export default makeLab({
  id: 'bubble', exam: 'u2', title: 'The glow round a hot star',
  hint: 'Drag the rim of the glow to change the star. Drag the bead on the graph to change the gas.',
  sliders: [
    { key: 'logQ', label: 'Ultraviolet photons each second', min: 47, max: 50.5, step: 0.02, log: true },
    { key: 'logn', label: 'Gas (atoms per cm³)', min: 0, max: 4, step: 0.02, log: true },
    { key: 'age', label: 'Time since the star lit (in catch times)', min: 0.02, max: 6, step: 0.02 },
  ],
  scenarios: [
    { id: 'hot', name: 'A hot O star in a cloud', logQ: 49, logn: 2, age: 6 },
    { id: 'dense', name: 'The same star in dense gas', logQ: 49, logn: 3, age: 6 },
    { id: 'thin', name: 'The same star in thin gas', logQ: 49, logn: 0, age: 6 },
    { id: 'cool', name: 'A cooler B star', logQ: 47.5, logn: 2, age: 6 },
    { id: 'young', name: 'The star has only now lit up', logQ: 49, logn: 2, age: 0.1 },
  ],
  tiny: 'A catch time is how long a free electron waits before a proton catches it. The gas here is even and does not move.',
  play: 'Light the star',
  compute: bubble,
  gapLimit: 1e-3,
  tick(dt, s) {
    if (s.age >= 6) s.age = 0.02;
    s.age = calm() ? 6 : Math.min(6, s.age + dt * 1.2);
    if (s.age >= 6) s.anim = false;
    return true;
  },
  predictions: [
    { id: 'bubble-n', scenario: 'hot', ask: 'The gas round the star is 8 times as dense. By what factor does the size of the glow change?', apply(s) { s.logn += Math.log10(8); }, watch: [{ id: 'r', label: 'radius of the glow', get: (c) => c.R }], mode: 'factor', factors: [0.125, 0.25, 0.5, 2], expect: { r: 0.25 }, why: 'Catching needs a proton and an electron to meet, so it goes as density squared. 8² is 64 times as many catches in each bit of space. The volume falls 64 times and the radius 4 times.' },
    { id: 'bubble-q', scenario: 'hot', ask: 'The star gives 8 times as many ultraviolet photons. By what factor does the size of the glow change?', apply(s) { s.logQ += Math.log10(8); }, watch: [{ id: 'r', label: 'radius of the glow', get: (c) => c.R }], mode: 'factor', factors: [1, 2, 2.8, 8], expect: { r: 2 }, why: 'Eight times the photons can hold eight times the volume ionized. That is twice the radius.' },
  ],
  draw(canvas, s, c, blind) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = blind ? [free, free] : halves(free, 0.54, 0.55);
    const mid = middle(left);
    const W = s.win && c.full <= 1.2 * s.win && c.full > s.win / 6 ? s.win : windowFor(c.full);
    const k = fits(left, 12) / W;
    const r = blind ? 0 : c.R * k;
    const half = [(left.x1 - left.x0) / 2, (left.y1 - left.y0) / 2];
    inside(ctx, left, () => {
      if (!blind && r > 1) {
        const g = ctx.createRadialGradient(...mid, 0, ...mid, r);
        g.addColorStop(0, 'rgba(255, 130, 150, 0.45)'); g.addColorStop(0.85, 'rgba(235, 80, 110, 0.34)'); g.addColorStop(1, 'rgba(235, 80, 110, 0.05)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(...mid, r, 0, 7); ctx.fill();
      }
      const show = blind ? 200 : 90 + s.logn * 80;
      ATOMS.slice(0, show).forEach(([a, b]) => {
        const [x, y] = [mid[0] + a * half[0], mid[1] + b * half[1]];
        const lit = Math.hypot(x - mid[0], y - mid[1]) < r;
        ctx.fillStyle = lit ? '#ffb3c0' : 'rgba(150, 165, 190, 0.55)';
        ctx.beginPath(); ctx.arc(x, y, lit ? 1.5 : 1.8, 0, 7); ctx.fill();
      });
      disc(ctx, ...mid, 7, [170, 205, 255]);
      if (blind) { words(ctx, 'hot star', mid[0], mid[1] + 20, { edge: '#121316' }); words(ctx, 'hydrogen atoms', mid[0], left.y1 - 12, { color: C.muted, edge: '#121316', within: left }); return; }
      if (s.age < 5) ring(ctx, ...mid, c.full * k, alpha(C.text, 0.5), [4, 5]);
      ring(ctx, ...mid, r, '#ff8fa3', [], 2);
      bead(ctx, mid[0] + r, mid[1]);
      words(ctx, pc(c.R), mid[0] + r + (r > 70 ? -16 : 16), mid[1] + (r > 70 ? -16 : 0), { bold: true, color: C.yellow, align: r > 70 ? 'right' : 'left', edge: '#121316', within: left });
      words(ctx, slim(left) ? 'neutral gas' : 'neutral hydrogen, dark', left.x1 - 8, left.y1 - 12, { color: C.muted, align: 'right', edge: '#121316', within: left });
    });
    if (blind) return [];
    const P = graph(B, right, { lo: 1, hi: 1e4, log: true }, { lo: 0.05, hi: 300, log: true }, { xLabel: slim(right) ? 'atoms per cm³' : 'gas, atoms per cm³', yLabel: 'full size, pc', xFmt: (v) => (slim(right) && Math.round(Math.log10(v)) % 2 ? '' : tenths(v)), yFmt: (v) => ([0.1, 1, 10, 100].includes(Number(v.toPrecision(2))) ? amount(v) : ''), pad: slim(right) ? { left: 34 } : {} });
    line(P, [[1, stromgren(c.Q, 1)], [1e4, stromgren(c.Q, 1e4)]], { color: '#ff8fa3', width: 2.5 });
    dot(P, c.n, c.full, { color: C.yellow, r: 7, ring: alpha(C.yellow, 0.5) });
    return [
      { id: 'rim', x: mid[0] + r, y: mid[1], r: 34, far: (x, y) => Math.min(Math.hypot(x - mid[0] - r, y - mid[1]), Math.abs(Math.hypot(x - mid[0], y - mid[1]) - r) + 12), move(st, x, y) { const R = clamp(Math.hypot(x - mid[0], y - mid[1]) / k, W / 5.5, W * 1.05); st.win = W; st.logQ = clamp(st.logQ + 3 * Math.log10(R / c.R), 47, 50.5); c.R = bubble(st).R; } },
      { id: 'gas', x: P.X(c.n), y: P.Y(c.full), r: 32, move(st, x) { st.logn = clamp(4 * (x - P.box.x0) / (P.box.x1 - P.box.x0), 0, 4); } },
    ];
  },
  law: () => [String.raw`Q = \tfrac43\pi R^3\,n^2\alpha`, String.raw`t = \frac{1}{n\alpha}`],
  liveRows: (s, c) => kv('Glowing now, out to', pc(c.R)) + kv('Full size', pc(c.full)) + kv('Gas that glows', suns(c.mass)) + kv('An electron stays free for', `${amount(c.trec)} years`) + kv('Time since the star lit', `${amount(c.years)} years`),
  readout: (s, c) => cells([['Radius', pc(c.R)], ['Full size', pc(c.full)], ['Glowing gas', suns(c.mass)], ['Catch time', `${amount(c.trec)} yr`]]),
  coach(s, c) {
    if (s.age < 1.5) return { title: 'Still growing', body: `The edge races outward until catches keep up with the star. It has reached ${percent(c.share)} of its full size after ${amount(c.years)} years.` };
    return { title: 'Every photon is spoken for', body: `Inside, protons keep catching electrons and the star keeps knocking them loose again. At ${pc(c.full)} the star’s photons are used up. The edge is sharp, because one more step meets atoms that nothing has touched.` };
  },
});

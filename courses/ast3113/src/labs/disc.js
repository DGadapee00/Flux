/** A planet from a disc. Put a seed planet in the disc round a young star. It eats the ring that it can reach. */
import { feeding } from '@flux/subjects/physics/planets/making.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, line } from './diagram.js';
import { flatLab } from './flat.js';
import { amount, bead, chart, clamp, halves, ring, sun, trace, words, within, world } from './paint.js';

const { PI, log10, cbrt, max, min, cos, sin } = Math;
const FAR = [log10(0.3), log10(40)];
const CORE = 10;
const made = (s, r = 10 ** s.logr) => feeding({ r, rich: 10 ** s.logm, L: 10 ** s.logL, star: s.star });
const GRAINS = Array.from({ length: 420 }, (_, i) => ({ u: (i * 0.56984 + 0.5) % 1, v: (i * 0.754878) % 1, w: (i * 0.618034) % 1 }));

export default flatLab({
  id: 'disc',
  exam: 'u7',
  title: 'A planet from a disc',
  hint: 'Drag the seed planet nearer to the star or away.',
  gapLimit: 1e-6,
  sliders: [
    { key: 'logr', label: 'Distance from the star (AU)', min: FAR[0], max: FAR[1], step: 0.001, log: true },
    { key: 'logm', label: 'How much solid the disc holds (ours = 1)', min: -1, max: 1, step: 0.001, log: true },
    { key: 'logL', label: 'Brightness of the star (Sun = 1)', min: -3, max: 1.5, step: 0.001, log: true },
  ],
  scenarios: [
    { id: 'earth', name: 'Where Earth is', logr: 0, logm: 0, logL: 0, star: 1 },
    { id: 'jupiter', name: 'Where Jupiter is', logr: log10(5.2), logm: 0, logL: 0, star: 1 },
    { id: 'rich', name: 'Jupiter’s place in a rich disc', logr: log10(5.2), logm: log10(5), logL: 0, star: 1 },
    { id: 'dwarf', name: 'Round a small red star', logr: -0.3, logm: 0, logL: -2, star: 0.3 },
  ],
  tiny: 'Each step across the disc is the same factor in distance. Grains drawn: brown for rock, pale blue where there is ice as well.',
  compute: (s) => made(s),
  predictions: [
    { id: 'disc-rich', scenario: 'jupiter', ask: 'Give the disc four times as much solid. By what factor does the planet’s final mass change?', apply(s) { s.logm = log10(4); }, watch: [{ id: 'm', label: 'Final mass', get: (c) => c.mass }], mode: 'factor', factors: [2, 4, 8, 16], expect: { m: 8 }, why: 'There is four times as much in the same ring. And a heavier planet reaches farther, so its ring is wider too. Together that gives 4 to the power 3/2.' },
    { id: 'disc-line', scenario: 'earth', ask: 'Make the star sixteen times as bright. By what factor does the snow line move?', apply(s) { s.logL = log10(16); }, watch: [{ id: 'l', label: 'Distance of the snow line', get: (c) => c.line }], mode: 'factor', factors: [1, 2, 4, 16], expect: { l: 4 }, why: 'The line is where the light has thinned out to a set strength. Light thins as the distance squared, so sixteen times the light reaches four times as far.' },
  ],
  draw(B, s, c, { blind, hold }) {
    const { ctx } = B;
    const [left, right, slim] = halves(B.free, 0.56, 0.52);
    const W = left.x1 - left.x0;
    const box = { x0: left.x0, x1: left.x1, y0: left.y0 + 20, y1: left.y1 - 22 };
    const cy = (box.y0 + box.y1) / 2;
    const cx = left.x0 + (slim ? 8 : 14);
    const r0 = slim ? 18 : 30;
    const R = (lr) => r0 + ((lr - FAR[0]) / (FAR[1] - FAR[0])) * (W - r0 - (slim ? 14 : 24));
    const line0 = log10(c.line);
    const undo = within(ctx, box);
    const H = (box.y1 - box.y0) / 2;
    const at = blind ? 0.5 : s.logr;
    // Half the width of the ring it has eaten, in steps of the picture.
    const [a, b] = [log10(c.r - min(c.reach, c.r * 0.9)), log10(c.r + c.reach)];
    for (const g of blind ? GRAINS.slice(0, 40) : GRAINS) {
      const lr = FAR[0] + g.u * (FAR[1] - FAR[0]) * 1.1;
      const q = R(lr); const most = Math.asin(min(1, H / q));
      const t = (2 * g.v - 1) * most;
      const icy = lr > line0;
      if (!blind && lr > a && lr < b) continue;
      if (!blind && !icy && g.w > 0.5) continue;
      ctx.beginPath(); ctx.arc(cx + q * cos(t), cy + q * sin(t), (slim ? 0.9 : 1.2) * (blind ? 1 : 0.7 + 0.5 * cbrt(10 ** s.logm)), 0, 2 * PI);
      ctx.fillStyle = blind ? alpha(C.muted, 0.7) : icy ? 'rgba(176, 212, 236, 0.85)' : 'rgba(190, 138, 92, 0.9)'; ctx.fill();
    }
    const arc = (lr, color, w, dash = []) => { const q = R(lr); const m = Math.asin(min(1, H / q)); trace(ctx, Array.from({ length: 41 }, (_, i) => { const t = -m + (2 * m * i) / 40; return [cx + q * cos(t), cy + q * sin(t)]; }), color, w, dash); };
    if (!blind) { if (line0 > FAR[0] && line0 < FAR[1]) arc(line0, C.blue, 1.6, [5, 4]); arc(a, alpha(C.yellow, 0.5), 1); arc(b, alpha(C.yellow, 0.5), 1); }
    undo();
    sun(ctx, cx, cy, slim ? 7 : 11);
    const px = cx + R(at);
    world(ctx, px, cy, blind ? 5 : clamp(3.5 + 2.6 * cbrt(c.mass), 3.5, slim ? 10 : 15), blind || !c.icy ? [186, 140, 100] : [168, 204, 228]);
    if (blind) { words(ctx, slim ? 'a seed in a disc' : 'a seed planet in a disc', left.x0 + W / 2, left.y1 - 9, { color: C.muted }); return; }
    ring(ctx, px, cy, clamp(3.5 + 2.6 * cbrt(c.mass), 3.5, 15) + 7, C.yellow, [], 2);
    hold(px, cy, (st, mx) => { st.logr = clamp(FAR[0] + ((mx - cx - r0) / (W - r0 - (slim ? 14 : 24))) * (FAR[1] - FAR[0]), ...FAR); }, 44);
    const lx = cx + R(clamp(line0, ...FAR));
    if (line0 > FAR[0] && line0 < FAR[1]) words(ctx, 'snow line', clamp(lx, left.x0 + 32, left.x1 - 32), left.y0 + 9, { color: C.blue });
    words(ctx, `${amount(c.r)} AU: ${amount(c.mass)} Earth${slim ? '' : ' masses'}`, left.x0 + W / 2, left.y1 - 9, { bold: true });
    const [lo, hi] = [0.001, 1000];
    const P = chart(B, right, { lo: 0.3, hi: 40, log: true, ticks: slim ? [1, 10] : [0.3, 1, 3, 10, 30], label: slim ? 'From the star, AU' : 'Distance from the star, AU' }, { lo, hi, log: true, ticks: (slim ? [0.01, 1, 100] : [0.001, 0.01, 0.1, 1, 10, 100]).map((v) => [v, `${v}`]), label: slim ? 'Final mass, Earths' : 'Final mass, in Earths' });
    trace(ctx, [[P.box.x0, P.Y(CORE)], [P.box.x1, P.Y(CORE)]], alpha(C.gold, 0.9), 1.3, [4, 4]);
    words(ctx, slim ? 'holds gas' : 'heavy enough to draw in gas', P.box.x0 + 4, P.Y(CORE) - 9, { color: C.gold, align: 'left' });
    const pts = Array.from({ length: 80 }, (_, i) => 0.3 * (40 / 0.3) ** (i / 79));
    const inner = pts.filter((r) => r < c.line); const outer = pts.filter((r) => r >= c.line);
    if (inner.length) line(P, [...inner, min(40, c.line * 0.9999)].map((r) => [r, made(s, r).mass]), { color: '#be8a5c', width: 2.6 });
    if (outer.length) line(P, [max(0.3, c.line * 1.0001), ...outer].map((r) => [r, made(s, r).mass]), { color: C.blue, width: 2.6 });
    bead(ctx, P.X(c.r), P.Y(clamp(c.mass, lo, hi)));
    hold(P.X(c.r), P.Y(clamp(c.mass, lo, hi)), (st, mx) => { st.logr = clamp(log10(max(0.01, P.X.invert(mx))), ...FAR); });
  },
  law: () => [String.raw`T=\frac{280\ \text{K}}{\sqrt r}\,L^{1/4}`, String.raw`M=\frac{(4\pi B\,r^2\Sigma)^{3/2}}{(3M_\star)^{1/2}},\ B=3.5`],
  liveRows: (s, c) => kv('The disc is at', `${amount(c.T)} K`) + kv('Solid on each m²', `${amount(c.sigma)} kg`) + kv('What it holds', c.icy ? 'rock and ice' : 'rock only') + kv('Snow line', `${amount(c.line)} AU`) + kv('It reaches', `${amount(c.reach)} AU each way`) + kv('Final mass', `${amount(c.mass)} Earths`),
  readout: (s, c) => cells([['Distance', `${amount(c.r)} AU`], ['Disc', `${amount(c.T)} K`], ['Made of', c.icy ? 'rock, ice' : 'rock'], ['Final mass', `${amount(c.mass)} Earths`]]),
  coach(s, c) {
    if (c.mass >= CORE) return { title: 'A core for a giant', body: 'This body is heavy enough to draw in gas from the disc. If the gas is still there, it can grow to hundreds of Earths.' };
    if (c.icy) return { title: 'Past the snow line', body: 'Water here is ice, and there is a lot of it. So there is some four times as much solid to eat, and seeds grow much larger.' };
    return { title: 'Too small for a planet', body: 'Near the star the rings are narrow and hold rock only. The seeds stop at the size of the Moon or Mars. Earth was built later, when dozens of these struck each other.' };
  },
});

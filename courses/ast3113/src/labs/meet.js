/** Meetings with Jupiter. The learner drags an asteroid's orbit, and dots mark where it and Jupiter line up. */
import { JUPITER, meetings, resonance } from '@flux/subjects/physics/planets/tides.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, line } from './diagram.js';
import { flatLab } from './flat.js';
import { ROCK, amount, bead, chart, clamp, halves, middle, ring, sun, words, world } from './paint.js';

const { min, hypot, cos, sin, PI, abs } = Math;
const RANGE = [1.9, 4.4];
const NAMED = [[3, 1], [5, 2], [7, 3], [2, 1], [3, 2], [4, 3], [4, 1]].map(([p, q]) => ({ p, q, a: resonance(p, q), name: `${p}:${q}` }));
const XS = Array.from({ length: 1001 }, (_, i) => RANGE[0] + (i * (RANGE[1] - RANGE[0])) / 1000).concat(NAMED.map((n) => n.a)).sort((p, q) => p - q);
const CURVE = XS.map((a) => [a, meetings({ a }).widest]);
const near = (a) => NAMED.find((n) => abs(n.a - a) < 0.006);

export default flatLab({
  id: 'meet',
  exam: 'u2',
  title: 'Meetings with Jupiter',
  hint: 'Drag the asteroid in or out. The red dots are its next 24 meetings with Jupiter.',
  gapLimit: 1e-6,
  sliders: [{ key: 'a', label: 'Asteroid’s distance (AU)', min: RANGE[0], max: RANGE[1], step: 0.001 }],
  scenarios: [
    { id: 'free', name: 'An ordinary asteroid, 2.70 AU', a: 2.7 },
    { id: 'three', name: 'Three times round for Jupiter’s once', a: resonance(3, 1) },
    { id: 'two', name: 'Twice round for Jupiter’s once', a: resonance(2, 1) },
    { id: 'five', name: 'Five times for Jupiter’s two', a: resonance(5, 2) },
  ],
  tiny: 'Both orbits are circles here. The bead snaps to the nearest simple ratio when you come close.',
  compute: (s) => meetings(s),
  predictions: [
    { id: 'meet-gap', scenario: 'free', ask: 'Move the asteroid to where it goes round exactly twice for each turn of Jupiter. What happens to the widest empty stretch between meeting places?', apply(s) { s.a = resonance(2, 1); }, watch: [{ id: 'w', label: 'Widest empty stretch', get: (c) => c.widest }], expect: { w: 'bigger' }, why: 'Every meeting now falls at one place. So every kick from Jupiter comes at the same point of the orbit, and the kicks add up.' },
    { id: 'meet-wait', scenario: 'three', ask: 'Go from the 3:1 distance out to the 2:1 distance. What happens to the time between meetings?', apply(s) { s.a = resonance(2, 1); }, watch: [{ id: 's', label: 'Time between meetings', get: (c) => c.S }], mode: 'factor', factors: [0.5, 1, 1.5, 2], expect: { s: 2 }, why: 'At 3:1 the asteroid gains two turns on Jupiter in each Jupiter year, so they meet twice. At 2:1 it gains one turn, so they meet once.' },
  ],
  draw(B, s, c, { blind, hold }) {
    const { ctx } = B;
    const [left, right, slim] = halves(B.free, 0.54, 0.52);
    const [cx, my] = middle(left);
    const cy = my - 4;
    const k = (min(left.x1 - left.x0, left.y1 - left.y0 - 44) / 2 - 12) / JUPITER.a;
    ring(ctx, cx, cy, k * JUPITER.a, alpha(C.gold, 0.5), [3, 4]);
    ring(ctx, cx, cy, k * s.a, alpha(C.text, 0.45), []);
    sun(ctx, cx, cy, slim ? 5 : 7);
    world(ctx, cx + k * JUPITER.a, cy, slim ? 7 : 10, ROCK.jupiter);
    world(ctx, cx + k * s.a, cy, slim ? 5 : 6, ROCK.grey);
    if (blind) { words(ctx, 'Jupiter and an asteroid', cx, left.y1 - 9, { color: C.muted }); return; }
    for (const p of c.places) {
      const t = (p * PI) / 180;
      ctx.strokeStyle = alpha(C.red, 0.25); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx + k * s.a * cos(t), cy - k * s.a * sin(t)); ctx.lineTo(cx + k * JUPITER.a * cos(t), cy - k * JUPITER.a * sin(t)); ctx.stroke();
      ctx.fillStyle = alpha(C.red, 0.85); ctx.beginPath(); ctx.arc(cx + k * s.a * cos(t), cy - k * s.a * sin(t), slim ? 2.4 : 3.2, 0, 2 * PI); ctx.fill();
    }
    const snap = (a) => { const n = NAMED.find((q) => abs(q.a - a) < 0.018); return clamp(n ? n.a : a, ...RANGE); };
    ring(ctx, cx + k * s.a, cy, slim ? 10 : 12, alpha(C.yellow, 0.75), [], 2);
    hold(cx + k * s.a, cy, (st, x, y) => { st.a = snap(hypot(x - cx, y - cy) / k); }, 42);
    const n = near(s.a);
    words(ctx, n ? `${n.name}, ${n.p - n.q === 1 ? 'one meeting place' : `${n.p - n.q} meeting places`}` : 'meetings all round', cx, left.y1 - 9, { bold: true, color: n ? C.red : C.text });
    const P = chart(B, right, { lo: RANGE[0], hi: RANGE[1], ticks: slim ? [2, 3, 4] : [2, 2.5, 3, 3.5, 4], label: slim ? 'AU' : 'Asteroid’s distance, AU' }, { lo: 0, hi: 400, ticks: [0, 90, 180, 360].map((v) => [v, `${v}°`]), label: slim ? 'Widest gap' : 'Widest empty stretch between meetings' });
    line(P, CURVE, { color: C.text, width: 1.6 });
    for (const q of NAMED.filter((v) => v !== n && ['3:1', '5:2', '2:1', '3:2'].includes(v.name))) words(ctx, q.name, P.X(q.a), P.Y(q.p - q.q === 1 ? 360 : 360 / (q.p - q.q)) - 10, { color: C.red, edge: '#0e0f12' });
    bead(ctx, P.X(s.a), P.Y(c.widest));
    hold(P.X(s.a), P.Y(c.widest), (st, x) => { st.a = snap(P.X.invert(x)); });
  },
  law: () => [String.raw`\frac{1}{S}=\frac1P-\frac1{P_J}`, String.raw`a=a_J\left(\frac{q}{p}\right)^{2/3}`],
  liveRows: (s, c) => kv('Its year', `${amount(c.P)} years`) + kv('Turns for Jupiter’s one', amount(c.ratio, 4)) + kv('They meet every', `${amount(c.S)} years`) + kv('Each meeting moves on by', `${amount(c.turn > 359.9 ? 0 : c.turn)}°`),
  readout: (s, c) => cells([['Distance', `${s.a.toFixed(3)} AU`], ['Its year', `${amount(c.P)} years`], ['Meets every', `${amount(c.S)} years`], ['Widest gap', `${Math.round(c.widest)}°`]]),
  coach(s) {
    const n = near(s.a);
    if (n && n.name === '3:2') return { title: 'The same place, and safe', body: 'The Hilda asteroids live here. They meet Jupiter when they are at their closest to the Sun, as far from Jupiter as they can be. A resonance can guard as well as destroy.' };
    if (n) return { title: 'The kicks add up', body: 'Jupiter’s pull is small. Here it comes at the same place again and again, like pushes on a swing. The orbit is stretched until the asteroid crosses a planet’s path. So this distance is nearly empty.' };
    return { title: 'The kicks cancel', body: 'The meetings fall all round the orbit. One kick pushes out, a later one pulls back, and over time nothing much changes.' };
  },
});

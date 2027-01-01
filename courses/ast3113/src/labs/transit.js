/** A star dims. Drag a planet across its star and measure the light. */
import { JUP_R, EARTH_R, hidden, transit } from '@flux/subjects/physics/planets/others.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, line } from './diagram.js';
import { flatLab } from './flat.js';
import { amount, bead, chart, clamp, halves, ring, trace, words, within } from './paint.js';

const { PI, log10, max } = Math;
const percent = (v) => (v <= 0 ? '0' : v < 1e-3 ? `${amount(v * 1e6)} ppm` : `${amount(100 * v)}%`);
const far = (P) => (P > 800 ? `${amount(P / 365.25)} years` : `${amount(P)} days`);

export default flatLab({
  id: 'transit',
  exam: 'u8',
  title: 'Planet across a star',
  hint: 'Drag the planet across the star, or up and down.',
  gapLimit: 1e-4,
  sliders: [
    { key: 'x', label: 'Place on its way across (star radii)', min: -1.6, max: 1.6, step: 0.01 },
    { key: 'logR', label: 'Radius of the planet (Earth = 1)', min: -0.5, max: 1.4, step: 0.001, log: true },
    { key: 'b', label: 'How far off the middle it crosses', min: 0, max: 1.3, step: 0.01 },
  ],
  scenarios: [
    { id: 'hd', name: 'HD 209458 b, the first one seen', x: 0.55, logR: log10(1.359 * JUP_R / EARTH_R), b: 0.5, Rs: 1.2, M: 1.12, a: 0.047 },
    { id: 'earth', name: 'Earth, seen from another star', x: 0.3, logR: 0, b: 0.2, Rs: 1, M: 1, a: 1 },
    { id: 'jupiter', name: 'Jupiter, seen from another star', x: 0.3, logR: log10(JUP_R / EARTH_R), b: 0.2, Rs: 1, M: 1, a: 5.2 },
    { id: 'trappist', name: 'TRAPPIST-1 e', x: 0.3, logR: log10(0.92), b: 0.2, Rs: 0.1191, M: 0.0898, a: 0.02925 },
  ],
  tiny: 'Star and planet are drawn to one scale. We never see them like this: the star is a point, and all we have is its light.',
  compute: (s) => transit({ Rs: s.Rs, M: s.M, Rp: 10 ** s.logR, a: s.a, b: s.b, x: s.x }),
  predictions: [
    { id: 'transit-half', scenario: 'jupiter', ask: 'Make the planet half as wide. By what factor does the dip change?', apply(s) { s.logR -= log10(2); }, watch: [{ id: 'd', label: 'Depth of the dip', get: (c) => c.deep }], mode: 'factor', factors: [0.125, 0.25, 0.5, 1], expect: { d: 0.25 }, why: 'The planet hides an area, and an area goes as the width squared.' },
    { id: 'transit-high', scenario: 'hd', ask: 'Let the planet cross nearer to the edge of the star, at 0.8 and not 0.5. What happens to the time it takes?', apply(s) { s.b = 0.8; }, watch: [{ id: 'h', label: 'Time to cross', get: (c) => c.hours }], expect: { h: 'smaller' }, why: 'A line across a circle near its edge is shorter. So the length of the dip tells us how high the planet crossed.' },
  ],
  draw(B, s, c, { blind, hold }) {
    const { ctx } = B;
    const [left, right, slim] = halves(B.free, 0.52, 0.5);
    const W = left.x1 - left.x0;
    const box = { x0: left.x0, x1: left.x1, y0: left.y0 + 4, y1: left.y1 - 22 };
    const cx = left.x0 + W / 2; const cy = (box.y0 + box.y1) / 2;
    const R = Math.min(W / 3.4, (box.y1 - box.y0) / 2.2);
    const undo = within(ctx, box);
    const red = s.Rs < 0.5;
    const g = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.35);
    const [hot, edge] = red ? ['#ffb07a', '#e0693a'] : ['#fff6d8', '#ffdc8a'];
    g.addColorStop(0, alpha(edge, 0.4)); g.addColorStop(0.74, alpha(edge, 0.35)); g.addColorStop(1, alpha(edge, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 1.35, 0, 2 * PI); ctx.fill();
    ctx.fillStyle = red ? edge : hot; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * PI); ctx.fill();
    const k = blind ? 0.1 : c.k;
    const [px, py] = blind ? [cx - 1.3 * R, cy - 0.2 * R] : [cx + s.x * R, cy - s.b * R];
    if (!blind) trace(ctx, [[cx - 1.62 * R, py], [cx + 1.62 * R, py]], alpha(C.blue, 0.9), 1.3, [4, 4]);
    ctx.beginPath(); ctx.arc(px, py, max(1, k * R), 0, 2 * PI); ctx.fillStyle = '#15161b'; ctx.fill(); ctx.strokeStyle = 'rgba(150, 156, 166, 0.9)'; ctx.lineWidth = 1; ctx.stroke();
    undo();
    if (blind) { words(ctx, slim ? 'a planet crosses' : 'a planet is about to cross its star', left.x0 + W / 2, left.y1 - 9, { color: C.muted }); return; }
    ring(ctx, px, py, max(slim ? 9 : 11, k * R + 5), c.d < 1 ? '#3a5f9a' : C.yellow, [], 2);
    hold(px, py, (st, x, y) => { st.x = clamp((x - cx) / R, -1.6, 1.6); st.b = clamp((cy - y) / R, 0, 1.3); }, 44);
    words(ctx, c.deep <= 0 ? 'misses the star' : c.lost > 0 ? `light down ${percent(c.lost)}` : 'full light', left.x0 + W / 2, left.y1 - 9, { bold: true, color: c.lost > 0 ? C.gold : C.text });
    const hour = (s.Rs * 695700) / c.v / 3600;
    const span = 1.6 * hour;
    const deep = max(c.deep, 0.15 * c.k * c.k);
    const step = [0.2, 0.5, 1, 2, 5, 10, 20, 50].find((v) => (2 * span) / v < (slim ? 4 : 7)) ?? 50;
    const ticks = []; for (let t = -Math.floor(span / step) * step; t <= span; t += step) ticks.push([t, `${Number(t.toFixed(1))}`.replace('-', '−')]);
    const P = chart(B, right, { lo: -span, hi: span, ticks, label: slim ? 'Hours' : 'Hours from the middle' }, { lo: -1.25 * deep, hi: 0.3 * deep, ticks: [[0, 'full'], [-deep, slim ? percent(deep).replace(' ppm', 'p') : `−${percent(deep)}`]].map(([v, t]) => [v, v === 0 ? t : slim ? 'dip' : t]), label: slim ? 'Light' : 'Light of the star' });
    line(P, Array.from({ length: 161 }, (_, i) => -1.6 + (3.2 * i) / 160).map((x) => [x * hour, -hidden(c.k, Math.hypot(x, s.b))]), { color: C.gold, width: 2.4 });
    bead(ctx, P.X(s.x * hour), P.Y(-c.lost));
    hold(P.X(s.x * hour), P.Y(-c.lost), (st, x) => { st.x = clamp(P.X.invert(x) / hour, -1.6, 1.6); });
  },
  law: () => [String.raw`\text{dip}=\left(\frac{R_p}{R_\star}\right)^2`, String.raw`a^3=\frac{GMP^2}{4\pi^2}`],
  liveRows: (s, c) => kv('Planet ÷ star, in radius', amount(c.k)) + kv('Deepest dip', percent(c.deep)) + kv('Light lost now', percent(c.lost)) + kv('It lasts', c.hours > 0 ? `${amount(c.hours)} hours` : 'no dip') + kv('It comes back after', far(c.P)) + kv('Chance that a far star sees it', `${amount(100 * c.chance)}%`),
  readout: (s, c) => cells([['Dip', percent(c.deep)], ['Lasts', c.hours > 0 ? `${amount(c.hours)} h` : 'no dip'], ['Comes back', far(c.P)], ['Chance', `${amount(100 * c.chance)}%`]]),
  coach(s, c) {
    if (c.deep <= 0) return { title: 'No dip at all', body: 'From here the planet passes above the star. Most planets do this, so for each one we see there are many that we miss.' };
    if (c.deep < 2e-4) return { title: 'A tiny dip', body: 'An Earth hides less than one part in ten thousand of a star like the Sun, for half a day, once a year. It takes a telescope in space to see that.' };
    if (s.Rs < 0.3) return { title: 'Small star, easy planet', body: 'This star is hardly larger than Jupiter. So a planet the size of the Earth hides half a percent of it, and comes back every few days.' };
    return { title: 'A giant in front', body: 'A planet as large as Jupiter hides about one percent of a star like the Sun. A good telescope in a back yard can see that.' };
  },
});

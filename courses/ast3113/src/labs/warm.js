/** Big rocks stay hot. A ball of rock, hot at the start and heated by its own atoms, cools through its surface. */
import { AGE, ball, warmth } from '@flux/subjects/physics/planets/inside.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, line } from './diagram.js';
import { flatLab } from './flat.js';
import { ROCK, amount, bead, chart, clamp, halves, middle, mix, ring, rgba, trace, words, world } from './paint.js';

const { min, log10, hypot, PI, round } = Math;
const SIZE = [1.5, 3.53];
const TOP = 2200;
const HEAT = [[250, [58, 62, 74]], [700, [96, 58, 52]], [1100, [170, 62, 40]], [1400, [236, 112, 44]], [1900, [255, 214, 120]]];
const glow = (T) => { let i = 0; while (i < HEAT.length - 2 && T > HEAT[i + 1][0]) i++; const [a, b] = [HEAT[i], HEAT[i + 1]]; return mix(a[1], b[1], (T - a[0]) / (b[0] - a[0])); };
const time = (t) => (t < 1 ? `${round(t * 1000)} million years` : `${amount(t)} billion years`);
const kelvin = (T) => (T > 1900 ? 'over 1900 K' : `${amount(T)} K`);
const TIMES = Array.from({ length: 41 }, (_, i) => 0.02 + ((AGE - 0.02) * i) / 40);

export default flatLab({
  id: 'warm',
  exam: 'u4',
  title: 'Big rocks stay hot',
  hint: 'Drag the edge of the ball to change its size. Drag the yellow bead through time.',
  gapLimit: 0.01,
  sliders: [
    { key: 'logR', label: 'Radius (km)', min: SIZE[0], max: SIZE[1], step: 0.001, log: true },
    { key: 't', label: 'Time since it formed (billion years)', min: 0.02, max: AGE, step: 0.01 },
    { key: 'T0', label: 'Temperature at the start (K)', min: 300, max: 1600, step: 10 },
  ],
  scenarios: [
    { id: 'moon', name: 'A ball as large as the Moon, today', logR: log10(1737), t: 4.5, T0: 1500 },
    { id: 'hundred', name: 'An asteroid 100 km in radius', logR: 2, t: 0.05, T0: 1500 },
    { id: 'mid', name: 'A ball 500 km in radius', logR: log10(500), t: 2, T0: 1500 },
    { id: 'cold', name: 'A large ball that began cold', logR: 3, t: 4.5, T0: 300 },
  ],
  tiny: 'Heat moves only by conduction here. The dashed line is 1400 K, where rock grows soft. In hotter, softer rock the heat would be carried by flow.',
  compute: (s) => ball({ R: 10 ** s.logR, t: s.t, T0: s.T0 }),
  predictions: [
    { id: 'warm-two', scenario: 'hundred', ask: 'Make the asteroid twice as large. By what factor does its cooling time grow?', apply(s) { s.logR += log10(2); }, watch: [{ id: 'f', label: 'Cooling time', get: (c) => c.fade }], mode: 'factor', factors: [1, 2, 4, 8], expect: { f: 4 }, why: 'The heat has twice as far to go, and there is a gentler slope of temperature to drive it, over more rock. Together that gives the square: 4 times.' },
    { id: 'warm-cold', scenario: 'moon', ask: 'Start this ball at 300 K instead of 1500 K. Is its middle still hot enough to be soft today?', apply(s) { s.T0 = 300; }, watch: [{ id: 's', label: 'Soft in the middle', get: (c) => c.soft > 0 }], mode: 'bool', expect: { s: true }, why: 'Uranium, thorium and potassium in the rock give off heat for billions of years. In a ball this large that heat cannot get out in time.' },
  ],
  draw(B, s, c, { blind, hold }) {
    const { ctx } = B;
    const [left, right, slim] = halves(B.free, 0.54, 0.52);
    const [cx, my] = middle(left);
    const cy = my - 6;
    const full = min(left.x1 - left.x0 - 10, left.y1 - left.y0 - 46) / 2;
    const px = (logR) => full * (0.3 + (0.7 * (logR - SIZE[0])) / (SIZE[1] - SIZE[0]));
    const r = px(blind ? 2.8 : s.logR);
    if (blind) { world(ctx, cx, cy, r, ROCK.grey); ring(ctx, cx, cy, r, alpha(C.text, 0.5), [], 1.3); words(ctx, 'a ball of rock', cx, left.y1 - 9, { color: C.muted }); return; }
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    for (let i = 0; i <= 80; i += 4) grad.addColorStop(i / 80, rgba(glow(c.profile[i])));
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * PI); ctx.fillStyle = grad; ctx.fill();
    if (c.soft > 0.02) ring(ctx, cx, cy, r * c.soft, alpha(C.text, 0.8), [4, 4], 1.5);
    ring(ctx, cx, cy, r, alpha(C.text, 0.5), [], 1.3);
    ring(ctx, cx + r * 0.8, cy - r * 0.6, slim ? 7 : 9, C.yellow, [], 2);
    hold(cx + r * 0.8, cy - r * 0.6, (st, x, y) => { st.logR = clamp(SIZE[0] + ((hypot(x - cx, y - cy) / full - 0.3) / 0.7) * (SIZE[1] - SIZE[0]), ...SIZE); }, 42);
    words(ctx, `${amount(c.R)} km in radius`, cx, left.y0 + 9, { color: C.muted });
    words(ctx, c.soft > 0.02 ? (slim ? `solid lid ${amount(c.lid, 2)} km` : `soft inside, under ${amount(c.lid, 2)} km of stiff rock`) : slim ? 'stiff all through' : 'stiff rock all the way down', cx, left.y1 - 9, { bold: true, color: c.soft > 0.02 ? C.gold : C.text });
    const P = chart(B, right, { lo: 0, hi: 4.6, ticks: [0, 1, 2, 3, 4], label: slim ? 'Billion years' : 'Time, billion years' }, { lo: 200, hi: TOP, ticks: [[500, '500'], [1000, '1000'], [1500, '1500'], [2000, '2000']], label: slim ? 'Middle, K' : 'Temperature in the middle, K' });
    trace(ctx, [[P.box.x0, P.Y(1400)], [P.box.x1, P.Y(1400)]], alpha(C.gold, 0.9), 1.5, [5, 4]);
    line(P, TIMES.map((t) => [t, min(TOP, warmth(c.R, t, s.T0, [0])[0])]), { color: C.yellow, width: 2.4 });
    const y = P.Y(min(TOP, c.middle));
    bead(ctx, P.X(s.t), y);
    hold(P.X(s.t), y, (st, x) => { st.t = clamp(P.X.invert(x), 0.02, AGE); });
  },
  law: () => [String.raw`\text{cooling time}\approx\frac{R^2}{\pi^2\kappa}`, String.raw`T_{\text{mid}}-T_{\text{top}}=\frac{\rho H R^2}{6k}\ \text{(steady)}`],
  liveRows: (s, c) => kv('Time', time(c.t)) + kv('Temperature in the middle', kelvin(c.middle)) + kv('Cooling time R²/π²κ', time(c.fade)) + kv('Heat its atoms give, against today', `${amount(c.ratio, 2)} ×`) + kv('Heat out through the ground', `${amount(1000 * c.flux, 2)} mW/m²`),
  readout: (s, c) => cells([['Radius', `${amount(c.R)} km`], ['Time', c.t < 1 ? `${round(c.t * 1000)} Myr` : `${amount(c.t)} Gyr`], ['Middle', c.middle > 1900 ? '> 1900 K' : `${amount(c.middle)} K`], ['Stiff lid', c.soft > 0.02 ? `${amount(c.lid, 2)} km` : 'all of it']]),
  coach(s, c) {
    if (c.middle > 1900) return { title: 'Hot enough to flow', body: 'Real rock does not get this hot by waiting. Once it is soft it creeps, hot rock rises, and the heat is carried up. So a large world stays hot and active, and its volcanoes can go on for billions of years.' };
    if (c.soft > 0.02) return { title: 'A stiff lid on a soft inside', body: 'The surface cools first, and the cold works its way down. While the inside is soft, lava can still reach the surface. As the lid grows, that gets harder.' };
    if (c.R < 300) return { title: 'Small, and cold for a long time', body: 'A small body has much surface for its volume, and its heat has only a short way to go. It went cold early. So asteroids show us rock from the first days.' };
    return { title: 'It has gone cold inside', body: 'The heat got out faster than the atoms could replace it. No volcanoes now, and craters stay where they fall.' };
  },
});

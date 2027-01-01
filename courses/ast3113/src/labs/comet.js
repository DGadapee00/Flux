/** A comet wakes up. Drag it round its orbit and see the ice turn to gas. */
import { comet, warmIce } from '@flux/subjects/physics/planets/small.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, line } from './diagram.js';
import { flatLab } from './flat.js';
import { amount, bead, chart, clamp, halves, power, ring, sun, trace, words, within, world } from './paint.js';

const { PI, atan2, cos, sin, log10, max } = Math;
const RAD = PI / 180;
const rate = (g) => (g < 0.01 ? 'next to none' : g < 1e4 ? `${amount(g)} kg/s` : `${amount(g)} kg/s`);

export default flatLab({
  id: 'comet',
  exam: 'u6',
  title: 'A comet wakes up',
  hint: 'Drag the comet along its orbit.',
  gapLimit: 1e-6,
  sliders: [
    { key: 'nu', label: 'Place on the orbit (0° is nearest the Sun)', min: -150, max: 150, step: 0.5 },
    { key: 'R', label: 'Radius of the comet (km)', min: 0.5, max: 10, step: 0.1 },
    { key: 'f', label: 'Share of its ground that is active', min: 0.01, max: 1, step: 0.01 },
  ],
  scenarios: [
    { id: 'halley', name: 'Halley, nearest the Sun', nu: 0, R: 5.5, f: 0.2, q: 0.587, e: 0.967 },
    { id: 'incoming', name: 'Halley, on its way in', nu: -130, R: 5.5, f: 0.2, q: 0.587, e: 0.967 },
    { id: '67p', name: '67P, where Rosetta went', nu: 0, R: 2, f: 0.06, q: 1.24, e: 0.641 },
  ],
  tiny: 'The comet, its cloud and its tails are drawn far larger than life. Without that you could not see them at this scale.',
  compute: (s) => comet({ q: s.q, e: s.e, nu: s.nu * RAD, R: s.R, f: s.f }),
  predictions: [
    { id: 'comet-half', scenario: '67p', ask: '67P is 1.24 AU from the Sun. Go out to about 2.5 AU, where sunlight is a quarter as strong. Is there less than a quarter as much gas?', apply(s) { s.nu = 106.3; }, watch: [{ id: 'g', label: 'Less than a quarter', get: (c) => c.gas < 146.14 / 4 }], mode: 'bool', expect: { g: true }, why: 'Far less: about a thirtieth. Near the Sun most of the light goes into turning ice to gas. Farther out the ice is colder, and it sheds its heat as infrared.' },
    { id: 'comet-size', scenario: 'halley', ask: 'Swap Halley for a comet of half the radius, as active as before. By what factor does the gas change?', apply(s) { s.R /= 2; }, watch: [{ id: 'g', label: 'Gas each second', get: (c) => c.gas }], mode: 'factor', factors: [0.125, 0.25, 0.5, 1], expect: { g: 0.25 }, why: 'Gas comes off the surface, and a surface goes as the radius squared.' },
  ],
  draw(B, s, c, { blind, hold }) {
    const { ctx } = B;
    const [left, right, slim] = halves(B.free, 0.56, 0.54);
    const W = left.x1 - left.x0; const H = left.y1 - left.y0 - 20;
    const k = Math.min(W / 7.4, H / 7.2);
    const cx = left.x0 + W * 0.42; const cy = left.y0 + H / 2;
    const at = (r, n) => [cx - r * cos(n) * k * 0.98, cy - r * sin(n) * k];
    const box = { x0: left.x0, x1: left.x1, y0: left.y0, y1: left.y0 + H };
    const undo = within(ctx, box);
    const path = []; for (let d = -165; d <= 165; d += 2) { const n = d * RAD; path.push(at((s.q * (1 + s.e)) / (1 + s.e * cos(n)), n)); }
    trace(ctx, path, alpha(C.muted, 0.6), 1.3);
    ring(ctx, cx, cy, k, alpha(C.blue, 0.5), [3, 4], 1);
    sun(ctx, cx, cy, slim ? 6 : 9);
    const n = blind ? -2.1 : s.nu * RAD;
    const r = blind ? (s.q * (1 + s.e)) / (1 + s.e * cos(n)) : c.r;
    const [x, y] = at(r, n);
    if (!blind) {
      const away = atan2(y - cy, x - cx);
      const strong = clamp((log10(max(1e-6, c.gas)) + 1) / 6, 0, 1);
      const len = strong * (slim ? 74 : 130);
      if (len > 4) {
        const tail = (bend, color, wide) => { const a = away + bend; const [tx, ty] = [x + len * cos(a), y + len * sin(a)]; const g = ctx.createLinearGradient(x, y, tx, ty); g.addColorStop(0, alpha(color, 0.8)); g.addColorStop(1, alpha(color, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 0.6 * len * cos(away + bend * 0.3 - wide), y + 0.6 * len * sin(away + bend * 0.3 - wide), x + len * cos(a - wide), y + len * sin(a - wide)); ctx.lineTo(x + len * cos(a + wide), y + len * sin(a + wide)); ctx.quadraticCurveTo(x + 0.6 * len * cos(away + bend * 0.3 + wide), y + 0.6 * len * sin(away + bend * 0.3 + wide), x, y); ctx.fill(); };
        tail(0.42, C.gold, 0.13); tail(0, C.blue, 0.035);
      }
      const coma = 4 + strong * (slim ? 9 : 15);
      const g = ctx.createRadialGradient(x, y, 1, x, y, coma); g.addColorStop(0, 'rgba(214, 240, 232, 0.95)'); g.addColorStop(1, 'rgba(214, 240, 232, 0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, coma, 0, 2 * PI); ctx.fill();
    }
    world(ctx, x, y, slim ? 3 : 4, [150, 142, 132]);
    undo();
    words(ctx, 'Earth’s orbit', cx, cy + k + 9 < box.y1 ? cy + k + 9 : cy + k - 9, { color: C.blue, edge: '#0e0f12' });
    if (blind) { words(ctx, slim ? 'a comet comes in' : 'a comet on its way in', left.x0 + W / 2, left.y1 - 9, { color: C.muted }); return; }
    ring(ctx, x, y, slim ? 11 : 14, C.yellow, [], 2);
    hold(x, y, (st, mx, my) => { st.nu = clamp(atan2(-(my - cy), -(mx - cx)) / RAD, -150, 150); }, 44);
    words(ctx, `${amount(c.r)} AU: ${c.share < 0.005 ? 'asleep' : c.share > 0.5 ? 'boiling off' : 'waking'}`, left.x0 + W / 2, left.y1 - 9, { bold: true });
    const scale = 4 * PI * (s.R * 1000) ** 2 * s.f;
    const top = 10 ** Math.ceil(log10(scale * warmIce(0.5).Z) + 0.1);
    const e0 = log10(top);
    const P = chart(B, right, { lo: 0.5, hi: 7.3, log: true, ticks: slim ? [0.5, 1, 2, 5] : [0.5, 1, 2, 3, 5], label: slim ? 'From the Sun, AU' : 'Distance from the Sun, AU' }, { lo: top / 1e8, hi: top, log: true, ticks: [e0, e0 - 2, e0 - 4, e0 - 6].map((q) => [10 ** q, q >= 0 && q <= 3 ? `${10 ** q}` : power(q)]), label: slim ? 'Gas, kg/s' : 'Gas given off, kg each second' });
    const floor = top / 1e8;
    const one = scale * warmIce(0.5).Z;
    line(P, [0.5, 7.3].map((q) => [q, one * (0.5 / q) ** 2]), { color: alpha(C.gold, 0.8), width: 1.4, dash: [4, 4] });
    words(ctx, slim ? 'sunlight' : 'the way sunlight fades', P.X(slim ? 1.9 : 2.3), P.Y(one * (0.5 / (slim ? 1.9 : 2.3)) ** 2) - 9, { color: C.gold, align: 'left' });
    line(P, Array.from({ length: 70 }, (_, i) => 0.5 * 14.6 ** (i / 69)).map((q) => [q, scale * warmIce(q).Z]).filter(([, v]) => v > floor), { color: C.teal, width: 2.4 });
    bead(ctx, P.X(c.r), P.Y(max(floor, c.gas)));
    hold(P.X(c.r), P.Y(max(floor, c.gas)), (st, mx) => { const want = max(st.q * 1.0001, P.X.invert(mx)); const u = clamp(((st.q * (1 + st.e)) / want - 1) / st.e, -1, 1); st.nu = clamp((Math.acos(u) / RAD) * (st.nu < 0 ? -1 : 1), -150, 150); });
  },
  law: () => [String.raw`\frac{S(1-A)}{4r^2}=\sigma T^4+LZ(T)`, String.raw`\text{gas}=4\pi R^2fZ`],
  liveRows: (s, c) => kv('Distance from the Sun', `${amount(c.r)} AU`) + kv('Sunlight taken in', `${amount(c.inn)} W/m²`) + kv('The ice is at', `${amount(c.T)} K`) + kv('Light that goes into making gas', c.share < 0.001 ? 'under 0.1%' : `${amount(100 * c.share, 2)}%`) + kv('Gas given off', rate(c.gas)),
  readout: (s, c) => cells([['From the Sun', `${amount(c.r)} AU`], ['Ice', `${amount(c.T)} K`], ['Gas', rate(c.gas)], ['Light used', c.share < 0.001 ? 'under 0.1%' : `${amount(100 * c.share, 2)}%`]]),
  coach(s, c) {
    if (c.share > 0.5) return { title: 'Most of the light makes gas', body: 'The ice cannot get much warmer. More sunlight turns more ice to gas, and the gas carries dust off with it. The blue tail is gas and points away from the Sun. The dust lags behind in a curve.' };
    if (c.share > 0.005) return { title: 'Waking up', body: 'Here a little less distance means a great deal more gas. That is why comets seem to switch on between 3 and 2 AU.' };
    return { title: 'Asleep', body: 'The ice is too cold to give off gas that we could see. It is a dark lump a few km wide, and it stays like this for most of its orbit.' };
  },
});

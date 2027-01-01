/** Up through the air. Drag a balloon up through the sky of four worlds. */
import { SKIES, airAt, column } from '@flux/subjects/physics/planets/air.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, line } from './diagram.js';
import { flatLab } from './flat.js';
import { amount, bead, chart, clamp, halves, mix, ring, rgba, trace, words, within } from './paint.js';

const { cbrt, round, log10 } = Math;
const SKY = { earth: [[140, 186, 226], [22, 34, 66]], mars: [[206, 158, 118], [52, 34, 34]], venus: [[230, 170, 84], [196, 176, 130]], titan: [[204, 142, 58], [86, 62, 60]] };
const LAND = { earth: [74, 98, 66], mars: [150, 76, 46], venus: [120, 66, 34], titan: [96, 72, 46] };
const press = (P) => (P >= 0.1 ? `${amount(P)} bar` : `${amount(1000 * P)} mbar`);

export default flatLab({
  id: 'column',
  exam: 'u5',
  title: 'Up through the air',
  hint: 'Drag the balloon up and down.',
  gapLimit: 1e-4,
  sliders: [{ key: 'z', label: 'Height (km)', min: 0, max: 60, step: 0.05 }],
  scenarios: [
    { id: 'everest', name: 'Earth, as high as Everest', z: 8.85, world: 'earth' },
    { id: 'half', name: 'Earth, above half the air', z: 5.5, world: 'earth' },
    { id: 'venus', name: 'Venus, 50 km up', z: 50, world: 'venus' },
    { id: 'mars', name: 'Mars, as high as Olympus Mons', z: 21.9, world: 'mars' },
    { id: 'titan', name: 'Titan, 20 km up', z: 20, world: 'titan' },
  ],
  tiny: 'The balloon is soft, so it grows until the gas inside has the pressure of the air around it. Size drawn to scale.',
  compute(s) { const w = SKIES[s.world]; return { ...column(w, s.z), w }; },
  predictions: [
    { id: 'column-twice', scenario: 'half', ask: 'At 5.5 km half the air is below you. Go up to 11 km. What share of the ground’s pressure is left?', apply(s) { s.z = 11; }, watch: [{ id: 'p', label: 'Pressure', get: (c) => c.P }], expect: { p: 'smaller' }, why: 'It does not go to zero. Each step up takes away about the same share of what is left, and not the same amount. At 11 km about a quarter is left. In fact a little less, because the air is colder there.' },
    { id: 'column-venus', scenario: 'venus', ask: 'On Venus, go from 50 km down to 30 km. What happens to the temperature?', apply(s) { s.z = 30; }, watch: [{ id: 't', label: 'Temperature', get: (c) => c.T }], expect: { t: 'bigger' }, why: 'Air that sinks is squeezed, and that warms it. On Venus it warms by nearly 8 K for each km.' },
  ],
  draw(B, s, c, { blind, hold }) {
    const { ctx } = B;
    const [left, right, slim] = halves(B.free, 0.46, 0.44);
    const W = left.x1 - left.x0;
    const base = left.y1 - (slim ? 24 : 32);
    const Y = (z) => base - ((base - left.y0 - (slim ? 14 : 20)) * z) / 62;
    const [lowSky, highSky] = SKY[s.world];
    const g = ctx.createLinearGradient(0, base, 0, left.y0);
    for (let i = 0; i <= 6; i++) { const z = (62 * i) / 6; g.addColorStop(i / 6, rgba(mix([14, 15, 20], mix(lowSky, highSky, i / 6), 0.25 + 0.75 * Math.min(1, airAt(c.w, z).P / c.w.P0) ** 0.5))); }
    ctx.fillStyle = g; ctx.fillRect(left.x0, left.y0, W, base - left.y0);
    ctx.fillStyle = rgba(LAND[s.world]); ctx.fillRect(left.x0, base, W, left.y1 - base);
    const peak = { earth: [8.85, 'Everest'], mars: [21.9, 'Olympus Mons'] }[s.world];
    if (peak) { const mx = left.x0 + W * 0.8; const half = s.world === 'mars' ? W * 0.28 : W * 0.1; trace(ctx, [[mx - half, base], [mx, Y(peak[0])], [mx + half * 0.7, base]], rgba(LAND[s.world]), 1, [], rgba(mix(LAND[s.world], [20, 20, 20], 0.25))); }
    const bx = left.x0 + W * 0.34;
    const z = blind ? 20 : s.z;
    const undo = within(ctx, { x0: left.x0, x1: left.x1, y0: left.y0, y1: base });
    const r = blind ? 12 : clamp((slim ? 7 : 9) * cbrt(c.swell), 5, W * 0.3);
    const by = Y(z) - 4;
    trace(ctx, [[bx, by], [bx, by + 9]], '#1a1c20', 1.5);
    ctx.fillStyle = '#1a1c20'; ctx.fillRect(bx - 3, by + 6, 6, 5);
    ctx.beginPath(); ctx.arc(bx, by - r + 2, r, 0, 7); ctx.fillStyle = 'rgba(236, 96, 74, 0.92)'; ctx.fill();
    undo();
    words(ctx, { earth: 'Earth', mars: 'Mars', venus: 'Venus', titan: 'Titan' }[s.world], left.x1 - 6, left.y0 + 11, { align: 'right', bold: true, edge: '#0e0f12' });
    if (blind) { words(ctx, 'a soft balloon', left.x0 + W / 2, left.y1 - 9, { bold: true }); return; }
    ring(ctx, bx, by, slim ? 9 : 11, C.yellow, [], 2);
    hold(bx, by, (st, x, y) => { st.z = clamp((62 * (base - y - 4)) / (base - left.y0 - (slim ? 14 : 20)), 0, 60); }, 42);
    words(ctx, `${amount(c.z)} km up`, left.x0 + W / 2, left.y1 - 9, { bold: true });
    const lo = airAt(c.w, 62).P;
    const first = Math.ceil(log10(lo));
    const last = Math.floor(log10(c.w.P0));
    const every = Math.ceil((last - first + 1) / (slim ? 3 : 5));
    const ticks = []; for (let e = last; e >= first; e -= every) ticks.push([10 ** e, e >= 0 ? `${10 ** e}` : e > -4 ? `${10 ** e}` : `10${[...String(e)].map((q) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(q)]).join('')}`]);
    ticks.reverse();
    const P = chart(B, right, { lo, hi: c.w.P0 * 1.3, log: true, ticks, label: slim ? 'Pressure, bar' : 'Pressure of the air, bar' }, { lo: 0, hi: 62, ticks: [0, 20, 40, 60].map((v) => [v, `${v}`]), label: slim ? 'Height, km' : 'Height, km' });
    line(P, Array.from({ length: 63 }, (_, i) => [airAt(c.w, i).P, i]), { color: C.blue, width: 2.4 });
    trace(ctx, [[P.X(c.P), P.Y(c.z)], [P.X(c.P), P.Y(0)]], alpha(C.muted, 0.8), 1.2, [3, 4]);
    bead(ctx, P.X(c.P), P.Y(c.z));
    hold(P.X(c.P), P.Y(c.z), (st, x, y) => { st.z = clamp(P.Y.invert(y), 0, 60); });

  },
  law: () => [String.raw`P\approx P_0\,e^{-z/H}`, String.raw`H=\frac{RT}{Mg}`],
  liveRows: (s, c) => kv('Pressure', press(c.P)) + kv('Of the ground’s', `${amount(100 * c.share)}%`) + kv('Temperature', `${round(c.T)} K, ${`${round(c.T - 273.15)}`.replace('-', '−')} °C`) + kv('Scale height at the ground', `${amount(c.H)} km`) + kv('A soft balloon has grown', `${amount(c.swell)} ×`),
  readout: (s, c) => cells([['Height', `${amount(c.z)} km`], ['Pressure', press(c.P)], ['Temperature', `${round(c.T)} K`], ['Balloon', `${amount(c.swell)} ×`]]),
  coach(s, c) {
    if (s.world === 'venus' && Math.abs(c.z - 50) < 4) return { title: 'A mild layer on Venus', body: 'The ground is at 737 K under 92 bar. Yet 50 km up the pressure is about that of a beach on Earth, and the air is some 80 °C. Two Soviet balloons drifted near here in 1985.' };
    if (s.world === 'titan') return { title: 'Thick air, weak pull', body: 'Titan pulls with a seventh of Earth’s gravity. So its cold air reaches far higher than ours, and the pressure falls slowly as you climb.' };
    if (s.world === 'mars') return { title: 'Thin from the start', body: 'The ground of Mars has the pressure found 35 km above Earth. The top of its great volcano is above nine tenths of even that.' };
    if (c.share < 0.35) return { title: 'Hard to breathe', body: 'Each breath holds a third of the air it does at the sea. The air is cold too, since rising air spreads out and cools.' };
    return { title: 'Each step takes its share', body: 'The air is pressed by the air above it, so it is thickest at the bottom. Each step up leaves less above, and the pressure falls by about the same share each time.' };
  },
});

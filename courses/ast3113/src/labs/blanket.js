/** A blanket of air. Drag a planet in and out, and lay gas on it. Sunlight comes in, and infrared has to get out. */
import { blanket } from '@flux/subjects/physics/planets/air.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, line } from './diagram.js';
import { flatLab } from './flat.js';
import { amount, bead, chart, clamp, halves, mix, ring, rgba, shaft, sun, words, world } from './paint.js';

const { log10, min, max, round } = Math;
const FAR = [-0.5, 1.05];
const GAS = [0, 2.1];
const lay = (s) => 10 ** s.logN - 1;
const ground = (T) => (T < 273 ? mix([232, 240, 246], [150, 176, 200], (T - 180) / 93) : T < 373 ? [70, 128, 196] : mix([190, 112, 62], [236, 92, 40], (T - 373) / 400));
const state = (T) => (T < 273 ? 'water would be ice' : T < 373 ? 'water could be liquid' : 'water would boil away');
const C0 = (T) => `${round(T) - 273}`.replace('-', '−');

export default flatLab({
  id: 'blanket',
  exam: 'u5',
  title: 'A blanket of air',
  hint: 'Drag the planet toward the Sun or away. Use the sliders to add gas or brighten its clouds.',
  gapLimit: 1e-6,
  sliders: [
    { key: 'logD', label: 'Distance from the Sun (AU)', min: FAR[0], max: FAR[1], step: 0.001, log: true },
    { key: 'A', label: 'Share of sunlight thrown back', min: 0, max: 0.9, step: 0.01 },
    { key: 'logN', label: '1 + blankets of gas (1 is no gas)', min: GAS[0], max: GAS[1], step: 0.001, log: true },
  ],
  scenarios: [
    { id: 'earth', name: 'Earth', logD: 0, A: 0.3, logN: log10(1.637) },
    { id: 'bare', name: 'Earth with no such gas', logD: 0, A: 0.3, logN: 0 },
    { id: 'venus', name: 'Venus', logD: log10(0.723), A: 0.77, logN: log10(112) },
    { id: 'mars', name: 'Mars', logD: log10(1.524), A: 0.25, logN: log10(1.08) },
  ],
  tiny: 'One blanket stops all the infrared that meets it and sends half back down. Less than one stops a part.',
  compute: (s) => blanket({ d: 10 ** s.logD, A: s.A, n: lay(s) }),
  predictions: [
    { id: 'blanket-venus', scenario: 'venus', ask: 'Take all the gas off Venus, and keep its bright clouds. Is the bare planet warmer or colder than today’s Earth, at 288 K?', apply(s) { s.logN = 0; }, watch: [{ id: 'w', label: 'Warmer than 288 K', get: (c) => c.T > 288 }], mode: 'bool', expect: { w: false }, why: 'Its clouds throw back so much light that Venus takes in less sunlight than Earth does. Only the gas makes it hot.' },
    { id: 'blanket-far', scenario: 'bare', ask: 'Move the bare planet four times as far from the Sun. By what factor does its temperature change?', apply(s) { s.logD += log10(4); }, watch: [{ id: 't', label: 'Temperature, in kelvin', get: (c) => c.T }], mode: 'factor', factors: [0.0625, 0.25, 0.5, 1], expect: { t: 0.5 }, why: 'It gets 1/16 of the light. What it gives off goes as the fourth power of its temperature, and the fourth root of 1/16 is one half.' },
  ],
  draw(B, s, c, { blind, hold }) {
    const { ctx } = B;
    const [left, right, slim] = halves(B.free, 0.54, 0.52);
    const W = left.x1 - left.x0;
    const H = left.y1 - left.y0;
    // Above: the Sun and the planet, on a scale of equal steps.
    const y = left.y0 + (slim ? 34 : 50);
    const x0 = left.x0 + (slim ? 8 : 14);
    const px = (v) => x0 + 26 + ((v - FAR[0]) / (FAR[1] - FAR[0])) * (W - (slim ? 50 : 66));
    sun(ctx, x0, y, slim ? 9 : 14);
    ctx.strokeStyle = alpha(C.muted, 0.4); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0 + 18, y); ctx.lineTo(left.x1 - 4, y); ctx.stroke();
    const at = px(blind ? 0 : s.logD);
    world(ctx, at, y, slim ? 7 : 10, blind ? [140, 150, 160] : ground(c.T));
    // Below: its ground, its gas, and the streams of heat.
    const gy = left.y1 - (slim ? 30 : 44);
    const top = y + (slim ? 34 : 52);
    ctx.fillStyle = rgba(blind ? [104, 108, 112] : ground(c.T)); ctx.fillRect(left.x0, gy, W, left.y1 - gy - (slim ? 20 : 26));
    if (blind) { words(ctx, 'sunlight comes in', left.x0 + W * 0.3, top - 8, { color: C.gold }); shaft(ctx, left.x0 + W * 0.3, top + 4, left.x0 + W * 0.3, gy - 4, C.gold, 4); words(ctx, 'a planet’s ground', left.x0 + W / 2, left.y1 - 9, { color: C.muted }); return; }
    ring(ctx, at, y, slim ? 12 : 16, C.yellow, [], 2);
    hold(at, y, (st, mx) => { st.logD = clamp(FAR[0] + ((mx - x0 - 26) / (W - (slim ? 50 : 66))) * (FAR[1] - FAR[0]), ...FAR); }, 42);
    words(ctx, `${amount(c.d)} AU`, clamp(at, left.x0 + 26, left.x1 - 26), y - (slim ? 22 : 30), { color: C.text });
    const thick = min(1, log10(1 + c.n) / 2.05);
    const band = (gy - top) * 0.36;
    const by = gy - (gy - top) * 0.5;
    if (c.n > 0.005) { ctx.fillStyle = `rgba(226, 176, 110, ${0.12 + 0.6 * thick})`; ctx.fillRect(left.x0, by - band / 2, W, band); words(ctx, slim ? 'gas' : 'gas that stops infrared', left.x0 + W - 6, by, { color: C.text, align: 'right', edge: '#0e0f12' }); }
    const w = (q) => clamp(1.5 + 7 * (Math.log10(max(1, q)) / 4.3) ** 2, 1.5, 9);
    const col = (u) => left.x0 + W * u;
    shaft(ctx, col(0.16), top - 8, col(0.16), gy - 3, C.gold, w(c.taken));
    shaft(ctx, col(0.38), gy - 3, col(0.38), c.n > 0.005 ? by + band / 2 : top, C.red, w(c.up));
    if (c.n > 0.02) shaft(ctx, col(0.58), by + band / 2, col(0.58), gy - 3, C.red, w(c.back));
    if (c.n > 0.005) shaft(ctx, col(0.48), by - band / 2, col(0.48), top - 8, C.red, w(c.taken));
    words(ctx, slim ? `${round(c.T)} K` : `${round(c.T)} K, ${C0(c.T)} °C: ${state(c.T)}`, left.x0 + W / 2, left.y1 - 9, { bold: true, color: c.T >= 273 && c.T < 373 ? C.teal : C.text });
    const lo = 60;
    const hi = max(600, 1.15 * blanket({ d: 0.32, A: s.A, n: c.n }).T);
    const P = chart(B, right, { lo: 0.3, hi: 11.5, log: true, ticks: slim ? [0.5, 1, 3, 10] : [0.3, 0.5, 1, 2, 5, 10], label: slim ? 'AU' : 'Distance from the Sun, AU' }, { lo, hi, log: true, ticks: [100, 200, 400, 800, 1600].filter((v) => v < hi).map((v) => [v, `${v}`]), label: slim ? 'Ground, K' : 'Temperature of the ground, K' });
    ctx.fillStyle = alpha(C.blue, 0.16); ctx.fillRect(P.box.x0, P.Y(373), P.box.x1 - P.box.x0, P.Y(273) - P.Y(373));
    words(ctx, slim ? 'water' : 'liquid water', P.box.x1 - 3, P.Y(320), { color: C.blue, align: 'right' });
    line(P, [0.3, 11.5].map((d) => [d, c.cold * Math.sqrt(c.d / d)]), { color: alpha(C.muted, 0.9), width: 1.5, dash: [4, 4] });
    line(P, [0.3, 11.5].map((d) => [d, c.T * Math.sqrt(c.d / d)]), { color: C.red, width: 2.4 });
    bead(ctx, P.X(c.d), P.Y(c.T));
    hold(P.X(c.d), P.Y(c.T), (st, mx) => { st.logD = clamp(log10(P.X.invert(mx)), ...FAR); });
  },
  law: () => [String.raw`T_0=\left[\frac{S(1-A)}{4\sigma}\right]^{1/4}`, String.raw`T=T_0\,(1+n)^{1/4}`],
  liveRows: (s, c) => kv('Sunlight taken in, all round', `${amount(c.taken)} W/m²`) + kv('With no gas', `${round(c.cold)} K`) + kv('Blankets of gas', amount(c.n)) + kv('Infrared up from the ground', `${amount(c.up)} W/m²`) + kv('Infrared back down', `${amount(c.back)} W/m²`),
  readout: (s, c) => cells([['Distance', `${amount(c.d)} AU`], ['Bare', `${round(c.cold)} K`], ['With gas', `${round(c.T)} K`], ['Warmed by', `${round(c.lift)} K`]]),
  coach(s, c) {
    if (c.n < 0.01) return { title: 'No blanket', body: 'The ground sends its heat straight out to space. Earth like this would be at 255 K, or −18 °C. The seas would be frozen over.' };
    if (c.n > 20) return { title: 'Under a hundred blankets', body: 'Each layer warms the one below it. Infrared has to work its way out step by step, and the ground must be very hot to push it through.'.replace('very ', '') };
    if (c.T >= 273 && c.T < 373) return { title: 'Warm enough for seas', body: 'The gas sends part of the heat back, so the ground takes in sunlight and that as well. It warms until the same heat gets out at the top as comes in.' };
    return c.T < 273 ? { title: 'Too cold', body: 'Too little light, or too little gas. Both can be made up for: more gas would warm this planet.' } : { title: 'Too hot', body: 'No seas can last here. Steam is a strong blanket too, so a planet that loses its seas to the air grows hotter still.' };
  },
});

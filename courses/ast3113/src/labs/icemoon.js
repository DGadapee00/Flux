/** Kneaded by tides. Drag a moon nearer to its planet, and see what the bending does to the ice on top of it. */
import { kneaded } from '@flux/subjects/physics/planets/small.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, line } from './diagram.js';
import { flatLab } from './flat.js';
import { ROCK, amount, bead, chart, clamp, halves, ring, rgba, trace, words, world } from './paint.js';

const { log10, max, sqrt } = Math;
const FAR = [log10(150), log10(3000)];
const OWN = 0.09;
const J = 1.898e27;
const watts = (W) => (W < 1e5 ? 'none' : `${amount(W)} W`);
const made = (s, more = {}) => kneaded({ M: s.M, a: 10 ** s.logA, e: s.e, R: s.R, soft: s.soft, own: s.own, top: s.top, deep: s.deep, ...more });

export default flatLab({
  id: 'icemoon',
  exam: 'u6',
  title: 'Kneaded by tides',
  hint: 'Drag the moon toward its planet or away.',
  gapLimit: 0.002,
  sliders: [
    { key: 'logA', label: 'Distance from the planet (1000 km)', min: FAR[0], max: FAR[1], step: 0.001, log: true },
    { key: 'e', label: 'How oval the orbit is, e', min: 0, max: 0.02, step: 0.0001 },
    { key: 'R', label: 'Radius of the moon (km)', min: 200, max: 2700, step: 1 },
  ],
  scenarios: [
    { id: 'europa', name: 'Europa', logA: log10(671), e: 0.0094, R: 1560.8, M: J, soft: 0.0025, own: 0.006, top: 100, deep: 100, icy: true, host: 'jupiter' },
    { id: 'round', name: 'Europa, if its orbit were round', logA: log10(671), e: 0, R: 1560.8, M: J, soft: 0.0025, own: 0.006, top: 100, deep: 100, icy: true, host: 'jupiter' },
    { id: 'enceladus', name: 'Enceladus', logA: log10(238), e: 0.0047, R: 252.1, M: 5.683e26, soft: 0.015, own: 0.001, top: 75, deep: 60, icy: true, host: 'saturn' },
    { id: 'io', name: 'Io, which has no ice', logA: log10(421.8), e: 0.0041, R: 1821.6, M: J, soft: 0.015, own: 0.01, top: 110, deep: 100, icy: false, host: 'jupiter' },
  ],
  tiny: 'The slice below shows the outer part of the moon. How much a moon resists bending is set for each one and is not well known.',
  compute: (s) => made(s),
  predictions: [
    { id: 'ice-oval', scenario: 'europa', ask: 'Make the orbit half as oval. By what factor does the heat from tides change?', apply(s) { s.e /= 2; }, watch: [{ id: 'h', label: 'Heat from tides', get: (c) => c.heat }], mode: 'factor', factors: [0.25, 0.5, 1, 2], expect: { h: 0.25 }, why: 'The bending goes as e, and so does the force that bends. Heat is force times distance, so it goes as e squared.' },
    { id: 'ice-far', scenario: 'europa', ask: 'Move Europa out from 671 to 1000 thousand km and keep its orbit as oval. What happens to the ice?', apply(s) { s.logA = 3; }, watch: [{ id: 'i', label: 'Thickness of the ice', get: (c) => c.shell }], expect: { i: 'bigger' }, why: 'Tides fade fast with distance. There is little heat to carry out, so the ice grows down until it lets out no more than that.' },
  ],
  draw(B, s, c, { blind, hold }) {
    const { ctx } = B;
    const [left, right, slim] = halves(B.free, 0.54, 0.52);
    const W = left.x1 - left.x0;
    const y = left.y0 + (slim ? 40 : 54);
    const x0 = left.x0 + (slim ? 10 : 16);
    const span = W - (slim ? 54 : 84);
    const px = (v) => x0 + (slim ? 34 : 54) + ((v - FAR[0]) / (FAR[1] - FAR[0])) * span;
    world(ctx, x0, y, slim ? 15 : 24, ROCK[s.host] ?? ROCK.jupiter);
    ctx.strokeStyle = alpha(C.muted, 0.4); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0 + (slim ? 18 : 28), y); ctx.lineTo(left.x1 - 2, y); ctx.stroke();
    const at = px(blind ? 2.8 : s.logA);
    const size = (slim ? 5 : 7) + (s.R / 2700) * (slim ? 4 : 7);
    world(ctx, at, y, size, s.icy ? [214, 222, 228] : [222, 196, 96]);
    // The slice: ice, sea and rock to one scale.
    const top = y + (slim ? 42 : 56);
    const low = left.y1 - 22;
    const deep = s.deep * 1.25;
    const Y = (z) => top + ((low - top) * z) / deep;
    const band = (a, b, color) => { ctx.fillStyle = color; ctx.fillRect(left.x0, a, W, b - a); };
    if (blind) { band(top, low, '#3c4046'); words(ctx, 'what is under here?', left.x0 + W / 2, (top + low) / 2, { bold: true }); words(ctx, slim ? 'a slice' : 'a slice through its outer part', left.x0 + W / 2, left.y1 - 9, { color: C.muted }); return; }
    ring(ctx, at, y, size + 7, C.yellow, [], 2);
    hold(at, y, (st, mx) => { st.logA = clamp(FAR[0] + ((mx - px(FAR[0])) / span) * (FAR[1] - FAR[0]), ...FAR); }, 42);
    words(ctx, `${amount(c.a)} thousand km`, clamp(at, left.x0 + (slim ? 48 : 64), left.x1 - (slim ? 60 : 64)), y - (slim ? 24 : 34));
    if (s.icy) {
      band(top, Y(c.shell), '#cfdbe4'); band(Y(c.shell), Y(s.deep), '#1f5f9c'); band(Y(s.deep), low, rgba([104, 88, 74]));
      const tall = (Y(c.shell) - top);
      if (tall > 15) words(ctx, slim ? `ice ${amount(c.shell, 2)} km` : `ice, ${amount(c.shell, 2)} km thick`, left.x0 + W / 2, top + tall / 2, { bold: true, color: '#16202a' });
      if (Y(s.deep) - Y(c.shell) > 15) words(ctx, slim ? `sea ${amount(c.sea, 2)} km` : `sea, ${amount(c.sea, 2)} km deep`, left.x0 + W / 2, (Y(c.shell) + Y(s.deep)) / 2, { bold: true });
      words(ctx, 'rock', left.x0 + W / 2, (Y(s.deep) + low) / 2, { color: C.text });
      words(ctx, tall > 15 ? (slim ? 'a slice' : 'a slice through its outer part') : `ice: ${amount(c.shell, 2)} km`, left.x0 + W / 2, left.y1 - 9, { color: C.muted });
    } else {
      band(top, low, rgba([92, 74, 62])); band(top, top + 5, rgba([222, 196, 96]));
      const hot = clamp(c.flow / 2.5, 0, 1);
      for (let i = 0; i < 7; i++) { const x = left.x0 + W * (0.09 + 0.137 * i); const h = (low - top) * (0.3 + 0.6 * ((i * 0.618) % 1)) * sqrt(hot); ctx.fillStyle = `rgba(255, ${120 + 20 * (i % 3)}, 40, 0.9)`; ctx.fillRect(x - 2, low - h, 4, h); ctx.beginPath(); ctx.ellipse(x, low - h * 0.35, W * 0.05 * hot + 1, 8 * hot + 1, 0, 0, 7); ctx.fill(); }
      words(ctx, c.flow > 0.5 ? 'melts inside' : 'solid rock', left.x0 + W / 2, left.y1 - 9, { bold: true, color: c.flow > 0.5 ? C.red : C.muted });
    }
    const [lo, hi] = [0.0005, 300];
    const P = chart(B, right, { lo: 150, hi: 3000, log: true, ticks: slim ? [200, 1000] : [200, 500, 1000, 2000], label: slim ? 'Distance, 1000 km' : 'Distance from the planet, 1000 km' }, { lo, hi, log: true, ticks: [[0.001, '0.001'], [0.01, '0.01'], [0.1, '0.1'], [1, '1'], [10, '10'], [100, '100']].filter((_, i) => !slim || i % 2 === 0), label: slim ? 'Heat, W/m²' : 'Heat out of each m², in W' });
    line(P, Array.from({ length: 60 }, (_, i) => 150 * 20 ** (i / 59)).map((a) => [a, max(lo, made(s, { a }).flow)]).filter(([, f]) => f <= hi), { color: C.red, width: 2.4 });
    trace(ctx, [[P.box.x0, P.Y(OWN)], [P.box.x1, P.Y(OWN)]], alpha(C.blue, 0.9), 1.3, [4, 4]);
    words(ctx, slim ? 'Earth' : 'Earth’s own heat', P.box.x1 - 3, P.Y(OWN) - 9, { color: C.blue, align: 'right' });
    bead(ctx, P.X(c.a), P.Y(clamp(c.flow, lo, hi)));
    hold(P.X(c.a), P.Y(clamp(c.flow, lo, hi)), (st, mx) => { st.logA = clamp(log10(max(1, P.X.invert(mx))), ...FAR); });
  },
  law: () => [String.raw`\dot E=\tfrac{21}{2}\,\frac{k_2}{Q}\,\frac{n^5R^5e^2}{G}`, String.raw`\text{ice}=\frac{567\,\ln(270/T_{\text{top}})}{F}`],
  liveRows: (s, c) => kv('Once round', `${amount(c.days)} days`) + kv('Heat from tides', watts(c.heat)) + kv('Heat out of each m²', `${amount(c.flow)} W`) + (s.icy ? kv('Ice', `${amount(c.shell)} km`) + kv('Sea under it', `${amount(c.sea)} km`) : kv('Times Earth’s own', amount(c.flow / OWN))),
  readout: (s, c) => cells([['Distance', `${amount(c.a)}k km`], ['Tidal heat', watts(c.heat)], ['Out of each m²', `${amount(c.flow)} W`], s.icy ? ['Ice', `${amount(c.shell)} km`] : ['Once round', `${amount(c.days)} d`]]),
  coach(s, c) {
    if (c.e === 0) return { title: 'No bending, no heat', body: 'On a round orbit the tide never changes, so the moon holds one shape and does not rub. Only the rock’s own slow heat is left. Why are real orbits not round? The next moon pulls at the same place again and again.' };
    if (!s.icy) return c.flow > 0.5 ? { title: 'The most volcanic place we know', body: 'Io lets out over twenty times as much heat from each square metre as Earth does. Its volcanoes cover old craters as fast as they form.' } : { title: 'Too far out', body: 'Here Io would be a dead ball like our Moon.' };
    if (c.sea < 1) return { title: 'Frozen to the bottom', body: 'The heat that comes out is too small to keep any water liquid. Ice reaches down to the rock.' };
    return { title: 'A sea under ice', body: 'Heat must cross the ice to get out. The more heat there is, the thinner the ice that can carry it. So the ice settles at a thickness and the water below stays liquid, far from the warmth of the Sun.' };
  },
});

/** How high can it stand? Drag the peak up until the rock at the bottom gives way. */
import { mountain } from '@flux/subjects/physics/planets/surface.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, line } from './diagram.js';
import { flatLab } from './flat.js';
import { amount, bead, chart, clamp, halves, mix, ring, rgba, trace, words, within } from './paint.js';

const { log10, max, exp } = Math;
const SPANS = [12, 30, 60, 120, 300, 600];
const TALL = [1, 250];
const REAL = [['Everest', 9.81, 8.85], ['Olympus Mons', 3.71, 21.9], ['Io', 1.796, 17.7], ['Moon', 1.62, 7]];

export default flatLab({
  id: 'mountain',
  exam: 'u3',
  title: 'How high can it stand?',
  hint: 'Drag the peak. The glow shows how hard the rock below is pressed.',
  gapLimit: 0.003,
  sliders: [
    { key: 'logH', label: 'Height of the mountain (km)', min: 0, max: 2.4, step: 0.001, log: true },
    { key: 'logG', label: 'Surface gravity (m/s²)', min: -0.7, max: 1.4, step: 0.001, log: true },
    { key: 'strength', label: 'Crushing strength of the rock (MPa)', min: 50, max: 400, step: 5 },
  ],
  scenarios: [
    { id: 'everest', name: 'Everest, on Earth', logH: log10(8.85), logG: log10(9.81), strength: 250, rho: 2700 },
    { id: 'olympus', name: 'Olympus Mons, on Mars', logH: log10(21.9), logG: log10(3.71), strength: 250, rho: 2900 },
    { id: 'io', name: 'South Boösaule, on Io', logH: log10(17.7), logG: log10(1.796), strength: 250, rho: 2900 },
    { id: 'wrong', name: 'Olympus Mons moved to Earth', logH: log10(21.9), logG: log10(9.81), strength: 250, rho: 2900 },
  ],
  tiny: 'The width is not to scale. Dashed: the highest this rock can stand here.',
  compute: (s) => mountain({ h: 10 ** s.logH, g: 10 ** s.logG, strength: s.strength, rho: s.rho }),
  predictions: [
    { id: 'mount-g', scenario: 'everest', ask: 'Cut the gravity to one third, and keep the rock. What happens to the greatest height?', apply(s) { s.logG -= log10(3); }, watch: [{ id: 'm', label: 'Greatest height', get: (c) => c.most }], mode: 'factor', factors: [1, 1.7, 3, 9], expect: { m: 3 }, why: 'The weight on the base is ρgh. With a third of the gravity you can stack three times the height before the base feels the same load.' },
    { id: 'mount-wide', scenario: 'wrong', ask: 'This mountain is too high for Earth. Lower it to 8 km. Does it hold?', apply(s) { s.logH = log10(8); }, watch: [{ id: 'h', label: 'It holds', get: (c) => c.holds }], mode: 'bool', expect: { h: true }, why: 'At 8 km the base carries 228 MPa, and this rock can take 250.' },
  ],
  draw(B, s, c, { blind, hold }) {
    const { ctx } = B;
    const [left, right, slim] = halves(B.free, 0.54, 0.52);
    const W = left.x1 - left.x0;
    const ground = left.y1 - (slim ? 26 : 40);
    const roof = left.y0 + (slim ? 26 : 40);
    const span = SPANS.find((v) => v >= max(1.3 * c.most, 1.12 * c.h)) ?? 600;
    const Y = (h) => ground - ((ground - roof) * h) / span;
    const h = blind ? span / 2 : c.h;
    const cx = left.x0 + W * 0.5;
    const shape = (top, mid, wide) => Array.from({ length: 41 }, (_, i) => { const u = (i - 20) / 20; return [mid + u * wide, Y(top * max(0, (exp(-5 * u * u) - exp(-5)) / (1 - exp(-5))))]; });
    ctx.fillStyle = '#2b2622'; ctx.fillRect(left.x0, ground, W, left.y1 - ground);
    const body = shape(h, cx, W * 0.42);
    const undo = within(ctx, { x0: left.x0, x1: left.x1, y0: left.y0, y1: ground });
    const press = blind ? 0 : clamp(c.share, 0, 1.3);
    const g = ctx.createLinearGradient(0, Y(h), 0, ground);
    g.addColorStop(0, rgba([150, 138, 124])); g.addColorStop(1, rgba(mix([150, 138, 124], [235, 78, 48], press)));
    ctx.fillStyle = g; ctx.beginPath(); body.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill();
    if (!blind && !c.holds) for (const [u, v] of [[-0.35, 0.3], [-0.12, 0.45], [0.1, 0.38], [0.3, 0.27]]) { const x = cx + u * W * 0.42; trace(ctx, [[x, ground], [x + 7, ground - 12], [x - 3, ground - 22], [x + 5, ground - (ground - Y(h)) * v]], '#14100e', 2); }
    undo();
    if (blind) { words(ctx, 'a mountain', cx, left.y1 - 9, { color: C.muted }); return; }
    trace(ctx, [[left.x0 + 2, Y(c.most)], [left.x1 - 2, Y(c.most)]], alpha(C.red, 0.85), 1.6, [5, 4]);
    words(ctx, slim ? `limit ${amount(c.most)} km` : `this rock can stand ${amount(c.most)} km`, left.x0 + 3, Y(c.most) - 10, { color: C.red, align: 'left', edge: '#0e0f12' });
    ring(ctx, cx, Y(c.h), slim ? 9 : 11, C.yellow, [], 2);
    hold(cx, Y(c.h), (st, px, py) => { st.logH = log10(clamp((span * (ground - py)) / (ground - roof), ...TALL)); }, 44);
    words(ctx, c.holds ? `${amount(c.h)} km, and it holds` : slim ? 'the base gives way' : `${amount(c.h)} km: the base gives way`, cx, left.y1 - 9, { bold: true, color: c.holds ? C.text : C.red });
    const P = chart(B, right, { lo: 0.2, hi: 25, log: true, ticks: slim ? [0.3, 1, 3, 10] : [0.3, 1, 3, 10, 20], label: slim ? 'Gravity, m/s²' : 'Surface gravity, m/s²' }, { lo: 1, hi: 400, log: true, ticks: [1, 10, 100].map((v) => [v, `${v}`]), label: slim ? 'Height, km' : 'Height, km' });
    line(P, [[0.2, (c.most * c.g) / 0.2], [25, (c.most * c.g) / 25]].map(([x, y]) => [x, y]), { color: alpha(C.red, 0.9), width: 2, dash: [5, 4] });
    for (const [name, gg, hh] of REAL) {
      ctx.fillStyle = C.teal; ctx.beginPath(); ctx.arc(P.X(gg), P.Y(hh), 3, 0, 7); ctx.fill();
      if (!slim) words(ctx, name, P.X(gg) + (name === 'Everest' ? 0 : name === 'Olympus Mons' ? 16 : -16), P.Y(hh) + (name === 'Everest' ? 18 : name === 'Olympus Mons' ? -6 : 0), { color: C.teal, align: name === 'Everest' ? 'center' : name === 'Olympus Mons' ? 'left' : 'right', edge: '#0e0f12' });
    }
    bead(ctx, P.X(c.g), P.Y(c.h));
    hold(P.X(c.g), P.Y(c.h), (st, px, py) => { st.logG = clamp(log10(P.X.invert(px)), -0.7, 1.4); st.logH = log10(clamp(P.Y.invert(py), ...TALL)); });
  },
  law: () => [String.raw`\rho g h\le Y`, String.raw`h_{\text{most}}=\frac{Y}{\rho g}`],
  liveRows: (s, c) => kv('Load on the base', `${amount(c.load)} MPa`) + kv('The rock can take', `${amount(c.strength)} MPa`) + kv('Greatest height here', `${amount(c.most)} km`) + kv('This one, of the greatest', `${Math.round(100 * c.share)}%`),
  readout: (s, c) => cells([['Height', `${amount(c.h)} km`], ['Gravity', `${amount(c.g)} m/s²`], ['Greatest', `${amount(c.most)} km`], ['Now', c.holds ? 'holds' : 'sinks']]),
  coach(s, c) {
    if (!c.holds) return { title: 'The base gives way', body: 'The rock at the bottom is pressed harder than it can bear. It cracks and creeps sideways, and the peak sinks back toward the red line.' };
    if (c.share > 0.8) return { title: 'Close to the limit', body: 'Earth’s highest peak and the highest volcano on Mars both stand near this line. Mars has 0.38 of Earth’s gravity, and its volcano is about 2.5 times as high.' };
    return { title: 'Room to grow', body: 'The limit is a ceiling. It does not say a mountain will be built. The Moon could hold far higher peaks than it has, but nothing there pushed them up.' };
  },
});

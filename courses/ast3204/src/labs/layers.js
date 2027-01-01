/** Down into a star. The learner drags a depth, and sees what has to hold up everything above it. */
import { layer, layers } from '@flux/subjects/physics/starcore.js';
import { C, alpha, amount, bead, begin, cells, chart, clamp, css, curve, halves, kv, makeLab, near, ring, legend, sci, shaft, suns, trace, words } from './kit.js';

const SLIDERS = [
  { key: 'x', label: 'Distance from the middle (share of the radius)', min: 0, max: 1, step: 0.001 },
  { key: 'logM', label: 'Mass (Suns)', min: -0.8, max: 1.3, step: 0.01, log: true },
  { key: 'logR', label: 'Radius (Suns)', min: -0.8, max: 1, step: 0.01, log: true },
  { key: 'n', label: 'How strongly it packs to the middle (n)', min: 1.5, max: 3.25, step: 0.05 },
];
const pct = (x) => `${amount(100 * x)}%`;
const heat = (T) => `${amount(T / 1e6)} million K`;
/** From the color of a cool layer to the color of the core. */
const glow = (u) => css([255, 120 + 130 * u, 40 + 190 * u * u], 0.25 + 0.75 * u);
let S = null;
let P = null;

export default makeLab({
  id: 'layers', exam: 'u6', title: 'Down into a star',
  hint: 'Drag the white ring toward the middle.',
  gapLimit: 0.006,
  sliders: SLIDERS,
  scenarios: [
    { id: 'sun', name: 'The Sun', x: 0.3, logM: 0, logR: 0, n: 3 },
    { id: 'dwarf', name: 'A red dwarf, 0.2 Suns', x: 0.5, logM: Math.log10(0.2), logR: Math.log10(0.23), n: 1.5 },
    { id: 'big', name: 'A star of 10 Suns', x: 0.3, logM: 1, logR: Math.log10(5.5), n: 3 },
  ],
  tip: 'n says how the gas is packed. 1.5 fits a star that is stirred all through. 3 fits one like the Sun.',
  compute: layers,
  hand: {
    near: (s, x, y) => (!!S && Math.abs(Math.hypot(x - S.mid[0], y - S.mid[1]) - S.r * s.x) < 26 && Math.hypot(x - S.mid[0], y - S.mid[1]) < S.r + 26) || (!!P && near(x, y, P.X(s.x), P.Y(P.now))),
    move(s, x, y) { s.x = clamp(P && x > S.right ? P.X.invert(x) : Math.hypot(x - S.mid[0], y - S.mid[1]) / S.r, 0, 1); },
  },
  predictions: [
    { id: 'layers-mass', scenario: 'sun', ask: 'Double the Sun’s mass and keep its radius. By what factor does the pressure in the middle change?', apply(s) { s.logM = Math.log10(2); s.x = 0; }, watch: [{ id: 'P', label: 'Pressure in the middle', get: (c) => c.P }], mode: 'factor', factors: [16, 4, 2, 1], expect: { P: 4 }, why: 'There is twice the gas to hold up, and each kilogram is pulled twice as hard. Pressure goes as mass squared.' },
    { id: 'layers-radius', scenario: 'sun', ask: 'Squeeze the same mass into half the radius. By what factor does the pressure in the middle change?', apply(s) { s.logR = Math.log10(0.5); }, watch: [{ id: 'P', label: 'Pressure in the middle', get: (c) => c.P }], mode: 'factor', factors: [16, 8, 4, 2], expect: { P: 16 }, why: 'The pull is 4 times as strong, and it is held up by a quarter of the area. Pressure goes as M²/R⁴.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.5);
    const mid = [(left.x0 + left.x1) / 2, (left.y0 + left.y1) / 2];
    const r = Math.min(left.x1 - left.x0, left.y1 - left.y0 - 36) / 2 - 8;
    S = { mid, r, right: right.x0 + 8 };
    if (blind) { ctx.fillStyle = 'rgba(255, 170, 70, 0.35)'; ctx.beginPath(); ctx.arc(...mid, r, 0, 2 * Math.PI); ctx.fill(); } else {
      const g = ctx.createRadialGradient(...mid, 0, ...mid, r);
      for (let i = 0; i <= 16; i++) g.addColorStop(i / 16, glow(layer({ ...c, x: i / 16 }).share));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(...mid, r, 0, 2 * Math.PI); ctx.fill();
    }
    ring(ctx, ...mid, r, C.yellow, [], 1.5);
    const at = Math.max(r * s.x, 4);
    ring(ctx, ...mid, at, C.text, [], 2.5);
    if (!blind && s.x > 0.06 && s.x < 0.99) {
      // Weight above presses in. Pressure below pushes out. At rest the two are equal.
      const len = clamp(r * 0.26, 16, 46);
      for (const a of [0.25, 0.75, 1.25, 1.75].map((v) => v * Math.PI)) {
        const [ux, uy] = [Math.cos(a), Math.sin(a)];
        if (at + len < r + 20) shaft(ctx, mid[0] + ux * (at + len), mid[1] + uy * (at + len), mid[0] + ux * (at + 3), mid[1] + uy * (at + 3), C.red);
        if (at - len > 2) shaft(ctx, mid[0] + ux * (at - len), mid[1] + uy * (at - len), mid[0] + ux * (at - 3), mid[1] + uy * (at - 3), C.teal);
      }
    }
    words(ctx, blind ? 'the star, cut open' : 'red: weight  ·  green: pressure', mid[0], left.y1 - 8, { color: C.muted });
    if (blind) { P = null; return; }
    // In a narrow chart the curves fill the box, so the names go under it.
    const thin = right.x1 - right.x0 < 260;
    P = chart(B, right, { lo: 0, hi: 1, ticks: [[0, 'middle'], [0.5, 'half'], [1, 'edge']], label: '' }, { lo: 0, hi: 1.04, ticks: [[0, '0'], [0.5, '50%'], [1, '100%']], label: 'Share of the greatest value' }, { left: 48, right: 20, top: 38, bottom: thin ? 42 : 26 });
    const all = curve((x) => x, 0, 1, 70).map(([x]) => [x, layer({ ...c, x })]);
    trace(P, all.map(([x, l]) => [x, l.inside]), { color: C.blue, width: 2.5 });
    trace(P, all.map(([x, l]) => [x, l.share]), { color: C.red, width: 2.5 });
    trace(P, all.map(([x, l]) => [x, l.PAt / l.P]), { color: C.teal, width: 2.5 });
    P.now = c.share;
    trace(P, [[s.x, 0], [s.x, 1]], { color: alpha(C.text, 0.5), width: 1.2, dash: [4, 4] });
    for (const [v, color] of [[c.inside, C.blue], [c.PAt / c.P, C.teal]]) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(P.X(s.x), P.Y(v), 4.5, 0, 2 * Math.PI); ctx.fill(); }
    bead(P, s.x, c.share);
    if (thin) for (const [name, color, at] of [['mass', C.blue, 0], ['temp.', C.red, 0.36], ['pressure', C.teal, 1]]) words(ctx, name, P.X(at) + (at ? 0 : -14), P.box.y1 + 30, { color, align: at === 1 ? 'right' : at ? 'center' : 'left' });
    else legend(P, [['mass inside', C.blue], ['temperature', C.red], ['pressure', C.teal]], ['inside', 'share'].map((k) => all.map(([x, l]) => [x, l[k]])).concat([all.map(([x, l]) => [x, l.PAt / l.P])]), [[s.x, c.share]]);
  },
  law: () => [String.raw`\frac{dP}{dr}=-\frac{Gm\rho}{r^2}`, String.raw`P_{\text{middle}}\propto\frac{M^2}{R^4}`],
  liveRows: (s, c) => kv('Pressure here', `${sci(c.PAt)} Pa`) + kv('Density here', `${sci(c.rhoAt)} kg/m³`) + kv('Temperature here', heat(c.TAt)) + kv('Mass inside', pct(c.inside)) + kv('Middle', `${heat(c.T)}, ${sci(c.rho)} kg/m³`),
  readout: (s, c) => cells([['Star', `${suns(c.M, amount)}`], ['Here', heat(c.TAt)], ['Pressure', `${sci(c.PAt)} Pa`], ['Mass inside', pct(c.inside)]]),
  coach(s, c) {
    if (s.x < 0.05) return { title: 'The middle', body: 'Everything presses on this spot. Here gravity pulls equally from every side, so it is zero. The pressure is at its greatest.' };
    if (c.inside > 0.9) return { title: 'Thin outer layers', body: `${pct(c.inside)} of the mass is below you. The outer part of a star takes up most of the room and holds little of the gas.` };
    return { title: 'Each layer carries the ones above', body: 'The pressure below a layer is greater than the pressure above it. The difference is exactly the weight of that layer. It is so at every depth, or the star would move.' };
  },
});

/** The curve of growth. The learner adds atoms, and a line first deepens, then fills, then spreads. */
import { equivalentWidth, growth, voigt } from '@flux/subjects/physics/stargas.js';
import { C, EDGE, alpha, amount, bead, begin, cells, chart, clamp, curve, halves, kv, makeLab, near, power, trace, words } from './kit.js';

const SLIDERS = [
  { key: 'logTau', label: 'Atoms in the way (optical depth at the middle)', min: -1.5, max: 5, step: 0.01, log: true },
  { key: 'logA', label: 'Damping (natural width ÷ Doppler width)', min: -3, max: -1, step: 0.01, log: true },
];
const SPAN = 12;
const memo = new Map();
const line = (a) => { const key = a.toFixed(5); if (!memo.has(key)) { if (memo.size > 40) memo.clear(); memo.set(key, curve((t) => equivalentWidth(t, a, voigt, 200), 10 ** -1.5, 1e5, 60, true)); } return memo.get(key); };
let S = null;
let P = null;
const stage = (c) => (c.slope > 0.75 ? 'weak' : c.slope > 0.4 && c.tau > 50 ? 'spread' : 'full');

export default makeLab({
  id: 'growth', exam: 'u5', title: 'A line fills up',
  hint: 'Drag the bottom of the dark line, or the yellow bead.',
  gapLimit: 0.012,
  sliders: SLIDERS,
  scenarios: [
    { id: 'weak', name: 'A rare element: a weak line', logTau: -1.3, logA: -2 },
    { id: 'full', name: 'A full line', logTau: 1.3, logA: -2 },
    { id: 'spread', name: 'A very strong line, like calcium in the Sun', logTau: 4, logA: -2 },
  ],
  tip: 'The width is in Doppler widths: the spread that the heat of the atoms gives the line.',
  compute: growth,
  hand: {
    near: (s, x, y) => (!!S && near(x, y, S.x, S.y, 30)) || (!!P && near(x, y, P.X(10 ** s.logTau), P.Y(P.W))),
    move(s, x, y) {
      const t = P && (x > S.right || y > S.below) ? P.X.invert(x) : -Math.log(clamp((S.y1 - y) / (S.y1 - S.y0), 1e-3, 0.97));
      s.logTau = clamp(Math.log10(Math.max(1e-6, t)), -1.5, 5);
    },
  },
  predictions: [
    { id: 'growth-weak', scenario: 'weak', ask: 'This weak line gets twice as many atoms. By what factor does its width change?', apply(s) { s.logTau += Math.log10(2); }, watch: [{ id: 'W', label: 'Width of the line', get: (c) => c.W }], mode: 'factor', tol: 0.04, factors: [4, 2, 1.41, 1], expect: { W: 2 }, why: 'While the line is weak, no atom stands in another’s shadow. Each one takes its own share of light, so the width counts atoms.' },
    { id: 'growth-full', scenario: 'full', ask: 'This line is already black in the middle. Give it twice the atoms. What happens to the light at its very middle?', apply(s) { s.logTau += Math.log10(2); }, watch: [{ id: 'c', label: 'Light left at the middle, to the nearest percent', get: (c) => Math.round(100 * c.centre) }], expect: { c: 'same' }, why: 'There is no light left there to take. New atoms can work only at the edges of the line, so it grows slowly.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.48);
    const [x0, x1, y0] = [left.x0 + 10, left.x1 - 10, left.y0 + 22];
    const strip = Math.max(18, 0.12 * (left.y1 - left.y0));
    const [top, y1] = [y0 + strip + 16, left.y1 - 30];
    const U = (px) => (((px - x0) / (x1 - x0)) * 2 - 1) * SPAN;
    const light = (u) => Math.exp(-c.tau * voigt(c.a, u));
    // The line as it looks in a spectrum, and its shape below.
    for (let px = x0; px < x1; px += 1) { const v = blind ? 1 : light(U(px)); ctx.fillStyle = `rgb(${Math.round(240 * v)}, ${Math.round(196 * v)}, ${Math.round(70 * v)})`; ctx.fillRect(px, y0, 1.5, strip); }
    words(ctx, 'the spectrum', x0, y0 - 10, { color: C.muted, align: 'left' });
    ctx.fillStyle = alpha(C.yellow, 0.1); ctx.fillRect(x0, top, x1 - x0, y1 - top);
    const mid = (x0 + x1) / 2;
    S = { x: mid, y: y1 - c.centre * (y1 - top), y0: top, y1, right: right.x0 > left.x0 + 20 ? right.x0 + 6 : Infinity, below: right.y0 > left.y0 + 20 ? right.y0 + 6 : Infinity };
    words(ctx, '← wavelength →', mid, y1 + 14, { color: C.muted });
    if (blind) { P = null; return; }
    ctx.beginPath(); ctx.moveTo(x0, y1);
    for (let px = x0; px <= x1; px += 1) ctx.lineTo(px, y1 - light(U(px)) * (y1 - top));
    ctx.lineTo(x1, y1); ctx.closePath(); ctx.fillStyle = alpha(C.yellow, 0.45); ctx.fill();
    const half = ((x1 - x0) * c.W) / (4 * SPAN);
    if (half < (x1 - x0) / 2) { ctx.strokeStyle = C.red; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]); ctx.strokeRect(mid - half, top, 2 * half, y1 - top); ctx.setLineDash([]); }
    ctx.fillStyle = C.yellow; ctx.beginPath(); ctx.arc(S.x, S.y, 7, 0, 2 * Math.PI); ctx.fill();
    const note = half < (x1 - x0) / 2 ? 'red: same light lost' : 'wider than this';
    ctx.font = "12px Inter, system-ui, -apple-system, 'Segoe UI', sans-serif";
    ctx.fillStyle = EDGE; ctx.fillRect(x0 + 4, y1 - 36, ctx.measureText(note).width + 10, 19);
    words(ctx, note, x0 + 9, y1 - 26, { color: C.red, align: 'left' });
    P = chart(B, right, { lo: 10 ** -1.5, hi: 1e5, log: true, ticks: [-1, 1, 3, 5].map((e) => [10 ** e, power(e)]), label: 'Atoms in the way' }, { lo: 0.03, hi: 300, log: true, ticks: [[0.1, '0.1'], [1, '1'], [10, '10'], [100, '100']], label: 'Width of the line' }, { left: 42, right: 16, top: 38, bottom: 42 });
    P.W = c.W;
    trace(P, line(c.a), { color: C.text, width: 2.5 });
    for (const [t, name, w] of [[2, 'weak', 0.14], [20, 'full', 7.5], [3000, 'spreading', 2.6]]) words(ctx, name, P.X(t), P.Y(w) - 6, { color: C.muted, edge: EDGE });
    bead(P, c.tau, c.W);
  },
  law: () => [String.raw`W=\int\left(1-e^{-\tau_\lambda}\right)d\lambda`, String.raw`\text{weak: }W\propto N`, String.raw`\text{spreading: }W\propto\sqrt{N}`],
  liveRows: (s, c) => kv('Optical depth at the middle', amount(c.tau)) + kv('Light left there', c.centre < 1e-3 ? 'none' : `${amount(100 * c.centre)}%`) + kv('Width of the line', `${amount(c.W)} Doppler widths`) + kv('1% more atoms adds', `${(c.slope).toFixed(2)}% to the width`),
  readout: (s, c) => cells([['Depth at the middle', amount(c.tau)], ['Light left there', c.centre < 1e-3 ? 'none' : `${amount(100 * c.centre)}%`], ['Width', amount(c.W)], ['Width grows as', `N<sup>${c.slope.toFixed(2)}</sup>`]]),
  coach(s, c) {
    return {
      weak: { title: 'Every atom counts', body: 'The line is shallow. Twice the atoms takes twice the light, so a weak line is the best one for counting atoms.' },
      full: { title: 'No light left to take', body: 'The middle is black. New atoms only nibble at the sides, so the line hardly grows. A line here says little about how many atoms there are.' },
      spread: { title: 'Wings', body: 'So many atoms are there that even those far off the right wavelength take some light. The line grows wide wings, as the square root of the number.' },
    }[stage(c)];
  },
});

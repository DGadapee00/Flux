/** Why a bubble of gas looks like a ring. The learner drags a line of sight across it. */
import { path, shell } from '@flux/subjects/physics/giants.js';
import { C, alpha, amount, bead, begin, cells, chart, clamp, curve, halves, kv, makeLab, near, trace, words } from './kit.js';

const SLIDERS = [
  { key: 'b', label: 'Where you look (0 is the middle, 1 the edge)', min: 0, max: 1, step: 0.005 },
  { key: 'q', label: 'Size of the hollow (share of the radius)', min: 0, max: 0.95, step: 0.01 },
];
let P = null;
let S = null;

export default makeLab({
  id: 'shell', exam: 'u9', title: 'Why a bubble looks like a ring',
  hint: 'Drag the line of sight up and down.',
  gapLimit: 1e-6,
  sliders: SLIDERS,
  scenarios: [
    { id: 'thin', name: 'A thin bubble of gas', b: 0.3, q: 0.88 },
    { id: 'thick', name: 'A thick shell', b: 0.6, q: 0.6 },
    { id: 'full', name: 'A full ball of gas', b: 0, q: 0 },
  ],
  tip: 'The gas glows evenly and is clear. So a line of sight looks as bright as the length of gas it crosses.',
  compute: shell,
  hand: {
    near: (s, x, y) => (!!S && x < S.right && Math.abs(y - S.Y(s.b)) < 26) || (!!P && near(x, y, P.X(s.b), P.Y(P.now))),
    move(s, x, y) { s.b = clamp(P && x > S.right ? P.X.invert(x) : S.Y.invert(y), 0, 1); },
  },
  predictions: [
    { id: 'shell-thin', scenario: 'thick', ask: 'Make the shell thinner: move its inner edge from 0.6 to 0.9 of the radius. How does the ring stand out against the middle?', apply(s) { s.q = 0.9; }, watch: [{ id: 'k', label: 'ring against middle', get: (c) => c.contrast }], expect: { k: 'bigger' }, why: 'Through the middle you cross two thin walls. Along the inner edge you look down a long wall. The thinner the wall, the greater the difference.' },
    { id: 'shell-full', scenario: 'thin', ask: 'Fill the bubble with gas that glows evenly. Is there still a ring, brighter than the middle?', apply(s) { s.q = 0; }, watch: [{ id: 'r', label: 'A ring brighter than the middle?', mode: 'bool', get: (c) => c.contrast > 1.001 }], expect: { r: false }, why: 'In a full ball the longest line goes through the middle. So the middle is the brightest place, and the glow fades to the edge.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.44);
    const [w, h] = [left.x1 - left.x0, left.y1 - left.y0];
    const wide = w > 1.35 * h;
    // The shell cut open, seen from the side. Your eye is far off to the left.
    const r = wide ? Math.min(w * 0.21, (h - 44) / 2) : Math.min(w * 0.4, (h - 72) / 4);
    const a = wide ? [left.x0 + w * 0.27, left.y0 + h / 2 + 6] : [(left.x0 + left.x1) / 2 + 4, left.y0 + 20 + r];
    const v = wide ? [left.x0 + w * 0.77, a[1]] : [a[0], a[1] + 2 * r + 34];
    const Y = (b) => a[1] - b * r; Y.invert = (y) => (a[1] - y) / r;
    S = { Y, right: right.x0 + 4 };
    words(ctx, 'cut open, from the side', a[0], a[1] - r - 12, { color: C.muted });
    ctx.fillStyle = alpha(C.teal, 0.4); ctx.beginPath(); ctx.arc(a[0], a[1], r, 0, 2 * Math.PI); ctx.arc(a[0], a[1], s.q * r, 0, 2 * Math.PI, true); ctx.fill('evenodd');
    const y = Y(s.b);
    ctx.strokeStyle = alpha(C.text, 0.5); ctx.lineWidth = 1.2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(a[0] - r * 1.25, y); ctx.lineTo(a[0] + r * 1.25, y); ctx.stroke(); ctx.setLineDash([]);
    const out = Math.sqrt(Math.max(0, 1 - s.b * s.b)) * r; const inn = s.b < s.q ? Math.sqrt(s.q * s.q - s.b * s.b) * r : 0;
    ctx.strokeStyle = C.yellow; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(a[0] - out, y); ctx.lineTo(a[0] - inn, y); ctx.moveTo(a[0] + inn, y); ctx.lineTo(a[0] + out, y); ctx.stroke();
    ctx.fillStyle = C.yellow; ctx.beginPath(); ctx.arc(a[0] - r * 1.25, y, 5, 0, 2 * Math.PI); ctx.fill();
    words(ctx, blind ? 'what do you see?' : 'what you see', v[0], v[1] - r - 12, { color: C.muted });
    if (blind) { ctx.strokeStyle = C.muted; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(v[0], v[1], r, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]); P = null; return; }
    const top = Math.max(c.rim, c.middle);
    const g = ctx.createRadialGradient(v[0], v[1], 0, v[0], v[1], r);
    for (let i = 0; i <= 60; i++) { const b = i / 60; g.addColorStop(b, alpha(C.teal, 0.95 * (path(Math.min(b, 0.9999), s.q) / top))); }
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(v[0], v[1], r, 0, 2 * Math.PI); ctx.fill();
    ctx.strokeStyle = C.yellow; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(v[0], v[1] - s.b * r, 5, 0, 2 * Math.PI); ctx.stroke();
    P = chart(B, right, { lo: 0, hi: 1, ticks: [[0, 'middle'], [1, 'edge']], label: 'Where you look' }, { lo: 0, hi: 2.1, ticks: [[0, '0'], [1, '1'], [2, '2']], label: 'Gas crossed (radii)' }, { left: 36, right: 20, top: 38, bottom: 42 });
    trace(P, [...curve((b) => path(b, s.q), 0, s.q, 60), ...curve((b) => path(b, s.q), s.q, 1, 60)], { color: C.teal, width: 2.5 });
    P.now = c.here;
    bead(P, s.b, c.here);
  },
  law: () => [String.raw`\ell=2\left(\sqrt{1-b^2}-\sqrt{q^2-b^2}\right)`, String.raw`\frac{\text{ring}}{\text{middle}}=\sqrt{\frac{1+q}{1-q}}`],
  liveRows: (s, c) => kv('Gas crossed here', `${amount(c.here)} radii`) + kv('Through the middle', `${amount(c.middle)} radii`) + kv('Along the inner edge', `${amount(c.rim)} radii`) + kv('Ring against middle', `× ${amount(c.contrast)}`),
  readout: (s, c) => cells([['Gas crossed', `${amount(c.here)} radii`], ['Middle', `${amount(c.middle)} radii`], ['Ring', `${amount(c.rim)} radii`], ['Ring / middle', `× ${amount(c.contrast)}`]]),
  coach(s, c) {
    if (c.contrast < 1.05) return { title: 'No ring', body: 'The longest way through is the middle. A full ball is brightest there.' };
    if (Math.abs(s.b - s.q) < 0.04) return { title: 'Down the wall', body: 'This line runs along the inside of the wall. It crosses more glowing gas than any other, so this is the brightest part of the ring.' };
    return { title: 'A bubble, seen as a ring', body: 'Look through the middle and you cross two thin walls. Look near the edge and you look along the wall.' };
  },
});

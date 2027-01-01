/** When a star outgrows its own ground. The learner swells it until gas falls to the partner. */
import { afterTransfer, edge, lobe, roche, separation } from '@flux/subjects/physics/binaries.js';
import { C, alpha, amount, bead, begin, cells, chart, clamp, curve, halves, kv, legend, makeLab, near, suns, trace, words } from './kit.js';

const PAIRS = { spill: { M1: 3, M2: 1.5, a: 15 }, algol: { M1: 0.7, M2: 3.17, a: separation(3.87, 2.867) }, tcrb: { M1: 0.93, M2: 1.35, a: separation(2.28, 227.55) } };
const SLIDERS = [
  { key: 'fill', label: 'Radius of the swelling star (share of its first ground)', min: 0.2, max: 1.2, step: 0.005 },
  { key: 'moved', label: 'Share of its mass that has crossed over', min: 0, max: 0.8, step: 0.005 },
];
const work = (s) => {
  const p = PAIRS[s.pair]; const dm = p.M1 * s.moved;
  const first = lobe(p.M1 / p.M2) * p.a; const R = s.fill * first;
  return { ...roche({ M1: p.M1 - dm, M2: p.M2 + dm, a: afterTransfer(p.M1, p.M2, p.a, dm), R }), M1: p.M1 - dm, M2: p.M2 + dm, a: afterTransfer(p.M1, p.M2, p.a, dm), R, first };
};
let P = null;
let S = null;

export default makeLab({
  id: 'roche', exam: 'u10', title: 'A star outgrows its ground',
  hint: 'Drag the edge of the large star outward.',
  gapLimit: 1e-6,
  sliders: SLIDERS,
  scenarios: [
    { id: 'spill', name: 'A swelling star of 3 Suns', pair: 'spill', fill: 0.7, moved: 0 },
    { id: 'algol', name: 'Algol now', pair: 'algol', fill: 1, moved: 0 },
    { id: 'tcrb', name: 'T Coronae Borealis', pair: 'tcrb', fill: 0.963, moved: 0 },
  ],
  extra: { t: 0 },
  moves: (dt, s) => { s.t = (s.t + dt) % 1000; },
  tip: 'The round star is drawn by its average radius. No gas is lost from the pair.',
  compute: work,
  hand: {
    near: (s, x, y) => (!!S && Math.abs(Math.hypot(x - S.x, y - S.y) - S.r) < 16 && x < S.right) || (!!P && near(x, y, P.X(s.moved), P.Y(P.now))),
    move(s, x, y) { if (P && x > S.right) s.moved = clamp(P.X.invert(x), 0, 0.8); else s.fill = clamp(Math.hypot(x - S.x, y - S.y) / S.k / S.first, 0.2, 1.2); },
  },
  predictions: [
    { id: 'roche-shrink', scenario: 'spill', ask: 'A star of 3 Suns begins to spill onto one of 1.5 Suns. After a fifth of its mass has crossed, what has happened to the distance between them?', apply(s) { s.fill = 1; s.moved = 0.2; }, watch: [{ id: 'a', label: 'the distance', get: (c) => c.a }], expect: { a: 'smaller' }, why: 'The heavier star sits near the centre of the orbit and the lighter one far out. Gas that moves to the far star needs more spin. The orbit pays for it by shrinking.' },
    { id: 'roche-widen', scenario: 'algol', ask: 'In Algol the star that spills is now the lighter one. Let another 20% of its mass cross. What happens to the distance?', apply(s) { s.moved = 0.2; }, watch: [{ id: 'a', label: 'the distance', get: (c) => c.a }], expect: { a: 'bigger' }, why: 'Now the gas moves toward the centre of the orbit and gives its spin back. The stars drift apart, and the flow stays slow and steady.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.5);
    const [w, h] = [left.x1 - left.x0, left.y1 - left.y0];
    const m = c.M1 / (c.M1 + c.M2);
    // Outline of both lobes, in units of the distance between the stars.
    const round = (mm) => Array.from({ length: 73 }, (_, i) => { const t = (i * Math.PI) / 72; const r = edge(mm, Math.cos(t), Math.sin(t)); return [r * Math.cos(t), r * Math.sin(t)]; });
    const A = round(m); const Z = round(1 - m);
    const lowX = Math.min(...A.map((p) => p[0])); const highX = 1 - Math.min(...Z.map((p) => p[0]));
    const tall = Math.max(...A.map((p) => p[1]), ...Z.map((p) => p[1]));
    const k = Math.min((w - 20) / (highX - lowX), (h - 74) / (2 * tall)); // pixels for one separation
    const x1 = left.x0 + (w - k * (highX - lowX)) / 2 - lowX * k; const y = (left.y0 + left.y1) / 2; const x2 = x1 + k;
    const outline = (pts, x, dir) => { ctx.beginPath(); pts.forEach(([u, v], i) => (i ? ctx.lineTo(x + dir * u * k, y - v * k) : ctx.moveTo(x + dir * u * k, y - v * k))); [...pts].reverse().forEach(([u, v]) => ctx.lineTo(x + dir * u * k, y + v * k)); ctx.closePath(); };
    const r = (c.R / c.a) * k;
    S = { x: x1, y, r: blind ? s.fill * c.first * (k / c.a) : r, k: k / c.a, first: c.first, right: right.x0 + 2 };
    if (blind || !c.spills) { ctx.save(); if (!blind) { outline(A, x1, 1); ctx.clip(); } ctx.fillStyle = alpha(C.red, 0.85); ctx.beginPath(); ctx.arc(x1, y, r, 0, 2 * Math.PI); ctx.fill(); ctx.restore(); }
    if (!blind && c.spills) {
      outline(A, x1, 1); ctx.fillStyle = alpha(C.red, 0.85); ctx.fill();
      const xl = x1 + c.L1 * S.k; const R = 0.16 * k; const D = k - c.L1 * S.k;
      ctx.strokeStyle = alpha(C.red, 0.9); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(xl - 2, y); ctx.bezierCurveTo(xl + D * 0.4, y + 2, x2 - R * 0.4, y + R * 1.1, x2 + R, y); ctx.stroke();
      ctx.strokeStyle = alpha(C.red, 0.5); ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(x2, y, R, R * 0.7, 0, 0, 2 * Math.PI); ctx.stroke();
      const u = (s.t * 0.7) % 1; const q = 1 - u; const px = q ** 3 * xl + 3 * q * q * u * (xl + D * 0.4) + 3 * q * u * u * (x2 - R * 0.4) + u ** 3 * (x2 + R); const py = y + 3 * q * q * u * 2 + 3 * q * u * u * R * 1.1;
      ctx.fillStyle = C.yellow; ctx.beginPath(); ctx.arc(px, py, 3.5, 0, 2 * Math.PI); ctx.fill();
    }
    ctx.fillStyle = C.blue; ctx.beginPath(); ctx.arc(x2, y, 6, 0, 2 * Math.PI); ctx.fill();
    if (!blind) { ctx.setLineDash([4, 4]); ctx.strokeStyle = C.text; ctx.lineWidth = 1.3; outline(A, x1, 1); ctx.stroke(); outline(Z, x2, -1); ctx.stroke(); ctx.setLineDash([]); }
    words(ctx, blind ? 'will it spill?' : c.spills ? 'it spills over' : 'it keeps its gas', left.x0 + w / 2, left.y0 + 8, { color: blind ? C.muted : c.spills ? C.red : C.teal, bold: !blind });
    words(ctx, `${suns(c.M1, amount)}  ·  ${suns(c.M2, amount)}`, left.x0 + w / 2, left.y1 - 6, { color: C.muted });
    if (blind) { P = null; return; }
    const p = PAIRS[s.pair];
    const room = (v) => { const dm = v * p.M1; return lobe((p.M1 - dm) / (p.M2 + dm)) * afterTransfer(p.M1, p.M2, p.a, dm); };
    const ground = curve(room, 0, 0.8, 60);
    const top = Math.min(Math.max(...ground.map((v) => v[1])), c.first * 2.4) * 1.12;
    const step = [1, 2, 5, 10, 20, 50].find((v) => top / v <= 5) || 100;
    P = chart(B, right, { lo: 0, hi: 0.8, ticks: [[0, '0'], [0.4, '40%'], [0.8, '80%']], label: 'Mass crossed over' }, { lo: 0, hi: top, ticks: Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => [i * step, `${i * step}`]), label: 'Solar radii' }, { left: 40, right: 20, top: 38, bottom: 42 });
    ctx.save(); ctx.beginPath(); ctx.rect(P.box.x0, P.box.y0, P.box.x1 - P.box.x0 + 2, P.box.y1 - P.box.y0); ctx.clip();
    trace(P, ground, { color: C.text, width: 2.5, dash: [6, 4] });
    trace(P, [[0, c.R], [0.8, c.R]], { color: C.red, width: 2.5 });
    ctx.restore();
    P.now = Math.min(c.room, top);
    bead(P, s.moved, P.now);
    legend(P, [['dashed: its ground', C.text], ['solid: the star', C.red]], [ground.filter((v) => v[1] <= top), curve(() => c.R, 0, 0.8, 30)], [[s.moved, P.now]]);
  },
  law: () => [String.raw`\frac{r}{a}=\frac{0.49\,q^{2/3}}{0.6\,q^{2/3}+\ln(1+q^{1/3})}`, String.raw`a\,(M_1M_2)^2=\text{constant}`],
  liveRows: (s, c) => kv('Mass ratio', amount(c.q)) + kv('Distance apart', `${amount(c.a)} solar radii`) + kv('One turn', `${amount(c.days)} days`) + kv('Its ground', `${amount(c.room)} solar radii`) + kv('The star', `${amount(c.R)} solar radii`),
  readout: (s, c) => cells([['The star', `${amount(c.R)} R☉`], ['Its ground', `${amount(c.room)} R☉`], ['Apart', `${amount(c.a)} R☉`], ['One turn', `${amount(c.days)} days`]]),
  coach(s, c) {
    if (c.spills && !c.widens) return { title: 'It runs away', body: 'The heavier star is giving gas to the lighter one. Each bit that crosses pulls the stars closer and shrinks the ground, so still more spills.' };
    if (c.spills) return { title: 'A steady stream', body: 'The lighter star is giving gas to the heavier one. The stars move apart and its ground grows, so gas crosses only as fast as the star swells.' };
    return { title: 'Inside its ground', body: 'Gas inside the dashed line belongs to this star. At the point where the two lines meet, it can fall either way.' };
  },
});

/** Two wells side by side. An electron put in one sloshes to the other and back. */
import { doubleByShot, doubleWell } from '@flux/subjects/physics/qm-wells.js';
import { gapOf } from '@flux/subjects/physics/qm-core.js';
import { axes, begin, line, plotIn } from './diagram.js';
import { C, alpha, bead, clamp, f3, grips, halves, makeLab, pc, samples, stroke, tight, words } from './kit.js';

const grip = grips();
const SLIDERS = [
  { key: 't', label: 'Time, in periods', min: 0, max: 2, step: 0.01 },
  { key: 'Vb', label: 'Barrier height, eV', min: 1.5, max: 8, step: 0.05 },
  { key: 'w', label: 'Barrier width, nm', min: 0.05, max: 0.5, step: 0.005 },
  { key: 'a', label: 'Width of each well, nm', min: 0.6, max: 1.1, step: 0.01 },
];
let held = { key: '', d: null };
const solve = (s) => { const key = `${s.a}|${s.w}|${s.Vb}`; if (held.key !== key) held = { key, d: doubleWell(s) }; return held.d; };
const fs = (t) => (t >= 1000 ? `${f3(t / 1000)} ps` : `${f3(t)} fs`);
export default makeLab({
  id: 'double', exam: 'u2', title: 'Two wells, one electron',
  hint: 'Drag the top corner of the barrier. Press Play, or drag the dot along the curve.',
  sliders: SLIDERS,
  clock: { end: 2, rate: 0.22 },
  extra: { t: 0 },
  scenarios: [
    { id: 'base', name: 'A low, thin barrier', a: 0.8, w: 0.2, Vb: 3 },
    { id: 'thick', name: 'Twice as thick', a: 0.8, w: 0.4, Vb: 3 },
    { id: 'thin', name: 'Almost one wide well', a: 0.8, w: 0.06, Vb: 1.5 },
  ],
  compute(s) { const d = solve(s); return { ...d, now: d.left(s.t * d.period), micro: d.gap * 1e3, gap: 0, split: d.gap }; },
  verify(s, c) { const [x, y] = doubleByShot(s, c); return Math.max(gapOf(x, c.lo.E), gapOf(y - x, c.split)); },
  gapLimit: 2e-3,
  grip,
  predictions: [
    { id: 'double-thick', scenario: 'base', ask: 'Make the barrier twice as thick, 0.4 nm. What happens to the time for one slosh there and back?', apply(s) { s.w = 0.4; }, watch: [{ id: 'T', label: 'The period', get: (c) => c.period }], mode: 'dir', expect: { T: 'bigger' }, why: 'A thicker wall lets less of the wave through, so the two levels come closer. The period is h over the gap. It grows fast: here about five times.' },
    { id: 'double-level', scenario: 'base', ask: 'And the lower level itself? What does the thicker barrier do to its energy?', apply(s) { s.w = 0.4; }, watch: [{ id: 'E', label: 'The lower level', get: (c) => c.lo.E }], mode: 'dir', expect: { E: 'bigger' }, why: 'The even wave gains by reaching through the barrier. Less reach means less gain, so it moves up toward the energy of one well alone.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const small = tight(free);
    const [left, right] = halves(free, 0.58);
    const pad = { left: 40, right: 12, top: 34, bottom: 40 };
    const P = plotIn(B, left, { lo: -0.08, hi: 2.78 }, { lo: 0, hi: 8.6 }, pad);
    const off = (2.7 - c.full) / 2;
    axes(P, { xLabel: 'Position, nm', yLabel: 'Energy, eV' });
    const { X, Y, box } = P;
    const at = (x) => X(x + off);
    const [b0, b1] = [at(s.a), at(s.a + s.w)];
    ctx.fillStyle = alpha(C.gold, 0.2);
    ctx.fillRect(box.x0, box.y0, at(0) - box.x0, box.y1 - box.y0);
    ctx.fillRect(at(c.full), box.y0, box.x1 - at(c.full), box.y1 - box.y0);
    ctx.fillRect(b0, Y(s.Vb), b1 - b0, box.y1 - Y(s.Vb));
    stroke(ctx, [[at(0), box.y0], [at(0), box.y1], [b0, box.y1], [b0, Y(s.Vb)], [b1, Y(s.Vb)], [b1, box.y1], [at(c.full), box.y1], [at(c.full), box.y0]], C.gold, { width: 2.5 });
    bead(ctx, b1, Y(s.Vb));
    const corner = { x: b1, y: Y(s.Vb), r: 34, move: (st, x, y) => { st.w = Math.round(clamp(2 * (X.invert(x) - 1.35), 0.05, 0.5) * 200) / 200; st.Vb = Math.round(clamp(Y.invert(y), 1.5, 8) * 20) / 20; } };
    if (blind) { grip.put(corner); return; }
    const base = Y(c.lo.E);
    const t = s.t * c.period;
    const k = (small ? 30 : 62) / 2.6;
    stroke(ctx, [[at(0), base], ...samples((x) => c.density(x, t), 0, c.full, 300).map(([x, v]) => [at(x), base - k * v]), [at(c.full), base]], C.teal, { width: 2.2, fill: alpha(C.teal, 0.35) });
    const Q = plotIn(B, right, { lo: 0, hi: 2 * c.period }, { lo: 0, hi: 1 }, pad);
    axes(Q, { xLabel: 'Time, fs', yLabel: small ? 'Chance on the left' : 'Chance of finding it in the left well', xTicks: true });
    line(Q, samples((x) => c.left(x), 0, 2 * c.period, 240), { color: C.teal, width: 2.5 });
    bead(ctx, Q.X(t), Q.Y(c.now));
    grip.put(corner, { x: Q.X(t), y: Q.Y(c.now), r: 36, move: (st, x) => { st.t = clamp(Q.X.invert(x) / c.period, 0, 2); if (st.show) st.show.play = false; } });
    words(ctx, `left ${pc(c.now)}`, at(s.a / 2), box.y1 - 12, { color: C.text, bold: true });
    if (!small) words(ctx, `period ${fs(c.period)}`, Q.box.x1, Q.box.y0 - 8, { color: C.teal, bold: true, align: 'right' });
  },
  law: () => [String.raw`\psi=\tfrac{1}{\sqrt2}(\psi_++\psi_-)`, String.raw`T=\frac{h}{E_--E_+}`],
  live: (s, c) => [['Lower level E₊', `${f3(c.lo.E)} eV`], ['Upper level E₋', `${f3(c.hi.E)} eV`], ['Gap', `${f3(c.micro)} meV`], ['Period', fs(c.period)], ['In the left well now', pc(c.now)]],
  coach(s, c) {
    if (c.micro < 5) return { title: 'Nearly cut off', body: 'The gap is tiny and the slosh takes long. In ammonia the nitrogen passes through the plane of its hydrogens this way, there and back 24 billion times a second.' };
    if (s.Vb < 2 && s.w < 0.1) return { title: 'Hardly a barrier', body: 'The two levels are far apart, as in one wide box. The low barrier lifts the lower one and hardly touches the upper one, which is zero in the middle.' };
    return { title: 'Two energies make a clock', body: 'Each level alone stands still. Together their phases drift apart at the rate gap/ħ, and the electron swings from side to side.' };
  },
});

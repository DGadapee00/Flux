/** Stern and Gerlach's magnets in a row. Turn each one and see where the atoms land. */
import { chain, chainByAmplitudes } from '@flux/subjects/physics/qm-spin.js';
import { axes, begin, line, plotIn } from './diagram.js';
import { C, alpha, bead, clamp, cut, f3, grips, halves, makeLab, pc, samples, shaft, stroke, tight, words } from './kit.js';

const grip = grips();
const R = Math.PI / 180;
const SLIDERS = [
  { key: 'theta', label: 'First magnet, degrees', min: 0, max: 180, step: 1 },
  { key: 'middle', label: 'Middle magnet, degrees', min: 0, max: 180, step: 1 },
  { key: 'analyzer', label: 'Last magnet, degrees', min: 0, max: 180, step: 1 },
];
const rad = (s) => ({ theta: s.theta * R, middle: s.middle * R, analyzer: s.analyzer * R, open: s.open });
const SAY = { none: 'taken out', plus: 'upper beam only', both: 'joined, unseen', seen: 'both, recorded' };
export default makeLab({
  id: 'spin', exam: 'u4', title: 'Magnets in a row',
  hint: 'Drag the head of an arrow to turn that magnet. The scenarios put a third magnet between the two.',
  sliders: SLIDERS,
  extra: { open: 'none' },
  tidy: (s) => { for (const k of ['theta', 'middle', 'analyzer']) s[k] = Math.round(s[k]); },
  scenarios: [
    { id: 'base', name: 'Two magnets', theta: 0, middle: 90, analyzer: 60, open: 'none' },
    { id: 'plus', name: 'A middle magnet that blocks its lower beam', theta: 0, middle: 90, analyzer: 180, open: 'plus' },
    { id: 'both', name: 'A middle magnet whose beams are joined again', theta: 0, middle: 90, analyzer: 180, open: 'both' },
    { id: 'seen', name: 'The same, but each atom’s path is recorded', theta: 0, middle: 90, analyzer: 180, open: 'seen' },
  ],
  compute(s) { const c = chain(rad(s)); return { ...c, gap: 0 }; },
  verify(s, c) { const a = chainByAmplitudes(rad(s)); return Math.max(Math.abs(a.out - c.out), Math.abs(a.pass - c.pass)); },
  grip,
  predictions: [
    { id: 'spin-turn', scenario: 'base', ask: 'The atoms come up along 0°, and the last magnet stands at 60°. Turn it to 120°. What happens to the share that goes up there?', apply(s) { s.analyzer = 120; }, watch: [{ id: 'p', label: 'The share that goes up', get: (c) => c.plus }], mode: 'dir', expect: { p: 'smaller' }, why: 'The chance is cos² of half the angle between the magnets: 75% at 60° and 25% at 120°.' },
    { id: 'spin-middle', scenario: 'both', ask: 'No atom goes up at the last magnet, which stands upside down. Now block the lower beam of the middle magnet. Half the atoms are thrown away. What happens to the number that go up at the end?', apply(s) { s.open = 'plus'; }, watch: [{ id: 'o', label: 'The number that go up', get: (c) => c.out }], mode: 'dir', expect: { o: 'bigger' }, why: 'From none to a quarter. Atoms that passed the middle magnet are now up along 90°, and have forgotten that they were up along 0°.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const small = tight(free);
    const [left, right] = halves(free, small ? 0.66 : 0.52);
    const box = cut(left, 6, small ? 8 : 20, 6, 8);
    const w = box.x1 - box.x0;
    const y = (box.y0 + box.y1) / 2;
    const rad0 = Math.min(w / 7.6, 46);
    const xs = [0.15, 0.45, 0.75].map((f) => box.x0 + f * w);
    const out = box.x1 - (small ? 20 : 34);
    const beam = (x0, y0, x1, y1, p, color = C.blue) => { if (p > 1e-4) stroke(ctx, [[x0, y0], [x1, y1]], alpha(color, 0.35 + 0.65 * p), { width: 1 + 6 * p }); };
    const off = s.open === 'none';
    beam(xs[0] + rad0, y, xs[1] - (off ? -rad0 : rad0), y, 1);
    const gapY = small ? 9 : 14;
    if (off) beam(xs[1] + rad0, y, xs[2] - rad0, y, 1);
    else {
      const p = blind ? 0.5 : c.first;
      beam(xs[1] + rad0, y - 4, xs[2] - rad0, s.open === 'plus' ? y : y - gapY, p);
      if (s.open !== 'plus') beam(xs[1] + rad0, y + 4, xs[2] - rad0, y + gapY, 1 - p, C.pink);
      else { beam(xs[1] + rad0, y + 4, xs[1] + rad0 + 12, y + 16, 1 - p, C.pink); stroke(ctx, [[xs[1] + rad0 + 8, y + 24], [xs[1] + rad0 + 18, y + 10]], C.red, { width: 4 }); }
    }
    const keys = ['theta', 'middle', 'analyzer'];
    const items = xs.map((x, i) => {
      const gone = i === 1 && off;
      const a = s[keys[i]] * R;
      ctx.beginPath(); ctx.arc(x, y, rad0, 0, 2 * Math.PI); ctx.fillStyle = gone ? 'rgba(14,15,18,0.4)' : alpha(C.gold, 0.16); ctx.fill(); ctx.strokeStyle = alpha(C.gold, gone ? 0.25 : 0.9); ctx.setLineDash(gone ? [3, 4] : []); ctx.lineWidth = 1.5; ctx.stroke(); ctx.setLineDash([]);
      if (gone) return null;
      const [hx, hy] = [x + rad0 * Math.sin(a), y - rad0 * Math.cos(a)];
      shaft(ctx, x - 0.75 * rad0 * Math.sin(a), y + 0.75 * rad0 * Math.cos(a), hx, hy, C.gold, 3);
      bead(ctx, hx, hy, 6);
      return { x: hx, y: hy, r: 30, move: (st, px, py) => { const g = Math.atan2(px - x, y - py) / R; st[keys[i]] = Math.round(g >= 0 ? g : g < -90 ? 180 : 0); } };
    }).filter(Boolean);
    grip.put(...items);
    xs.forEach((x, i) => { if (!(i === 1 && off)) words(ctx, `${f3(s[keys[i]])}°`, x, y + rad0 + 15, { color: C.text }); });
    words(ctx, small && s.open !== 'none' ? { plus: 'one beam', both: 'joined', seen: 'recorded' }[s.open] : SAY[s.open], xs[1], y - rad0 - 16);
    words(ctx, small ? 'made ↑' : 'keeps its upper beam', xs[0], y - rad0 - 16);
    if (blind) return;
    const far = small ? 34 : 62;
    for (const [sgn, p, name, color] of [[-1, c.out, '+', C.teal], [1, c.pass - c.out, '−', C.pink]]) {
      beam(xs[2] + rad0, y + sgn * 4, out, y + sgn * far, p, color);
      ctx.beginPath(); ctx.arc(out, y + sgn * far, 3 + (small ? 9 : 14) * Math.sqrt(p), 0, 2 * Math.PI); ctx.fillStyle = color; ctx.fill();
      words(ctx, `${name} ${Number((100 * p).toFixed(1))}%`, out, y + sgn * (far + (small ? 22 : 30)), { color, bold: true });
    }
    const Q = plotIn(B, right, { lo: 0, hi: 180 }, { lo: 0, hi: 1.05 }, { left: 40, right: 14, top: 34, bottom: 40 });
    axes(Q, { xLabel: small ? 'Last magnet, °' : 'Angle of the last magnet, degrees', yLabel: small ? 'Goes up' : 'Share of the arriving atoms that go up' });
    line(Q, samples((a) => chain({ ...rad(s), analyzer: a * R }).plus, 0, 180, 120), { color: C.teal, width: 2.4 });
    bead(ctx, Q.X(s.analyzer), Q.Y(c.plus));
    grip.list.push({ x: Q.X(s.analyzer), y: Q.Y(c.plus), r: 34, move: (st, px) => { st.analyzer = Math.round(clamp(Q.X.invert(px), 0, 180)); } });
  },
  law: () => [String.raw`P(+)=\cos^2\frac{\theta}{2}`, String.raw`\langle S\rangle=\frac\hbar2\cos\theta`],
  live: (s, c) => [['Go up at the last magnet', pc(c.out)], ['Go down there', pc(c.pass - c.out)], ['Lost at the middle one', pc(1 - c.pass)], ['Average spin of those that arrive', `${f3(c.mean / 2)} ħ`]],
  coach(s) {
    if (s.open === 'plus') return { title: 'A fresh start', body: 'Each magnet that keeps one beam prepares a new state. What the atom was before no longer counts.' };
    if (s.open === 'both') return { title: 'As if it were not there', body: 'With the two beams joined and no record kept, the amplitudes add up to the old state. The middle magnet changes nothing.' };
    if (s.open === 'seen') return { title: 'The record matters', body: 'The same two beams arrive. But now each atom went one known way, so the chances add and not the amplitudes.' };
    return { title: 'Two spots, never a smear', body: 'Turn the last magnet. The spots do not move. Only the share of atoms in each one changes.' };
  },
});

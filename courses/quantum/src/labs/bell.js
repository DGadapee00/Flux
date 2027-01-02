/** Two spins, one state, two far apart magnets. Turn them and add up four averages. */
import { chsh, match, matchByAmplitudes, planned } from '@flux/subjects/physics/qm-many.js';
import { axes, begin, line, plotIn } from './diagram.js';
import { C, alpha, bead, clamp, cut, f3, grips, halves, makeLab, pc, samples, shaft, stroke, tight, words } from './kit.js';

const grip = grips();
const R = Math.PI / 180;
const SLIDERS = [
  { key: 'a', label: 'Left magnet, first setting a, degrees', min: 0, max: 360, step: 1 },
  { key: 'a2', label: 'Left magnet, second setting a′, degrees', min: 0, max: 360, step: 1 },
  { key: 'b', label: 'Right magnet, first setting b, degrees', min: 0, max: 360, step: 1 },
  { key: 'b2', label: 'Right magnet, second setting b′, degrees', min: 0, max: 360, step: 1 },
];
const rad = (s) => ({ a: s.a * R, a2: s.a2 * R, b: s.b * R, b2: s.b2 * R });
const PAIRS = [['a', 'b'], ['a', 'b2'], ['a2', 'b'], ['a2', 'b2']];
const NAME = { a: 'a', a2: 'a′', b: 'b', b2: 'b′' };
const between = (x, y) => { const d = Math.abs(x - y) % 360; return d > 180 ? 360 - d : d; };
export default makeLab({
  id: 'bell', exam: 'u6', title: 'Spins that agree too well',
  hint: 'Drag the heads of the arrows. Each side has two settings. S adds the four averages.',
  sliders: SLIDERS,
  tidy: (s) => { for (const k of ['a', 'a2', 'b', 'b2']) s[k] = Math.round(s[k]); },
  scenarios: [
    { id: 'base', name: 'The settings that do best', a: 0, a2: 90, b: 45, b2: 135 },
    { id: 'plain', name: 'Right angles only', a: 0, a2: 90, b: 0, b2: 90 },
    { id: 'close', name: 'Settings 30° apart', a: 0, a2: 60, b: 30, b2: 90 },
  ],
  compute(s) {
    const r = rad(s);
    const E = Object.fromEntries(PAIRS.map(([x, y]) => [x + y, match(r[x], r[y])]));
    return { E, S: chsh(match, r), line: chsh(planned, r), same: (1 + E.ab) / 2, first: between(s.a, s.b), gap: 0 };
  },
  verify: (s, c) => Math.max(Math.abs(chsh(matchByAmplitudes, rad(s)) - c.S), Math.abs(matchByAmplitudes(s.a * R, s.b * R) - c.E.ab)),
  grip,
  predictions: [
    { id: 'bell-plain', scenario: 'base', ask: 'S is 2.83. Any plan fixed in advance gives 2 at most. Turn the right magnet’s two settings back to 0° and 90°, the same as the left. What happens to S?', apply(s) { s.b = 0; s.b2 = 90; }, watch: [{ id: 'S', label: 'S', get: (c) => c.S }], mode: 'dir', expect: { S: 'smaller' }, why: 'It falls to 2. At 0° and 90° a plan can copy the spins. The difference shows at the angles between.' },
    { id: 'bell-same', scenario: 'base', ask: 'Settings a and b are 45° apart. Turn b until it lines up with a. What happens to the chance that the two sides give the same result?', apply(s) { s.b = 0; }, watch: [{ id: 'p', label: 'The chance of the same', get: (c) => c.same }], mode: 'dir', expect: { p: 'smaller' }, why: 'It falls to zero. Along any one direction the two spins are always opposite.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const small = tight(free);
    const [left, right] = halves(free, small ? 0.5 : 0.44);
    const box = cut(left, 8, small ? 8 : 26, 8, small ? 8 : 22);
    const [w, h] = [box.x1 - box.x0, box.y1 - box.y0];
    const r = Math.min(w / 2 - 20, h / 2, small ? 44 : 84) - 22;
    const spots = small ? [[box.x0 + w / 2, box.y0 + h * 0.25], [box.x0 + w / 2, box.y0 + h * 0.75]] : [[box.x0 + r + 34, box.y0 + h / 2], [box.x1 - r - 34, box.y0 + h / 2]];
    stroke(ctx, spots, alpha(C.teal, 0.7), { width: 2, dash: [3, 5] });
    const held = [];
    [['a', 'a2'], ['b', 'b2']].forEach(([p, q], i) => {
      const [cx, cy] = spots[i];
      ctx.fillStyle = '#14161b';
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * Math.PI); ctx.fill();
      ctx.strokeStyle = C.gold; ctx.lineWidth = 2; ctx.stroke();
      [[p, C.blue], [q, C.pink]].forEach(([k, color]) => {
        const t = s[k] * R;
        const [x, y] = [cx + r * Math.sin(t), cy - r * Math.cos(t)];
        shaft(ctx, cx, cy, cx + (r - 6) * Math.sin(t), cy - (r - 6) * Math.cos(t), color, 2.8);
        bead(ctx, x, y, small ? 4.5 : 6);
        held.push({ x, y, r: small ? 20 : 30, move: (st, px, py) => { st[k] = Math.round(((Math.atan2(px - cx, cy - py) / R) + 360) % 360); } });
        const clash = Math.abs(((s[p] - s[q] + 540) % 360) - 180) < 22 && k === q;
        words(ctx, NAME[k], cx + (r + 16) * Math.sin(t + (clash ? 0.45 : 0)), cy - (r + 16) * Math.cos(t + (clash ? 0.45 : 0)), { color, bold: true });
      });
      if (!small) words(ctx, i ? 'right magnet' : 'left magnet', cx, cy + r + 38, { color: C.text });
    });
    grip.put(...held);
    if (!small) { const [x, y] = [(spots[0][0] + spots[1][0]) / 2, spots[0][1]]; ctx.fillStyle = C.teal; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); words(ctx, 'pairs', x, y + 20, { color: C.teal }); }
    if (blind) return;
    const Q = plotIn(B, right, { lo: 0, hi: 180 }, { lo: -1.15, hi: 1.15 }, { left: 40, right: 14, top: 34, bottom: 40 });
    axes(Q, { xLabel: small ? 'Angle, degrees' : 'Angle between the two magnets, degrees', yLabel: small ? 'Average' : 'Average of the product of results' });
    line(Q, [[0, -1], [180, 1]], { color: C.muted, width: 1.6, dash: [5, 4] });
    line(Q, samples((d) => -Math.cos(d * R), 0, 180, 120), { color: C.teal, width: 2.3 });
    for (const [x, y] of PAIRS) { const d = between(s[x], s[y]); ctx.fillStyle = x === 'a' ? C.blue : C.pink; ctx.beginPath(); ctx.arc(Q.X(d), Q.Y(c.E[x + y]), 5, 0, 7); ctx.fill(); }
    words(ctx, `S = ${f3(c.S)}`, Q.box.x1, Q.box.y0 - 13, { color: c.S > 2.0001 ? C.yellow : C.text, align: 'right', bold: true });
    if (!small) words(ctx, 'dashed: a plan that reaches S = 2', Q.box.x1 - 4, Q.Y(-1) - 12, { align: 'right' });
  },
  law: () => [String.raw`E(a,b)=-\cos(a-b)`, String.raw`S=|E(a,b)-E(a,b')+E(a',b)+E(a',b')|`],
  live: (s, c) => [['S', f3(c.S)], ['Most a plan can reach', '2'], ['E(a, b)', f3(c.E.ab)], ['Same result at a and b', pc(c.same)], ['Most the spins can reach', '2.83']],
  coach(s, c) {
    if (c.S > 2.001) return { title: 'No list could do this', body: 'If each spin carried a list of answers for every angle, S would be 2 at most. The spins pass it. They are in one state, and neither has an answer of its own until it is measured.' };
    return { title: 'A plan could do this', body: 'S is 2 or less here, so these settings prove nothing. Set b and b′ halfway between a and a′, on both sides.' };
  },
});

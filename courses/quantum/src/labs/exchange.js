/** Two particles in one box. The map shows where both are found at once. */
import { apart, closer, closerByApart, pairDensity, typicalGap } from '@flux/subjects/physics/qm-many.js';
import { simpson } from '@flux/subjects/physics/qm-core.js';
import { boxEnergy } from '@flux/subjects/physics/qm-wells.js';
import { axes, begin, fillUnder, line, plotIn } from './diagram.js';
import { C, alpha, bead, clamp, f3, grips, halves, heat, makeLab, pc, samples, stroke, tight, words } from './kit.js';

const grip = grips();
const L = 1;
const SLIDERS = [
  { key: 'a', label: 'Level of one', min: 1, max: 4, step: 1 },
  { key: 'b', label: 'Level of the other', min: 1, max: 4, step: 1 },
  { key: 'sign', label: 'Kind: −1 same-spin electrons, 0 told apart, +1 bosons', min: -1, max: 1, step: 1 },
  { key: 'd', label: 'Count as close within, nm', min: 0.02, max: 1, step: 0.01 },
];
const pair = (s) => ({ a: s.a, b: s.b, L, sign: s.sign });
const allowed = (s) => !(s.sign < 0 && s.a === s.b);
const KIND = { '-1': 'same-spin electrons', 0: 'told apart', 1: 'bosons' };
export default makeLab({
  id: 'exchange', exam: 'u6', title: 'Two in one box',
  hint: 'Drag the yellow band to say how close counts as close. The shaded area is the chance of finding them that close.',
  sliders: SLIDERS,
  tidy: (s) => { for (const k of ['a', 'b', 'sign']) s[k] = Math.round(s[k]); },
  scenarios: [
    { id: 'base', name: 'Told apart, levels 1 and 2', a: 1, b: 2, sign: 0, d: 0.2 },
    { id: 'fermi', name: 'Two electrons with the same spin', a: 1, b: 2, sign: -1, d: 0.2 },
    { id: 'bose', name: 'Two identical bosons', a: 1, b: 2, sign: 1, d: 0.2 },
    { id: 'high', name: 'Same-spin electrons, levels 2 and 3', a: 2, b: 3, sign: -1, d: 0.1 },
  ],
  compute(s) {
    if (!allowed(s)) return { none: true, P: 0, gapSize: 0, E: 0, ratio: 0, gap: 0 };
    const P = closer(pair(s), s.d);
    return { P, gapSize: typicalGap(pair(s)), E: boxEnergy(s.a, L) + boxEnergy(s.b, L), plain: closer({ ...pair(s), sign: 0 }, s.d), gap: 0 };
  },
  verify(s, c) {
    if (c.none) return 0;
    const p = pair(s);
    return Math.max(Math.abs(closerByApart(p, s.d) - c.P), Math.abs(Math.sqrt(simpson((x) => x * x * apart(p, x), 0, L, 200)) - c.gapSize));
  },
  grip,
  predictions: [
    { id: 'exchange-fermi', scenario: 'base', ask: 'One is in level 1 and the other in level 2, and you can tell them apart. Now make them two electrons with the same spin. What happens to the chance of finding them within 0.2 nm of each other?', apply(s) { s.sign = -1; }, watch: [{ id: 'P', label: 'The chance', get: (c) => c.P }], mode: 'dir', expect: { P: 'smaller' }, why: 'The wave changes sign when the two are swapped. Where they meet, a swap changes nothing, so the wave must be zero.' },
    { id: 'exchange-bose', scenario: 'base', ask: 'Now make them two identical bosons. Nothing pulls them together. What happens to their typical distance?', apply(s) { s.sign = 1; }, watch: [{ id: 'g', label: 'The typical distance', get: (c) => c.gapSize }], mode: 'dir', expect: { g: 'smaller' }, why: 'The two ways of placing them add where they are close. It looks like a pull, and there is no force in it.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const small = tight(free);
    const [left, right] = halves(free, 0.56);
    const pad = { left: 46, right: 12, top: 32, bottom: 40 };
    const side = Math.min(left.x1 - left.x0 - pad.left - pad.right, left.y1 - left.y0 - pad.top - pad.bottom);
    const mid = (left.x0 + left.x1 + pad.left - pad.right) / 2;
    const P = plotIn(B, { ...left, x0: mid - side / 2 - pad.left, x1: mid + side / 2 + pad.right, y1: left.y0 + pad.top + side + pad.bottom }, { lo: 0, hi: L }, { lo: 0, hi: L }, pad);
    const { X, Y, box } = P;
    if (!blind && !c.none) {
      const f = pairDensity(pair(s));
      let top = 0;
      for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) top = Math.max(top, f((i + 0.5) / 40, (j + 0.5) / 40));
      heat(ctx, box, f, (v) => alpha(C.teal, 0.95 * (v / top) ** 0.8), small ? 3 : 4);
    }
    axes(P, { xLabel: 'Place of the first, nm', yLabel: small ? 'Second, nm' : 'Place of the second, nm' });
    stroke(ctx, [[X(0), Y(0)], [X(L), Y(L)]], alpha(C.text, 0.6), { width: 1.2, dash: [3, 4] });
    for (const q of [1, -1]) stroke(ctx, q > 0 ? [[X(0), Y(s.d)], [X(L - s.d), Y(L)]] : [[X(s.d), Y(0)], [X(L), Y(L - s.d)]], C.yellow, { width: 2 });
    const at = [X(s.d + (L - s.d) / 2), Y((L - s.d) / 2)];
    bead(ctx, ...at);
    const set = (st, d) => { st.d = Math.round(clamp(d, 0.02, 1) * 100) / 100; };
    grip.put({ x: at[0], y: at[1], r: 40, move: (st, x, y) => set(st, Math.abs(X.invert(x) - Y.invert(y))) });
    if (blind) return;
    if (c.none) { words(ctx, 'not allowed: one state,', (box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2 - 24, { color: C.pink, bold: true }); words(ctx, 'two electrons of one spin', (box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2 - 6, { color: C.pink, bold: true }); return; }
    const f = samples((x) => apart(pair(s), x), 0, L, 60);
    const plain = samples((x) => apart({ ...pair(s), sign: 0 }, x), 0, L, 60);
    const top = Math.max(...f.map((p) => p[1]), ...plain.map((p) => p[1]));
    const Q = plotIn(B, right, { lo: 0, hi: L }, { lo: 0, hi: top * 1.2 }, pad);
    axes(Q, { xLabel: small ? 'Apart, nm' : 'Distance between the two, nm', yLabel: small ? 'Per nm' : 'Chance per nm of distance' });
    fillUnder(Q, f.filter(([x]) => x < s.d).concat([[s.d, apart(pair(s), s.d)]]), alpha(C.teal, 0.4));
    if (s.sign) line(Q, plain, { color: C.muted, width: 1.5, dash: [4, 4] });
    line(Q, f, { color: C.teal, width: 2.4 });
    stroke(ctx, [[Q.X(s.d), Q.box.y0 + 12], [Q.X(s.d), Q.box.y1]], C.yellow, { width: 2 });
    bead(ctx, Q.X(s.d), Q.box.y0 + 12);
    grip.list.push({ box: { x0: Q.X(s.d) - 24, x1: Q.X(s.d) + 24, y0: Q.box.y0 - 10, y1: Q.box.y1 }, move: (st, x) => set(st, Q.X.invert(x)) });
    if (!small && s.sign) words(ctx, 'dashed: if told apart', Q.box.x1, Q.box.y0 - 12, { align: 'right' });
  },
  law: () => [String.raw`\psi_\pm=\tfrac1{\sqrt2}\left[\psi_a(x_1)\psi_b(x_2)\pm\psi_b(x_1)\psi_a(x_2)\right]`],
  live: (s, c) => (c.none ? [['State', 'not allowed'], ['Kind', KIND[s.sign]], ['Levels', `${s.a} and ${s.b}`]] : [['Chance they are that close', pc(c.P)], ['If told apart', pc(c.plain)], ['Typical distance', `${f3(c.gapSize)} nm`], ['Energy of the two', `${f3(c.E)} eV`], ['Kind', KIND[s.sign]]]),
  coach(s, c) {
    if (c.none) return { title: 'Nothing is left', body: 'Put both in one level and take one way of placing them from the other. They are the same, so the wave is zero everywhere. This is Pauli’s rule.' };
    if (s.a === s.b) return { title: 'One way only', body: 'With both in one level there is one way to place them. Two bosons can do this. So can two electrons with opposite spins.' };
    if (s.sign < 0) return { title: 'A gap with no force', body: 'The diagonal, where both are in one place, is empty. Nothing repels them in this model. The minus sign does it all.' };
    if (s.sign > 0) return { title: 'Drawn together with no force', body: 'On the diagonal the two ways add, and the chance is twice what it would be if you could tell them apart.' };
    return { title: 'Two ways, added as chances', body: 'You can tell the two apart, so the two ways of placing them are different events. Add the chances, not the amplitudes.' };
  },
});

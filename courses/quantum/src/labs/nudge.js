/** A box with a small bump. The exact level against one and two terms of the series. */
import { exactLevel, firstByIntegral, firstOrder, secondOrder } from '@flux/subjects/physics/qm-approx.js';
import { boundStates, gapOf } from '@flux/subjects/physics/qm-core.js';
import { boxEnergy, boxState } from '@flux/subjects/physics/qm-wells.js';
import { axes, begin, line, plotIn } from './diagram.js';
import { C, alpha, bead, clamp, f3, grips, halves, makeLab, samples, stroke, tight, words } from './kit.js';

const grip = grips();
const L = 1;
const SLIDERS = [
  { key: 'h', label: 'Height of the bump, eV', min: -3, max: 3, step: 0.05 },
  { key: 'x', label: 'Middle of the bump, nm', min: 0.1, max: 0.9, step: 0.01 },
  { key: 'w', label: 'Width of the bump, nm', min: 0.05, max: 0.2, step: 0.01 },
  { key: 'n', label: 'Level n', min: 1, max: 4, step: 1 },
];
const bump = (s, h = s.h) => ({ h, c: s.x, w: s.w, L });
/** The grid solver, with the bump's edges shared between neighbors. */
function byGrid(s) {
  const run = (N) => boundStates((x) => { const d = (Math.abs(x - s.x) - s.w / 2) * (N + 1); return s.h * clamp(0.5 - d, 0, 1); }, 0, L, { n: N, count: s.n }).levels[s.n - 1].E;
  return (4 * run(799) - run(399)) / 3;
}
export default makeLab({
  id: 'nudge', exam: 'u7', title: 'A bump in the box',
  hint: 'Drag the top of the bump up, down or sideways. Drag the dot on the line to change its height.',
  sliders: SLIDERS, gapLimit: 2e-3, slow: true,
  tidy: (s) => { s.n = Math.round(s.n); },
  scenarios: [
    { id: 'base', name: 'A small bump in the middle', h: 0.5, x: 0.5, w: 0.1, n: 1 },
    { id: 'node', name: 'The same bump, level 2', h: 0.5, x: 0.5, w: 0.1, n: 2 },
    { id: 'big', name: 'A tall bump', h: 3, x: 0.5, w: 0.2, n: 1 },
    { id: 'dip', name: 'A dip to one side', h: -2, x: 0.25, w: 0.2, n: 1 },
  ],
  compute(s) {
    const E0 = boxEnergy(s.n, L);
    const first = firstOrder(s.n, bump(s));
    const second = secondOrder(s.n, bump(s));
    const exact = exactLevel(s.n, bump(s));
    return { E0, first, second, exact, shift: exact - E0, miss: E0 + first - exact, one: E0 + first, two: E0 + first + second, gap: 0 };
  },
  verify: (s, c) => Math.max(gapOf(byGrid(s), c.exact), Math.abs(firstByIntegral(s.n, bump(s)) - c.first)),
  grip,
  predictions: [
    { id: 'nudge-node', scenario: 'base', ask: 'The bump stands in the middle, where level 1 has its hump. Put the electron in level 2, which is zero there. What happens to the shift the bump makes?', apply(s) { s.n = 2; }, watch: [{ id: 's', label: 'The shift', get: (c) => c.first }], mode: 'dir', expect: { s: 'smaller' }, why: 'The shift is the bump averaged over |ψ|². Where the electron is never found, the bump cannot do much.' },
    { id: 'nudge-double', scenario: 'base', ask: 'Double the height of the bump. By what factor does the first-order shift grow?', apply(s) { s.h = 1; }, watch: [{ id: 's', label: 'The first-order shift', get: (c) => c.first }], mode: 'factor', factors: [1, 2, 4], expect: { s: 2 }, why: 'First order is the average of the bump, so it grows in step with the height. The second-order part grows by four.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const small = tight(free);
    const [left, right] = halves(free, 0.52);
    const pad = { left: 44, right: 14, top: 32, bottom: 40 };
    const P = plotIn(B, left, { lo: -0.06, hi: 1.06 }, { lo: -3.5, hi: 7 }, pad);
    axes(P, { xLabel: 'Position x, nm', yLabel: 'Energy, eV' });
    const { X, Y, box } = P;
    ctx.fillStyle = alpha(C.gold, 0.2);
    ctx.fillRect(box.x0, box.y0, X(0) - box.x0, box.y1 - box.y0);
    ctx.fillRect(X(L), box.y0, box.x1 - X(L), box.y1 - box.y0);
    const [a, b] = [Math.max(0, s.x - s.w / 2), Math.min(L, s.x + s.w / 2)];
    ctx.fillStyle = alpha(C.gold, 0.45);
    ctx.fillRect(X(a), Math.min(Y(s.h), Y(0)), X(b) - X(a), Math.abs(Y(s.h) - Y(0)));
    stroke(ctx, [[X(0), box.y0], [X(0), Y(0)], [X(a), Y(0)], [X(a), Y(s.h)], [X(b), Y(s.h)], [X(b), Y(0)], [X(L), Y(0)], [X(L), box.y0]], C.gold, { width: 2.2 });
    if (!blind) {
      const psi = boxState(s.n, L);
      const y = Y(Math.min(6.2, c.exact));
      const k = (box.y1 - box.y0) * 0.1;
      ctx.fillStyle = alpha(C.teal, 0.28);
      ctx.beginPath(); ctx.moveTo(X(0), y);
      for (const [x, v] of samples((q) => psi(q) ** 2, 0, L, 120)) ctx.lineTo(X(x), y - (k * v) / 2);
      ctx.lineTo(X(L), y); ctx.fill();
      stroke(ctx, [[X(0), y], [X(L), y]], C.teal, { width: 1.8 });
      if (!small) words(ctx, 'level, with |ψ|² before the bump', box.x1, box.y0 - 12, { color: C.teal, align: 'right' });
    }
    bead(ctx, X((a + b) / 2), Y(s.h));
    const high = (v) => Math.round(clamp(v, -3, 3) * 20) / 20;
    grip.put({ x: X((a + b) / 2), y: Y(s.h), r: 40, move: (st, x, y) => { st.h = high(Y.invert(y)); st.x = Math.round(clamp(X.invert(x), 0.1, 0.9) * 100) / 100; } });
    if (blind) return;
    const f = (h) => exactLevel(s.n, bump(s, h));
    const one = (h) => c.E0 + firstOrder(s.n, bump(s, h));
    const per = secondOrder(s.n, bump(s, 1));
    const ends = [-3, 3].flatMap((h) => [f(h), one(h)]);
    const [lo, hi] = [Math.min(...ends), Math.max(...ends)];
    const room = Math.max(0.2, hi - lo) * 0.12;
    const Q = plotIn(B, right, { lo: -3, hi: 3 }, { lo: lo - room, hi: hi + room }, pad);
    axes(Q, { xLabel: small ? 'Height, eV' : 'Height of the bump, eV', yLabel: small ? 'Level, eV' : 'Energy of the level, eV' });
    line(Q, samples((h) => one(h) + per * h * h, -3, 3, 60).filter(([, v]) => v > lo - room && v < hi + room), { color: C.blue, width: 1.6, dash: [2, 4] });
    line(Q, [[-3, one(-3)], [3, one(3)]], { color: C.pink, width: 1.8, dash: [7, 4] });
    line(Q, samples(f, -3, 3, 40), { color: C.teal, width: 2.5 });
    bead(ctx, Q.X(s.h), Q.Y(c.exact));
    grip.list.push({ x: Q.X(s.h), y: Q.Y(c.exact), r: 40, move: (st, x) => { st.h = high(Q.X.invert(x)); } });
    if (!small) { words(ctx, 'one term', Q.box.x0 + 12, Q.box.y0 + 10, { color: C.pink, align: 'left' }); words(ctx, 'two terms', Q.box.x0 + 82, Q.box.y0 + 10, { color: C.blue, align: 'left' }); words(ctx, 'exact', Q.box.x0 + 156, Q.box.y0 + 10, { color: C.teal, align: 'left' }); }
  },
  law: () => [String.raw`E_n^{(1)}=\langle n|H'|n\rangle`, String.raw`E_n^{(2)}=\sum_{m\ne n}\frac{|\langle m|H'|n\rangle|^2}{E_n-E_m}`],
  live: (s, c) => [['Exact shift', `${f3(c.shift)} eV`], ['First order', `${f3(c.first)} eV`], ['Second order', `${f3(c.second)} eV`], ['Left over after both', `${f3(c.exact - c.two)} eV`], ['Level with no bump', `${f3(c.E0)} eV`]],
  coach(s, c) {
    if (Math.abs(s.h) > 1.9 && s.n === 1) return { title: 'No longer small', body: 'The bump is as large as the gap to the next level or larger. The wave itself has changed shape, and one term misses by a lot.' };
    if (Math.abs(c.first) < 0.05 * Math.abs(s.h * s.w)) return { title: 'Hidden at a zero', body: 'The bump stands where the electron is almost never found. Its average is close to nothing.' };
    return { title: 'Average the bump', body: 'To first order the wave stays as it was, and the level moves by the average of the bump over |ψ|². The second term always pulls the lowest level down.' };
  },
});

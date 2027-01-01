/** Two paths between the same two events. The learner drags the place where the traveller turns round. */
import { trip } from '@flux/subjects/physics/modern-relativity.js';
import { lab } from './kit.js';
import { C, alpha, amount, ball, bead, clamp, halves, max, path, small, snap, words } from './paint.js';

const at = (beta, dist) => ({ beta, dist });
const fit = (v) => [12, 20, 30, 60, 120, 240, 500, 1100].find((x) => x >= v) || 1100;
export default lab({
  id: 'twins', exam: 'u1', title: 'Two paths, two ages',
  hint: 'Drag the turning point. Right is farther away. Lower is faster.',
  note: 'Dots mark birthdays. Both twins are together at the bottom and at the top.',
  controls: [
    { key: 'beta', label: 'Speed (share of c)', min: 0.1, max: 0.99, step: 0.01 },
    { key: 'dist', label: 'Distance to the turning point (light-years)', min: 1, max: 30, step: 0.1 },
  ],
  scenarios: [
    { id: 'near', name: 'Four light-years at 0.8', v: at(0.8, 4) },
    { id: 'vega', name: 'Twenty-five light-years at 0.99', v: at(0.99, 25) },
    { id: 'slow', name: 'Four light-years at 0.2', v: at(0.2, 4) },
    { id: 'six', name: 'Six light-years at 0.6', v: at(0.6, 6) },
  ],
  compute: trip,
  gap: 1e-9,
  predictions: [
    { id: 'twins-0', scenario: 'near', ask: 'Keep the speed at 0.8 and go twice as far. By what factor does the age gap at the reunion change?', apply(s) { s.dist *= 2; }, watch: [{ id: 'gap', label: 'The age gap', get: (c) => c.younger }], mode: 'factor', factors: [4, 2, 1, 0.5], expect: { gap: 2 }, why: 'Both times double, so the gap doubles. The gap does not come from the turn itself. It grows with the length of the trip.' },
    { id: 'twins-1', scenario: 'near', ask: 'Fly the same four light-years at 0.95 in place of 0.8. What happens to the years that pass on the ship?', apply(s) { s.beta = 0.95; }, watch: [{ id: 'away', label: 'Years on the ship', get: (c) => c.away }], expect: { away: 'smaller' }, why: 'The trip is shorter for everyone, and the ship’s clock runs slower as well.' },
  ],
  draw({ ctx, free, s, c, blind, hold }) {
    const [left, right] = halves({ ...free }, small(free) ? 0.6 : 0.64);
    const box = { x0: left.x0 + 30, x1: left.x1 - 14, y0: left.y0 + 26, y1: left.y1 - 30 };
    const T = fit(c.home * 1.04);
    const k = Math.min((box.y1 - box.y0) / T, (box.x1 - box.x0) / Math.max(s.dist * 1.15, T * 0.3));
    const cx = box.x0 + 6;
    const X = (x) => cx + x * k;
    const Y = (t) => box.y1 - t * k;
    for (const q of [0.25, 0.5, 0.75, 1]) { path(ctx, [[box.x0, Y(T * q)], [box.x1, Y(T * q)]], { color: C.grid, width: 1 }); words(ctx, amount(T * q), box.x0 - 4, Y(T * q), { color: C.dim, align: 'right', size: 11 }); }
    words(ctx, 'years at home', box.x0 - 24, box.y0 - 14, { align: 'left' });
    { const step = [1, 2, 5, 10, 20, 50].find((q) => q * k > 26) || 100; for (let d = step; X(d) < box.x1; d += step) words(ctx, String(d), X(d), box.y1 + 9, { color: C.dim, size: 11 }); }
    words(ctx, 'light-years away', box.x1, box.y1 + 23, { align: 'right' });
    path(ctx, [[cx, Y(0)], [cx + k * T, Y(T)]].map(([x, y]) => [Math.min(x, box.x1), x > box.x1 ? Y((box.x1 - cx) / k) : y]), { color: alpha(C.yellow, 0.4), dash: [5, 5], width: 1.5 });
    path(ctx, [[cx, Y(0)], [cx, Y(c.home)]], { color: C.blue, width: 3 });
    const turn = [X(s.dist), Y(c.home / 2)];
    path(ctx, [[cx, Y(0)], turn, [cx, Y(c.home)]], { color: C.pink, width: 3 });
    const every = (n) => [1, 2, 5, 10, 20, 50].find((q) => (q * k) > 7 && n / q < 60) || 100;
    if (!blind) {
      const e = every(c.home);
      for (let y = e; y < c.home; y += e) ball(ctx, cx, Y(y), 2.6, C.blue, { edge: C.bg });
      for (let y = e; y < c.away; y += e) { const f = y / c.away; ball(ctx, X(s.dist * (1 - Math.abs(1 - 2 * f))), Y(f * c.home), 2.6, C.pink, { edge: C.bg }); }
    }
    ball(ctx, cx, Y(0), 5, C.text);
    ball(ctx, cx, Y(c.home), 5, C.text);
    bead(ctx, ...turn);
    hold('turn', ...turn, (st, x, y) => { const d = clamp((x - cx) / k, 1, 30); const half = max(d / 0.99, (box.y1 - y) / k); st.dist = snap(d, 0.1); st.beta = snap(clamp(d / half, 0.1, 0.99), 0.01); });
    const w = right.x1 - right.x0 - 20;
    const tall = right.y1 - right.y0;
    const bar = (i, name, v, color) => {
      const y = right.y0 + tall * (0.24 + 0.34 * i);
      words(ctx, name, right.x0 + 12, y - 16, { color, align: 'left' });
      path(ctx, [[right.x0 + 14, y], [right.x0 + 14 + (w - 8) * (v / c.home), y]], { color, width: 9 });
      words(ctx, `${amount(v)} years`, right.x0 + 12, y + 18, { color: C.text, align: 'left', bold: true });
    };
    if (!blind) { bar(0, 'the twin at home', c.home, C.blue); bar(1, 'the traveller', c.away, C.pink); } else { words(ctx, 'How many years', right.x0 + 10, right.y0 + tall * 0.4, { align: 'left' }); words(ctx, 'for each twin?', right.x0 + 10, right.y0 + tall * 0.4 + 18, { align: 'left' }); }
  },
  law: () => [String.raw`T_{\text{home}}=\frac{2D}{v}`, String.raw`T_{\text{ship}}=\frac{T_{\text{home}}}{\gamma}`],
  rows: (s, c) => [['Years at home', amount(c.home)], ['Years on the ship', amount(c.away)], ['Younger by', `${amount(c.younger)} years`], ['γ', amount(c.gamma)], ['Distance as the ship sees it', `${amount(c.near)} ly`]],
  cells: (s, c) => [['At home', `${amount(c.home)} y`], ['On the ship', `${amount(c.away)} y`], ['Gap', `${amount(c.younger)} y`], ['Speed', `${amount(s.beta)}c`]],
  coach(s, c) {
    if (s.beta < 0.3) return { title: 'Slow trips, equal ages', body: `The trip takes a working lifetime, and the gap is ${amount(c.younger)} years. It is real, and small.` };
    return { title: 'The bent path is the shorter time', body: 'Between two meetings, the clock that coasts straight shows the most time. Any clock that leaves and comes back shows less. The traveller turned. The twin at home did not.' };
  },
});

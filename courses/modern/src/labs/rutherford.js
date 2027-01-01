/** Alpha particles on a nucleus. Move the aim and watch the turn. */
import { pathOf, rutherford } from '@flux/subjects/physics/modern-atoms.js';
import { lab } from './kit.js';
import { C, alpha, amount, ball, bead, clamp, curve, graph, halves, mark, path, ring, small, snap, words } from './paint.js';

const at = (foil, K, b) => ({ foil, K, b });
const SPAN = 130;
export default lab({
  id: 'rutherford', exam: 'u4', title: 'Shoot at the atom',
  hint: 'Drag the incoming particle up or down to change its aim. Or drag the bead on the graph.',
  note: 'The view is 260 fm wide. The whole atom would be as wide as a football field on this screen. The foil is half a µm thick.',
  controls: [
    { key: 'b', label: 'Aim: distance off center (fm)', min: 0, max: 100, step: 0.5 },
    { key: 'K', label: 'Energy of the alpha particle (MeV)', min: 4, max: 10, step: 0.1 },
    { key: 'foil', label: 'Foil', options: [['gold', 'gold, Z = 79'], ['silver', 'silver, Z = 47'], ['aluminum', 'aluminum, Z = 13']] },
  ],
  scenarios: [
    { id: 'aim', name: 'Gold, 20 fm off center', v: at('gold', 5.5, 20) },
    { id: 'head', name: 'Gold, head on', v: at('gold', 5.5, 0) },
    { id: 'wide', name: 'Gold, 80 fm off center', v: at('gold', 5.5, 80) },
    { id: 'light', name: 'Aluminum, close', v: at('aluminum', 7.7, 4) },
  ],
  compute: rutherford,
  gap: 2e-3,
  predictions: [
    { id: 'rutherford-0', scenario: 'head', ask: 'An alpha particle goes straight at a gold nucleus with 5.5 MeV and turns back. Lower its energy to half, 2.75 MeV. By what factor does its closest distance change?', apply(s) { s.K = 2.75; }, watch: [{ id: 'd', label: 'Closest distance', get: (c) => c.near }], mode: 'factor', factors: [4, 2, 1.41, 0.5], expect: { d: 2 }, why: 'At the turning point all its energy is electric: 2Ze²/4πε₀r. Half the energy is spent at twice the distance.' },
    { id: 'rutherford-1', scenario: 'aim', ask: 'Use aluminum in place of gold, with the same aim and energy. What happens to the angle?', apply(s) { s.foil = 'aluminum'; }, watch: [{ id: 'a', label: 'Angle of the turn', get: (c) => c.deg }], expect: { a: 'smaller' }, why: 'The nucleus has 13 charges in place of 79. It pushes less, so the path bends less.' },
  ],
  draw({ B, ctx, free, s, c, blind, hold }) {
    const [left, right] = halves(free, 0.58);
    const k = Math.min((left.x1 - left.x0) / 2, (left.y1 - left.y0) / 2 - 4) / SPAN;
    const cx = (left.x0 + left.x1) / 2;
    const cy = (left.y0 + left.y1) / 2;
    const wx = (left.x1 - left.x0) / 2 / k;
    ctx.save();
    ctx.beginPath(); ctx.rect(left.x0, left.y0, left.x1 - left.x0, left.y1 - left.y0); ctx.clip();
    const trace = (b, o) => {
      const pts = pathOf({ D: c.D, b, far: 400 });
      const up = pts[0][1] < 0 ? 1 : -1;
      path(ctx, pts.map(([x, y]) => [cx + x * k, cy + up * y * k]), o);
    };
    path(ctx, [[left.x0, cy], [left.x1, cy]], { color: alpha(C.muted, 0.3), dash: [3, 5], width: 1 });
    if (!blind) {
      for (const b of [8, 30, 55, 90]) trace(b, { color: alpha(C.muted, 0.3), width: 1.2 });
      trace(s.b, { color: C.pink, width: 3 });
    } else path(ctx, [[left.x0, cy - s.b * k], [cx - 0.35 * wx * k, cy - s.b * k]], { color: C.pink, width: 3 });
    ball(ctx, cx, cy, Math.max(3, c.R * k), C.blue, { glow: 10 });
    if (!blind) ring(ctx, cx, cy, c.near * k, alpha(C.yellow, 0.5), [4, 4]);
    ctx.restore();
    words(ctx, s.foil, cx + 10, cy + 22, { color: C.blue, align: 'left', edge: true });
    const hx = left.x0 + 18;
    const hy = cy - s.b * k;
    bead(ctx, hx, hy);
    words(ctx, `aim ${amount(s.b)} fm`, hx - 8, hy - 20 < left.y0 + 8 ? hy + 20 : hy - 20, { color: C.yellow, align: 'left', edge: true });
    hold('aim', hx, hy, (st, x, y) => { st.b = snap(clamp(Math.abs(cy - y) / k, 0, 100), 0.5); });
    if (!blind) words(ctx, `turned by ${amount(c.deg)}°`, left.x1 - 6, left.y1 - 10, { color: C.pink, align: 'right', bold: true, edge: true });
    const P = graph(B, right, [0, 100], [0, 180], { xl: 'aim, fm', yl: small(free) ? 'angle, °' : 'angle of the turn, degrees' });
    if (blind) return;
    curve(P, (b) => (b < 1e-6 ? 180 : (2 * Math.atan(c.D / (2 * b)) * 180) / Math.PI), { color: C.pink, width: 2.5 });
    mark(P, s.b, c.deg);
    hold('graph', P.X(s.b), P.Y(c.deg), (st, x) => { st.b = snap(clamp(P.X.invert(x), 0, 100), 0.5); });
  },
  law: () => [String.raw`r_{\text{head on}}=\frac{2Ze^2}{4\pi\varepsilon_0K}`, String.raw`\tan\frac{\theta}{2}=\frac{r_{\text{head on}}}{2b}`],
  rows: (s, c) => [['Angle of the turn', `${amount(c.deg)}°`], ['Closest distance', `${amount(c.near)} fm`], ['Closest if head on', `${amount(c.D)} fm`], ['Radius of the nucleus', `${amount(c.R)} fm`], ['Share turned by more', s.b === 0 ? 'none' : `1 in ${amount(1 / c.share)}`], ['Share turned past 90°', `1 in ${amount(1 / c.back)}`]],
  cells: (s, c) => [['Angle', `${amount(c.deg)}°`], ['Closest', `${amount(c.near)} fm`], ['Turned by more', s.b === 0 ? 'none' : `1 in ${amount(1 / c.share)}`], ['Past 90°', `1 in ${amount(1 / c.back)}`]],
  coach(s, c) {
    if (c.touch) return { title: 'It reaches the nucleus', body: 'Now the two touch, and the strong nuclear force joins in. Rutherford’s formula starts to fail here. That is how the size of a nucleus was first measured.' };
    if (c.deg > 90) return { title: 'Turned back', body: 'To turn back something this fast takes a huge push. All the positive charge must sit in a tiny place. Spread over the atom, it would hardly bend the path.' };
    return { title: 'A near miss', body: `Anything aimed closer than ${amount(s.b)} fm is turned by more than this. Most pass so far away that they go almost straight.` };
  },
});

/** A spacetime diagram. The learner drags an event, and tilts the axes of a moving observer. */
import { transform } from '@flux/subjects/physics/modern-relativity.js';
import { lab } from './kit.js';
import { C, alpha, amount, ball, bead, clamp, max, min, path, shaft, snap, words } from './paint.js';

const E = 5;
const at = (beta, x, t) => ({ beta, x, t });
const order = (t) => (Math.abs(t) < 0.005 ? 'same time' : t > 0 ? 'after' : 'before');
export default lab({
  id: 'spacetime', exam: 'u1', title: 'Spacetime diagram',
  hint: 'Drag the event B anywhere. Drag the end of the pink time axis to change the other observer’s speed.',
  note: 'Event A is at the corner, at zero for both. Light moves along the dashed diagonals: one light-second each second.',
  controls: [
    { key: 'beta', label: 'Speed of the other observer (share of c)', min: -0.9, max: 0.9, step: 0.01 },
    { key: 'x', label: 'Where B happens (light-seconds)', min: -4.5, max: 4.5, step: 0.1 },
    { key: 't', label: 'When B happens (seconds)', min: -4.5, max: 4.5, step: 0.1 },
  ],
  scenarios: [
    { id: 'lamps', name: 'Two lamps flash at once', v: at(0.5, 4, 0) },
    { id: 'ladder', name: 'The ladder and the barn doors', v: at(0.8, 3, 0) },
    { id: 'cause', name: 'A throws, B catches', v: at(0.5, 1.5, 4) },
    { id: 'light', name: 'A flashes, B sees it', v: at(0.5, 3, 3) },
    { id: 'apart', name: 'Too far for a signal', v: at(0.5, 4, 1) },
  ],
  compute: transform,
  gap: 1e-9,
  predictions: [
    { id: 'spacetime-0', scenario: 'lamps', ask: 'Two lamps flash at the same time for us. An observer who heads toward lamp B finds that B flashed first. Turn them round, so that they head toward lamp A. Does B still flash first for them?', apply(s) { s.beta = -0.5; }, watch: [{ id: 'first', label: 'B flashed first for them', get: (c) => c.t2 < -1e-9 }], mode: 'bool', expect: { first: false }, why: 'Their line of “now” tilts the other way. B lies above it, so for them A flashes first. The order of two such flashes depends on who looks.' },
    { id: 'spacetime-1', scenario: 'apart', ask: 'Speed the observer up from 0.5 to 0.8. What happens to the interval between A and B?', apply(s) { s.beta = 0.8; }, watch: [{ id: 's2', label: 'The interval', get: (c) => c.s2 }], expect: { s2: 'same' }, why: 'Both the time and the distance change. The combination t² − x² does not. Every observer agrees on it.' },
  ],
  draw({ ctx, free, s, c, blind, hold }) {
    const box = { x0: free.x0 + 14, x1: free.x1 - 14, y0: free.y0 + 14, y1: free.y1 - 14 };
    const k = min(box.x1 - box.x0, box.y1 - box.y0) / (2 * E);
    const W = (box.x1 - box.x0) / 2 / k;
    const cx = (box.x0 + box.x1) / 2;
    const cy = (box.y0 + box.y1) / 2;
    const X = (x) => cx + x * k;
    const Y = (t) => cy - t * k;
    const L = (a, b, o) => path(ctx, [[X(a[0]), Y(a[1])], [X(b[0]), Y(b[1])]], o);
    ctx.save();
    ctx.beginPath(); ctx.rect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0); ctx.clip();
    for (let i = -Math.floor(W); i <= W; i++) L([i, -E], [i, E], { color: C.grid, width: 1 });
    for (let i = -4; i <= 4; i++) L([-W, i], [W, i], { color: C.grid, width: 1 });
    path(ctx, [[cx, cy], [X(E), Y(E)], [X(-E), Y(E)]], { color: null, fill: alpha(C.yellow, 0.05), close: true });
    path(ctx, [[cx, cy], [X(E), Y(-E)], [X(-E), Y(-E)]], { color: null, fill: alpha(C.yellow, 0.05), close: true });
    L([-E, -E], [E, E], { color: alpha(C.yellow, 0.45), dash: [5, 5], width: 1.5 });
    L([-E, E], [E, -E], { color: alpha(C.yellow, 0.45), dash: [5, 5], width: 1.5 });
    shaft(ctx, X(-W), cy, X(W), cy, C.blue, 1.6);
    shaft(ctx, cx, Y(-E), cx, Y(E), C.blue, 1.6);
    words(ctx, 'x', X(W) - 8, cy + 14, { color: C.blue, bold: true });
    words(ctx, 't', cx - 12, Y(E) + 10, { color: C.blue, bold: true });
    const b = s.beta;
    if (!blind) {
      // The handle goes to the lower end when B sits on the upper one.
      const far = E - 0.55;
      const tip = Math.hypot(s.x - b * far, s.t - far) * k < 44 ? -far : far;
      L([-b * E, -E], [b * E, E], { color: C.pink, width: 2 });
      L([-W, -b * W], [W, b * W], { color: C.pink, width: 2 });
      words(ctx, 'x′', X(min(W, 0.92 * E / max(Math.abs(b), 0.1))) - 14, Y(b * min(W, 0.92 * E / max(Math.abs(b), 0.1))) + (b >= 0 ? 16 : -16), { color: C.pink, bold: true });
      // B's shadows on the tilted axes, drawn parallel to them.
      const foot = [c.gamma * b * c.t2, c.gamma * c.t2];
      const side = [c.gamma * c.x2, c.gamma * b * c.x2];
      L([s.x, s.t], foot, { color: alpha(C.pink, 0.75), dash: [4, 4], width: 1.5 });
      L([s.x, s.t], side, { color: alpha(C.pink, 0.75), dash: [4, 4], width: 1.5 });
      ball(ctx, X(foot[0]), Y(foot[1]), 4, C.pink);
      ball(ctx, X(side[0]), Y(side[1]), 4, C.pink);
      const ty = Y(tip);
      const tx = X(b * tip);
      bead(ctx, tx, ty, 6);
      words(ctx, 't′', tx + (b >= 0 ? 16 : -16), ty + 2, { color: C.pink, bold: true });
      hold('axis', tx, ty, (st, px) => { st.beta = snap(clamp((px - cx) / k / tip, -0.9, 0.9), 0.01); });
words(ctx, `for them t′ = ${amount(c.t2)} s`, box.x0 + 4, box.y0 + 10, { color: C.pink, align: 'left', bold: true, edge: true });
      words(ctx, `for us t = ${amount(s.t)} s`, box.x0 + 4, box.y0 + 28, { color: C.blue, align: 'left', bold: true, edge: true });
    }
    ctx.restore();
    L([s.x, s.t], [s.x, 0], { color: alpha(C.blue, 0.7), dash: [2, 4], width: 1.5 });
    L([s.x, s.t], [0, s.t], { color: alpha(C.blue, 0.7), dash: [2, 4], width: 1.5 });
    ball(ctx, cx, cy, 5, C.text);
    words(ctx, 'A', cx - 12, cy + 14, { color: C.text, bold: true });
    bead(ctx, X(s.x), Y(s.t));
    words(ctx, 'B', X(s.x) + 16, Y(s.t) - 12, { color: C.yellow, bold: true, edge: true });
    hold('event', X(s.x), Y(s.t), (st, px, py) => { st.x = snap(clamp((px - cx) / k, -4.5, 4.5), 0.1); st.t = snap(clamp((cy - py) / k, -4.5, 4.5), 0.1); });
  },
  law: () => [String.raw`t'=\gamma\left(t-\frac{vx}{c^2}\right)`, String.raw`x'=\gamma\,(x-vt)`, String.raw`s^2=(ct)^2-x^2`],
  rows: (s, c) => [['B for us', `x = ${amount(s.x)}, t = ${amount(s.t)}`], ['B for them', `x′ = ${amount(c.x2)}, t′ = ${amount(c.t2)}`], ['γ', amount(c.gamma)], ['Interval t² − x²', amount(c.s2)], c.proper != null ? ['Time on a clock at both', `${amount(c.proper)} s`] : ['Distance when simultaneous', `${amount(c.ruler)} light-s`]],
  cells: (s, c) => [['Their speed', `${amount(s.beta)}c`], ['B for us', order(s.t) === 'same time' ? 'with A' : `${order(s.t)} A`], ['B for them', order(c.t2) === 'same time' ? 'with A' : `${order(c.t2)} A`], ['Interval', amount(c.s2)]],
  coach(s, c) {
    if (Math.abs(c.s2) < 1e-6) return { title: 'On the path of light', body: 'B lies on a diagonal. Every observer puts it there, because every observer measures the same speed of light.' };
    if (c.s2 > 0) return { title: 'B can answer A', body: 'B is inside the yellow cones. A slower-than-light thing can go from one to the other. No observer, at any speed, sees their order swap.' };
    if (s.scenarioId === 'ladder') return { title: 'Two doors, two stories', body: 'In the barn both doors shut at once. For the runner the far door shuts and opens first, and the near one later. So the long ladder is never trapped.' };
    return { title: 'Neither caused the other', body: 'B is outside the cones, so not even light joins the two. Then the order depends on who looks. Tilt the axes and watch the time of B pass zero.' };
  },
});

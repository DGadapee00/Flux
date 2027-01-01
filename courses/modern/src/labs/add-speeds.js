/** A ship fires something ahead. The learner sets both speeds and watches the sum bend away from light speed. */
import { addSpeeds } from '@flux/subjects/physics/modern-relativity.js';
import { lab } from './kit.js';
import { C, alpha, amount, ball, bead, clamp, curve, graph, halves, mark, max, path, snap, words } from './paint.js';

const at = (v, u) => ({ v, u });
export default lab({
  id: 'add-speeds', exam: 'u5', title: 'Chase the light',
  hint: 'Drag the ship to change its speed. Drag the bead on the graph to change how fast it fires.',
  note: 'The track is as long as light goes in one second. Each rider stops where it is after that second.',
  controls: [
    { key: 'v', label: 'Ship’s speed (share of c)', min: 0, max: 0.95, step: 0.01 },
    { key: 'u', label: 'Speed of the shot, as the ship sees it (share of c)', min: -1, max: 1, step: 0.01 },
  ],
  scenarios: [
    { id: 'probe', name: 'A fast ship fires a fast probe', v: at(0.6, 0.5) },
    { id: 'lamp', name: 'The ship turns on its headlight', v: at(0.6, 1) },
    { id: 'bus', name: 'Slow speeds add up', v: at(0.05, 0.05) },
    { id: 'back', name: 'Firing backward', v: at(0.6, -0.6) },
    { id: 'both', name: 'Nearly light, twice', v: at(0.9, 0.9) },
  ],
  motion: 4,
  compute: addSpeeds,
  gap: 1e-9,
  predictions: [
    { id: 'add-0', scenario: 'lamp', ask: 'The headlight shines ahead. Speed the ship up from 0.6 to 0.9. What happens to the speed of the light beam for us?', apply(s) { s.v = 0.9; }, watch: [{ id: 'w', label: 'Speed of the beam', get: (c) => c.w }], expect: { w: 'same' }, why: 'Put u = c into the rule and the ship’s speed cancels. Light goes at c for the ship and for us.' },
    { id: 'add-1', scenario: 'probe', ask: 'Raise the ship’s speed and the shot’s speed to 0.9 each, so that the plain sum is 1.8. Is the shot still slower than light for us?', apply(s) { s.v = 0.9; s.u = 0.9; }, watch: [{ id: 'low', label: 'Slower than light', get: (c) => c.w < 1 }], mode: 'bool', expect: { low: true }, why: '1.8 is divided by 1 + 0.81. That gives 0.994. No pair of speeds below c can add up to c.' },
  ],
  draw({ B, ctx, free, s, c, blind, hold, t }) {
    const [top, low] = halves(free, free.y1 - free.y0 > 440 ? 0.42 : 0.5);
    const x0 = top.x0 + 26;
    const x1 = top.x1 - 26;
    const X = (b) => x0 + b * (x1 - x0);
    const H = (top.y1 - top.y0 - 18) / 3;
    const f = blind ? 0.25 : Math.min(1, t / 3);
    const lane = (i, name, b, color, shown = true) => {
      const y = top.y0 + 20 + H * (i + 0.45);
      path(ctx, [[x0, y], [x1, y]], { color: alpha(C.muted, 0.25), width: 1 });
      if (!shown) { words(ctx, `${name}: ?`, x0, y - 13, { color, align: 'left' }); return y; }
      path(ctx, [[x0, y], [clamp(X(b), top.x0 + 6, top.x1 - 6), y]], { color: alpha(color, 0.5), width: 4 });
      words(ctx, name, x0, y - 13, { color, align: 'left' });
      ball(ctx, clamp(X(b * f), top.x0 + 6, top.x1 - 6), y, 4, color, { glow: 7 });
      return y;
    };
    path(ctx, [[x1, top.y0 + 8], [x1, top.y1]], { color: alpha(C.yellow, 0.5), dash: [4, 4], width: 1.5 });
    lane(0, 'light', 1, C.yellow);
    const ys = lane(1, `ship ${amount(s.v)}c`, s.v, C.blue);
    bead(ctx, X(s.v), ys);
    hold('ship', X(s.v), ys, (st, x) => { st.v = snap(clamp((x - x0) / (x1 - x0), 0, 0.95), 0.01); });
    lane(2, blind ? 'the shot' : `the shot ${amount(c.w)}c`, c.w, C.pink, !blind);
    const P = graph(B, low, [-1, 1], [-1, 1.95], { xl: 'speed from the ship ÷ c', yl: 'speed for us ÷ c' });
    path(ctx, [[P.box.x0, P.Y(1)], [P.box.x1, P.Y(1)]], { color: alpha(C.yellow, 0.6), dash: [4, 4], width: 1.5 });
    if (blind) { words(ctx, 'light', P.box.x0 + 8, P.Y(1) - 9, { color: C.yellow, align: 'left' }); return; }
    curve(P, (u) => u + s.v, { color: alpha(C.muted, 0.7), dash: [5, 5], width: 1.5 });
    curve(P, (u) => (u + s.v) / (1 + u * s.v), { color: C.pink, width: 2.5 });
    words(ctx, 'plain sum', P.X(0.5), max(P.box.y0 + 10, P.Y(0.5 + s.v) - 14), { align: 'right', edge: true });
    mark(P, s.u, c.w);
    hold('shot', P.X(s.u), P.Y(c.w), (st, x) => { st.u = snap(clamp(P.X.invert(x), -1, 1), 0.01); });
  },
  law: () => [String.raw`w=\frac{u+v}{1+uv/c^2}`],
  rows: (s, c) => [['Ship for us', `${amount(s.v)}c`], ['Shot for the ship', `${amount(s.u)}c`], ['Plain sum', `${amount(c.plain)}c`], ['Shot for us', `${amount(c.w, 4)}c`]],
  cells: (s, c) => [['Ship', `${amount(s.v)}c`], ['Shot from ship', `${amount(s.u)}c`], ['Plain sum', `${amount(c.plain)}c`], ['Shot for us', `${amount(c.w, 4)}c`]],
  coach(s, c) {
    if (Math.abs(s.u) === 1) return { title: 'Light is light', body: 'Whatever the ship does, its beam goes at c for us. The second postulate is built into the rule.' };
    if (s.v < 0.1 && Math.abs(s.u) < 0.1) return { title: 'Why PHY 2048 worked', body: 'At everyday speeds uv/c² is next to nothing, and the plain sum is as good as you can measure.' };
    return { title: 'The bottom line does the work', body: 'The shot’s speed for us is a distance over a time, and both are changed by the ship’s motion. The factor 1 + uv/c² carries that.' };
  },
});

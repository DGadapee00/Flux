/** A photon's walk out of a star. The learner drags the star's edge, and the number of steps grows as the square. */
import { escapeWalk, meanSteps, walk } from '@flux/subjects/physics/stargas.js';
import { C, EDGE, alpha, amount, bead, begin, cells, chart, clamp, curve, dot, halves, kv, makeLab, near, ring, ticks, trace, words } from './kit.js';

const SLIDERS = [
  { key: 'n', label: 'Radius (in steps)', min: 2, max: 30, step: 1 },
  { key: 'seed', label: 'Which photon', min: 1, max: 40, step: 1 },
];
const many = [3, 5, 8, 12, 20, 30];
let S = null;
let P = null;
let kept = { key: '', path: [] };
const pathOf = (s) => { const key = `${s.n}|${s.seed}`; if (kept.key !== key) kept = { key, path: walk(s.n, s.seed) }; return kept.path; };

export default makeLab({
  id: 'walk', exam: 'u5', title: 'A photon’s way out',
  hint: 'Drag the star’s edge. The photon starts at the middle.',
  gapLimit: 0.13,
  sliders: SLIDERS,
  scenarios: [
    { id: 'ten', name: 'Ten steps to the edge', n: 10, seed: 3, t: 0 },
    { id: 'five', name: 'Five steps to the edge', n: 5, seed: 7, t: 0 },
    { id: 'thirty', name: 'Thirty steps to the edge', n: 30, seed: 2, t: 0 },
  ],
  slow: true,
  tip: 'Each step is one mean free path. The walk is in space. You see it from one side.',
  moves(dt, s) { const len = pathOf(s).length - 1; s.t = s.t >= len ? (s.wait = (s.wait || 0) + dt) > 1.5 ? ((s.wait = 0), (s.seed = (s.seed % 40) + 1), 0) : len : Math.min(len, s.t + dt * Math.max(8, len / 7)); },
  compute: (s) => ({ ...escapeWalk({ n: s.n }), took: pathOf(s).length - 1 }),
  hand: {
    near: (s, x, y) => (!!S && Math.abs(Math.hypot(x - S.mid[0], y - S.mid[1]) - S.r) < 24) || (!!P && near(x, y, P.X(s.n), P.Y(s.n * s.n))),
    move(s, x, y) {
      const n = P && x > S.right ? P.X.invert(x) : 2 + (28 * (Math.hypot(x - S.mid[0], y - S.mid[1]) / S.room - 0.55)) / 0.45;
      s.n = Math.round(clamp(n, 2, 30));
      s.t = Infinity;
    },
  },
  predictions: [
    { id: 'walk-double', scenario: 'ten', ask: 'Make the star 20 steps in radius, twice as far to the edge. By what factor does the usual number of steps change?', apply(s) { s.n = 20; }, watch: [{ id: 'N', label: 'Steps, by the rule', get: (c) => c.rule }], mode: 'factor', factors: [8, 4, 2, 1.41], expect: { N: 4 }, why: 'A random walk of N steps gets only √N steps away. To go twice as far takes four times as many.' },
    { id: 'walk-straight', scenario: 'ten', ask: 'A star is 10 steps in radius. Go to 30. By what factor does the usual number of steps change?', apply(s) { s.n = 30; }, watch: [{ id: 'N', label: 'Steps, by the rule', get: (c) => c.rule }], mode: 'factor', factors: [27, 9, 3, 1.73], expect: { N: 9 }, why: 'Three times the distance takes three squared times the steps.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.5);
    const mid = [(left.x0 + left.x1) / 2, (left.y0 + left.y1) / 2 - 6];
    const room = Math.min(left.x1 - left.x0, left.y1 - left.y0 - 30) / 2 - 12;
    // The ball grows a little on screen as it grows in steps, so that the edge can be dragged.
    const r = room * (0.55 + (0.45 * (s.n - 2)) / 28);
    S = { mid, r, room, right: right.x0 + 10 };
    const g = ctx.createRadialGradient(...mid, 0, ...mid, r);
    g.addColorStop(0, 'rgba(255, 214, 120, 0.5)'); g.addColorStop(1, 'rgba(255, 140, 60, 0.12)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(...mid, r, 0, 2 * Math.PI); ctx.fill();
    ring(ctx, ...mid, r, C.yellow, [], 2);
    ctx.fillStyle = C.text; ctx.beginPath(); ctx.arc(...mid, 3, 0, 2 * Math.PI); ctx.fill();
    words(ctx, `radius: ${s.n} steps`, mid[0], left.y1 - 9, { color: C.yellow, bold: true });
    if (!blind) {
      const path = pathOf(s);
      const upto = Math.min(path.length - 1, s.t ?? Infinity);
      const k = r / s.n;
      const at = (i) => { const j = Math.min(path.length - 1, Math.floor(i)); const f = i - j; const [a, b] = [path[j], path[Math.min(path.length - 1, j + 1)]]; return [mid[0] + k * (a[0] + f * (b[0] - a[0])), mid[1] - k * (a[1] + f * (b[1] - a[1]))]; };
      ctx.strokeStyle = alpha(C.text, 0.75); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(...mid);
      for (let i = 1; i <= upto; i++) ctx.lineTo(...at(i));
      const now = at(upto); ctx.lineTo(...now); ctx.stroke();
      ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(...now, 5, 0, 2 * Math.PI); ctx.fill();
      words(ctx, `${Math.floor(upto)} steps${upto >= path.length - 1 ? ', out' : ''}`, mid[0], left.y0 + 12, { color: C.red, bold: true });
    }
    if (blind) { P = null; return; }
    P = chart(B, right, { lo: 2, hi: 34, log: true, ticks: ticks(2, 5, 10, 30), label: 'Radius, in steps' }, { lo: 2, hi: 1500, log: true, ticks: ticks(10, 100, 1000), label: 'Steps to get out' }, { left: 48, right: 14, top: 38, bottom: 42 });
    trace(P, curve((n) => n * n, 2, 34, 20, true), { color: C.text, width: 2.5 });
    for (const n of many) dot(P, n, meanSteps(n), { color: C.teal, r: 4 });
    dot(P, s.n, c.took, { color: C.red, r: 5 });
    bead(P, s.n, c.rule);
    const { box } = P;
    words(ctx, 'line: radius²', box.x1 - 2, box.y1 - 42, { color: C.text, align: 'right', edge: EDGE });
    words(ctx, 'green: 500 walks', box.x1 - 2, box.y1 - 26, { color: C.teal, align: 'right', edge: EDGE });
    words(ctx, 'red: this photon', box.x1 - 2, box.y1 - 10, { color: C.red, align: 'right', edge: EDGE });
  },
  law: () => [String.raw`d = \sqrt{N}\,\ell`, String.raw`N \approx \left(\frac{R}{\ell}\right)^2`],
  liveRows: (s, c) => kv('Radius', `${s.n} steps`) + kv('By the rule', `${amount(c.rule)} steps`) + kv('Average of 500 walks', `${amount(c.mean)} steps`) + kv('This photon', `${c.took} steps`),
  readout: (s, c) => cells([['Radius', `${s.n} steps`], ['Rule: radius²', amount(c.rule)], ['500 walks', amount(c.mean)], ['This photon', `${c.took}`]]),
  coach(s, c) {
    if (c.took > 2 * c.rule) return { title: 'An unlucky one', body: 'This photon wandered more than twice as long as usual. One walk tells you little. The average of many follows the square.' };
    if (s.n >= 20) return { title: 'Lost in the crowd', body: 'Most steps undo each other. In the Sun the radius is about 70 billion steps, so the walk takes the square of that.' };
    return { title: 'Steps cancel', body: 'Each new direction has nothing to do with the last. Steps to the left undo steps to the right, and what is left over grows only as the square root.' };
  },
});

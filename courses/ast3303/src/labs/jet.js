/** Faster than light? The learner points a jet and sees how fast its blobs seem to cross the sky. */
import { across, jet } from '@flux/subjects/physics/galaxy-active.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, begin, dot, line } from './diagram.js';
import { makeLab } from './make.js';
import { amount, bead, calm, clamp, disc, graph, halves, inside, path, seeded, slim, words } from './sky.js';

const u = seeded(91);
const SPRAY = Array.from({ length: 260 }, () => [u(), u() + u() - 1, u()]);

export default makeLab({
  id: 'jet', exam: 'u7', title: 'Faster than light?',
  hint: 'Drag the tip of the jet to turn it. Earth is far off to the right.',
  sliders: [
    { key: 'th', label: 'Angle from our line of sight (°)', min: 1, max: 90, step: 0.5 },
    { key: 'b', label: 'True speed (share of light speed)', min: 0.3, max: 0.995, step: 0.001 },
  ],
  scenarios: [
    { id: 'near', name: 'A fast jet, nearly at us', b: 0.986, th: 10 },
    { id: 'side', name: 'The same jet, seen from the side', b: 0.986, th: 90 },
    { id: 'slow', name: 'A jet at half the speed of light', b: 0.5, th: 30 },
    { id: 'blazar', name: 'Almost straight at us', b: 0.995, th: 2 },
  ],
  tiny: 'The two blobs are one blob at two times, a year apart. The rings are the light it sent at those times.',
  play: 'Let it fly',
  compute: jet,
  gapLimit: 2e-3,
  tick(dt, s) { s.go = calm() ? 1 : ((s.go ?? 0) + dt / 5) % 1; if (calm()) s.anim = false; return true; },
  predictions: [
    { id: 'jet-over', scenario: 'side', ask: 'The blob moves at 98.6% of the speed of light. Turn the jet until it points 10° from our line of sight. Does the blob now seem to cross the sky faster than light?', apply(s) { s.th = 10; }, watch: [{ id: 'f', label: 'seems faster than light', get: (c) => c.seen > 1 }], mode: 'bool', expect: { f: true }, why: 'The blob nearly keeps up with its own light. Light sent a year later reaches us only days later. So a year’s motion seems to take days.' },
    { id: 'jet-zero', scenario: 'near', ask: 'The jet turns from 10° to only 1° from our line of sight. What happens to its speed across the sky?', apply(s) { s.th = 1; }, watch: [{ id: 'v', label: 'speed across the sky', get: (c) => c.seen }], expect: { v: 'smaller' }, why: 'The wait between the two flashes is a little shorter still. But now the blob hardly moves sideways at all.' },
  ],
  draw(canvas, s, c, blind) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = blind ? [free, free] : halves(free, 0.54, 0.54);
    const [w, h] = [left.x1 - left.x0, left.y1 - left.y0];
    const o = [left.x0 + Math.min(0.3 * w, 110), left.y1 - 0.24 * h];
    const len = Math.min(w - (o[0] - left.x0) - 22, o[1] - left.y0 - 30);
    const a = ((blind ? 40 : s.th) * Math.PI) / 180;
    const at = (r) => [o[0] + r * Math.cos(a), o[1] - r * Math.sin(a)];
    let tip;
    inside(ctx, left, () => {
      path(ctx, [o, [left.x1 - 6, o[1]]], alpha(C.text, 0.35), 1.2, [4, 6]);
      for (const way of [1, -1]) for (const [f, q, p] of SPRAY) { const r = way * f * len * (way > 0 ? 1 : 0.55); const e = q * (2 + 7 * f); const [x, y] = at(r); ctx.fillStyle = `rgba(150, 190, 255, ${(way > 0 ? 0.5 : 0.14) * (0.3 + 0.7 * p)})`; ctx.fillRect(x - e * Math.sin(a), y - e * Math.cos(a), 1.7, 1.7); }
      disc(ctx, ...o, 7, [255, 205, 140]);
      words(ctx, slim(left) ? 'to us' : 'to Earth', left.x1 - 6, o[1] + 13, { align: 'right', edge: '#121316', within: left });
      if (blind) { words(ctx, 'jet', ...at(len * 0.55).map((v, i) => v + (i ? -16 : -14)), { edge: '#121316' }); return; }
      // One year of light is 0.62 of the jet on screen.
      const go = s.go ?? 1;
      const L = 0.62 * len * go;
      const now = at(s.b * L);
      ctx.strokeStyle = alpha(C.yellow, 0.75); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(...o, L, 0, 7); ctx.stroke();
      disc(ctx, ...o, 4, [255, 240, 170]);
      disc(ctx, ...now, 7, [255, 240, 170]);
      tip = at(len);
      bead(ctx, ...tip, 7);
      // How far the second flash lags behind the first, along the way to us.
      if (go > 0.9) { const y = o[1] + 30; if (y < left.y1 - 22) { path(ctx, [[now[0], y], [o[0] + L, y]], '#ff8d76', 4); path(ctx, [now, [now[0], y]], alpha('#ff8d76', 0.5), 1, [2, 3]); path(ctx, [[o[0] + L, o[1]], [o[0] + L, y]], alpha('#ff8d76', 0.5), 1, [2, 3]); } }
      words(ctx, c.wait * 365.25 > 30 ? `a year looks like ${amount(c.wait * 12)} months` : `a year looks like ${amount(c.wait * 365.25)} days`, left.x1 - 6, left.y1 - 10, { align: 'right', color: '#ff8d76', bold: true, edge: '#121316', within: left });
      words(ctx, `seems ${amount(c.seen)} c`, left.x0 + 6, left.y0 + 12, { align: 'left', color: C.yellow, bold: true, edge: '#121316', within: left });
    });
    if (blind) return [];
    const top = Math.max(2, 1.15 * c.most);
    const P = graph(B, right, { lo: 0, hi: 90 }, { lo: 0, hi: top }, { xLabel: slim(right) ? 'degrees' : 'angle from our line of sight, degrees', yLabel: slim(right) ? 'c' : 'speed across the sky, in c', pad: slim(right) ? { left: 30 } : { left: 44 } });
    path(ctx, [[P.box.x0, P.Y(1)], [P.box.x1, P.Y(1)]], alpha(C.text, 0.55), 1.3, [5, 5]);
    words(ctx, slim(right) ? 'light' : 'the speed of light', P.box.x1 - 4, P.Y(1) + (P.box.y1 - P.Y(1) > 18 ? 11 : -12), { align: 'right', color: C.muted, edge: '#121316' });
    line(P, Array.from({ length: 200 }, (_, i) => 90 * (i / 199) ** 2).map((t) => [t, across(s.b, t)]), { color: '#8fc8ff', width: 2.6 });
    dot(P, s.th, c.seen, { color: C.yellow, r: 6, ring: alpha(C.yellow, 0.5) });
    return [
      { id: 'dot', x: P.X(s.th), y: P.Y(c.seen), r: 28, move(st, x) { st.th = clamp((90 * (x - P.box.x0)) / (P.box.x1 - P.box.x0), 1, 90); } },
      { id: 'tip', x: tip[0], y: tip[1], r: 38, move(st, x, y) { st.th = clamp((Math.atan2(o[1] - y, x - o[0]) * 180) / Math.PI, 1, 90); } },
    ];
  },
  law: () => [String.raw`\beta_{\text{seen}} = \frac{\beta\sin\theta}{1-\beta\cos\theta}`, String.raw`\gamma = \frac{1}{\sqrt{1-\beta^2}}`],
  liveRows: (s, c) => kv('True speed', `${Number((s.b * 100).toPrecision(4))}% of light`) + kv('Speed across the sky', `${amount(c.seen)} c`) + kv('One year of flight seems to last', `${amount(c.wait * 365.25)} days`) + kv('Fastest it can seem', `${amount(c.most)} c, at ${amount(c.best)}°`) + kv('Near jet’s light is shifted', `${amount(c.shift)} times in frequency`) + kv('Far jet’s light', `${amount(c.back)} times`),
  readout: (s, c) => cells([['True speed', `${Number(s.b.toPrecision(3))} c`], ['Seems', `${amount(c.seen)} c`], ['At', `${amount(s.th)}°`], ['γ', amount(c.g)]]),
  coach(s, c) {
    if (c.seen > 1) return { title: 'Only a trick of timing', body: `Nothing outran light. The blob chased its own light toward us, so a year of flight seems to last ${amount(c.wait * 365.25)} days. Divide the sideways distance by that and you get ${amount(c.seen)} c.` };
    if (s.th > 60) return { title: 'From the side', body: 'The light from each point has nearly the same way to go. So you see nearly the true speed, or less. Both jets look alike.' };
    return { title: 'Below light speed', body: `At this speed the most it can ever seem is ${amount(c.most)} c, at ${amount(c.best)}°.` };
  },
});

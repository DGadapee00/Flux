/** A light clock at rest and one that moves past. The learner drags the moving clock along. */
import { lightClock } from '@flux/subjects/physics/modern-relativity.js';
import { lab } from './kit.js';
import { C, alpha, amount, ball, bead, clamp, curve, graph, halves, mark, path, ring, rows, sqrt, small, snap, words } from './paint.js';

const at = (beta, tau, length) => ({ beta, tau, length });
export default lab({
  id: 'relativity', exam: 'u1', title: 'Light clock',
  hint: 'Drag the clock on the right. Farther means faster. The light has a longer path to cover.',
  note: 'Each clock is two mirrors with a flash of light between them. One tick is up and back.',
  controls: [
    { key: 'beta', label: 'Speed, as a share of light speed', min: 0, max: 0.95, step: 0.01 },
    { key: 'tau', label: 'One tick of the clock itself (µs)', min: 0.5, max: 5, step: 0.1 },
    { key: 'length', label: 'Length of the rod at rest (m)', min: 0.5, max: 3, step: 0.1 },
  ],
  scenarios: [
    { id: 'base', name: 'A clock at 0.6 of light speed', v: at(0.6, 2, 1) },
    { id: 'plane', name: 'Standing still', v: at(0, 2, 1) },
    { id: 'quick', name: 'A rod at 0.8 of light speed', v: at(0.8, 1.5, 1.2) },
    { id: 'muon', name: 'A muon from the sky, 0.95', v: at(0.95, 2.2, 1) },
  ],
  motion: 4,
  compute: lightClock,
  gap: 1e-9,
  predictions: [
    { id: 'relativity-0', scenario: 'base', ask: 'The clock goes from 0.6 to 0.8 of light speed. What happens to the time we measure for one of its ticks?', apply(s) { s.beta = 0.8; }, watch: [{ id: 'time', label: 'Time for one tick', get: (c) => c.time }], expect: { time: 'bigger' }, why: 'The light still moves at c, but its slanted path is longer. So each tick takes longer.' },
    { id: 'relativity-1', scenario: 'base', ask: 'Now raise the speed from 0.6 to 0.8 and watch the moving rod. By what factor does its length change?', apply(s) { s.beta = 0.8; }, watch: [{ id: 'contracted', label: 'Length of the moving rod', get: (c) => c.contracted }], mode: 'factor', factors: [1.33, 1, 0.75, 0.5], expect: { contracted: 0.75 }, why: 'The length is L₀ times √(1 − β²). That root goes from 0.8 to 0.6, which is a factor of 0.75.' },
  ],
  draw({ B, ctx, free, s, c, blind, hold, t }) {
    const phone = free.y1 - free.y0 < 440;
    const [side, graphSide] = halves(free, phone ? 0.56 : 1);
    const [top, low] = rows(phone ? side : free, phone ? 0.6 : 0.34);
    const beta = blind ? 0 : s.beta;
    const g = lightClock({ beta, tau: 1, length: 1 });
    // One unit is the height of the clock.
    const span = Math.max(5.1, 2 * g.drift * 0.5 * 2 + 1.5) + 1.5;
    const k = Math.min((top.x1 - top.x0 - 10) / span, (top.y1 - top.y0 - 66) / 1);
    const yb = top.y0 + 24 + k;
    const yt = yb - k;
    const x0 = top.x0 + 12 + 0.42 * k;
    const xm = x0 + 1.5 * k;
    const clock = (x, w, color) => { path(ctx, [[x - w, yt], [x + w, yt]], { color, width: 5 }); path(ctx, [[x - w, yb], [x + w, yb]], { color, width: 5 }); };
    const w = 0.3 * k;
    clock(x0, w, C.blue);
    path(ctx, [[x0, yt], [x0, yb]], { color: alpha(C.yellow, 0.35), dash: [3, 4], width: 1.5 });
    words(ctx, 'ours', x0, yt - 13, { color: C.blue });
    // The clock's own height is c·τ/2, so one full tick carries it 2βγ heights along.
    const D = 2 * beta * g.gamma * k;
    const phase = (t % 2) / 2;
    const up = (q) => yb - k * (1 - Math.abs(1 - 2 * q));
    ball(ctx, x0, up((phase * g.gamma) % 1), 4, C.yellow, { glow: 8 });
    if (!blind) {
      path(ctx, [[xm, yb], [xm + D / 2, yt], [xm + D, yb]], { color: alpha(C.yellow, 0.7), dash: [3, 4], width: 1.5 });
      if (D > w) { ctx.globalAlpha = 0.3; clock(xm, w / g.gamma, C.pink); ctx.globalAlpha = 1; }
      clock(xm + D * phase, w / g.gamma, C.pink);
      ball(ctx, xm + D * phase, up(phase), 4, C.yellow, { glow: 8 });
      const X = Math.min(top.x1 - 12, xm + D);
      path(ctx, [[xm, yb + 13], [X, yb + 13]], { color: alpha(C.muted, 0.6), width: 1 });
      bead(ctx, X, yb + 13);
      hold('clock', X, yb + 13, (st, x) => { const bg = Math.max(0, (x - xm) / (2 * k)); st.beta = snap(clamp(bg / sqrt(1 + bg * bg), 0, 0.95), 0.005); });
      words(ctx, 'moving', xm + D * phase, yt - 13, { color: C.pink });
      words(ctx, phone ? `ours ${amount(c.time)} µs, its own ${amount(s.tau)} µs` : `ours reads ${amount(c.time)} µs when this clock reads ${amount(s.tau)} µs`, top.x0 + 6, Math.min(yb + 36, top.y1 - 4), { color: C.text, align: 'left', size: small(free) ? 11 : 13 });
    } else {
      clock(xm + k, w, C.pink);
      words(ctx, `moving at ${amount(s.beta)}c`, xm + k, yt - 13, { color: C.pink });
    }
    const [left, right] = phone ? [graphSide, low] : [{ ...low, x1: low.x0 + (low.x1 - low.x0) * 0.56 }, { ...low, x0: low.x0 + (low.x1 - low.x0) * 0.56 }];
    const P = graph(B, left, [0, 1], [0, 5], { xl: 'speed ÷ light speed', yl: 'γ' });
    if (!blind) {
      curve(P, (b) => lightClock({ beta: Math.min(b, 0.985), tau: 1, length: 1 }).gamma, { hi: 0.985, color: C.pink });
      mark(P, s.beta, c.gamma);
      words(ctx, `γ = ${amount(c.gamma)}`, P.box.x0 + 10, P.box.y0 + 10, { color: C.text, align: 'left', bold: true });
      hold('gamma', P.X(s.beta), P.Y(c.gamma), (st, x) => { st.beta = snap(clamp(P.X.invert(x), 0, 0.95), 0.005); });
    }
    // The rod, at rest and moving along its own length.
    const rx = right.x0 + 16;
    const full = right.x1 - 14 - rx;
    const unit = full / 3;
    const ym = (right.y0 + right.y1) / 2;
    path(ctx, [[rx, ym - 16], [rx + s.length * unit, ym - 16]], { color: C.blue, width: 9 });
    words(ctx, `rod at rest ${amount(s.length)} m`, rx, ym - 36, { color: C.blue, align: 'left', size: small(free) ? 11 : 12 });
    if (!blind) {
      path(ctx, [[rx, ym + 16], [rx + c.contracted * unit, ym + 16]], { color: C.pink, width: 9 });
      words(ctx, `moving ${amount(c.contracted)} m`, rx, ym + 36, { color: C.pink, align: 'left', size: small(free) ? 11 : 12 });
      ring(ctx, rx + c.contracted * unit, ym + 16, 6, alpha(C.pink, 0.01));
    }
  },
  law: () => [String.raw`\gamma=\frac{1}{\sqrt{1-v^2/c^2}}`, String.raw`\Delta t=\gamma\,\Delta\tau,\quad L=\frac{L_0}{\gamma}`],
  rows: (s, c) => [['Lorentz factor γ', amount(c.gamma, 4)], ['Time we measure', `${amount(c.time)} µs`], ['Distance it covers', `${amount(c.drift * 299.792458)} m`], ['Moving rod', `${amount(c.contracted)} m`]],
  cells: (s, c) => [['Speed', `${amount(s.beta)}c`], ['γ', amount(c.gamma)], ['One tick', `${amount(c.time)} µs`], ['Rod', `${amount(c.contracted)} m`]],
  coach(s) {
    if (s.beta === 0) return { title: 'No motion, no difference', body: 'Both clocks tick together. Drag the yellow bead to the right to set one moving.' };
    if (s.beta < 0.2) return { title: 'Why you never noticed', body: 'At a tenth of light speed γ is only 1.005. An airliner goes at about a millionth of light speed.' };
    if (s.beta > 0.9) return { title: 'Muons live long enough', body: 'A muon made high in the air lives about 2.2 µs by its own clock. By ours it lives several times longer, so many reach the ground.' };
    return { title: 'The light takes the long way', body: 'Seen from here, the light in the moving clock goes along a slant. It cannot go faster than c to make up for it. So the tick is longer.' };
  },
});

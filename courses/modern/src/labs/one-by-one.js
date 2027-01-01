/** Two slits and one particle at a time. Single hits are chance. Many of them make fringes. */
import { slitChance, twoSlits } from '@flux/subjects/physics/modern-waves.js';
import { lab } from './kit.js';
import { C, alpha, amount, ball, bead, clamp, graph, halves, log10, path, seeded, small, snap, words } from './paint.js';

const at = (pm, d, logN, watched = 'no') => ({ pm, d, a: d / 4, L: 1, logN, watched });
const BINS = 80;
/** Width of the screen in µm. */
const wide = () => 112.5;
/** Where each hit lands: draws from the chance curve with one fixed run of random numbers. x runs over ±half the screen. */
let memo = ['', []];
function hits(s) {
  const key = [s.pm, s.d, s.a, s.L, s.watched].join();
  if (memo[0] === key) return memo[1];
  const half = wide() / 2;
  const run = seeded(7);
  const list = [];
  const o = { ...s, watched: s.watched === 'yes' };
  for (let tries = 0; list.length < 20000 && tries < 4e5; tries++) { const x = (2 * run() - 1) * half; if (2 * run() < slitChance(x, o)) list.push([x, run()]); }
  memo = [key, list];
  return list;
}
export default lab({
  id: 'one-by-one', exam: 'u3', title: 'One at a time',
  hint: 'Drag the counter to send more electrons. Drag a slit to change the spacing.',
  note: 'Each dot is one electron. The screen is 112 µm wide and 1 m from the slits. Each slit is a quarter as wide as the spacing was at the start.',
  controls: [
    { key: 'logN', label: 'Electrons so far', min: 0, max: 4.3, step: 0.01, log: true },
    { key: 'd', label: 'Slit spacing (nm)', min: 200, max: 1200, step: 10 },
    { key: 'pm', label: 'Wavelength (pm)', min: 1, max: 12, step: 0.1 },
    { key: 'watched', label: 'A detector at the slits', options: [['no', 'off'], ['yes', 'on: it notes which slit']] },
  ],
  scenarios: [
    { id: 'few', name: 'Thirty electrons', v: at(5, 400, log10(30)) },
    { id: 'many', name: 'Five thousand electrons', v: at(5, 400, log10(5000)) },
    { id: 'watch', name: 'The same, with a detector at the slits', v: at(5, 400, log10(5000), 'yes') },
    { id: 'apart', name: 'Slits farther apart', v: at(5, 800, log10(5000)) },
  ],
  compute: (s) => twoSlits({ ...s, watched: s.watched === 'yes' }),
  gap: 3e-3,
  predictions: [
    { id: 'one-by-one-0', scenario: 'many', ask: 'Move the slits twice as far apart. By what factor does the distance between bright fringes change?', apply(s) { s.d = 800; }, watch: [{ id: 'f', label: 'Fringe spacing', get: (c) => c.fringe }], mode: 'factor', factors: [4, 2, 1, 0.5], expect: { f: 0.5 }, why: 'The spacing is λL/d. Wide apart outside means close together on the screen.' },
    { id: 'one-by-one-1', scenario: 'many', ask: 'Midway between two bright fringes almost nothing lands. Switch on the detector that notes which slit each one uses. What happens to the chance of a hit at that dark place?', apply(s) { s.watched = 'yes'; }, watch: [{ id: 'm', label: 'Chance at the dark place', get: (c) => c.mid }], expect: { m: 'bigger' }, why: 'With the path on record, the two ways no longer add as waves. The fringes go, and the dark places fill in.' },
  ],
  draw({ B, ctx, free, s, c, blind, hold }) {
    const [left, right] = halves(free, 0.56);
    const half = wide() / 2;
    const scr = { x0: left.x0 + 12, x1: left.x1 - 12, y0: left.y0 + 72, y1: left.y1 - 40 };
    const X = (x) => (scr.x0 + scr.x1) / 2 + (x / half) * ((scr.x1 - scr.x0) / 2);
    // The slits, far from true size.
    const mid = X(0);
    const sy = left.y0 + 34;
    const pull = (scr.x1 - scr.x0) * 0.3;
    const gap = pull * (s.d / 1200);
    const w = Math.max(7, gap * 0.25);
    path(ctx, [[scr.x0, sy], [mid - gap / 2 - w / 2, sy]], { color: C.muted, width: 5 });
    path(ctx, [[mid - gap / 2 + w / 2, sy], [mid + gap / 2 - w / 2, sy]], { color: C.muted, width: 5 });
    path(ctx, [[mid + gap / 2 + w / 2, sy], [scr.x1, sy]], { color: C.muted, width: 5 });
    if (s.watched === 'yes') ball(ctx, mid, sy - 14, 5, C.red, { glow: 6 });
    bead(ctx, mid + gap / 2 + w / 2 + 6, sy, 6);
    hold('slit', mid + gap / 2 + w / 2 + 6, sy, (st, x) => { st.d = snap(clamp(((x - mid - w / 2 - 6) * 2 * 1200) / pull, 200, 1200), 10); });
    words(ctx, `slits ${amount(s.d)} nm apart`, scr.x0, sy + 20, { align: 'left' });
    path(ctx, [[scr.x0, scr.y0], [scr.x1, scr.y0], [scr.x1, scr.y1], [scr.x0, scr.y1]], { color: alpha(C.muted, 0.5), width: 1, close: true, fill: '#0a100e' });
    const n = Math.round(10 ** s.logN);
    const list = hits(s).slice(0, n);
    if (!blind) {
      ctx.fillStyle = alpha('#8cffbf', n > 3000 ? 0.55 : 0.9);
      const size = n > 3000 ? 1.5 : 2.4;
      for (const [x, y] of list) ctx.fillRect(X(x) - size / 2, scr.y0 + 3 + y * (scr.y1 - scr.y0 - 6), size, size);
    }
    // The counter.
    const cy = left.y1 - 18;
    const N = (v) => scr.x0 + (v / 4.3) * (scr.x1 - scr.x0);
    path(ctx, [[scr.x0, cy], [scr.x1, cy]], { color: alpha(C.muted, 0.5), width: 3 });
    bead(ctx, N(s.logN), cy, 6);
    words(ctx, `${n.toLocaleString('en-US')} ${n === 1 ? 'electron' : 'electrons'}`, clamp(N(s.logN), scr.x0 + 50, scr.x1 - 50), cy - 15, { color: C.yellow, edge: true });
    hold('counter', N(s.logN), cy, (st, x) => { st.logN = clamp((4.3 * (x - scr.x0)) / (scr.x1 - scr.x0), 0, 4.3); });
    const P = graph(B, right, [-half, half], [0, 1.15], { xl: 'place on the screen, µm', yl: small(free) ? 'hits' : 'share of hits, and the chance (pink)', yf: () => '' });
    if (blind) return;
    const bins = new Array(BINS).fill(0);
    for (const [x] of list) bins[Math.min(BINS - 1, Math.floor(((x + half) / (2 * half)) * BINS))]++;
    const o = { ...s, watched: s.watched === 'yes' };
    let area = 0;
    for (let i = 0; i < 400; i++) area += slitChance(-half + (2 * half * (i + 0.5)) / 400, o) / 400;
    const scale = (area * BINS) / Math.max(1, list.length) / 2;
    bins.forEach((b, i) => { const v = Math.min(1.12, b * scale); if (v <= 0) return; const x0 = P.X(-half + (2 * half * i) / BINS); const x1 = P.X(-half + (2 * half * (i + 1)) / BINS); ctx.fillStyle = alpha('#8cffbf', 0.45); ctx.fillRect(x0, P.Y(v), x1 - x0 - 0.5, P.Y(0) - P.Y(v)); });
    path(ctx, Array.from({ length: 401 }, (_, i) => { const x = -half + (2 * half * i) / 400; return [P.X(x), P.Y(slitChance(x, o) / 2)]; }), { color: C.pink, width: 2 });
    if (s.watched === 'no' && c.fringe < half) { const y = P.Y(1.08); path(ctx, [[P.X(0), y], [P.X(c.fringe), y]], { color: C.yellow, width: 2.5 }); words(ctx, `${amount(c.fringe)} µm`, P.X(c.fringe) + 6, y, { color: C.yellow, align: 'left', bold: true, edge: true }); }
  },
  law: () => [String.raw`P=|\psi_1+\psi_2|^2`, String.raw`\Delta x=\frac{\lambda L}{d}`],
  rows: (s, c) => [['Fringe spacing λL/d', s.watched === 'yes' ? 'no fringes' : `${amount(c.fringe)} µm`], ['Wide patch from one slit', `${amount(2 * c.half)} µm`], ['Chance at the center', amount(c.top)], ['Chance midway to the next', amount(Number(c.mid.toFixed(6)))]],
  cells: (s, c) => [['Sent', Math.round(10 ** s.logN).toLocaleString('en-US')], ['Fringes', s.watched === 'yes' ? 'none' : `${amount(c.fringe)} µm`], ['Center', amount(c.top)], ['Midway', amount(Number(c.mid.toFixed(6)))]],
  coach(s) {
    if (s.watched === 'yes') return { title: 'Two heaps, and no fringes', body: 'Now the chances add, and not the waves. It does not matter that nobody reads the detector. What matters is that a record exists.' };
    if (s.logN < 2) return { title: 'Chance', body: 'Each electron lands in one place, whole. Nobody can say where the next will land. Send more.' };
    return { title: 'A pattern made of accidents', body: 'They went one at a time, so no electron met another. Each one alone follows the wave that goes through both slits.' };
  },
});

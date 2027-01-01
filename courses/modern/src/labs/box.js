/** A particle in a box. Pull the wall, climb the levels, and ask where it is. */
import { box } from '@flux/subjects/physics/modern-wells.js';
import { lab } from './kit.js';
import { C, alpha, amount, ball, bead, clamp, graph, halves, path, shaft, small, snap, words } from './paint.js';
import { eV } from './spread.js';

const at = (L, n, to = 0.25, who = 'electron') => ({ L, n, to, who });
const long = (x) => (x >= 1e6 ? `${amount(x / 1e6)} mm` : x >= 1000 ? `${amount(x / 1000)} µm` : `${amount(x)} nm`);
export default lab({
  id: 'box', exam: 'u6', title: 'A wave in a box',
  hint: 'Drag the right wall to change the box. Drag the edge of the shaded part. Pull the level up or down on the ladder.',
  note: 'The walls are perfectly hard. The ladder is drawn to scale for the present box.',
  controls: [
    { key: 'L', label: 'Length of the box (nm)', min: 0.2, max: 2, step: 0.01 },
    { key: 'n', label: 'Level n', min: 1, max: 6, step: 1 },
    { key: 'to', label: 'Shaded part, from the left end', min: 0.02, max: 1, step: 0.01 },
    { key: 'who', label: 'Particle', options: [['electron', 'electron'], ['neutron', 'neutron']] },
  ],
  scenarios: [
    { id: 'one', name: 'An electron in 1 nm, lowest level', v: at(1, 1) },
    { id: 'three', name: 'The same box, level 3', v: at(1, 3, 1 / 3) },
    { id: 'atom', name: 'A box as wide as an atom', v: at(0.2, 1, 0.5) },
    { id: 'heavy', name: 'A neutron in 1 nm', v: at(1, 1, 0.25, 'neutron') },
  ],
  motion: 6,
  compute: box,
  gap: 1e-4,
  predictions: [
    { id: 'box-0', scenario: 'one', ask: 'Squeeze the box to half its length. By what factor does the energy of the lowest level change?', apply(s) { s.L = 0.5; }, watch: [{ id: 'E', label: 'Energy', get: (c) => c.E }], mode: 'factor', factors: [4, 2, 1, 0.5], expect: { E: 4 }, why: 'Half a wave must fit in the box. Half the box means half the wavelength and twice the momentum. Energy goes as momentum squared.' },
    { id: 'box-1', scenario: 'one', ask: 'The shaded part is the first quarter of the box. Go up from level 1 to level 2. What happens to the chance to find the particle there?', apply(s) { s.n = 2; }, watch: [{ id: 'p', label: 'Chance in the first quarter', get: (c) => c.share }], expect: { p: 'bigger' }, why: 'Level 1 is highest in the middle and low near the walls. Level 2 has one hump in each half, and is zero in the middle. By symmetry each quarter holds a quarter.' },
  ],
  draw({ B, ctx, free, s, c, blind, hold, t }) {
    const [left, right] = halves(free, 0.6);
    const wide = (left.x1 - left.x0 - 40) / (s.L > 1.05 ? 2 : s.L > 0.42 ? 1.05 : 0.42);
    const bx = left.x0 + 16;
    const wall = bx + s.L * wide;
    const [y0, y1] = [left.y0 + 24, left.y1 - 30];
    const mid = y0 + (y1 - y0) * 0.27;
    const base = y1 - 4;
    const amp = (y1 - y0) * 0.2;
    const tall = (y1 - y0) * 0.36;
    ctx.fillStyle = alpha(C.muted, 0.25); ctx.fillRect(bx - 9, y0, 9, y1 - y0); ctx.fillRect(wall, y0, 9, y1 - y0);
    path(ctx, [[bx, base], [wall, base]], { color: alpha(C.muted, 0.5), width: 1 });
    path(ctx, [[bx, mid], [wall, mid]], { color: alpha(C.muted, 0.4), width: 1, dash: [4, 4] });
    words(ctx, 'ψ', bx + 10, y0 + 8, { color: C.blue, edge: true, size: 14 });
    words(ctx, 'chance ψ²', bx + 6, base - tall - 12, { color: C.pink, align: 'left', edge: true });
    const pts = []; const all = []; const cut = [];
    const swing = Math.cos(1.05 * t);
    for (let i = 0; i <= 240; i++) {
      const q = i / 240; const x = bx + q * (wall - bx); const w = Math.sin(Math.PI * s.n * q);
      pts.push([x, mid - amp * w * swing]); all.push([x, base - tall * w * w]); if (q <= s.to + 1e-9) cut.push([x, base - tall * w * w]);
    }
    if (!blind) {
      path(ctx, [...cut, [bx + s.to * (wall - bx), base], [bx, base]], { color: null, fill: alpha(C.pink, 0.35), close: true });
      path(ctx, all, { color: C.pink, width: 2.5 });
      path(ctx, pts, { color: C.blue, width: 2.5 });
    }
    const ex = bx + s.to * (wall - bx);
    path(ctx, [[ex, base - tall], [ex, base + 8]], { color: C.yellow, width: 1.5, dash: [3, 3] });
    bead(ctx, ex, base + 8, 6);
    bead(ctx, wall, mid);
    hold('wall', wall, mid, (st, x, y, { dx }) => { st.L = clamp(st.L + dx / 160, 0.2, 2); });
    hold('part', ex, base + 8, (st, x) => { st.to = snap(clamp((x - bx) / (wall - bx), 0.02, 1), 0.01); });
    words(ctx, `L = ${amount(s.L)} nm`, (bx + wall) / 2, left.y0 + 10, { color: C.text, bold: true, edge: true });
    if (!blind && !small(free)) words(ctx, `chance here: ${amount(100 * c.share)}%`, Math.max(bx + 75, Math.min(ex, wall - 60)), y1 + 20, { color: C.pink, edge: true });
    // The ladder of levels.
    const top = 40 * c.E1;
    const P = graph(B, right, [0, 1], [0, top], { xl: '', yl: 'energy', xf: () => '', yf: () => '', pad: { left: 20, right: 60, top: 26, bottom: 12 } });
    for (let n = 1; n <= 6; n++) {
      const y = P.Y(n * n * c.E1); const on = n === s.n;
      path(ctx, [[P.X(0.08), y], [P.X(0.95), y]], { color: on ? C.text : alpha(C.muted, 0.6), width: on ? 3 : 1.5 });
      if (!blind && (n > 1 || on) && !(on ? false : Math.abs(n - s.n) === 1 && n < 4 && small(free)) && (n > 2 || on || !small(free))) words(ctx, eV(n * n * c.E1), P.X(0.95) + 5, n === 1 ? y - 3 : y, { align: 'left', size: 11, color: on ? C.text : C.muted });
    }
    const by = P.Y(s.n * s.n * c.E1);
    bead(ctx, P.X(0.3), by);
    hold('level', P.X(0.3), by, (st, x, y) => { st.n = clamp(Math.round(Math.sqrt(Math.max(1, P.Y.invert(y) / c.E1))), 1, 6); });
    if (s.n < 6 && !blind) { shaft(ctx, P.X(0.68), by, P.X(0.68), P.Y((s.n + 1) ** 2 * c.E1), C.green, 2); }
  },
  law: () => [String.raw`L=n\frac{\lambda}{2}`, String.raw`E_n=\frac{n^2h^2}{8mL^2}`],
  rows: (s, c) => [['Energy of this level', eV(c.E)], ['Wavelength', `${amount(c.lam)} nm`], ['Lowest level', eV(c.E1)], ['Step to the next level', eV(c.up)], ['Light for that step', long(c.nm)], ['Chance in the shaded part', `${amount(100 * c.share)}%`]],
  cells: (s, c) => [['Energy', eV(c.E)], ['Wavelength', `${amount(c.lam)} nm`], ['Light to go up', long(c.nm)], ['Chance', `${amount(100 * c.share)}%`]],
  coach(s, c) {
    if (s.who === 'neutron') return { title: 'Heavy things have fine steps', body: 'The neutron’s levels are 1839 times lower and closer. For a marble in a drawer the steps are far too small to see. Then it seems that every energy is allowed.' };
    if (s.n === 1) return { title: 'It can never rest', body: `The lowest level is not zero. It is ${eV(c.E)}. Energy zero would need a wave of endless length, and that does not fit.` };
    return { title: `${s.n} humps, ${s.n - 1} ${s.n === 2 ? 'place' : 'places'} where it never is`, body: 'At a zero of the wave the chance is zero. The electron is found on both sides and never there. It does not cross like a ball. Its wave is on both sides at once.' };
  },
});

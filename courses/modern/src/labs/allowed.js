/** An electron in a well with soft walls. Try any energy. Only a few give a wave that fades on both sides. */
import { well, wellWave } from '@flux/subjects/physics/modern-wells.js';
import { lab } from './kit.js';
import { C, alpha, amount, bead, clamp, graph, path, small, words } from './paint.js';

const at = (U, L, E) => ({ U, L, E });
const levelsOf = (U, L) => well({ U, L, E: U / 2 }).levels;
export default lab({
  id: 'allowed', exam: 'u6', title: 'Which energies fit?',
  hint: 'Drag the energy line up and down until the wave fades away on the right. Drag a wall to change the well.',
  note: 'The wave is always started so that it fades on the left. The equation then decides what it does on the right.',
  controls: [
    { key: 'E', label: 'Energy to try (eV)', min: 0.02, max: 12, step: 0.01 },
    { key: 'L', label: 'Width of the well (nm)', min: 0.2, max: 1.6, step: 0.01 },
    { key: 'U', label: 'Depth of the well (eV)', min: 1, max: 12, step: 0.1 },
  ],
  scenarios: [
    { id: 'wrong', name: 'An energy that does not fit', v: at(5, 1, 0.7) },
    { id: 'first', name: 'The lowest level', v: at(5, 1, Number(levelsOf(5, 1)[0].toFixed(3))) },
    { id: 'third', name: 'The third level', v: at(5, 1, Number(levelsOf(5, 1)[2].toFixed(3))) },
    { id: 'narrow', name: 'A narrow well holds only one', v: at(5, 0.25, Number(levelsOf(5, 0.25)[0].toFixed(3))) },
  ],
  compute: (s) => well({ U: s.U, L: s.L, E: Math.min(s.E, s.U * 0.995) }),
  gap: 1e-3,
  predictions: [
    { id: 'allowed-0', scenario: 'first', ask: 'Make the well deeper, from 5 eV to 10 eV. What happens to the lowest level, measured from the floor?', apply(s) { s.U = 10; }, watch: [{ id: 'E', label: 'Lowest level', get: (c) => c.levels[0] }], expect: { E: 'bigger' }, why: 'Harder walls let less of the wave leak out. So the wave is squeezed a little, and its energy goes up. With endless walls it would reach the value of the box, 0.376 eV.' },
    { id: 'allowed-1', scenario: 'first', ask: 'Make the well wider, from 1 nm to 1.5 nm. What happens to the number of levels?', apply(s) { s.L = 1.5; }, watch: [{ id: 'n', label: 'Number of levels', get: (c) => c.n }], expect: { n: 'bigger' }, why: 'More half waves fit below the rim. So more levels are held.' },
  ],
  draw({ B, ctx, free, s, c, blind, hold }) {
    const E = Math.min(s.E, s.U * 0.995);
    const top = (s.U > 6 ? 12 : 6) * 1.25;
    const far = 0.6;
    const P = graph(B, free, [-far, 1.6 + far], [0, top], { xl: 'place, nm', yl: 'energy, eV', xf: (v) => amount(Number(v.toFixed(3))) });
    const { X, Y } = P;
    // The hill on each side.
    const hill = (a, b) => { ctx.fillStyle = alpha(C.muted, 0.16); ctx.fillRect(X(a), Y(s.U), X(b) - X(a), Y(0) - Y(s.U)); };
    hill(-far, 0); hill(s.L, 1.6 + far);
    path(ctx, [[X(-far), Y(s.U)], [X(0), Y(s.U)], [X(0), Y(0)], [X(s.L), Y(0)], [X(s.L), Y(s.U)], [X(1.6 + far), Y(s.U)]], { color: C.text, width: 2 });
    if (!blind) for (const e of c.levels) path(ctx, [[X(0), Y(e)], [X(s.L), Y(e)]], { color: alpha(C.green, 0.45), width: 1.4, dash: [5, 5] });
    path(ctx, [[X(-far), Y(E)], [X(1.6 + far), Y(E)]], { color: alpha(C.yellow, 0.8), width: 1.5 });
    if (!blind) {
      const pts = wellWave({ U: s.U, L: s.L, E: c.fits ? c.level : E }, Math.max(far, 1.6 + far - s.L));
      const big = Math.max(...pts.filter(([x]) => x > 0 && x < s.L).map(([, y]) => Math.abs(y)), 1);
      const amp = (Y(0) - Y(top)) * 0.13;
      ctx.save(); ctx.beginPath(); ctx.rect(P.box.x0, P.box.y0, P.box.x1 - P.box.x0, P.box.y1 - P.box.y0); ctx.clip();
      path(ctx, pts.filter(([x]) => x >= -far && x <= 1.6 + far).map(([x, y]) => [X(x), Y(E) - clamp((y / big) * amp, -2000, 2000)]), { color: c.fits ? C.green : C.blue, width: 2.8 });
      ctx.restore();
      words(ctx, c.fits ? `it fits: level ${c.near + 1}` : 'does not fit: it runs away', X(0.5 * (1.6)), P.box.y0 + 10, { color: c.fits ? C.green : C.blue, bold: true, edge: true });
    }
    bead(ctx, X(-far) + 16, Y(E));
    hold('energy', X(-far) + 16, Y(E), (st, x, y) => { st.E = clamp(Number(P.Y.invert(y).toFixed(3)), 0.02, st.U * 0.99); });
    words(ctx, blind ? 'energy to try' : `E = ${amount(E)} eV`, X(1.6 + far) - 6, Y(E) - 12, { color: C.yellow, align: 'right', edge: true });
    const wy = Y(s.U) + 16;
    bead(ctx, X(s.L), wy, 6);
    hold('wall', X(s.L), wy, (st, x) => { st.L = clamp(Number(P.X.invert(x).toFixed(3)), 0.2, 1.6); });
    if (!small(free)) words(ctx, `rim, ${amount(s.U)} eV`, X(1.6 + far) - 6, Y(s.U) - 10, { color: C.text, align: 'right', edge: true });
  },
  law: () => [String.raw`-\frac{\hbar^2}{2m}\frac{d^2\psi}{dx^2}+U\psi=E\psi`, String.raw`\psi\propto e^{-x/\delta},\quad \delta=\frac{\hbar}{\sqrt{2m(U-E)}}`],
  rows: (s, c) => [['Levels this well holds', String(c.n)], ['All of them', c.levels.slice(0, 4).map((e) => amount(e)).join(', ') + (c.n > 4 ? ' …' : '') + ' eV'], ['Level nearest to E', `${amount(c.level)} eV`], ['The same level in a box', `${amount(c.hard)} eV`], ['It fades outside within', `${amount(c.leak)} nm`], ['Chance to find it outside', `${amount(100 * c.outside)}%`]],
  cells: (s, c) => [['E tried', `${amount(Math.min(s.E, s.U * 0.995))} eV`], ['Nearest level', `${amount(c.level)} eV`], ['Levels in all', String(c.n)], ['Chance outside', `${amount(100 * c.outside)}%`]],
  coach(s, c) {
    if (c.fits) return { title: 'This one is allowed', body: `The wave fades on both sides. And yet ${amount(100 * c.outside)}% of the chance lies inside the hill, where a ball with this energy could never go.` };
    return { title: 'This energy is not allowed', body: 'On the right the wave grows without end. That would put the electron endlessly far away. Move the energy until the tail lies flat.' };
  },
});

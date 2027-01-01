/** Fill an atom, one electron at a time, and see what it costs to take the last one away. */
import { FREE, NAME, SYMBOL, atom } from '@flux/subjects/physics/modern-wells.js';
import { lab } from './kit.js';
import { C, alpha, amount, ball, bead, clamp, graph, halves, path, ring, small, words } from './paint.js';

const TONE = [C.red, '#ff9d5c', C.green, C.blue];
const sup = (n) => [...String(n)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('');
export const written = (c) => c.sub.slice().sort((a, b) => a.n - b.n || 'spd'.indexOf(a.name[1]) - 'spd'.indexOf(b.name[1])).map((s) => `${s.name}${sup(s.k)}`).join(' ');
const ROOM = [2, 8, 18, 8];
export default lab({
  id: 'shells', exam: 'u6', title: 'Build the elements',
  hint: 'Drag the bead along the graph to choose an element.',
  note: 'The rings stand for shells and not for tracks. Each dot is a place for one electron. The energies are measured ones, from tables.',
  controls: [{ key: 'Z', label: 'Atomic number Z', min: 1, max: 36, step: 1 }],
  scenarios: [
    { id: 'ne', name: 'Neon: a full shell', v: { Z: 10 } },
    { id: 'na', name: 'Sodium: one more', v: { Z: 11 } },
    { id: 'cl', name: 'Chlorine: one short', v: { Z: 17 } },
    { id: 'fe', name: 'Iron: an inner shell fills', v: { Z: 26 } },
  ],
  compute: atom,
  gap: 1e-6,
  predictions: [
    { id: 'shells-0', scenario: 'ne', ask: 'Go from neon to sodium: one more charge in the nucleus and one more electron. What happens to the energy needed to take one electron away?', apply(s) { s.Z = 11; }, watch: [{ id: 'E', label: 'Energy to free one electron', get: (c) => c.ion }], expect: { E: 'smaller' }, why: 'Shell 2 is full. The new electron must go to shell 3, farther out, and ten others hide most of the nucleus from it.' },
    { id: 'shells-1', scenario: 'na', ask: 'Go on from sodium to chlorine, along the same row. What happens to that energy?', apply(s) { s.Z = 17; }, watch: [{ id: 'E', label: 'Energy to free one electron', get: (c) => c.ion }], expect: { E: 'bigger' }, why: 'The new electrons all go into shell 3. They hide each other badly, while the nucleus gains six charges. So each is held harder.' },
  ],
  draw({ B, ctx, free, s, c, blind, hold }) {
    const [left, right] = halves(free, 0.56);
    const cx = (left.x0 + left.x1) / 2;
    const cy = (left.y0 + left.y1) / 2 + 8;
    const R = Math.min(left.x1 - left.x0, left.y1 - left.y0 - 16) / 2 - 8;
    const rad = (n) => R * (0.28 + 0.24 * (n - 1));
    for (let n = 1; n <= 4; n++) {
      if (!blind && !c.shell[n - 1]) continue;
      if (blind && n > 1) continue;
      const r = rad(n);
      if (blind) continue;
      ring(ctx, cx, cy, r, alpha(TONE[n - 1], 0.45));
      const room = Math.max(ROOM[n - 1], c.shell[n - 1]);
      for (let i = 0; i < room; i++) {
        const a = -Math.PI / 2 + (2 * Math.PI * i) / room;
        const [x, y] = [cx + r * Math.cos(a), cy + r * Math.sin(a)];
        if (i < c.shell[n - 1]) ball(ctx, x, y, small(free) ? 3.4 : 5, TONE[n - 1]); else ring(ctx, x, y, small(free) ? 2.6 : 4, alpha(C.muted, 0.5), [], 1);
      }
    }
    ball(ctx, cx, cy, R * 0.15 + 6, '#3b2030', { edge: C.red });
    words(ctx, SYMBOL[s.Z - 1], cx, cy, { color: C.text, bold: true, size: small(free) ? 12 : 16 });
    words(ctx, `${NAME[s.Z - 1]}, Z = ${s.Z}`, cx, left.y0 + 8, { color: C.text, bold: true, edge: true });
    const P = graph(B, right, [0, 37], [0, 26], { xl: 'Z', yl: small(free) ? 'energy, eV' : 'energy to free one electron, eV' });
    for (const z of [2, 10, 18, 36]) path(ctx, [[P.X(z + 0.5), P.box.y0], [P.X(z + 0.5), P.box.y1]], { color: alpha(C.muted, 0.3), dash: [3, 5], width: 1 });
    if (!blind) {
      path(ctx, FREE.map((e, i) => [P.X(i + 1), P.Y(e)]), { color: alpha(C.pink, 0.7), width: 1.8 });
      if (!small(free)) FREE.forEach((e, i) => ball(ctx, P.X(i + 1), P.Y(e), 2.5, C.pink));
      for (const z of small(free) ? [10, 18, 36] : [2, 10, 18, 36]) if (z !== s.Z) words(ctx, SYMBOL[z - 1], P.X(z) + (z === 36 ? -2 : 0), P.Y(FREE[z - 1]) - 11, { color: C.text, edge: true });
      if (!small(free)) for (const z of [3, 11, 19]) words(ctx, SYMBOL[z - 1], P.X(z), P.Y(FREE[z - 1]) + 12, { color: C.text, edge: true });
    }
    const y = blind ? P.Y(1) : P.Y(c.ion);
    bead(ctx, P.X(s.Z), y);
    hold('element', P.X(s.Z), y, (st, x) => { st.Z = Math.round(clamp(P.X.invert(x), 1, 36)); });
  },
  law: () => [String.raw`\text{places in shell }n:\;2n^2`, String.raw`E=13.6\ \text{eV}\,\frac{Z_{\text{eff}}^2}{n^2}`],
  rows: (s, c) => [['Element', NAME[s.Z - 1]], ['Places filled', written(c)], ['Electrons in shells', c.shell.filter(Boolean).join(', ')], ['Energy to free one', `${amount(c.ion, 4)} eV`], ['Charge the outer one feels', amount(c.zeff)]],
  cells: (s, c) => [['Element', SYMBOL[s.Z - 1]], ['Outer shell', String(c.outer)], ['To free one', `${amount(c.ion)} eV`], ['Charge it feels', amount(c.zeff)]],
  coach(s, c) {
    if (c.full) return { title: 'A quiet atom', body: 'The last place of a row is filled. The electron is held hard, and there is no cheap place for another. So this gas hardly reacts with anything.' };
    if (c.outer === 1 && [3, 11, 19].includes(s.Z)) return { title: 'One loose electron', body: `It sits alone outside full shells. ${amount(c.ion)} eV takes it away, so this metal reacts easily.` };
    if (s.Z > 20 && s.Z < 31) return { title: 'Shell 3 fills late', body: '4s was filled before 3d. Now ten electrons go into 3d, further in. The outside hardly changes, so these metals are alike.' };
    return { title: 'Same row, harder pull', body: 'Along a row the nucleus gains charge, and the new electrons hide little of it. The pull on the outer shell grows.' };
  },
});

/** How full is a state? Three kinds of particle, one question. */
import { KEV, mean, occupancy } from '@flux/subjects/physics/modern-many.js';
import { lab } from './kit.js';
import { C, alpha, amount, ball, bead, clamp, curve, graph, halves, mark, path, small, snap, words } from './paint.js';

const at = (kind, E, T) => ({ kind, E, T });
const KIND = { fermi: 'fermions, such as electrons', bose: 'bosons, such as photons', classic: 'the classical rule' };
const COLOR = { fermi: C.blue, bose: C.pink, classic: C.green };
const SPAN = 0.3;
export default lab({
  id: 'occupancy', exam: 'u7', title: 'How full is a level?',
  hint: 'Drag the bead on the curve, or the yellow level in the stack.',
  note: 'The ladder shows 13 single states. In each row there are ten copies of the system, and a dot is a particle found there. Energies count from the chemical potential μ.',
  controls: [
    { key: 'E', label: 'Energy of the state, above μ (eV)', min: -0.3, max: 0.3, step: 0.001 },
    { key: 'T', label: 'Temperature (K)', min: 30, max: 1500, step: 10 },
    { key: 'kind', label: 'Particles', options: Object.entries(KIND) },
  ],
  scenarios: [
    { id: 'metal', name: 'Electrons in a metal, 300 K', v: at('fermi', 0.05, 300) },
    { id: 'cold', name: 'The same metal at 30 K', v: at('fermi', 0.05, 30) },
    { id: 'hot', name: 'The same metal at 1200 K', v: at('fermi', 0.05, 1200) },
    { id: 'photons', name: 'Bosons, close to μ', v: at('bose', 0.01, 300) },
    { id: 'thin', name: 'A thin gas, far above μ', v: at('classic', 0.2, 300) },
  ],
  compute: occupancy,
  gap: 1e-3,
  predictions: [
    { id: 'occupancy-0', scenario: 'metal', ask: 'The state lies 0.05 eV above μ. Heat the metal from 300 K to 1200 K. What happens to the chance that the state is filled?', apply(s) { s.T = 1200; }, watch: [{ id: 'n', label: 'Mean number in the state', get: (c) => c.n }], expect: { n: 'bigger' }, why: 'Heat lifts electrons from just below μ to just above. At most the chance would reach one half.' },
    { id: 'occupancy-1', scenario: 'metal', ask: 'Look exactly at μ. Then heat from 300 K to 1200 K. By what factor does the mean number change there?', prep(s) { s.E = 0; }, apply(s) { s.T = 1200; }, watch: [{ id: 'n', label: 'Mean number in the state', get: (c) => c.n }], mode: 'factor', factors: [4, 2, 1, 0.25], expect: { n: 1 }, why: 'At E = μ the exponent is zero at every temperature. So the mean is 1/(1 + 1), a half. That is what μ means for electrons.' },
  ],
  draw({ B, ctx, free, s, c, blind, hold }) {
    const [left, right] = halves(free, 0.5);
    const E = s.kind === 'bose' ? Math.max(0.001, s.E) : s.E;
    const color = COLOR[s.kind];
    const x0 = left.x0 + (small(free) ? 34 : 60); const x1 = left.x1 - 12;
    const Y = (e) => left.y0 + 20 + ((SPAN - e) / (2 * SPAN)) * (left.y1 - left.y0 - 34);
    words(ctx, 'energy', left.x0, left.y0 + 6, { align: 'left' });
    path(ctx, [[x0 - 6, Y(0)], [x1, Y(0)]], { color: C.text, dash: [5, 4], width: 1.5 });
    words(ctx, 'μ', x0 - 14, Y(0), { color: C.text, size: 15 });
    for (let i = 0; i < 13; i++) {
      const e = -0.3 + 0.05 * i;
      if (s.kind === 'bose' && e < 0.01) continue;
      path(ctx, [[x0, Y(e)], [x1, Y(e)]], { color: alpha(C.muted, 0.4), width: 1.2 });
      if (blind) continue;
      const total = clamp(Math.round(10 * mean(s.kind, e, s.T)), 0, 60);
      // Spread the dots over ten cells in a fixed but mixed order.
      for (let k = 0; k < total; k++) { const cell = ((k % 10) * 7 + i * 3) % 10; const pile = Math.floor(k / 10); ball(ctx, x0 + ((cell + 0.5) / 10) * (x1 - x0), Y(e) - 4 - 5 * pile, small(free) ? 2.6 : 3.6, color); }
    }
    path(ctx, [[x0, Y(E)], [x1, Y(E)]], { color: C.yellow, width: 2 });
    bead(ctx, x0 + 2, Y(E));
    const lowest = s.kind === 'bose' ? 0.002 : -SPAN;
    hold('level', x0 + 2, Y(E), (st, x, y) => { st.E = snap(clamp(SPAN - ((y - left.y0 - 20) / (left.y1 - left.y0 - 34)) * 2 * SPAN, lowest, SPAN), 0.001); });
    const top = s.kind === 'fermi' ? 1.1 : 3;
    const P = graph(B, right, [-SPAN, SPAN], [0, top], { xl: 'E − μ, eV', yl: small(free) ? 'mean number' : 'mean number in one state', xf: (v) => amount(Number(v.toFixed(2))) });
    path(ctx, [[P.X(0), P.box.y0], [P.X(0), P.box.y1]], { color: alpha(C.text, 0.4), dash: [5, 4], width: 1.2 });
    if (blind) { path(ctx, [[P.X(E), P.box.y0], [P.X(E), P.box.y1]], { color: C.yellow, dash: [4, 4] }); return; }
    for (const kind of ['fermi', 'bose', 'classic']) {
      const on = kind === s.kind; const pts = [];
      for (let i = 0; i <= 300; i++) { const e = -SPAN + (2 * SPAN * i) / 300; if (kind === 'bose' && e <= 0) continue; const n = mean(kind, e, s.T); if (n <= top) pts.push([P.X(e), P.Y(n)]); }
      path(ctx, pts, { color: on ? COLOR[kind] : alpha(COLOR[kind], 0.3), width: on ? 3 : 1.5 });
    }
    const n = clamp(c.n, 0, top);
    mark(P, E, n);
    hold('graph', P.X(E), P.Y(n), (st, x) => { st.E = snap(clamp(P.X.invert(x), lowest, SPAN), 0.001); });
  },
  law: () => [String.raw`\bar n=\frac{1}{e^{(E-\mu)/kT}\pm1}`, String.raw`kT=0.0259\ \text{eV at 300 K}`],
  rows: (s, c) => [['kT', `${amount(c.kT)} eV`], ['(E − μ)/kT', amount(c.x)], ['Mean number in the state', amount(c.n)], ['The classical rule gives', amount(c.classic)]],
  cells: (s, c) => [['kT', `${amount(c.kT)} eV`], ['(E − μ)/kT', amount(c.x)], ['Mean number', amount(c.n)], ['Classical', amount(c.classic)]],
  coach(s, c) {
    if (s.kind === 'bose') return { title: 'They like company', body: 'For bosons the mean number grows without end as the state comes close to μ. Photons pile up in this way in a laser beam.' };
    if (s.kind === 'classic') return { title: 'Far above, all agree', body: 'When a state is almost always empty, it does not matter whether two may share it. Then the plain e^(−E/kT) is good enough.' };
    return { title: 'A sea with a soft surface', body: `Well below μ every state is full. Well above, all are empty. The edge is only a few kT wide, and kT is ${amount(KEV * s.T)} eV here. So few electrons of a metal can take up heat.` };
  },
});

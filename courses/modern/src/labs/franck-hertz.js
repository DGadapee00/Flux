/** Electrons through mercury vapor. Turn up the voltage, and the current dips each time they can pay for one more jump. */
import { franckHertz } from '@flux/subjects/physics/modern-atoms.js';
import { lab } from './kit.js';
import { C, alpha, amount, ball, bead, clamp, curve, graph, halves, mark, path, snap, words } from './paint.js';

const GAS = { mercury: { dE: 4.9, glow: '#a795e6', top: 30 }, neon: { dE: 18.7, glow: '#ff8a3c', top: 60 } };
const at = (gas, V, Vr = 1.5) => ({ gas, V, Vr });
export default lab({
  id: 'franck-hertz', exam: 'u4', title: 'Franck and Hertz',
  hint: 'Drag the voltage knob under the tube, or the bead on the curve.',
  note: 'The current is in units of its own. Its rise and its blur are chosen to look like a real tube. Where the dips come is not.',
  controls: [
    { key: 'V', label: 'Voltage from cathode to grid (V)', min: 0, max: 60, step: 0.1 },
    { key: 'gas', label: 'Gas', options: [['mercury', 'mercury vapor'], ['neon', 'neon']] },
    { key: 'Vr', label: 'Voltage that holds back slow ones (V)', min: 0.5, max: 3, step: 0.1 },
  ],
  scenarios: [
    { id: 'two', name: 'Mercury at 12 V', v: at('mercury', 12) },
    { id: 'below', name: 'Mercury at 4 V', v: at('mercury', 4) },
    { id: 'dip', name: 'Mercury at 15.2 V, in a dip', v: at('mercury', 15.2) },
    { id: 'neon', name: 'Neon at 45 V', v: at('neon', 45) },
  ],
  motion: 4,
  compute: (s) => franckHertz({ V: s.V, Vr: s.Vr, dE: GAS[s.gas].dE }),
  gap: 0.05,
  predictions: [
    { id: 'franck-hertz-0', scenario: 'below', ask: 'The tube is at 4 V, and the current is rising. Turn it up to 5.2 V. What happens to the current?', apply(s) { s.V = 5.2; }, watch: [{ id: 'I', label: 'Current', get: (c) => c.I }], expect: { I: 'smaller' }, why: 'At 4.9 eV an electron can lift a mercury atom to its next level. It pays all of it and has too little left to reach the collector.' },
    { id: 'franck-hertz-1', scenario: 'two', ask: 'Turn the voltage up from 12 V to 15.2 V. How many times can one electron now pay 4.9 eV on its way: more than before?', apply(s) { s.V = 15.2; }, watch: [{ id: 'n', label: 'Number of hits that cost energy', get: (c) => c.hits }], expect: { n: 'bigger' }, why: 'Three times 4.9 is 14.7. So now there are three places in the tube where electrons run out of energy.' },
  ],
  draw({ B, ctx, free, s, c, blind, hold, t }) {
    const g = GAS[s.gas];
    const [left, right] = halves(free, 0.46);
    const box = { x0: left.x0 + 14, x1: left.x1 - 14, y0: left.y0 + 26, y1: left.y1 - 52 };
    const grid = box.x0 + (box.x1 - box.x0) * 0.8;
    const cath = box.x0 + 8;
    path(ctx, [[box.x0, box.y0], [box.x1, box.y0], [box.x1, box.y1], [box.x0, box.y1]], { color: alpha(C.muted, 0.5), close: true, width: 1.5 });
    const X = (q) => cath + 6 + q * (grid - cath - 6);
    if (!blind) for (const q of c.spots) { const x = X(q); const w = 9; const gr = ctx.createLinearGradient(x - w, 0, x + w, 0); gr.addColorStop(0, alpha(g.glow, 0)); gr.addColorStop(0.5, alpha(g.glow, 0.55)); gr.addColorStop(1, alpha(g.glow, 0)); ctx.fillStyle = gr; ctx.fillRect(x - w, box.y0 + 2, 2 * w, box.y1 - box.y0 - 4); }
    path(ctx, [[cath, box.y0 + 10], [cath, box.y1 - 10]], { color: C.red, width: 6 });
    path(ctx, [[grid, box.y0 + 4], [grid, box.y1 - 4]], { color: C.text, width: 2, dash: [5, 5] });
    path(ctx, [[box.x1 - 6, box.y0 + 10], [box.x1 - 6, box.y1 - 10]], { color: C.blue, width: 6 });
    words(ctx, 'cathode', box.x0, box.y0 - 12, { color: C.red, align: 'left' });
    words(ctx, 'grid', grid - 8, box.y1 - 12, { color: C.text, align: 'right', edge: true });
    words(ctx, 'collector', box.x1 + 4, box.y0 - 12, { color: C.blue, align: 'right', edge: true });
    for (let i = 0; i < 26; i++) { const x = X(0.03 + 0.94 * ((i * 0.7549) % 1)); const y = box.y0 + 8 + ((i * 0.5698 + 0.07) % 1) * (box.y1 - box.y0 - 16); ball(ctx, x, y, 3, alpha(C.muted, 0.35)); }
    if (!blind && s.V > 0.2) for (let i = 0; i < 9; i++) {
      // Each electron speeds up, pays, and starts again.
      const q = (t / 4 * 2 + i / 9) % 1;
      const E = (q * s.V) % g.dE;
      const y = box.y0 + 14 + ((i + 0.5) / 9) * (box.y1 - box.y0 - 28);
      const last = q > 0.985;
      ball(ctx, last && c.pass > 0.5 ? grid + 12 : X(q), y, 2.6 + 2.6 * Math.sqrt(E / g.dE), C.green);
    }
    // The knob.
    const ky = box.y1 + 26;
    const K = (v) => box.x0 + (v / g.top) * (box.x1 - box.x0);
    path(ctx, [[box.x0, ky], [box.x1, ky]], { color: alpha(C.muted, 0.6), width: 3 });
    const V = Math.min(s.V, g.top);
    bead(ctx, K(V), ky);
    words(ctx, `${amount(s.V)} V`, clamp(K(V), box.x0 + 20, box.x1 - 20), ky + 20, { color: C.yellow, edge: true });
    hold('knob', K(V), ky, (st, x) => { st.V = snap(clamp(((x - box.x0) / (box.x1 - box.x0)) * g.top, 0, g.top), 0.1); });
    const at2 = (v) => franckHertz({ V: v, Vr: s.Vr, dE: g.dE }).I;
    const P = graph(B, right, [0, g.top], [0, g.top ** 1.5 * 1.05], { xl: 'voltage, V', yl: 'current', yf: () => '' });
    if (blind) { path(ctx, [[P.X(V), P.box.y0], [P.X(V), P.box.y1]], { color: C.yellow, dash: [4, 4] }); return; }
    for (let n = 1; n * g.dE < g.top; n++) path(ctx, [[P.X(n * g.dE), P.box.y0], [P.X(n * g.dE), P.box.y1]], { color: alpha(g.glow, 0.5), dash: [3, 5], width: 1.2 });
    curve(P, at2, { n: 400, color: C.pink, width: 2.5 });
    mark(P, V, at2(V));
    hold('graph', P.X(V), P.Y(at2(V)), (st, x) => { st.V = snap(clamp(P.X.invert(x), 0, g.top), 0.1); });
  },
  law: () => [String.raw`\Delta V=\frac{E_2-E_1}{e}`, String.raw`\lambda=\frac{hc}{E_2-E_1}`],
  rows: (s, c) => [['Energy of one jump', `${GAS[s.gas].dE} eV`], ['Times an electron pays', String(c.hits)], ['Energy left at the grid', `${amount(Number(c.left.toFixed(4)))} eV`], ['Light of this jump', s.gas === 'mercury' ? `${amount(c.nm)} nm` : 'sent out in smaller steps'], ['Current', amount(c.I)]],
  cells: (s, c) => [['Voltage', `${amount(s.V)} V`], ['Times it pays', String(c.hits)], ['Left at the grid', `${amount(Number(c.left.toFixed(4)))} eV`], ['Current', amount(c.I)]],
  coach(s, c) {
    if (c.hits === 0) return { title: 'They bounce and lose nothing', body: `No electron has ${GAS[s.gas].dE} eV yet. An atom cannot take less than that, so it takes nothing. The electrons arrive with all they have.` };
    if (c.pass < 0.5) return { title: 'In a dip', body: `They pay close to the grid and have only ${amount(Number(c.left.toFixed(4)))} eV left. The collector asks for ${amount(s.Vr)} eV. So most are turned back.` };
    return { title: 'Rising again', body: 'After paying, they still have room to gain speed before the grid. The bands show where they pay.' };
  },
});

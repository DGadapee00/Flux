/** A nucleus and what holds it. Add protons and neutrons, and watch the energy that binds each one. */
import { bestZ, bindingOf, nucleus } from '@flux/subjects/physics/modern-nuclei.js';
import { lab } from './kit.js';
import { C, alpha, amount, ball, bead, clamp, graph, halves, path, small, words } from './paint.js';

const at = (A, Z) => ({ A, Z });
const fix = (s) => { s.Z = clamp(s.Z, 1, Math.max(1, s.A - 1)); };
/** Places in a packed ball: a sunflower, seen from the front. */
const SEAT = Array.from({ length: 250 }, (_, i) => { const r = Math.sqrt((i + 0.5)); const a = i * 2.39996323; return [r * Math.cos(a), r * Math.sin(a)]; });
export default lab({
  id: 'binding', exam: 'u8', title: 'What holds a nucleus',
  hint: 'Drag the bead along the curve to add nucleons. Drag the edge of the red bar to trade neutrons for protons.',
  note: 'The energies come from a formula with five terms, fitted to measured masses. It is good to about 1% for A above 40, and rough for small nuclei.',
  controls: [
    { key: 'A', label: 'Nucleons in all, A', min: 4, max: 250, step: 1 },
    { key: 'Z', label: 'Protons, Z', min: 1, max: 110, step: 1 },
  ],
  scenarios: [
    { id: 'iron', name: 'Iron-56', v: at(56, 26) },
    { id: 'u', name: 'Uranium-236, about to split', v: at(236, 92) },
    { id: 'tin', name: 'Tin-120', v: at(120, 50) },
    { id: 'odd', name: 'Too many protons: A = 56, Z = 32', v: at(56, 32) },
  ],
  compute: (s) => nucleus({ A: s.A, Z: clamp(s.Z, 1, s.A - 1) }),
  gap: 1e-4,
  predictions: [
    { id: 'binding-0', scenario: 'iron', ask: 'Go from iron-56 to uranium-236, with 92 protons. What happens to the binding energy of each nucleon?', apply(s) { s.A = 236; s.Z = 92; }, watch: [{ id: 'e', label: 'Binding energy for each nucleon', get: (c) => c.each }], expect: { e: 'smaller' }, why: 'The strong force reaches only the neighbors. The electric push reaches across the whole nucleus and grows as Z². In a large nucleus it eats up part of the gain.' },
    { id: 'binding-1', scenario: 'iron', ask: 'Double both numbers: 112 nucleons and 52 protons. By what factor does the cost of the electric push change?', apply(s) { s.A = 112; s.Z = 52; }, watch: [{ id: 'c', label: 'Cost of the electric push', get: (c) => -c.charge }], mode: 'factor', factors: [8, 4, 3.17, 2], tol: 0.01, expect: { c: 3.17 }, why: 'It goes as Z²/R. Twice the charge gives 4. The radius grows by the cube root of 2, or 1.26. So 4/1.26 = 3.17.' },
  ],
  draw({ B, ctx, free, s, c, blind, hold }) {
    const [left, right] = halves(free, 0.5);
    const phone = small(free);
    const Z = clamp(s.Z, 1, s.A - 1);
    const half = { x0: left.x0, x1: left.x0 + (left.x1 - left.x0) * (phone ? 1 : 0.5) };
    const by = left.y1 - 16;
    const cx = (half.x0 + half.x1) / 2; const cy = (left.y0 + by - 12) / 2;
    const unit = Math.min((half.x1 - half.x0) / 2 - 6, (by - 16 - left.y0) / 2 - 6) / Math.sqrt(250);
    const size = unit * 1.02;
    let p = 0;
    for (let i = s.A - 1; i >= 0; i--) { const want = Math.floor(((s.A - i) * Z) / s.A); const red = want > p; if (red) p++; ball(ctx, cx + SEAT[i][0] * unit, cy + SEAT[i][1] * unit, size, red ? C.red : '#7f8896', { edge: 'rgba(10,11,14,0.55)' }); }
    // Protons against neutrons.
    const [x0, x1] = [half.x0 + 12, half.x1 - 12];
    const X = (z) => x0 + ((x1 - x0) * z) / s.A;
    ctx.fillStyle = C.red; ctx.fillRect(x0, by - 5, X(Z) - x0, 10);
    ctx.fillStyle = '#7f8896'; ctx.fillRect(X(Z), by - 5, x1 - X(Z), 10);
    bead(ctx, X(Z), by);
    hold('protons', X(Z), by, (st, x) => { st.Z = Math.round(clamp(((x - x0) / (x1 - x0)) * st.A, 1, Math.min(110, st.A - 1))); });
    words(ctx, `${Z} p`, x0, by - 16, { color: C.red, align: 'left', edge: true });
    words(ctx, `${s.A - Z} n`, x1, by - 16, { align: 'right', edge: true });
    if (!phone) {
      const parts = [['neighbors pull', c.volume, C.green], ['fewer at the surface', c.surface, C.red], ['electric push', c.charge, C.red], ['p and n not even', c.match, C.red], ['in pairs or not', c.pair, c.pair >= 0 ? C.green : C.red]];
      const gx = half.x1 + 14; const wide = left.x1 - gx - 10; const top = left.y0 + 24;
      words(ctx, 'MeV for each nucleon', gx, left.y0 + 8, { align: 'left' });
      parts.forEach(([name, v, color], i) => {
        const y = top + i * ((by - top) / 5); const each = v / s.A;
        words(ctx, name, gx, y + 6, { align: 'left', color: C.text });
        if (blind) return;
        ctx.fillStyle = alpha(color, 0.8); ctx.fillRect(gx, y + 14, (Math.abs(each) / 15.8) * wide * 0.72, 9);
        words(ctx, `${amount(Number(each.toFixed(2)))}`, gx + (Math.abs(each) / 15.8) * wide * 0.72 + 6, y + 19, { align: 'left', color });
      });
    }
    const P = graph(B, right, [0, 250], [0, 10], { xl: 'nucleons, A', yl: phone ? 'MeV each' : 'binding energy for each nucleon, MeV' });
    if (!blind) path(ctx, Array.from({ length: 124 }, (_, i) => { const A = 4 + 2 * i; return [P.X(A), P.Y(clamp(bindingOf(A + 1e-9, bestZ(A)) / A, 0, 10))]; }), { color: C.green, width: 2.5 });
    const y = blind ? P.Y(1) : P.Y(clamp(c.each, 0, 10));
    bead(ctx, P.X(s.A), y);
    hold('nucleons', P.X(s.A), y, (st, x) => { st.A = Math.round(clamp(P.X.invert(x), 4, 250)); st.Z = clamp(Math.round(bestZ(st.A)), 1, 110); fix(st); });
  },
  law: () => [String.raw`B=15.8A-18.3A^{2/3}-0.714\tfrac{Z^2}{A^{1/3}}`, String.raw`\quad-23.2\tfrac{(A-2Z)^2}{A}\pm\tfrac{12}{\sqrt A}\ \text{MeV}`],
  rows: (s, c) => [['Binding energy', `${amount(c.B, 4)} MeV`], ['For each nucleon', `${amount(c.each)} MeV`], ['Mass that is missing', `${amount(c.missing)} u`], ['Radius', `${amount(c.R)} fm`], ['Best number of protons', amount(c.best)], ['Split in two equal parts', `${c.split > 0 ? 'gives' : 'costs'} ${amount(Math.abs(c.split))} MeV`]],
  cells: (s, c) => [['Each nucleon', `${amount(c.each)} MeV`], ['Binding', `${amount(c.B)} MeV`], ['Best Z', amount(c.best)], [c.split > 0 ? 'Split gives' : 'Split costs', `${amount(Math.abs(c.split))} MeV`]],
  coach(s, c) {
    if (Math.abs(s.Z - c.best) > 3 && c.each > 0) return { title: 'It will change', body: `With ${s.A} nucleons about ${Math.round(c.best)} protons are best. This one has too ${s.Z > c.best ? 'many' : 'few'}. Beta decay will put that right, one step at a time.` };
    if (c.each <= 0) return { title: 'It falls apart', body: 'With these numbers nothing holds it together.' };
    if (c.split > 100) return { title: 'Ready to split', body: `Two halves are bound harder than the whole. Splitting gives about ${amount(c.split)} MeV. That is fission.` };
    if (s.A < 40) return { title: 'Too much surface', body: 'In a small nucleus most nucleons sit at the surface, with few neighbors. Joining two small ones gives energy. That is fusion.' };
    if (c.split > 0) return { title: 'Past the top', body: `Two halves are bound a little harder, by ${amount(c.split)} MeV in all. A nucleus like this still does not split: a tall hill stands in the way.` };
    return { title: 'Near the top', body: 'Around iron each nucleon is held hardest. From here neither joining nor splitting gives energy.' };
  },
});

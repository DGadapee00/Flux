/** Two electrons round one nucleus. Guess the size of the clouds and read the energy. */
import { bestCharge, pairByIntegral, pairTrial } from '@flux/subjects/physics/qm-approx.js';
import { BOHR, gapOf } from '@flux/subjects/physics/qm-core.js';
import { axes, begin, line, plotIn } from './diagram.js';
import { C, alpha, bead, clamp, cut, f3, grips, halves, makeLab, samples, stroke, tight, words } from './kit.js';

const grip = grips();
const SLIDERS = [
  { key: 'z', label: 'Charge z that shapes the clouds', min: 1, max: 4.5, step: 0.0125 },
  { key: 'Z', label: 'Charge of the nucleus Z', min: 2, max: 4, step: 1 },
];
/** First and second ionization energies, added up, in eV. */
const REAL = { 2: -79.0, 3: -198.1, 4: -371.6 };
const NAME = { 2: 'helium', 3: 'Li⁺', 4: 'Be²⁺' };
export default makeLab({
  id: 'helium', exam: 'u7', title: 'Guess an atom',
  hint: 'Drag the yellow ring to make the clouds larger or smaller, or drag the dot along the curve.',
  sliders: SLIDERS, gapLimit: 2e-3,
  tidy: (s) => { s.Z = Math.round(s.Z); },
  scenarios: [
    { id: 'base', name: 'Helium, each electron sees the bare nucleus', Z: 2, z: 2 },
    { id: 'best', name: 'Helium, the best guess of this kind', Z: 2, z: 1.6875 },
    { id: 'loose', name: 'Helium, clouds too large', Z: 2, z: 1.2 },
    { id: 'lithium', name: 'A lithium ion with two electrons', Z: 3, z: 2.6875 },
  ],
  compute(s) { const t = pairTrial(s.Z, s.z); return { ...t, real: REAL[s.Z], best: bestCharge(s.Z), least: pairTrial(s.Z, bestCharge(s.Z)).E, over: t.E - REAL[s.Z], size: BOHR / s.z, gap: 0 }; },
  verify(s, c) { const i = pairByIntegral(s.Z, s.z); return Math.max(gapOf(i.motion, c.motion), gapOf(i.pull, c.pull), gapOf(i.push, c.push)); },
  grip,
  predictions: [
    { id: 'helium-size', scenario: 'base', ask: 'Each cloud has the size it would have with the other electron gone. Let the clouds grow a little, to z = 1.7. What happens to the distance between the guess and the real energy?', apply(s) { s.z = 1.7; }, watch: [{ id: 'E', label: 'The guess above the real energy', get: (c) => c.over }], mode: 'dir', expect: { E: 'smaller' }, why: 'The pull gets weaker, but the electrons push each other less and move less. The guess drops from −74.8 to −77.5 eV. The real one is −79.0 eV.' },
    { id: 'helium-push', scenario: 'base', ask: 'Squeeze the clouds to half their size, z = 4. By what factor does the push between the electrons grow?', apply(s) { s.z = 4; }, watch: [{ id: 'p', label: 'The push', get: (c) => c.push }], mode: 'factor', factors: [1, 1.41, 2, 4], expect: { p: 2 }, why: 'The push goes as one over the distance, so half the size gives twice the push. The energy of motion grows by four.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const small = tight(free);
    const [left, right] = halves(free, 0.48);
    const A = cut(left, 8, small ? 10 : 20, 8, 8);
    const [cx, cy] = [(A.x0 + A.x1) / 2, (A.y0 + A.y1) / 2];
    const k = (Math.min(A.x1 - A.x0, A.y1 - A.y0) / 2 - 10) / 0.085;
    const r = k * c.size;
    if (!blind) for (const [dx, color] of [[-0.12, C.teal], [0.12, C.blue]]) {
      const x = cx + dx * r;
      const g = ctx.createRadialGradient(x, cy, 0, x, cy, 2.6 * r);
      for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, alpha(color, 0.6 * Math.exp(-2 * 2.6 * (i / 10)) ** 0.55));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, cy, 2.6 * r, 0, 2 * Math.PI); ctx.fill();
    }
    ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(cx, cy, small ? 5 : 7, 0, 7); ctx.fill();
    stroke(ctx, Array.from({ length: 73 }, (_, i) => { const a = (i / 72) * 2 * Math.PI; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }), C.yellow, { width: 1.8 });
    const at = [cx + r * Math.SQRT1_2, cy - r * Math.SQRT1_2];
    bead(ctx, ...at);
    const set = (st, z) => { st.z = Math.round(clamp(z, 1, 4.5) * 80) / 80; };
    grip.put({ x: at[0], y: at[1], r: 40, move: (st, x, y) => set(st, (BOHR * k) / Math.max(4, Math.hypot(x - cx, y - cy))) });
    if (!small) { words(ctx, `ring: ${f3(c.size)} nm`, A.x0, A.y1 - 6, { align: 'left', color: C.yellow }); words(ctx, `nucleus: +${s.Z}`, A.x1, A.y1 - 6, { align: 'right', color: C.gold }); }
    if (blind) return;
    const [lo, hi] = [Math.max(1, s.Z - 1.1), Math.min(4.5, s.Z + 0.9)];
    const E = (z) => pairTrial(s.Z, z).E;
    const top = Math.max(E(lo), E(hi), c.E);
    const Q = plotIn(B, right, { lo: Math.min(lo, s.z), hi: Math.max(hi, s.z) }, { lo: c.real - 0.12 * (top - c.real), hi: top + 0.05 * (top - c.real) }, { left: 46, right: 14, top: 32, bottom: 40 });
    axes(Q, { xLabel: small ? 'Charge z' : 'Charge z that shapes the clouds', yLabel: 'Energy, eV' });
    stroke(ctx, [[Q.box.x0, Q.Y(c.real)], [Q.box.x1, Q.Y(c.real)]], C.pink, { width: 1.8, dash: [6, 4] });
    line(Q, samples(E, Math.min(lo, s.z), Math.max(hi, s.z), 120), { color: C.teal, width: 2.4 });
    const p = [Q.X(s.z), Q.Y(c.E)];
    bead(ctx, ...p);
    grip.list.push({ x: p[0], y: p[1], r: 40, move: (st, x) => set(st, Q.X.invert(x)) });
    words(ctx, small ? `real −${Math.abs(c.real).toFixed(1)}` : `measured: ${c.real.toFixed(1).replace('-', '−')} eV`, Q.box.x1, Q.Y(c.real) + 12, { color: C.pink, align: 'right' });
    words(ctx, `${f3(c.E)} eV`, Q.box.x1, Q.box.y0 - 12, { color: C.yellow, align: 'right', bold: true });
  },
  law: () => [String.raw`E(z)=13.6\left(2z^2-4Zz+\tfrac54z\right)\ \mathrm{eV}`, String.raw`z_\text{best}=Z-\tfrac5{16}`],
  live: (s, c) => [['Energy of the guess', `${f3(c.E)} eV`], ['Motion', `${f3(c.motion)} eV`], ['Pull of the nucleus', `${f3(c.pull)} eV`], ['Push between them', `${f3(c.push)} eV`], ['Above the real one', `${f3(c.over)} eV`]],
  coach(s, c) {
    if (Math.abs(s.z - c.best) < 0.03) return { title: 'As low as this guess can go', body: `Each electron hides part of the nucleus from the other, so each sees ${f3(c.best)} in place of ${s.Z}. The energy is still above the real one for ${NAME[s.Z]}, as it must be.` };
    if (s.z > c.best) return { title: 'Too tight', body: 'The clouds are small, so the electrons move fast and push each other hard. Let them grow.' };
    return { title: 'Too loose', body: 'The clouds are so large that the pull of the nucleus is wasted. Draw them in.' };
  },
});

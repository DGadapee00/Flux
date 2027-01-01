/** Fill a box with electrons, two to a level, and see what light it takes up. */
import { fill, fillByList } from '@flux/subjects/physics/qm-many.js';
import { boxEnergy, boxEnergyBySlope } from '@flux/subjects/physics/qm-wells.js';
import { HC, gapOf } from '@flux/subjects/physics/qm-core.js';
import { axes, begin, plotIn } from './diagram.js';
import { C, alpha, bead, clamp, cut, f3, grips, halves, makeLab, shaft, stroke, tight, words } from './kit.js';

const grip = grips();
const SLIDERS = [
  { key: 'N', label: 'Electrons', min: 1, max: 24, step: 1 },
  { key: 'L', label: 'Length of the box, nm', min: 0.5, max: 4, step: 0.01 },
  { key: 'share', label: 'Pauli’s rule: 0 on, 1 off', min: 0, max: 1, step: 1 },
];
/** A rough color for a wavelength in nm, for the strip of light. */
const paint = (nm) => (nm < 380 || nm > 740 ? null : `hsl(${Math.round(270 - ((Math.min(640, nm) - 380) / 260) * 270)} 85% 60%)`);
export default makeLab({
  id: 'filling', exam: 'u6', title: 'Two to a level',
  hint: 'Drag the top electrons up or down to add or remove some. Drag the wall of the box.',
  sliders: SLIDERS,
  tidy: (s) => { s.N = Math.round(s.N); s.share = Math.round(s.share); },
  scenarios: [
    { id: 'base', name: 'Six electrons in 1 nm', N: 6, L: 1, share: 0 },
    { id: 'carotene', name: '22 electrons on the chain of β-carotene', N: 22, L: 2.4, share: 0 },
    { id: 'odd', name: 'Seven electrons in 1 nm', N: 7, L: 1, share: 0 },
    { id: 'off', name: 'Six with Pauli’s rule off', N: 6, L: 1, share: 1 },
  ],
  compute(s) { const c = fill(s.N, s.L, s.share > 0.5); return { ...c, ground: s.N * boxEnergy(1, s.L), light: HC / c.gap, gap: 0, step: c.gap }; },
  verify(s, c) { const e = (n) => boxEnergyBySlope(n, s.L); return Math.max(gapOf(c.total, s.share > 0.5 ? s.N * e(1) : fillByList(s.N, s.L)), gapOf(c.step, e(c.top + 1) - e(c.top))); },
  grip,
  predictions: [
    { id: 'filling-long', scenario: 'base', ask: 'Make the box twice as long. By what factor does the wavelength of the light it can take up change?', apply(s) { s.L = 2; }, watch: [{ id: 'w', label: 'The wavelength', get: (c) => c.light }], mode: 'factor', factors: [4, 2, 0.5, 0.25], expect: { w: 4 }, why: 'Every level falls by four, so the step falls by four. The photon needs a quarter of the energy and has four times the wavelength.' },
    { id: 'filling-more', scenario: 'base', ask: 'Add four electrons to the six. What happens to the energy of the light that lifts the top one?', apply(s) { s.N = 10; }, watch: [{ id: 'g', label: 'The step', get: (c) => c.step }], mode: 'dir', expect: { g: 'bigger' }, why: 'The top level is now 5 in place of 3. The steps in a box grow on the way up, as 2n + 1.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const small = tight(free);
    const [left, right] = halves(free, small ? 0.56 : 0.66);
    const show = Math.max(c.top + 1, 4);
    const P = plotIn(B, left, { lo: -0.2, hi: 4.2 }, { lo: 0, hi: boxEnergy(show, s.L) * 1.12 }, { left: 42, right: 12, top: 30, bottom: 40 });
    axes(P, { xLabel: 'Position x, nm', yLabel: 'Energy, eV' });
    const { X, Y, box } = P;
    const [x0, x1] = [X(0), X(s.L)];
    ctx.fillStyle = alpha(C.gold, 0.2);
    ctx.fillRect(box.x0, box.y0, x0 - box.x0, box.y1 - box.y0);
    ctx.fillRect(x1, box.y0, box.x1 - x1, box.y1 - box.y0);
    stroke(ctx, [[x0, box.y0], [x0, box.y1], [x1, box.y1], [x1, box.y0]], C.gold, { width: 2.4 });
    bead(ctx, x1, box.y0 + 14);
    grip.put({ x: x1, y: box.y0 + 14, r: 32, move: (st, x) => { st.L = Math.round(clamp(X.invert(x), 0.5, 4) * 100) / 100; } });
    if (blind) return;
    const mid = (x0 + x1) / 2;
    const off = Math.min(15, (x1 - x0) * 0.2);
    for (let n = 1; n <= show; n++) stroke(ctx, [[x0, Y(boxEnergy(n, s.L))], [x1, Y(boxEnergy(n, s.L))]], alpha(C.text, n === c.top + 1 ? 0.75 : 0.45), { width: 1.3 });
    const r = small ? 3.6 : 5;
    const spot = (x, y, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill(); };
    const y = Y(c.highest);
    if (s.share > 0.5) for (let i = 0; i < s.N; i++) spot(mid + (i - (s.N - 1) / 2) * Math.min(2 * r + 1, (x1 - x0 - 12) / s.N), y, C.blue);
    else for (let i = 0; i < s.N; i++) spot(mid + (i % 2 ? off : -off), Y(boxEnergy(Math.floor(i / 2) + 1, s.L)), i % 2 ? C.pink : C.blue);
    const up = Y(boxEnergy(c.top + 1, s.L));
    shaft(ctx, mid, y, mid, up, C.yellow, 2.2);
    if (s.share < 0.5) grip.list.push({ x: mid, y, r: 36, move: (st, x, yy) => { const n = Math.sqrt(Math.max(0, Y.invert(yy)) / boxEnergy(1, st.L)); st.N = clamp(Math.round(2 * n + 0.45 * Math.sign(n - c.top)), 1, 24); } });
    const R = cut(right, small ? 12 : 42, small ? 30 : 16, 12, small ? 20 : 30);
    const w = R.x1 - R.x0;
    const bars = [[small ? 'total' : 'total energy, two to a level', fill(s.N, s.L).total, C.teal], [small ? 'if all shared n = 1' : 'total if all could share level 1', c.ground, C.muted]];
    const most = Math.max(...bars.map((b) => b[1]));
    const h = (R.y1 - R.y0) / 3;
    bars.forEach(([name, v, color], i) => {
      const t = R.y0 + i * h;
      words(ctx, `${name}: ${f3(v)} eV`, R.x0, t + 8, { align: 'left', color: C.text, size: small ? 11 : 12 });
      ctx.fillStyle = alpha(color, 0.75);
      ctx.fillRect(R.x0, t + 18, Math.max(2, (w * v) / most), Math.min(16, h - 26));
    });
    const t = R.y0 + 2 * h;
    words(ctx, `${small ? 'light' : 'light for the arrow'}: ${f3(c.light)} nm`, R.x0, t + 8, { align: 'left', color: C.yellow, size: small ? 11 : 12 });
    const shade = paint(c.light);
    if (shade) { ctx.fillStyle = shade; ctx.fillRect(R.x0, t + 18, w, Math.min(16, h - 26)); } else words(ctx, c.light > 740 ? 'infrared' : 'ultraviolet', R.x0, t + 26, { align: 'left', size: small ? 11 : 12 });
  },
  law: () => [String.raw`E_n=\frac{n^2\pi^2\hbar^2}{2mL^2},\quad\text{two to a level}`, String.raw`\Delta E=(2n+1)\,\frac{\pi^2\hbar^2}{2mL^2}`],
  live: (s, c) => [['Highest filled level', String(c.top)], ['Total energy', `${f3(c.total)} eV`], ['Step to the next level', `${f3(c.step)} eV`], ['Light for that step', `${f3(c.light)} nm`], ['If all shared level 1', `${f3(c.ground)} eV`]],
  coach(s) {
    if (s.share > 0.5) return { title: 'A world without the rule', body: 'All sit in level 1. Atoms would then shrink and lose their variety, and no metal would hold electrons of several electron volts.' };
    if (s.N === 22) return { title: 'A rough model of an orange dye', body: 'Real β-carotene takes up blue light, near 450 nm. Free electrons on a bare chain give a wavelength nearly twice that. The bonds along the chain are not all alike, and that widens the step.' };
    if (s.N % 2) return { title: 'One without a partner', body: 'The top level holds one electron. Its spin is not canceled, so the whole set acts as a small magnet.' };
    return { title: 'From the bottom up', body: 'Each level takes two, one of each spin. The rest must climb. This is why many electrons hold so much energy even at absolute zero.' };
  },
});

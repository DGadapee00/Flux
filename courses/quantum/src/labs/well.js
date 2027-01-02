/** An electron in a box. Drag the wall, and lift the electron from level to level. */
import { boxEnergy, boxEnergyBySlope, boxState } from '@flux/subjects/physics/qm-wells.js';
import { HC, gapOf } from '@flux/subjects/physics/qm-core.js';
import { axes, begin, fillUnder, line, plotIn } from './diagram.js';
import { C, alpha, bead, clamp, f3, grips, halves, makeLab, samples, stroke, tight, words } from './kit.js';

const grip = grips();
const SLIDERS = [
  { key: 'width', label: 'Width of the box L, nm', min: 0.4, max: 2, step: 0.01 },
  { key: 'n', label: 'Level n', min: 1, max: 6, step: 1 },
];
export default makeLab({
  id: 'well', exam: 'u2', title: 'Electron in a box',
  hint: 'Drag the right wall. Drag the yellow level up or down to change n.',
  sliders: SLIDERS,
  tidy: (s) => { s.n = Math.round(s.n); },
  scenarios: [
    { id: 'base', name: 'One nanometre, lowest level', width: 1, n: 1 },
    { id: 'high', name: 'One nanometre, level 4', width: 1, n: 4 },
    { id: 'small', name: 'Half the width', width: 0.5, n: 1 },
    { id: 'wide', name: 'Twice the width', width: 2, n: 3 },
  ],
  compute(s) {
    const energy = boxEnergy(s.n, s.width);
    const up = boxEnergy(s.n + 1, s.width) - energy;
    return { energy, nodes: s.n - 1, wavelength: (2 * s.width) / s.n, up, light: HC / up, norm: 1, gap: gapOf(energy, boxEnergyBySlope(s.n, s.width)) };
  },
  verify: () => 0,
  grip,
  predictions: [
    { id: 'well-0', scenario: 'base', ask: 'Make the box twice as wide. By what factor does the lowest energy change?', apply(s) { s.width = 2; }, watch: [{ id: 'energy', label: 'The energy', get: (c) => c.energy }], mode: 'factor', factors: [4, 2, 0.5, 0.25], expect: { energy: 0.25 }, why: 'Twice the width means twice the wavelength and half the momentum. Energy goes as the momentum squared.' },
    { id: 'well-1', scenario: 'base', ask: 'Lift the electron from level 1 to level 3. By what factor does its energy grow?', apply(s) { s.n = 3; }, watch: [{ id: 'energy', label: 'The energy', get: (c) => c.energy }], mode: 'factor', factors: [3, 6, 9], expect: { energy: 9 }, why: 'Three half waves in the same box means a third of the wavelength, three times the momentum and nine times the energy.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const small = tight(free);
    const [left, right] = halves(free, 0.58);
    const top = Math.max(15, c.energy * 1.25);
    const pad = { left: 40, right: small ? 10 : 16, top: 34, bottom: 40 };
    const P = plotIn(B, left, { lo: -0.15, hi: 2.15 }, { lo: 0, hi: top }, pad);
    axes(P, { xLabel: 'Position x, nm', yLabel: 'Energy, eV' });
    const { X, Y, box } = P;
    const [x0, x1] = [X(0), X(s.width)];
    ctx.fillStyle = alpha(C.gold, 0.22);
    ctx.fillRect(box.x0, box.y0, x0 - box.x0, box.y1 - box.y0);
    ctx.fillRect(x1, box.y0, box.x1 - x1, box.y1 - box.y0);
    stroke(ctx, [[x0, box.y0], [x0, box.y1], [x1, box.y1], [x1, box.y0]], C.gold, { width: 2.5 });
    const wall = { x: x1, y: box.y0 + 16, r: 32, move: (st, x) => { st.width = Math.round(clamp(X.invert(x), 0.4, 2) * 100) / 100; } };
    bead(ctx, x1, box.y0 + 16);
    if (!blind) {
      for (let n = 1; n <= 6; n++) { const e = boxEnergy(n, s.width); if (e < top * 0.99 && n !== s.n) stroke(ctx, [[x0, Y(e)], [x1, Y(e)]], alpha(C.text, 0.35), { width: 1.2 }); }
      const y = Y(c.energy);
      const amp = small ? 15 : 24;
      stroke(ctx, [[x0, y], [x1, y]], C.yellow, { width: 1.5 });
      stroke(ctx, samples((x) => Math.sin((s.n * Math.PI * x) / s.width), 0, s.width, 200).map(([x, v]) => [X(x), y - amp * v]), C.blue, { width: 2.2 });
      bead(ctx, x0 + (x1 - x0) * 0.5, y, 6);
      grip.put(wall, { x: x0 + (x1 - x0) * 0.5, y, r: 34, move: (st, x, yy) => { const e = Math.max(0, Y.invert(yy)); st.n = clamp(Math.round(Math.sqrt(e / boxEnergy(1, st.width))), 1, 6); } });
      if (!small) words(ctx, `E${'₁₂₃₄₅₆'[s.n - 1]} = ${f3(c.energy)} eV`, clamp((x0 + x1) / 2, box.x0 + 50, box.x1 - 50), box.y0 - 8, { color: C.yellow, bold: true });
    } else grip.put(wall);
    if (blind) return;
    const Q = plotIn(B, right, { lo: 0, hi: s.width }, { lo: 0, hi: 2.4 / s.width }, pad);
    axes(Q, { xLabel: 'Position x, nm', yLabel: small ? '|ψ|², per nm' : 'Probability density |ψ|², per nm' });
    const psi = boxState(s.n, s.width);
    const rho = samples((x) => psi(x) ** 2, 0, s.width, 300);
    fillUnder(Q, rho, alpha(C.teal, 0.3));
    line(Q, rho, { color: C.teal, width: 2.5 });
  },
  law: () => [String.raw`\psi_n=\sqrt{\tfrac2L}\,\sin\frac{n\pi x}{L}`, String.raw`E_n=\frac{n^2\pi^2\hbar^2}{2mL^2}`],
  live: (s, c) => [['Energy', `${f3(c.energy)} eV`], ['Wavelength of ψ', `${f3(c.wavelength)} nm`], ['Zeros inside', String(c.nodes)], ['Step up to the next level', `${f3(c.up)} eV`], ['Light for that step', `${f3(c.light)} nm`]],
  coach(s) {
    if (s.n === 1) return { title: 'Never at rest', body: 'One half wave is the longest that fits. So there is a least energy, and it is not zero. Squeeze the box and it climbs.' };
    if (s.n > 3) return { title: 'Steps that grow', body: 'E goes as n², so the gaps get wider on the way up. With many humps the density starts to look even, as it would for a ball bouncing to and fro.' };
    return { title: 'Count the half waves', body: 'Level n fits n half waves between the walls, with n − 1 zeros inside. The electron is never found at a zero.' };
  },
});

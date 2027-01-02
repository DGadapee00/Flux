/** A quantum spring. Lift it from level to level and compare it with a ball on the same spring. */
import { hermite, oscillator, pastTurning } from '@flux/subjects/physics/qm-wells.js';
import { boundStates, gapOf, simpson } from '@flux/subjects/physics/qm-core.js';
import { axes, begin, fillUnder, line, plotIn } from './diagram.js';
import { C, alpha, bead, clamp, f3, grips, halves, makeLab, pc, samples, stroke, tight, words } from './kit.js';

const grip = grips();
const SLIDERS = [
  { key: 'n', label: 'Level n', min: 0, max: 12, step: 1 },
  { key: 'quantum', label: 'Step ħω, eV', min: 0.1, max: 1, step: 0.001 },
  { key: 'logM', label: 'Mass, electron masses', min: 0, max: 4, step: 0.01, log: true },
];
/** HCl: 2886 per cm is 0.358 eV, and the reduced mass of ¹H and ³⁵Cl is 0.98 u. */
const HCL = { quantum: 0.358, logM: Math.log10(0.9796 * 1822.888) };
const size = (b) => (b < 0.1 ? [1000, 'pm'] : [1, 'nm']);
export default makeLab({
  id: 'oscillator', exam: 'u2', title: 'A quantum spring',
  hint: 'Drag the yellow level up and down the parabola.',
  sliders: SLIDERS,
  tidy: (s) => { s.n = Math.round(s.n); },
  scenarios: [
    { id: 'base', name: 'An electron, lowest level', n: 0, quantum: 0.5, logM: 0 },
    { id: 'hcl', name: 'The bond in hydrogen chloride', n: 1, ...HCL },
    { id: 'high', name: 'An electron, level 10', n: 10, quantum: 0.5, logM: 0 },
  ],
  compute(s) { const o = oscillator({ n: s.n, quantum: s.quantum, mass: 10 ** s.logM }); return { ...o, past: pastTurning(s.n), product: s.n + 0.5, gap: 0 }; },
  verify(s, c) {
    const wide = c.b * (Math.sqrt(2 * s.n + 1) + 5);
    const g = boundStates(c.V, -wide, wide, { n: 1600, count: s.n + 1, mass: 10 ** s.logM });
    return Math.max(gapOf(g.levels[s.n].E, c.E), Math.abs(simpson((u) => hermite(s.n, u) ** 2, -12, 12, 800) - 1));
  },
  gapLimit: 6e-4,
  slow: true,
  grip,
  predictions: [
    { id: 'osc-past', scenario: 'base', ask: 'Climb from level 0 to level 10. What happens to the chance of finding the electron beyond the turning points, where a ball cannot go?', apply(s) { s.n = 10; }, watch: [{ id: 'p', label: 'The chance beyond them', get: (c) => c.past }], mode: 'dir', expect: { p: 'smaller' }, why: 'High up, the density hugs the classical one. The leak past the edges shrinks slowly with n.' },
    { id: 'osc-mass', scenario: 'base', ask: 'Keep the step ħω and make the mass 100 times larger. By what factor does the spread Δx change?', apply(s) { s.logM = 2; }, watch: [{ id: 'dx', label: 'The spread', get: (c) => c.spread }], mode: 'factor', factors: [10, 1, 0.1, 0.01], expect: { dx: 0.1 }, why: 'The length scale is √(ħ/mω). A hundredfold mass makes it ten times smaller. That is why nuclei sit still and electrons do not.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const small = tight(free);
    const [left, right] = halves(free, 0.55);
    const [k, unit] = size(c.b);
    const wide = 6 * c.b * k;
    const top = 13.5 * s.quantum;
    const pad = { left: 40, right: 12, top: 34, bottom: 40 };
    const P = plotIn(B, left, { lo: -wide, hi: wide }, { lo: 0, hi: top }, pad);
    axes(P, { xLabel: `Position x, ${unit}`, yLabel: 'Energy, eV' });
    const { X, Y, box } = P;
    line(P, samples((x) => c.V(x / k), -wide, wide, 200), { color: C.gold, width: 2.5 });
    if (blind) { grip.put({ box: { x0: 0, x1: 0, y0: 0, y1: 0 }, move() {} }); return; }
    for (let n = 0; n <= 12; n++) { const w = c.b * k * Math.sqrt(2 * n + 1); stroke(ctx, [[X(-w), Y((n + 0.5) * s.quantum)], [X(w), Y((n + 0.5) * s.quantum)]], alpha(C.text, n === s.n ? 0 : 0.25), { width: 1 }); }
    const y = Y(c.E);
    stroke(ctx, [[X(-c.turn * k), y], [X(c.turn * k), y]], C.yellow, { width: 1.5 });
    const amp = small ? 14 : 24;
    stroke(ctx, samples((u) => hermite(s.n, u), -6, 6, 400).map(([u, v]) => [X(u * c.b * k), y - amp * v * 1.5]), C.blue, { width: 2.2 });
    bead(ctx, X(c.turn * k), y);
    grip.put({ x: X(c.turn * k), y, r: 36, move: (st, x, yy) => { st.n = clamp(Math.round(Y.invert(yy) / st.quantum - 0.5), 0, 12); } }, { box: { x0: X(-c.turn * k), x1: X(c.turn * k), y0: y - 16, y1: y + 16 }, move: (st, x, yy) => { st.n = clamp(Math.round(Y.invert(yy) / st.quantum - 0.5), 0, 12); } });
    words(ctx, `E = ${f3(c.E)} eV`, (box.x0 + box.x1) / 2, box.y0 + 8, { color: C.yellow, bold: true });
    const per = c.b * k;
    const rho = samples((x) => hermite(s.n, x / per) ** 2 / per, -wide, wide, 500);
    const Q = plotIn(B, right, { lo: -wide, hi: wide }, { lo: 0, hi: (s.n ? 0.62 : 0.72) / per }, pad);
    axes(Q, { xLabel: `Position x, ${unit}`, yLabel: small ? '' : `Probability density |ψ|², per ${unit}`, yTicks: !small });
    fillUnder(Q, rho, alpha(C.teal, 0.3));
    line(Q, rho, { color: C.teal, width: 2.2 });
    const turn = c.turn * k;
    line(Q, samples((u) => 1 / (Math.PI * Math.sqrt(Math.max(1e-9, turn * turn - u * u))), -turn * 0.998, turn * 0.998, 300), { color: C.pink, width: 1.8, dash: [5, 4] });
    words(ctx, small ? 'dashed: a ball' : 'dashed: a ball on this spring', Q.box.x1, Q.box.y0 - 8, { color: C.pink, align: 'right' });
  },
  law: () => [String.raw`E_n=\left(n+\tfrac12\right)\hbar\omega`, String.raw`b=\sqrt{\hbar/m\omega}`],
  live: (s, c) => { const [k, u] = size(c.b); return [['Energy', `${f3(c.E)} eV`], ['Length scale b', `${f3(c.b * k)} ${u}`], ['Spread Δx', `${f3(c.spread * k)} ${u}`], ['Found past the turning points', pc(c.past)], ['Δx Δp', `${f3(c.product)} ħ`]]; },
  coach(s) {
    if (s.n === 0) return { title: 'Zero-point energy', body: 'Half a step is the least it can have. At the bottom of the parabola both x and p would be sharp, and that is not allowed.' };
    if (s.n >= 8) return { title: 'On the way to classical', body: 'Blur the fast wiggles and you get the dashed curve: most often near the ends, where a ball is slow.' };
    if (s.scenarioId === 'hcl') return { title: 'A real spring', body: 'The bond in HCl takes in infrared light of 3.47 µm. That is one step of 0.358 eV. Only steps of one level happen easily, so the spectrum shows one strong band.' };
    return { title: 'Even steps', body: 'Each level is ħω above the last. Only this potential has equal steps, and that is why light and vibrations come in counted quanta.' };
  },
});

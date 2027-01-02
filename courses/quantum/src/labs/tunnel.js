/** A steady beam meets a barrier. Lift the energy line past the top and back. */
import { barrierWave, thick, transmission, transmissionByShot, waveNumber } from '@flux/subjects/physics/qm-scatter.js';
import { axes, begin, fillUnder, line, plotIn } from './diagram.js';
import { C, alpha, bead, clamp, f3, grips, halves, makeLab, pc, samples, stroke, tight, words } from './kit.js';

const grip = grips();
const SLIDERS = [
  { key: 'energy', label: 'Energy of the electrons, eV', min: 0.2, max: 14, step: 0.01 },
  { key: 'barrier', label: 'Height of the barrier, eV', min: -8, max: 12, step: 0.1 },
  { key: 'width', label: 'Width of the barrier, nm', min: 0.05, max: 1.5, step: 0.01 },
];
/** Shares from 1 down to one in a million keep their power of ten. */
const share = (T) => (T > 0.001 ? pc(T) : `1 in ${Number((1 / T).toPrecision(2)).toLocaleString('en-US', { notation: 1 / T > 1e9 ? 'scientific' : 'standard' })}`);
export default makeLab({
  id: 'tunnel', exam: 'u3', title: 'Through a wall',
  hint: 'Drag the yellow energy line. Drag the corner of the barrier to change its height and width.',
  sliders: SLIDERS,
  scenarios: [
    { id: 'base', name: 'Below the top, thin', energy: 5, barrier: 6, width: 0.2 },
    { id: 'thick', name: 'Below the top, thick', energy: 5, barrier: 9.5, width: 0.5 },
    { id: 'over', name: 'Above the top', energy: 8, barrier: 6, width: 0.5 },
    { id: 'well', name: 'A well in the way', energy: 1, barrier: -6, width: 0.4 },
  ],
  compute(s) {
    const q = { E: s.energy, V: s.barrier, w: s.width };
    const T = transmission(q);
    const below = s.energy < s.barrier;
    const inner = waveNumber(s.energy, s.barrier);
    return { T, R: 1 - T, below, k: waveNumber(s.energy), inner, reach: below ? 1 / inner : null, depth: inner * s.width, rough: below ? thick(q) : null, psi: barrierWave(q), gap: 0 };
  },
  verify(s, c) { const r = transmissionByShot({ E: s.energy, V: s.barrier, w: s.width }, 1500); return Math.max(Math.abs(r.T - c.T) / c.T, Math.abs(r.R + r.T - 1)); },
  gapLimit: 2e-4,
  grip,
  predictions: [
    { id: 'tunnel-width', scenario: 'thick', ask: 'Electrons of 5 eV meet a wall 9.5 eV high and 0.5 nm thick. About 1 in 13,000 passes. Make the wall half as thick. What happens to the chance?', apply(s) { s.width = 0.25; }, watch: [{ id: 'T', label: 'The chance', get: (c) => c.T }], mode: 'dir', expect: { T: 'bigger' }, why: 'The chance falls as e^(−2κw). Half the width is the square root of that factor: about 230 times better, and not twice.' },
    { id: 'tunnel-over', scenario: 'over', ask: 'The electrons have more energy than the top. Does every one get past?', apply(s) { s.barrier = 7; }, watch: [{ id: 'R', label: 'Raise the top to 7 eV: the share turned back', get: (c) => c.R }], mode: 'dir', expect: { R: 'bigger' }, why: 'No. A wave is partly turned back wherever its wavelength changes. The change is bigger at the higher barrier.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const small = tight(free);
    const [left, right] = halves(free, 0.58);
    const pad = { left: 40, right: 14, top: 34, bottom: 40 };
    const P = plotIn(B, left, { lo: -1.6, hi: 2.6 }, { lo: -9, hi: 15 }, pad);
    axes(P, { xLabel: 'Position x, nm', yLabel: 'Energy, eV' });
    const { X, Y, box } = P;
    const [a, b] = [X(0), X(s.width)];
    ctx.fillStyle = alpha(C.gold, 0.24);
    ctx.fillRect(a, Math.min(Y(s.barrier), Y(0)), b - a, Math.abs(Y(s.barrier) - Y(0)));
    stroke(ctx, [[box.x0, Y(0)], [a, Y(0)], [a, Y(s.barrier)], [b, Y(s.barrier)], [b, Y(0)], [box.x1, Y(0)]], C.gold, { width: 2.5 });
    const y = Y(s.energy);
    bead(ctx, b, Y(s.barrier), 6);
    const hx = box.x0 + 20;
    stroke(ctx, [[box.x0, y], [box.x1, y]], alpha(C.yellow, 0.7), { width: 1.4 });
    bead(ctx, hx, y);
    const lift = (st, x, yy) => { st.energy = Math.round(clamp(Y.invert(yy), 0.2, 14) * 100) / 100; };
    grip.put({ x: hx, y, r: 40, move: lift }, { x: b, y: Y(s.barrier), r: 32, move: (st, x, yy) => { st.width = Math.round(clamp(X.invert(x), 0.05, 1.5) * 100) / 100; st.barrier = Math.round(clamp(Y.invert(yy), -8, 12) * 10) / 10; } }, { box: { x0: hx + 20, x1: a - 6, y0: y - 16, y1: y + 16 }, move: lift });
    if (blind) return;
    const amp = small ? 11 : 20;
    stroke(ctx, samples((x) => c.psi(x)[0], -1.6, 2.6, 700).map(([x, v]) => [X(x), y - amp * v]), C.blue, { width: 2.2 });
    words(ctx, `passes: ${share(c.T)}`, box.x1, box.y0 + (small ? 8 : -8), { color: C.teal, bold: true, align: 'right' });
    const Q = plotIn(B, right, { lo: 0, hi: 14 }, { lo: 0, hi: 1.08 }, pad);
    axes(Q, { xLabel: 'Energy, eV', yLabel: small ? 'Chance to pass' : 'Chance to pass this barrier' });
    const curve = samples((E) => transmission({ E, V: s.barrier, w: s.width }), 0.02, 14, 500);
    fillUnder(Q, curve, alpha(C.teal, 0.18));
    line(Q, curve, { color: C.teal, width: 2.4 });
    if (s.barrier > 0) stroke(ctx, [[Q.X(s.barrier), Q.box.y0], [Q.X(s.barrier), Q.box.y1]], alpha(C.gold, 0.8), { width: 1.5, dash: [4, 4] });
    bead(ctx, Q.X(s.energy), Q.Y(c.T), 7);
    grip.list.push({ x: Q.X(s.energy), y: Q.Y(c.T), r: 34, move: (st, x) => { st.energy = Math.round(clamp(Q.X.invert(x), 0.2, 14) * 100) / 100; } });
  },
  law: (s) => (s.energy < s.barrier ? [String.raw`\frac1T=1+\frac{V^2\sinh^2\kappa w}{4E(V-E)}`, String.raw`T\approx16\,\tfrac EV\left(1-\tfrac EV\right)e^{-2\kappa w}`] : [String.raw`\frac1T=1+\frac{V^2\sin^2 qw}{4E(E-V)}`, String.raw`q=\sqrt{2m(E-V)}/\hbar`]),
  live: (s, c) => [['Chance to pass T', share(c.T)], ['Turned back R', pc(c.R)], [c.below ? 'Reach 1/κ' : 'Wavelength inside', `${f3(c.below ? c.reach : (2 * Math.PI) / Math.max(1e-6, c.inner))} nm`], [c.below ? 'κ times the width' : 'Half waves inside', f3(c.below ? c.depth : c.depth / Math.PI)]],
  coach(s, c) {
    if (c.below && c.depth > 3) return { title: 'A thick wall', body: 'Here the chance is close to 16(E/V)(1 − E/V)e^(−2κw). Each extra 1/2κ of width costs a factor of e.' };
    if (c.below) return { title: 'It gets through', body: 'Inside the wall the wave dies down. It does not reach zero before the far side, so some of it goes on. The electrons that pass have their full energy.' };
    if (c.T > 0.995) return { title: 'Clear passage', body: 'A whole number of half waves fits across. The echoes from the two edges cancel, and nothing is turned back.' };
    return { title: 'Turned back by an edge', body: 'A ball with this much energy would always pass. The wave is partly reflected at each edge, where its wavelength changes.' };
  },
});

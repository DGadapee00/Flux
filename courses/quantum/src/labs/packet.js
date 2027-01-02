/** A wave packet. Squeeze it in position and it widens in wave number. */
import { gaussian, spectrumBySum } from '@flux/subjects/physics/qm-wave.js';
import { gapOf } from '@flux/subjects/physics/qm-core.js';
import { axes, begin, fillUnder, line, plotIn } from './diagram.js';
import { C, alpha, bead, clamp, f3, grips, halves, makeLab, samples, tight, words } from './kit.js';

const grip = grips();
const SLIDERS = [
  { key: 'sigma', label: 'Spread in position Δx, nm', min: 0.1, max: 2, step: 0.01 },
  { key: 'k', label: 'Mean wave number k₀, 1/nm', min: 0, max: 15, step: 0.1 },
];
export default makeLab({
  id: 'packet', exam: 'u1', title: 'A wave packet',
  hint: 'Drag the bead on the packet to squeeze it. Drag the peak below to change its momentum.',
  sliders: SLIDERS,
  scenarios: [
    { id: 'base', name: 'Half a nanometre wide', sigma: 0.5, k: 5 },
    { id: 'tight', name: 'Squeezed to 0.15 nm', sigma: 0.15, k: 5 },
    { id: 'wide', name: 'Nearly a pure wave', sigma: 1.6, k: 8 },
    { id: 'rest', name: 'Standing still on average', sigma: 0.5, k: 0 },
  ],
  compute: (s) => { const g = gaussian(s); return { ...g, gap: gapOf(g.uncertainty, 0.5) }; },
  verify: (s, c) => { const m = spectrumBySum(s); return Math.max(gapOf(m.spread, c.dk), gapOf(m.norm, 1), Math.abs(m.mean - s.k)); },
  grip,
  predictions: [
    { id: 'packet-0', scenario: 'base', ask: 'Make the packet twice as wide, from 0.5 nm to 1 nm. By what factor does its spread in momentum change?', apply(s) { s.sigma = 1; }, watch: [{ id: 'dk', label: 'The spread in momentum', get: (c) => c.dp }], mode: 'factor', factors: [4, 2, 1, 0.5], expect: { dk: 0.5 }, why: 'Two Gaussians, one in x and one in k. Their spreads multiply to 1/2, so doubling one halves the other.' },
    { id: 'packet-1', scenario: 'base', ask: 'Raise the mean wave number from 5 to 10 per nm and leave the width alone. What happens to the spread in momentum?', apply(s) { s.k = 10; }, watch: [{ id: 'dk', label: 'The spread in momentum', get: (c) => c.dp }], mode: 'dir', expect: { dk: 'same' }, why: 'The mean wave number sets how fast ψ wiggles under its envelope. Only the envelope’s width sets the spread.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const small = tight(free);
    const [up, down] = halves(free, 0.5);
    const top = Math.max(0.9, 1.25 * c.density(0));
    const pad = { left: 44, right: 12, top: 34, bottom: 40 };
    const P = plotIn(B, up, { lo: -5, hi: 5 }, { lo: -top, hi: top }, pad);
    axes(P, { xLabel: 'Position x, nm', yLabel: small ? '|ψ|² and Re ψ' : '|ψ|² per nm, and the real part of ψ' });
    const rho = samples(c.density, -5, 5, 500);
    ctx.fillStyle = alpha(C.teal, 0.28);
    ctx.beginPath(); ctx.moveTo(P.X(-5), P.Y(0)); for (const [x, y] of rho) ctx.lineTo(P.X(x), P.Y(y)); ctx.lineTo(P.X(5), P.Y(0)); ctx.fill();
    line(P, samples((x) => c.wave(x)[0], -5, 5, 900), { color: C.blue, width: 1.5 });
    line(P, rho, { color: C.teal, width: 2.5 });
    const by = P.Y(c.density(s.sigma));
    if (!blind) { ctx.fillStyle = C.yellow; ctx.fillRect(P.X(-s.sigma), by - 0.75, P.X(s.sigma) - P.X(-s.sigma), 1.5); }
    bead(ctx, P.X(s.sigma), by);
    const wide = { x: P.X(s.sigma), y: by, r: 34, move: (st, x) => { st.sigma = Math.round(clamp(Math.abs(P.X.invert(x)), 0.1, 2) * 100) / 100; } };
    grip.put(wide);
    if (blind) return;
    words(ctx, `Δx = ${f3(s.sigma)} nm`, P.box.x1 - 2, P.box.y0 + 8, { color: C.teal, bold: true, align: 'right' });
    const high = Math.max(0.6, 1.25 * c.weight(s.k));
    const Q = plotIn(B, down, { lo: -5, hi: 20 }, { lo: 0, hi: high }, pad);
    axes(Q, { xLabel: small ? 'Wave number k, 1/nm' : 'Wave number k = p/ħ, 1/nm', yLabel: small ? 'Chance per k' : 'Probability density in k, nm' });
    const w = samples(c.weight, -5, 20, 500);
    fillUnder(Q, w, alpha(C.pink, 0.25));
    line(Q, w, { color: C.pink, width: 2.5 });
    bead(ctx, Q.X(s.k), Q.Y(c.weight(s.k)));
    words(ctx, `Δk = ${f3(c.dk)} per nm`, Q.box.x1 - 2, Q.box.y0 + 8, { color: C.pink, bold: true, align: 'right' });
    grip.put(wide, { x: Q.X(s.k), y: Q.Y(c.weight(s.k)), r: 34, move: (st, x) => { st.k = Math.round(clamp(Q.X.invert(x), 0, 15) * 10) / 10; } });
  },
  law: () => [String.raw`\Delta x\,\Delta p\ge\frac{\hbar}{2}`, String.raw`p=\hbar k`],
  live: (s, c) => [['Δx', `${f3(s.sigma)} nm`], ['Δk', `${f3(c.dk)} per nm`], ['Δp', `${f3(c.dp)} kg m/s`], ['Mean momentum', `${f3(c.meanMomentum)} kg m/s`], ['Δx Δp', `${f3(c.uncertainty)} ħ`]],
  read: (s, c) => [['Δx', `${f3(s.sigma)} nm`], ['Δk', `${f3(c.dk)} per nm`], ['Δx Δp', `${f3(c.uncertainty)} ħ`], ['Mean energy', `${f3(c.energy)} eV`]],
  coach(s, c) {
    if (s.k < 0.3) return { title: 'At rest, but not still', body: 'The mean momentum is zero. Single measurements still give momenta to the left and to the right, spread by Δp.' };
    if (s.sigma < 0.25) return { title: 'Squeezed hard', body: `To make a packet this narrow you must add waves from a wide range of k. The price is energy: about ${f3(c.energy)} eV on average.` };
    if (s.sigma > 1.2) return { title: 'Nearly one wavelength', body: 'Many wiggles fit under the envelope, so the wave number is sharp. But now you hardly know where the electron is.' };
    return { title: 'The best there is', body: 'A Gaussian reaches the limit, ħ/2. Every other shape does worse.' };
  },
});

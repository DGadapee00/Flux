/** A free packet moves and spreads. Drag it along its run. */
import { spreading, spreadingByGrid } from '@flux/subjects/physics/qm-wave.js';
import { gapOf } from '@flux/subjects/physics/qm-core.js';
import { axes, begin, line, plotIn } from './diagram.js';
import { C, alpha, bead, clamp, f3, grips, halves, makeLab, samples, stroke, tight, words } from './kit.js';

const grip = grips();
const END = 30;
const [LO, HI] = [-4, 22];
const SLIDERS = [
  { key: 't', label: 'Time, fs', min: 0, max: END, step: 0.1 },
  { key: 'sigma', label: 'Starting spread, nm', min: 0.3, max: 2, step: 0.01 },
  { key: 'k', label: 'Mean wave number, 1/nm', min: 0, max: 8, step: 0.1 },
  { key: 'mass', label: 'Mass, electron masses', min: 1, max: 20, step: 0.1 },
];
export default makeLab({
  id: 'spread', exam: 'u1', title: 'A packet that spreads',
  hint: 'Drag the packet along, or press Play. Then start it narrower.',
  sliders: SLIDERS,
  clock: { end: END, rate: 4 },
  extra: { t: 0 },
  scenarios: [
    { id: 'base', name: 'An electron, 0.5 nm wide', sigma: 0.5, k: 4, mass: 1 },
    { id: 'wide', name: 'An electron, 1.5 nm wide', sigma: 1.5, k: 4, mass: 1 },
    { id: 'heavy', name: 'Four times the mass', sigma: 0.5, k: 8, mass: 4 },
    { id: 'still', name: 'At rest on average', sigma: 0.5, k: 0, mass: 1 },
  ],
  compute(s) { const c = spreading(s); return { ...c, gap: gapOf(c.width ** 2, s.sigma ** 2 + (c.dv * s.t) ** 2) }; },
  verify(s, c) { const g = spreadingByGrid(s); return g.lost > 1e-8 || Math.abs(g.norm - 1) > 1e-6 ? 1 : Math.max(gapOf(g.spread, c.width), Math.abs(g.mean - c.x) / c.width); },
  gapLimit: 0.015,
  grip,
  predictions: [
    { id: 'spread-narrow', scenario: 'base', ask: 'Look at the packet after 20 fs. Now start it at 0.3 nm in place of 0.5 nm. How wide is it after the same 20 fs?', apply(s) { s.sigma = 0.3; s.t = 20; }, watch: [{ id: 'w', label: 'The width at 20 fs', get: (c, s) => spreading({ ...s, t: 20 }).width }], mode: 'dir', expect: { w: 'bigger' }, why: 'A narrower start means a wider range of speeds. The fast parts and the slow parts run apart sooner.' },
    { id: 'spread-push', scenario: 'base', ask: 'Double the mean wave number and keep the width. What happens to the width at 20 fs?', apply(s) { s.k = 8; s.t = 20; }, watch: [{ id: 'w', label: 'The width at 20 fs', get: (c, s) => spreading({ ...s, t: 20 }).width }], mode: 'dir', expect: { w: 'same' }, why: 'The spread of speeds comes from Δp, which only the starting width sets. A faster packet spreads at the same rate.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const small = tight(free);
    const [up, down] = halves(free, 0.52);
    const peak = 1 / (Math.sqrt(2 * Math.PI) * s.sigma);
    const pad = { left: 40, right: 12, top: 34, bottom: 40 };
    const P = plotIn(B, up, { lo: LO, hi: HI }, { lo: -1.15 * peak, hi: 1.3 * peak }, pad);
    axes(P, { xLabel: 'Position x, nm', yLabel: small ? '|ψ|² and Re ψ' : '|ψ|² per nm, and the real part of ψ', yTicks: !small });
    const at = blind ? spreading({ ...s, t: 0 }) : c;
    const rho = samples((x) => { const [a, b] = at.wave(x); return a * a + b * b; }, LO, HI, 600);
    stroke(ctx, [[P.X(LO), P.Y(0)], ...rho.map(([x, y]) => [P.X(x), P.Y(y)]), [P.X(HI), P.Y(0)]], null, { fill: alpha(C.teal, 0.28) });
    line(P, samples((x) => at.wave(x)[0] * Math.sqrt(peak) / (2 * Math.PI * s.sigma ** 2) ** -0.25, LO, HI, 1200), { color: alpha(C.blue, 0.85), width: 1.3 });
    line(P, rho, { color: C.teal, width: 2.5 });
    const py = P.Y(0);
    bead(ctx, P.X(clamp(at.x, LO, HI)), py, 6);
    const go = (st, x) => { if (c.v > 1e-6) { st.t = clamp((P.X.invert(x)) / c.v, 0, END); if (st.show) st.show.play = false; } };
    const hold = { x: P.X(clamp(at.x, LO, HI)), y: py, r: 40, move: go };
    if (blind) { grip.put(); return; }
    words(ctx, `${f3(s.t)} fs`, P.box.x1 - 2, P.box.y0 + 8, { color: C.text, bold: true, align: 'right' });
    const top = Math.max(spreading({ ...s, t: END }).width * 1.12, 2.2 * s.sigma);
    const Q = plotIn(B, down, { lo: 0, hi: END }, { lo: 0, hi: top }, pad);
    axes(Q, { xLabel: 'Time, fs', yLabel: 'Width Δx, nm' });
    line(Q, samples((t) => c.dv * t, 0, END, 2), { color: C.dim, width: 1.5, dash: [5, 5] });
    line(Q, samples((t) => spreading({ ...s, t }).width, 0, END, 160), { color: C.teal, width: 2.5 });
    bead(ctx, Q.X(s.t), Q.Y(c.width));
    if (!small) words(ctx, 'dashed: spread of speeds × time', Q.box.x1 - 4, Q.box.y1 - 12, { color: C.dim, align: 'right' });
    words(ctx, `${f3(c.width)} nm wide`, Q.box.x0 + 10, Q.box.y0 + 8, { color: C.teal, bold: true, align: 'left' });
    grip.put(hold, { x: Q.X(s.t), y: Q.Y(c.width), r: 36, move: (st, x) => { st.t = clamp(Q.X.invert(x), 0, END); if (st.show) st.show.play = false; } });
  },
  law: () => [String.raw`i\hbar\,\frac{\partial\psi}{\partial t}=-\frac{\hbar^2}{2m}\frac{\partial^2\psi}{\partial x^2}`, String.raw`\Delta x(t)=\sigma\sqrt{1+(t/\tau)^2}`, String.raw`\tau=2m\sigma^2/\hbar`],
  live: (s, c) => [['Speed of the packet', `${f3(c.v)} nm/fs`], ['Speed of its ripples', `${f3(c.phase)} nm/fs`], ['Middle', `${f3(c.x)} nm`], ['Width now', `${f3(c.width)} nm`], ['Spreading time τ', `${f3(c.tau)} fs`]],
  read: (s, c) => [['Time', `${f3(s.t)} fs`], ['Middle', `${f3(c.x)} nm`], ['Width', `${f3(c.width)} nm`], ['τ', `${f3(c.tau)} fs`]],
  coach(s, c) {
    if (s.t > 2 * c.tau && s.k > 0) return { title: 'Sorted by speed', body: 'The short ripples are in front and the long ones behind. Each part has run as far as its own momentum took it.' };
    if (s.k === 0) return { title: 'Spreading without moving', body: 'The middle stays put. The packet still holds momenta to both sides, so it grows both ways.' };
    if (s.mass > 2) return { title: 'Mass holds it together', body: 'The same Δp is a smaller spread of speeds. That is why a thrown ball stays one ball.' };
    return { title: 'Two speeds', body: 'Watch one ripple. It moves at half the packet’s speed, so the packet overtakes it. The packet’s speed is the one a detector would time.' };
  },
});

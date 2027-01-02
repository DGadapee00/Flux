/** An alpha particle behind the electric wall of a nucleus. A small change in energy is a vast one in time. */
import { alphaDecay, slices, touching } from '@flux/subjects/physics/qm-approx.js';
import { axes, begin, line, plotIn } from './diagram.js';
import { C, alpha, bead, clamp, f3, grips, halves, makeLab, raise, samples, stroke, tight, words } from './kit.js';

const grip = grips();
const SLIDERS = [
  { key: 'Q', label: 'Energy set free Q, MeV', min: 4, max: 9.5, step: 0.01 },
  { key: 'Zd', label: 'Charge of the nucleus left behind', min: 80, max: 92, step: 1 },
  { key: 'R', label: 'Where the wall begins R, fm', min: 8, max: 10.5, step: 0.01 },
];
const Y = 3.15576e7;
/** Energy in MeV and measured half-life in s. Energies follow from the masses of the atoms. */
const KNOWN = { 82: [['²¹²Po', 8.954, 2.944e-7], ['²¹⁴Po', 7.833, 1.635e-4], ['²¹⁰Po', 5.407, 138.4 * 86400], ['²⁰⁸Po', 5.215, 2.898 * Y]], 90: [['²³²U', 5.414, 68.9 * Y], ['²³⁴U', 4.858, 2.455e5 * Y], ['²³⁸U', 4.27, 4.463e9 * Y]] };
const mass = (Zd) => Math.round(Zd === 90 ? 234 : Zd === 82 ? 208 : 2.55 * Zd);
const all = (s, Q = s.Q) => ({ Q, Zd: s.Zd, A: mass(s.Zd), R: s.R });
/** A time in words, from its power of ten in seconds. */
export function span(logT) {
  const t = 10 ** logT;
  if (logT > 12.5) { const e = Math.floor(logT - Math.log10(Y)); const v = 10 ** (logT - Math.log10(Y) - e); return `${v.toFixed(1)} × ${raise(e)} years`; }
  for (const [u, name] of [[Y, 'years'], [86400, 'days'], [3600, 'hours'], [60, 'minutes'], [1, 's'], [1e-3, 'ms'], [1e-6, 'µs'], [1e-9, 'ns']]) if (t >= u) return `${f3(t / u)} ${name}`;
  const e = Math.floor(logT); return `${(10 ** (logT - e)).toFixed(1)} × ${raise(e)} s`;
}
export default makeLab({
  id: 'alpha', exam: 'u7', title: 'Out of the nucleus',
  hint: 'Drag the level up or down, or drag the dot along the curve. The diamonds are measured half-lives.',
  sliders: SLIDERS,
  tidy: (s) => { s.Zd = Math.round(s.Zd); },
  scenarios: [
    { id: 'base', name: 'Uranium-238', Q: 4.27, Zd: 90, R: Number(touching(234).toFixed(2)) },
    { id: 'fast', name: 'Polonium-212', Q: 8.95, Zd: 82, R: Number(touching(208).toFixed(2)) },
    { id: 'mid', name: 'Polonium-210', Q: 5.41, Zd: 82, R: Number(touching(206).toFixed(2)) },
    { id: 'u234', name: 'Uranium-234', Q: 4.86, Zd: 90, R: Number(touching(230).toFixed(2)) },
  ],
  compute: (s) => ({ ...alphaDecay(all(s)), gap: 0 }),
  verify: (s, c) => Math.abs(slices(all(s), 20000) - c.G) / c.G,
  grip,
  predictions: [
    { id: 'alpha-energy', scenario: 'base', ask: 'Uranium-238 lives for billions of years. Give its alpha particle 1 MeV more, 5.27 in place of 4.27 MeV. What happens to the half-life?', apply(s) { s.Q = 5.27; }, watch: [{ id: 't', label: 'The half-life', get: (c) => c.logT }], mode: 'dir', expect: { t: 'smaller' }, why: 'It falls by a factor of more than a million. The wall gets both lower and thinner, and the chance depends on an exponent.' },
    { id: 'alpha-size', scenario: 'base', ask: 'Make the nucleus a little larger, 10.2 fm in place of 9.3 fm. What happens to the half-life?', apply(s) { s.R = 10.2; }, watch: [{ id: 't', label: 'The half-life', get: (c) => c.logT }], mode: 'dir', expect: { t: 'smaller' }, why: 'The wall now starts farther out, so its highest and thickest part is gone.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const small = tight(free);
    const [left, right] = halves(free, 0.54);
    const pad = { left: 42, right: 12, top: 32, bottom: 40 };
    const P = plotIn(B, left, { lo: 0, hi: 72 }, { lo: -8, hi: 34 }, pad);
    const { X, Y: V, box } = P;
    const wall = (r) => (2 * s.Zd * 1.43996448) / r;
    if (!blind) { // thin slices under the wall, above the level
      const n = small ? 14 : 24;
      const d = (c.far - s.R) / n;
      for (let i = 0; i < n; i++) { const r = s.R + (i + 0.5) * d; ctx.fillStyle = alpha(C.teal, 0.16 + 0.3 * (1 - i / n)); ctx.fillRect(X(r - d / 2) + 0.5, V(wall(r)), X(r + d / 2) - X(r - d / 2) - 1, V(s.Q) - V(wall(r))); }
    }
    axes(P, { xLabel: small ? 'Distance r, fm' : 'Distance from the center r, fm', yLabel: 'Energy, MeV' });
    stroke(ctx, [[X(0), V(-6)], [X(s.R), V(-6)], [X(s.R), V(c.top)], ...samples(wall, s.R, 72, 120).map(([x, y]) => [X(x), V(y)])], C.gold, { width: 2.4 });
    stroke(ctx, [[X(0), V(s.Q)], [box.x1, V(s.Q)]], C.yellow, { width: 1.8 });
    const at = [X(s.R / 2), V(s.Q)];
    bead(ctx, ...at);
    const set = (st, Q) => { st.Q = Math.round(clamp(Q, 4, 9.5) * 100) / 100; };
    grip.put({ x: at[0], y: at[1], r: 36, move: (st, x, y) => set(st, V.invert(y)) });
    if (!small) { words(ctx, 'strong force holds', X(s.R) + 6, V(-5.6), { align: 'left', color: C.gold }); words(ctx, 'electric push', X(24), V(wall(24)) - 14, { align: 'left', color: C.gold }); }
    if (blind) return;
    const T = (Q) => alphaDecay(all(s, Q)).logT;
    const Q = plotIn(B, right, { lo: 4, hi: 9.5 }, { lo: -11, hi: 23 }, pad);
    axes(Q, { xLabel: small ? 'Energy Q, MeV' : 'Energy set free Q, MeV', yLabel: small ? 'log₁₀ of T½, s' : 'log₁₀ of the half-life in seconds' });
    line(Q, samples(T, 4, 9.5, 80).filter(([, y]) => y > -11 && y < 23), { color: C.teal, width: 2.4 });
    for (const [name, q, t] of KNOWN[s.Zd] || []) {
      const [x, y] = [Q.X(q), Q.Y(Math.log10(t))];
      ctx.fillStyle = C.pink; ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x + 6, y); ctx.lineTo(x, y + 6); ctx.lineTo(x - 6, y); ctx.fill();
      if (!small && Math.abs(q - 5.215) > 0.01) words(ctx, name, x + 12, y - 10, { color: C.pink, align: 'left' });
    }
    bead(ctx, Q.X(s.Q), Q.Y(c.logT));
    grip.list.push({ x: Q.X(s.Q), y: Q.Y(c.logT), r: 40, move: (st, x) => set(st, Q.X.invert(x)) });
  },
  law: () => [String.raw`P\approx e^{-G},\quad G=\frac2\hbar\int_R^b\sqrt{2m(V-Q)}\,dr`, String.raw`T_{1/2}=\frac{\ln2}{f\,e^{-G}}`],
  live: (s, c) => [['Half-life', span(c.logT)], ['Chance at each try', `${f3(10 ** (c.logP - Math.floor(c.logP)))} × ${raise(Math.floor(c.logP))}`], ['Exponent G', f3(c.G)], ['Tries each second', f3(c.tries)], ['Wall ends at b', `${f3(c.far)} fm`]],
  coach(s, c) {
    if (c.G < 40) return { title: 'Gone in a blink', body: 'A higher level meets a thinner wall. The particle still fails to get out most of the time, but it tries about 10²¹ times each second.' };
    if (s.Zd === 82 && s.Q < 5.7) return { title: 'A miss', body: 'The diamonds stand above the curve. Polonium-210 lives about 40 times longer than the model says. The model takes the alpha particle as ready made, and here it forms less easily.' };
    return { title: 'A long wait', body: 'The particle strikes the wall about 10²¹ times each second and almost always fails. The thickness of the wall sits in an exponent, and so does its height.' };
  },
});

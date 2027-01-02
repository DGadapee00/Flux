/** A spin in a magnetic field circles the field. Tip it and time it. */
import { GAMMA, anglesOf, arrowOf, precess, size2, spinor, splitting, turnBySteps } from '@flux/subjects/physics/qm-spin.js';
import { axes, begin, line, plotIn } from './diagram.js';
import { C, alpha, bead, clamp, cut, f3, grips, halves, makeLab, pc, samples, stroke, tight, words } from './kit.js';
import { ball, pointer, sphereIn, trail } from './sphere.js';

const grip = grips();
const R = Math.PI / 180;
const SLIDERS = [
  { key: 't', label: 'Time, turns of a 1 T field', min: 0, max: 3, step: 0.01 },
  { key: 'theta', label: 'Angle from the field, degrees', min: 0, max: 180, step: 1 },
  { key: 'B', label: 'Magnetic field, T', min: 0.1, max: 3, step: 0.01 },
];
/** Frequencies and times come in GHz and ns for the electron, and in MHz and µs for the proton. */
const KIND = { e: { way: 1, f: 'GHz', t: 'ns', name: 'electron' }, p: { way: -1, f: 'MHz', t: 'µs', name: 'proton' } };
export default makeLab({
  id: 'bloch', exam: 'u4', title: 'A spin that circles',
  hint: 'Drag the tip of the arrow to start the spin elsewhere. Press Play, or drag the dot on the curve.',
  sliders: SLIDERS,
  clock: { end: 3, rate: 0.35 },
  extra: { t: 0, phi: 0, who: 'e' },
  scenarios: [
    { id: 'base', name: 'An electron, tipped to 90°', theta: 90, phi: 0, B: 1, who: 'e' },
    { id: 'tilt', name: 'An electron, tipped to 40°', theta: 40, phi: 0, B: 1, who: 'e' },
    { id: 'mri', name: 'A proton in a 1.5 T scanner', theta: 90, phi: 0, B: 1.5, who: 'p' },
  ],
  compute(s) {
    const k = KIND[s.who];
    const f = GAMMA[s.who] * s.B;
    const time = s.t / GAMMA[s.who];
    const p = precess({ theta: s.theta * R, phi: s.phi * R, f, t: time, way: k.way });
    return { ...p, f, time, period: 1 / f, levels: s.who === 'e' ? splitting(f) : splitting(f) / 1000, k, gap: 0 };
  },
  verify(s, c) {
    const e = turnBySteps(spinor(s.theta * R, s.phi * R), [0, 0, c.k.way * 2 * Math.PI * c.f], c.time, 3000);
    const a = arrowOf(e);
    return Math.max(...a.map((x, i) => Math.abs(x - c.arrow[i])), Math.abs(size2(e[0]) - c.plusZ));
  },
  grip,
  predictions: [
    { id: 'bloch-field', scenario: 'base', ask: 'Double the field. By what factor does the time for one turn change?', apply(s) { s.B = 2; }, watch: [{ id: 'T', label: 'The time for a turn', get: (c) => c.period }], mode: 'factor', factors: [2, 1, 0.5, 0.25], expect: { T: 0.5 }, why: 'The gap between the two levels doubles, and the phase between them turns at gap/ħ.' },
    { id: 'bloch-tilt', scenario: 'base', ask: 'Tip the spin to 40° from the field in place of 90°. What happens to the time for one turn?', apply(s) { s.theta = 40; }, watch: [{ id: 'T', label: 'The time for a turn', get: (c) => c.period }], mode: 'dir', expect: { T: 'same' }, why: 'The rate depends on the gap between the levels. The tilt only sets how much of each level is in the mix.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const small = tight(free);
    const [left, right] = halves(free, 0.56);
    const V = sphereIn(cut(left, 6, small ? 10 : 20, 6, 8));
    ball(ctx, V, { names: ['B', ''] });
    const th = s.theta * R;
    if (!blind) trail(ctx, V, Array.from({ length: 121 }, (_, i) => { const a = (i / 120) * 2 * Math.PI; return [Math.sin(th) * Math.cos(a), Math.sin(th) * Math.sin(a), Math.cos(th)]; }), C.teal, 1.8);
    const now = blind ? [Math.sin(th) * Math.cos(s.phi * R), Math.sin(th) * Math.sin(s.phi * R), Math.cos(th)] : c.arrow;
    const [x, y, d] = pointer(ctx, V, now, C.blue, 3.5);
    bead(ctx, x, y);
    grip.put({ x, y, r: 40, move: (st, px, py) => { const a = anglesOf(V.back(px, py, d)); st.theta = Math.round(a.theta / R); st.phi = a.phi / R - c.k.way * 360 * st.t * st.B; if (st.show) st.show.play = false; } });
    if (blind) return;
    const end = 3 / GAMMA[s.who];
    const Q = plotIn(B, right, { lo: 0, hi: end * 1000 }, { lo: 0, hi: 1.05 }, { left: 40, right: 14, top: 34, bottom: 40 });
    const unit = s.who === 'e' ? 'ps' : 'ns';
    axes(Q, { xLabel: `Time, ${unit}`, yLabel: small ? 'Chance of + along x' : 'Chance of + if you measure along x' });
    line(Q, samples((t) => precess({ theta: th, phi: s.phi * R, f: c.f, t: t / 1000, way: c.k.way }).plusX, 0, end * 1000, 260), { color: C.teal, width: 2.3 });
    stroke(ctx, [[Q.box.x0, Q.Y(c.plusZ)], [Q.box.x1, Q.Y(c.plusZ)]], alpha(C.pink, 0.9), { width: 1.6, dash: [5, 4] });
    if (!small) words(ctx, 'dashed: along the field', Q.box.x1, Q.box.y0 - 8, { color: C.pink, align: 'right' });
    bead(ctx, Q.X(c.time * 1000), Q.Y(c.plusX));
    grip.list.push({ x: Q.X(c.time * 1000), y: Q.Y(c.plusX), r: 38, move: (st, px) => { st.t = clamp((Q.X.invert(px) / 1000) * GAMMA[st.who], 0, 3); if (st.show) st.show.play = false; } });
  },
  law: () => [String.raw`\omega=\frac{E_+-E_-}{\hbar}=\gamma B`, String.raw`P(+x)=\tfrac12(1+\sin\theta\cos\omega t)`],
  live: (s, c) => [['Turns', `${f3(c.f)} ${c.k.f}`], ['Time for one turn', `${f3(c.period * 1000)} ${s.who === 'e' ? 'ps' : 'ns'}`], ['Gap between the levels', `${f3(c.levels)} µeV`], ['Chance of + along x now', pc(c.plusX)], ['Chance of + along the field', pc(c.plusZ)]],
  coach(s) {
    if (s.theta < 4 || s.theta > 176) return { title: 'A state that stands still', body: 'Along the field the spin is in one energy state. One state alone does not change.' };
    if (s.who === 'p') return { title: 'How a scanner listens', body: 'The protons of your body circle together at 63.9 MHz in a 1.5 T magnet. A coil picks up that note. A proton circles the other way from an electron, because its moment points along its spin.' };
    return { title: 'Two levels, one clock', body: 'Tipped, the spin is a mix of up and down along the field. The phase between the two turns, and the arrow goes round. Its height never changes.' };
  },
});

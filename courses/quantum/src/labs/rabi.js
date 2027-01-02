/** Push a two-level system at the right frequency and it flips, and flips back. */
import { arrowOf, rabi, rabiArrow, size2, turnBySteps } from '@flux/subjects/physics/qm-spin.js';
import { axes, begin, line, plotIn } from './diagram.js';
import { C, alpha, bead, clamp, cut, f3, grips, halves, makeLab, pc, samples, stroke, tight, words } from './kit.js';
import { ball, pointer, sphereIn, trail } from './sphere.js';

const grip = grips();
const SLIDERS = [
  { key: 't', label: 'Length of the pulse, µs', min: 0, max: 4, step: 0.005 },
  { key: 'f', label: 'Strength of the drive, MHz', min: 0.1, max: 1.5, step: 0.01 },
  { key: 'd', label: 'Detuning, MHz', min: -2, max: 2, step: 0.01 },
];
export default makeLab({
  id: 'rabi', exam: 'u4', title: 'Flip a spin',
  hint: 'Drag the dot along the curve to set how long the pulse lasts. Drag the gold arrow to detune the drive.',
  sliders: SLIDERS,
  clock: { end: 4, rate: 0.45 },
  scenarios: [
    { id: 'base', name: 'On resonance, half a flip', f: 0.5, d: 0, t: 0.5 },
    { id: 'pi', name: 'A full flip', f: 0.5, d: 0, t: 1 },
    { id: 'off', name: 'Off resonance', f: 0.5, d: 0.8, t: 0.53 },
  ],
  compute(s) { const r = rabi(s); return { ...r, arrow: rabiArrow(s), gap: 0 }; },
  verify(s, c) { const e = turnBySteps([[0, 0], [1, 0]], [2 * Math.PI * s.f, 0, 2 * Math.PI * s.d], s.t, 3000); return Math.max(Math.abs(size2(e[0]) - c.flip), ...arrowOf(e).map((x, i) => Math.abs(x - c.arrow[i]))); },
  grip,
  predictions: [
    { id: 'rabi-strong', scenario: 'pi', ask: 'On resonance, a pulse of 1 µs flips the spin fully. Keep its length and make the drive twice as strong. What happens to the chance of finding it flipped?', apply(s) { s.f = 1; }, watch: [{ id: 'p', label: 'The chance of a flip', get: (c) => c.flip }], mode: 'dir', expect: { p: 'smaller' }, why: 'Twice the drive turns it twice as fast, so it goes up and comes all the way back down.' },
    { id: 'rabi-detune', scenario: 'base', ask: 'Detune the drive by 1 MHz, twice its strength. What happens to the highest chance it ever reaches?', apply(s) { s.d = 1; }, watch: [{ id: 'm', label: 'The highest chance', get: (c) => c.top }], mode: 'dir', expect: { m: 'smaller' }, why: 'The arrow now turns about a tilted axis, so it never reaches the top. The best is f²/(f² + δ²), here one in five.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const small = tight(free);
    const [left, right] = halves(free, 0.56);
    const V = sphereIn(cut(left, 6, small ? 10 : 20, 6, 8));
    ball(ctx, V, { names: ['upper', 'lower'] });
    const w = Math.hypot(s.f, s.d);
    const axis = [s.f / w, 0, s.d / w];
    const [ax, ay] = pointer(ctx, V, axis, C.gold, 2.5, 0.8);
    bead(ctx, ax, ay, 6);
    const tune = { x: ax, y: ay, r: 32, move: (st, px, py) => { const v = V.back(px, py, 1); st.d = Math.round(clamp((st.f * v[2]) / Math.max(0.05, Math.hypot(v[0], v[1])), -2, 2) * 100) / 100; } };
    if (blind) { pointer(ctx, V, [0, 0, -1], C.blue, 3.5); grip.put(tune); return; }
    trail(ctx, V, Array.from({ length: 161 }, (_, i) => rabiArrow({ f: s.f, d: s.d, t: (i / 160) * c.period })), C.teal, 1.8);
    pointer(ctx, V, c.arrow, C.blue, 3.5);
    const Q = plotIn(B, right, { lo: 0, hi: 4 }, { lo: 0, hi: 1.05 }, { left: 40, right: 14, top: 34, bottom: 40 });
    axes(Q, { xLabel: small ? 'Pulse, µs' : 'Length of the pulse, µs', yLabel: small ? 'Chance of a flip' : 'Chance of finding it in the upper state' });
    if (c.top < 0.995) stroke(ctx, [[Q.box.x0, Q.Y(c.top)], [Q.box.x1, Q.Y(c.top)]], alpha(C.text, 0.5), { width: 1, dash: [4, 4] });
    line(Q, samples((t) => rabi({ f: s.f, d: s.d, t }).flip, 0, 4, 500), { color: C.teal, width: 2.3 });
    bead(ctx, Q.X(s.t), Q.Y(c.flip));
    grip.put({ x: Q.X(s.t), y: Q.Y(c.flip), r: 42, move: (st, px) => { st.t = Math.round(clamp(Q.X.invert(px), 0, 4) * 200) / 200; if (st.show) st.show.play = false; } }, tune);
    if (!small) words(ctx, `flipped ${pc(c.flip)}`, Q.box.x1, Q.box.y0 - 8, { color: C.teal, bold: true, align: 'right' });
  },
  law: () => [String.raw`P=\frac{f^2}{f^2+\delta^2}\,\sin^2(\pi f't)`, String.raw`f'=\sqrt{f^2+\delta^2}`],
  live: (s, c) => [['Found in the upper state', pc(c.flip)], ['Highest chance ever', pc(c.top)], ['Turning rate f′', `${f3(c.full)} MHz`], ['Full flip on resonance takes', `${f3(c.pi)} µs`]],
  coach(s, c) {
    if (Math.abs(s.d) < 0.02 && c.flip > 0.98) return { title: 'A full flip', body: 'This is called a π pulse: half a turn on the sphere. It swaps the two states for sure.' };
    if (Math.abs(s.d) < 0.02) return { title: 'On resonance', body: 'The drive matches the gap, so each push adds to the last. The arrow swings through the top and back without end.' };
    return { title: 'Out of step', body: 'The pushes drift out of step with the spin. The arrow circles a tilted axis, faster, and never gets to the top.' };
  },
});

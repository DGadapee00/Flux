/** One electron, as a packet, meets a barrier. Part of the wave goes on and part comes back. */
import { collide, passBySum, waveNumber } from '@flux/subjects/physics/qm-scatter.js';
import { axes, begin, line, plotIn } from './diagram.js';
import { C, alpha, bead, clamp, f3, grips, halves, makeLab, pc, stroke, tight, words } from './kit.js';

const grip = grips();
const SLIDERS = [
  { key: 't', label: 'Time, share of the run', min: 0, max: 1, step: 0.01 },
  { key: 'E', label: 'Mean energy, eV', min: 2, max: 10, step: 0.1 },
  { key: 'V', label: 'Height of the barrier, eV', min: 0, max: 12, step: 0.1 },
  { key: 'w', label: 'Width of the barrier, nm', min: 0.05, max: 1, step: 0.01 },
  { key: 'sigma', label: 'Starting spread, nm', min: 0.6, max: 1.5, step: 0.05 },
];
const whole = (p) => `${Math.round(100 * p)}%`;
const held = new Map();
const solve = (s) => {
  const key = [s.E, s.V, s.w, s.sigma].map((x) => x.toFixed(3)).join('|');
  if (!held.has(key)) { if (held.size > 8) held.delete(held.keys().next().value); held.set(key, collide({ ...s, n: 1800, steps: 720 })); }
  return held.get(key);
};
export default makeLab({
  id: 'hit', exam: 'u3', title: 'One electron hits',
  hint: 'Press Play, or drag the yellow dot along the time line. Drag the corner of the barrier.',
  sliders: SLIDERS,
  clock: { end: 1, rate: 0.16 },
  extra: { t: 0 },
  scenarios: [
    { id: 'base', name: 'Close to an even split', E: 5, V: 6, w: 0.15, sigma: 1 },
    { id: 'over', name: 'Over the top', E: 7, V: 5, w: 0.4, sigma: 1 },
    { id: 'wall', name: 'A wall it cannot pass', E: 5, V: 12, w: 1, sigma: 1 },
  ],
  compute(s) {
    const r = solve(s);
    const frame = clamp(Math.round(s.t * (r.shots.length - 1)), 0, r.shots.length - 1);
    const d = r.shots[frame];
    return { k: waveNumber(s.E), end: r.end, past: r.past, now: { right: r.share(d, s.w, 15), left: r.share(d, -15, 0) }, lost: r.lost, run: r, d, sum: null, gap: r.lost };
  },
  verify(s, c) { return Math.max(Math.abs(c.past - passBySum(s)), 1e3 * Math.abs(c.run.norm - 1)); },
  gapLimit: 0.02,
  slow: true,
  grip,
  predictions: [
    { id: 'hit-wide', scenario: 'base', ask: 'Make the barrier twice as wide, 0.3 nm. What happens to the share of the wave that ends up past it?', apply(s) { s.w = 0.3; }, watch: [{ id: 'p', label: 'The share past it', get: (c) => c.past }], mode: 'dir', expect: { p: 'smaller' }, why: 'Below the top the wave dies down inside. Twice the distance leaves less to come out on the far side.' },
    { id: 'hit-energy', scenario: 'base', ask: 'Raise the mean energy from 5 to 9 eV, above the 6 eV top. What happens to the share that is turned back?', apply(s) { s.E = 9; }, watch: [{ id: 'r', label: 'The share turned back', get: (c) => 1 - c.past }], mode: 'dir', expect: { r: 'smaller' }, why: 'The wave now waves inside the barrier too, and its wavelength changes less at the edges. A little still comes back.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const small = tight(free);
    const [left, right] = halves(free, 0.6);
    const pad = { left: 40, right: 14, top: 34, bottom: 40 };
    const P = plotIn(B, left, { lo: -9, hi: 9 }, { lo: 0, hi: 13.5 }, pad);
    axes(P, { xLabel: 'Position x, nm', yLabel: 'Energy, eV' });
    const { X, Y, box } = P;
    ctx.fillStyle = alpha(C.gold, 0.35);
    const [a, b] = [X(0), Math.max(X(0) + 2, X(s.w))];
    ctx.fillRect(a, Y(s.V), b - a, box.y1 - Y(s.V));
    stroke(ctx, [[a, box.y1], [a, Y(s.V)], [b, Y(s.V)], [b, box.y1]], C.gold, { width: 2.2 });
    bead(ctx, b, Y(s.V), 7);
    grip.put({ x: b, y: Y(s.V), r: 36, move: (st, x, y) => { st.V = Math.round(clamp(Y.invert(y), 0, 12) * 10) / 10; st.w = Math.round(clamp(st.w + (x - b) / 240, 0.05, 1) * 100) / 100; } });
    const show = blind ? c.run.shots[0] : c.d;
    const base = Y(s.E);
    const k = (small ? 42 : 90) / 0.42;
    const pts = [];
    const [i0, i1] = [Math.round((-9 - c.run.x0) / c.run.dx), Math.round((9 - c.run.x0) / c.run.dx)];
    for (let i = i0; i <= i1; i += 2) pts.push([X(c.run.x0 + i * c.run.dx), Math.max(box.y0, base - k * show[i])]);
    stroke(ctx, [[pts[0][0], base], ...pts, [pts.at(-1)[0], base]], C.teal, { width: 1.8, fill: alpha(C.teal, 0.35) });
    if (blind) return;
    const R = c.run;
    const Q = plotIn(B, right, { lo: 0, hi: R.end }, { lo: 0, hi: 1.05 }, pad);
    axes(Q, { xLabel: 'Time, fs', yLabel: small ? 'Share each side' : 'Chance of finding it on each side' });
    R.sides ??= R.shots.map((d, i) => [(i / (R.shots.length - 1)) * R.end, R.share(d, s.w, 15), R.share(d, -15, 0)]);
    line(Q, R.sides.map(([t, p]) => [t, p]), { color: C.teal, width: 2.4 });
    line(Q, R.sides.map(([t, , q]) => [t, q]), { color: C.pink, width: 2.4 });
    bead(ctx, Q.X(s.t * R.end), Q.Y(c.now.right));
    grip.list.push({ x: Q.X(s.t * R.end), y: Q.Y(c.now.right), r: 40, move: (st, x) => { st.t = clamp(Q.X.invert(x) / R.end, 0, 1); if (st.show) st.show.play = false; } });
    words(ctx, `before ${whole(c.now.left)}`, box.x0 + 4, box.y0 + 8, { color: C.pink, bold: true, align: 'left' });
    words(ctx, `past ${whole(c.now.right)}`, box.x1, box.y0 + 8, { color: C.teal, bold: true, align: 'right' });
  },
  law: () => [String.raw`i\hbar\,\frac{\partial\psi}{\partial t}=-\frac{\hbar^2}{2m}\frac{\partial^2\psi}{\partial x^2}+V\psi`, String.raw`P=\int|\phi(k)|^2\,T(k)\,dk`],
  live: (s, c) => [['Time', `${f3(s.t * c.end)} fs`], ['Past the barrier now', c.now.right < 1e-4 ? '0%' : pc(c.now.right)], ['Past it at the end', pc(c.past)], ['Turned back at the end', pc(1 - c.past)], ['All the chance together', pc(c.now.left + c.now.right + c.run.share(c.d, 0, s.w))]],
  coach(s, c) {
    if (s.t < 0.3) return { title: 'On its way', body: 'One electron, spread over a few nanometres. Press Play and watch it reach the barrier.' };
    if (s.t < 0.7) return { title: 'The collision', body: 'The ripples are the part coming back, laid over the part still arriving. The two interfere.' };
    return { title: 'One electron, two places it may be', body: `The wave has split, but the electron does not. A detector on the far side clicks in ${pc(c.past)} of the runs, and always for a whole electron.` };
  },
});

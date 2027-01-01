/** Hunt the energy. At most energies the wave blows up outside the well. Drag the energy until it dies away. */
import { finiteWell, missByShot, outside, trial } from '@flux/subjects/physics/qm-wells.js';
import { axes, begin, line, plotIn } from './diagram.js';
import { C, alpha, bead, clamp, f3, grips, halves, makeLab, pc, samples, stroke, tight, words } from './kit.js';

const grip = grips();
const SLIDERS = [
  { key: 'E', label: 'Energy tried, eV', min: 0.05, max: 19.9, step: 0.001 },
  { key: 'V0', label: 'Depth of the well, eV', min: 2, max: 20, step: 0.1 },
  { key: 'L', label: 'Width of the well, nm', min: 0.2, max: 1, step: 0.01 },
];
const under = (s) => { s.E = clamp(s.E, 0.02, s.V0 * 0.998); };
/** Snaps a dragged energy to a level when it is within half a percent of the depth. */
const snap = (s) => { for (const l of finiteWell(s).levels) if (Math.abs(l.E - s.E) < 0.006 * s.V0) s.E = l.E; };
export default makeLab({
  id: 'finite', exam: 'u2', title: 'Hunt the energy',
  hint: 'Drag the yellow energy line up and down until the wave dies away on the right.',
  sliders: SLIDERS,
  tidy: under,
  scenarios: [
    { id: 'base', name: 'A well 10 eV deep', V0: 10, L: 0.6, E: 1.6 },
    { id: 'first', name: 'The same well, on its lowest level', V0: 10, L: 0.6, E: 0.7 },
    { id: 'shallow', name: 'Shallow and narrow', V0: 2, L: 0.3, E: 0.5 },
    { id: 'deep', name: 'Deep and wide', V0: 20, L: 0.9, E: 3 },
  ].map((x) => (x.id === 'first' ? { ...x, E: finiteWell(x).levels[0].E } : x)),
  compute(raw) {
    const s = { ...raw, E: clamp(raw.E, 0.02, raw.V0 * 0.998) };
    const { levels, count } = finiteWell(s);
    const t = trial(s);
    const hit = levels.find((l) => Math.abs(l.E - s.E) < 1e-5 * s.V0) || null;
    return { E: s.E, levels, count, a: t.a, kap: t.kap, reach: 1 / t.kap, psi: t.psi, hit, out: hit ? outside(s, hit.n) : null, gap: 0 };
  },
  verify(s, c) { const big = Math.max(1, Math.abs(c.a)); return Math.max(Math.abs(missByShot({ V0: s.V0, L: s.L, E: c.E }) - c.a) / big, ...c.levels.filter((l) => l.kappa > 0.05).map((l) => Math.abs(missByShot({ V0: s.V0, L: s.L, E: l.E })))); },
  grip,
  predictions: [
    { id: 'finite-deeper', scenario: 'first', ask: 'The electron is on the lowest level of a 10 eV well. Make the well 20 eV deep and find the lowest level again. Where is it, counted from the floor?', apply(s) { s.V0 = 20; s.E = finiteWell(s).levels[0].E; }, watch: [{ id: 'E', label: 'The lowest level', get: (c) => c.levels[0].E }], mode: 'dir', expect: { E: 'bigger' }, why: 'Higher walls push the wave back out of the walls. It has less room, so its wavelength shrinks and its energy rises toward the box value.' },
    { id: 'finite-count', scenario: 'base', ask: 'Make the well half as wide, from 0.6 to 0.3 nm. What happens to the number of levels?', apply(s) { s.L = 0.3; }, watch: [{ id: 'n', label: 'The number of levels', get: (c) => c.count }], mode: 'dir', expect: { n: 'smaller' }, why: 'Each level needs about one more half wave inside. A narrow well runs out of room before the energy reaches the top.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const small = tight(free);
    const [left, right] = halves(free, 0.6);
    const pad = { left: 40, right: 12, top: 34, bottom: 40 };
    const P = plotIn(B, left, { lo: -0.9, hi: 0.9 }, { lo: 0, hi: s.V0 * 1.25 }, pad);
    axes(P, { xLabel: 'Position x, nm', yLabel: 'Energy, eV' });
    const { X, Y, box } = P;
    const [a, b] = [X(-s.L / 2), X(s.L / 2)];
    ctx.fillStyle = alpha(C.gold, 0.16);
    ctx.fillRect(box.x0, Y(s.V0), a - box.x0, box.y1 - Y(s.V0));
    ctx.fillRect(b, Y(s.V0), box.x1 - b, box.y1 - Y(s.V0));
    stroke(ctx, [[box.x0, Y(s.V0)], [a, Y(s.V0)], [a, box.y1], [b, box.y1], [b, Y(s.V0)], [box.x1, Y(s.V0)]], C.gold, { width: 2.5 });
    const y = Y(c.E);
    bead(ctx, b, Y(s.V0), 6);
    const corner = { x: b, y: Y(s.V0), r: 30, move: (st, x, yy) => { st.L = Math.round(clamp(2 * X.invert(x), 0.2, 1) * 100) / 100; st.V0 = Math.round(clamp(Y.invert(yy), 2, 20) * 10) / 10; under(st); } };
    if (blind) { grip.put(corner); return; }
    stroke(ctx, [[box.x0, y], [box.x1, y]], alpha(C.yellow, 0.8), { width: 1.5 });
    // ψ drawn on its energy line, scaled by its size inside the well.
    const inner = samples(c.psi, -s.L / 2, s.L / 2, 60).reduce((m, [, v]) => Math.max(m, Math.abs(v)), 1e-9);
    const amp = (small ? 26 : 42) / inner;
    ctx.save();
    ctx.beginPath(); ctx.rect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0); ctx.clip();
    stroke(ctx, samples(c.psi, -0.9, 0.9, 400).map(([x, v]) => [X(x), clamp(y - amp * v, -4000, 4000)]), c.hit ? C.teal : C.blue, { width: 2.5 });
    ctx.restore();
    const hx = box.x0 + 22;
    bead(ctx, hx, y);
    grip.put({ x: hx, y, r: 40, move: (st, x, yy) => { st.E = Y.invert(yy); under(st); snap(st); } }, corner, { box: { x0: box.x0, x1: a - 10, y0: y - 18, y1: y + 18 }, move: (st, x, yy) => { st.E = Y.invert(yy); under(st); snap(st); } });
    words(ctx, c.hit ? `level ${c.hit.n}: it dies away` : 'blows up: not allowed', (box.x0 + box.x1) / 2, box.y0 - 9 + (small ? 18 : 0), { color: c.hit ? C.teal : C.red, bold: true });
    // How fast the growing part is, against energy.
    const squash = (v) => Math.sign(v) * Math.log10(1 + 8 * Math.abs(v)) / 2;
    const Q = plotIn(B, right, { lo: 0, hi: s.V0 }, { lo: -1, hi: 1 }, pad);
    axes(Q, { xLabel: 'Energy tried, eV', yLabel: small ? 'Growing part' : 'The growing part of ψ on the right', yTicks: false });
    stroke(ctx, [[Q.box.x0, Q.Y(0)], [Q.box.x1, Q.Y(0)]], C.axis, { width: 1 });
    line(Q, samples((E) => squash(trial({ ...s, E }).a), 0.004 * s.V0, 0.995 * s.V0, 300), { color: C.blue, width: 2 });
    bead(ctx, Q.X(c.E), Q.Y(clamp(squash(c.a), -1, 1)), 6);
    grip.list.push({ x: Q.X(c.E), y: Q.Y(clamp(squash(c.a), -1, 1)), r: 32, move: (st, x) => { st.E = Q.X.invert(x); under(st); snap(st); } });
  },
  law: () => [String.raw`-\frac{\hbar^2}{2m}\psi''+V\psi=E\psi`, String.raw`\kappa=\frac{\sqrt{2m(V_0-E)}}{\hbar}`],
  live: (s, c) => [['Energy tried', `${f3(c.E)} eV`], ['Levels that fit', String(c.count)], ['Reach into the walls 1/κ', `${f3(c.reach)} nm`], ['Found outside the well', c.hit ? pc(c.out) : 'only on a level']],
  coach(s, c) {
    if (c.hit) return { title: `Level ${c.hit.n}`, body: `The wave dies away on both sides, so its area is finite. The electron is found outside the walls ${pc(c.out)} of the time, where a ball could never be.` };
    return { title: 'One side always works', body: 'The wave was started so that it dies away on the left. On the right it grows, upward or downward. Between an up and a down there must be an energy where it does neither.' };
  },
});

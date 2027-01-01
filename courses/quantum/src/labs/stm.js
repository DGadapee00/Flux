/** A sharp tip crosses a row of atoms. The current falls tenfold for each ångström of height. */
import { tipCurrent, transmission, workKappa } from '@flux/subjects/physics/qm-scatter.js';
import { bisect } from '@flux/subjects/physics/qm-core.js';
import { axes, begin, line, plotIn } from './diagram.js';
import { C, alpha, bead, clamp, f3, grips, halves, makeLab, samples, stroke, tight, words } from './kit.js';

const grip = grips();
const SPACING = 0.29;
const ROWS = {
  flat: [[-4, 0], [-3, 0], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [3, 0], [4, 0]],
  gap: [[-4, 0], [-3, 0], [-2, 0], [-1, 0], [1, 0], [2, 0], [3, 0], [4, 0]],
  step: [[-4, 0.2], [-3, 0.2], [-2, 0.2], [-1, 0.2], [0, 0], [1, 0], [2, 0], [3, 0], [4, 0]],
};
const atomsOf = (row) => ROWS[row].map(([i, h]) => [i * SPACING, h]);
/** One nanoampere flows when the tip is 0.5 nm above a lone atom. */
const SET = 0.5;
const SLIDERS = [
  { key: 'x', label: 'Tip position, nm', min: -1, max: 1, step: 0.005 },
  { key: 'z', label: 'Tip height, nm', min: 0.4, max: 1, step: 0.002 },
  { key: 'phi', label: 'Work function, eV', min: 2, max: 6, step: 0.05 },
];
const nA = (i) => (i >= 1 ? `${f3(i)} nA` : i >= 1e-3 ? `${f3(i * 1e3)} pA` : `${f3(i * 1e6)} fA`);
const hold = (s, x, atoms) => bisect((z) => Math.log(tipCurrent({ x, z, atoms, kappa: workKappa(s.phi), z0: SET })), 0.2, 1.6, 50);
export default makeLab({
  id: 'stm', exam: 'u3', title: 'Feel a row of atoms',
  hint: 'Drag the tip across the atoms, and up and down. Keep the current at 1 nA and you trace the surface.',
  sliders: SLIDERS,
  extra: { row: 'flat' },
  scenarios: [
    { id: 'base', name: 'A clean row', row: 'flat', x: 0, z: 0.5, phi: 4.5 },
    { id: 'gap', name: 'One atom missing', row: 'gap', x: -0.58, z: 0.52, phi: 4.5 },
    { id: 'step', name: 'A step one layer high', row: 'step', x: -0.6, z: 0.75, phi: 4.5 },
  ],
  compute(s) {
    const kappa = workKappa(s.phi);
    const atoms = atomsOf(s.row);
    const I = tipCurrent({ x: s.x, z: s.z, atoms, kappa, z0: SET });
    return { kappa, atoms, I, per: Math.exp(0.2 * kappa), track: hold(s, s.x, atoms), gap: 0 };
  },
  verify(s, c) {
    // The same factor per 0.1 nm from the exact chance to pass a thick barrier, 5 eV electrons.
    const at = (w) => transmission({ E: 5, V: 5 + s.phi, w });
    const f = at(1.4) / at(1.5);
    return Math.max(Math.abs(f / c.per - 1), Math.abs(tipCurrent({ x: s.x, z: c.track, atoms: c.atoms, kappa: c.kappa, z0: SET }) - 1));
  },
  gapLimit: 1e-3,
  grip,
  predictions: [
    { id: 'stm-up', scenario: 'base', ask: 'Lift the tip by 0.1 nm, less than the size of one atom. By what factor does the current change?', apply(s) { s.z = 0.6; }, watch: [{ id: 'I', label: 'The current', get: (c) => c.I }], mode: 'factor', factors: [0.8, 0.5, 0.123], expect: { I: 0.123 }, why: 'The current goes as e^(−2κz), and κ is about 11 per nanometre. So 0.1 nm costs a factor near e^2.2, about nine. The neighbours help a little, so here it is eight.' },
    { id: 'stm-phi', scenario: 'base', ask: 'Use a metal that lets its electrons go more easily, with a work function of 2.5 eV in place of 4.5 eV. Is the current more or less touchy about height?', apply(s) { s.phi = 2.5; }, watch: [{ id: 'f', label: 'The factor per 0.1 nm', get: (c) => c.per }], mode: 'dir', expect: { f: 'smaller' }, why: 'The barrier is lower, so κ is smaller and the wave reaches farther. Height matters less.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const small = tight(free);
    const [left, right] = halves(free, 0.6);
    const pad = { left: 40, right: 14, top: 34, bottom: 40 };
    const P = plotIn(B, left, { lo: -1.1, hi: 1.1 }, { lo: -0.2, hi: 1.15 }, pad);
    axes(P, { xLabel: 'Position, nm', yLabel: 'Height, nm' });
    const { X, Y, box } = P;
    ctx.save();
    ctx.beginPath(); ctx.rect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0); ctx.clip();
    for (const [x, h] of c.atoms) {
      for (let y = h; y > -0.5; y -= 0.24) { ctx.beginPath(); ctx.ellipse(X(x), Y(y), X(0.14) - X(0), Y(0) - Y(0.14), 0, 0, 2 * Math.PI); ctx.fillStyle = alpha(C.gold, y === h ? 0.55 : 0.2); ctx.fill(); ctx.strokeStyle = alpha(C.gold, 0.9); ctx.lineWidth = 1.2; ctx.stroke(); }
    }
    if (!blind) stroke(ctx, samples((x) => hold(s, x, c.atoms), -1, 1, 90).map(([x, z]) => [X(x), Y(z)]), C.teal, { width: 2, dash: [5, 4] });
    const [tx, ty] = [X(s.x), Y(s.z)];
    const wide = small ? 20 : 34;
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx - wide, box.y0 - 4); ctx.lineTo(tx + wide, box.y0 - 4); ctx.closePath();
    ctx.fillStyle = alpha(C.text, 0.35); ctx.fill(); ctx.strokeStyle = C.text; ctx.lineWidth = 1.5; ctx.stroke();
    if (!blind) {
      // The stream of electrons: brighter for more current.
      const near = c.atoms.reduce((m, p) => (Math.hypot(p[0] - s.x, p[1] - s.z) < Math.hypot(m[0] - s.x, m[1] - s.z) ? p : m));
      stroke(ctx, [[tx, ty], [X(near[0]), Y(near[1] + 0.13)]], alpha(C.blue, clamp(0.9 + 0.25 * Math.log10(c.I), 0.12, 1)), { width: clamp(5 + 2 * Math.log10(c.I), 1, 8) });
    }
    ctx.restore();
    bead(ctx, tx, ty);
    grip.put({ x: tx, y: ty, r: 46, move: (st, x, y) => { st.x = Math.round(clamp(X.invert(x), -1, 1) * 200) / 200; st.z = Math.round(clamp(Y.invert(y), 0.4, 1) * 500) / 500; } });
    if (blind) return;
    words(ctx, nA(c.I), box.x1, box.y0 - 8, { color: C.blue, bold: true, align: 'right' });
    const top = Math.max(0.6, tipCurrent({ x: 0, z: s.z, atoms: atomsOf('flat'), kappa: c.kappa, z0: SET }) * 1.25, c.I * 1.1);
    const Q = plotIn(B, right, { lo: -1, hi: 1 }, { lo: 0, hi: top }, pad);
    axes(Q, { xLabel: 'Tip position, nm', yLabel: small ? 'Current, nA' : 'Current if you hold this height, nA' });
    line(Q, samples((x) => Math.min(top, tipCurrent({ x, z: s.z, atoms: c.atoms, kappa: c.kappa, z0: SET })), -1, 1, 240), { color: C.blue, width: 2.3 });
    bead(ctx, Q.X(s.x), Q.Y(c.I), 7);
    grip.list.push({ x: Q.X(s.x), y: Q.Y(c.I), r: 34, move: (st, x) => { st.x = Math.round(clamp(Q.X.invert(x), -1, 1) * 200) / 200; } });
  },
  law: () => [String.raw`I\propto e^{-2\kappa z}`, String.raw`\kappa=\sqrt{2m\phi}/\hbar`],
  live: (s, c) => [['Current', nA(c.I)], ['κ', `${f3(c.kappa)} per nm`], ['Factor for 0.1 nm of height', `× ${f3(c.per)}`], ['Height that gives 1 nA here', `${f3(c.track)} nm`]],
  coach(s, c) {
    if (Math.abs(Math.log(c.I)) < 0.25) return { title: 'On the track', body: 'This is how the microscope works. A motor keeps the current fixed, and the height of the tip draws the surface. The dashed line is that drawing.' };
    if (c.I > 1) return { title: 'Too close', body: 'The current is over the set value. The motor would pull the tip back.' };
    return { title: 'Too far', body: 'The electrons must cross more empty space, where their wave dies down. The motor would lower the tip.' };
  },
});

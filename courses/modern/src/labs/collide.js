/** Two particles as arrows of momentum and energy. Put tip to tail, they give the mass that a collision can make. */
import { merge } from '@flux/subjects/physics/modern-relativity.js';
import { lab } from './kit.js';
import { C, alpha, amount, bead, clamp, graph, max, path, shaft, snap, sqrt, words } from './paint.js';

const P0 = 0.938272;
const at = (m1, p1, m2, p2) => ({ m1, p1, m2, p2 });
const fit = (v) => [1.5, 3, 5, 9, 16, 30].find((x) => x >= v) || 30;
export default lab({
  id: 'collide', exam: 'u5', title: 'Making mass',
  hint: 'Drag the tip of either arrow. Each tip slides along its own curve, because its mass is fixed.',
  note: 'Across is momentum and up is energy, both in GeV. The thick arrow is the two put end to end.',
  controls: [
    { key: 'm1', label: 'Mass 1 (GeV/c²)', min: 0, max: 2, step: 0.01 },
    { key: 'p1', label: 'Momentum 1 (GeV/c)', min: -10, max: 10, step: 0.01 },
    { key: 'm2', label: 'Mass 2 (GeV/c²)', min: 0, max: 2, step: 0.01 },
    { key: 'p2', label: 'Momentum 2 (GeV/c)', min: -10, max: 10, step: 0.01 },
  ],
  scenarios: [
    { id: 'fixed', name: 'A proton beam on protons at rest', v: at(P0, 6.5006, P0, 0) },
    { id: 'head', name: 'Two proton beams, head on', v: at(P0, 1.6251, P0, -1.6251) },
    { id: 'lumps', name: 'Two lumps stick together', v: at(1, 0.75, 1, 0) },
    { id: 'photons', name: 'Two photons, and no mass at all', v: at(0, 1, 0, -1) },
  ],
  compute: merge,
  gap: 1e-6,
  predictions: [
    { id: 'collide-0', scenario: 'head', ask: 'The two beams meet head on. Stop one beam, so that it is a proton at rest. What happens to the mass the collision can make?', apply(s) { s.p2 = 0; }, watch: [{ id: 'M', label: 'Mass available', get: (c) => c.M }], expect: { M: 'smaller' }, why: 'Now there is momentum left over. The debris must carry it, so some of the energy stays as motion.' },
    { id: 'collide-1', scenario: 'photons', ask: 'Two photons meet head on, and the pair has a mass of 2 GeV. Turn one round, so that both fly the same way. Does the pair still have mass?', apply(s) { s.p2 = Math.abs(s.p2); s.p1 = Math.abs(s.p1); }, watch: [{ id: 'any', label: 'The pair has mass', get: (c) => c.M > 0.5 }], mode: 'bool', expect: { any: false }, why: 'Head on, the momenta cancel and all the energy is mass. Side by side, E = pc for the two together as well, so nothing is left over for mass.' },
  ],
  draw({ B, ctx, free, s, c, blind, hold }) {
    const R = fit(max(c.E * 1.06, Math.abs(c.p) * 1.1, Math.abs(s.p1) * 1.05, Math.abs(s.p2) * 1.05));
    const H = free.y1 - free.y0 - 70;
    const W = free.x1 - free.x0 - 60;
    const half = max(1, (W / H) * 0.5) * R;
    const P = graph(B, free, [-half, half], [0, R], { xl: 'momentum, GeV/c', yl: 'energy, GeV' });
    const { X, Y, box } = P;
    ctx.save();
    ctx.beginPath(); ctx.rect(box.x0, box.y0 - 2, box.x1 - box.x0, box.y1 - box.y0 + 4); ctx.clip();
    const line = (f, o) => path(ctx, Array.from({ length: 121 }, (_, i) => { const p = -half + (2 * half * i) / 120; return [X(p), Y(f(p))]; }), o);
    line((p) => Math.abs(p), { color: alpha(C.yellow, 0.5), dash: [5, 5], width: 1.5 });
    line((p) => sqrt(s.m1 ** 2 + p * p), { color: alpha(C.blue, 0.45), width: 1.5 });
    line((p) => sqrt(s.m2 ** 2 + p * p), { color: alpha(C.green, 0.45), width: 1.5 });
    if (!blind) line((p) => sqrt(c.M ** 2 + p * p), { color: alpha(C.pink, 0.6), width: 2 });
    ctx.restore();
    const o = [X(0), Y(0)];
    const a = [X(s.p1), Y(c.E1)];
    const b = [X(s.p2), Y(c.E2)];
    if (!blind) {
      const sum = [X(c.p), Y(c.E)];
      path(ctx, [a, sum], { color: alpha(C.green, 0.6), dash: [4, 4], width: 2 });
      path(ctx, [b, sum], { color: alpha(C.blue, 0.6), dash: [4, 4], width: 2 });
      shaft(ctx, ...o, ...sum, C.pink, 4);
      const m = [X(0), Y(c.M)];
      path(ctx, [[m[0] - 7, m[1]], [m[0] + 7, m[1]]], { color: C.pink, width: 3 });
      words(ctx, `mass ${amount(c.M)}`, m[0], max(m[1] - 20, P.box.y0 + 8), { color: C.pink, bold: true, edge: true });
    }
    shaft(ctx, ...o, ...a, C.blue, 3);
    shaft(ctx, ...o, ...b, C.green, 3);
    bead(ctx, ...a, 6);
    bead(ctx, ...b, 6);
    const near = Math.hypot(a[0] - b[0], a[1] - b[1]) < 24;
    words(ctx, '1', a[0] + (s.p1 >= s.p2 ? 17 : -17), a[1] + 4, { color: C.blue, bold: true, edge: true });
    words(ctx, '2', b[0] + (s.p1 >= s.p2 ? -17 : 17), b[1] + (near ? -14 : 4), { color: C.green, bold: true, edge: true });
    // Steps, and not places: the scale may change while an arrow is pulled.
    const pull = (st, key, { dx, last }) => { last.raw = clamp((last.raw ?? st[key]) + (X.invert(X(0) + dx)), -10, 10); st[key] = snap(last.raw, 0.01); };
    hold('tip1', ...a, (st, x, y, d) => pull(st, 'p1', d));
    hold('tip2', ...b, (st, x, y, d) => pull(st, 'p2', d));
  },
  law: () => [String.raw`E^2=(pc)^2+(mc^2)^2`, String.raw`Mc^2=\sqrt{E_{\text{all}}^2-(p_{\text{all}}c)^2}`],
  rows: (s, c) => [['Energies', `${amount(c.E1)} and ${amount(c.E2)} GeV`], ['Total energy', `${amount(c.E)} GeV`], ['Total momentum', `${amount(c.p)} GeV/c`], ['Mass of the pair', `${amount(c.M, 4)} GeV/c²`], ['Masses added', `${amount(c.plain, 4)} GeV/c²`]],
  cells: (s, c) => [['Total energy', `${amount(c.E)} GeV`], ['Total momentum', `${amount(c.p)} GeV/c`], ['Mass available', `${amount(c.M)} GeV`], ['New mass', `${amount(c.made)} GeV`]],
  coach(s, c) {
    if (Math.abs(c.p) < 0.01) return { title: 'Nothing wasted', body: 'The momenta cancel, so the sum points straight up. All the energy can become mass. This is why colliders use two beams.' };
    if (s.p2 === 0 && c.E > 5) return { title: 'How the antiproton was found', body: 'A beam on protons at rest needs 5.6 GeV of kinetic energy to make a proton and an antiproton. Two beams that meet need 0.94 GeV each.' };
    return { title: 'The pair weighs more than its parts', body: 'The sum lies on a higher curve than its parts. The energy of their motion toward each other counts as mass of the pair.' };
  },
});

/** One electron in a box with three sides. Stretch the box and watch shared levels come apart. */
import { box3, box3BySum, box3Levels } from '@flux/subjects/physics/qm-three.js';
import { HC, dice, gapOf } from '@flux/subjects/physics/qm-core.js';
import { axes, begin, plotIn } from './diagram.js';
import { C, alpha, bead, clamp, cut, f3, grips, halves, makeLab, stroke, tight, words } from './kit.js';

const grip = grips();
const SLIDERS = [
  { key: 'a', label: 'Length and depth a, nm', min: 1, max: 3, step: 0.05 },
  { key: 'c', label: 'Height c, nm', min: 1, max: 3, step: 0.05 },
  { key: 'nx', label: 'Half waves along x', min: 1, max: 3, step: 1 },
  { key: 'ny', label: 'Half waves along y', min: 1, max: 3, step: 1 },
  { key: 'nz', label: 'Half waves along z', min: 1, max: 3, step: 1 },
];
const key = (s) => [s.nx, s.ny, s.nz];
/** Places where the electron was caught, in parts of each side. The same list every time. */
function catches([nx, ny, nz], N) {
  const roll = dice(7);
  const one = (n) => { for (;;) { const x = roll(); if (roll() < Math.sin(n * Math.PI * x) ** 2) return x; } };
  return Array.from({ length: N }, () => [one(nx), one(ny), one(nz)]);
}
export default makeLab({
  id: 'box3', exam: 'u5', title: 'A box with three sides',
  hint: 'Drag the top of the box to stretch it. Press a level on the right to put the electron there.',
  sliders: SLIDERS,
  tidy: (s) => { for (const k of ['nx', 'ny', 'nz']) s[k] = Math.round(s[k]); },
  scenarios: [
    { id: 'base', name: 'A cube, lowest level', a: 2, c: 2, nx: 1, ny: 1, nz: 1 },
    { id: 'three', name: 'A cube, one of three', a: 2, c: 2, nx: 1, ny: 1, nz: 2 },
    { id: 'tall', name: 'Stretched upward', a: 2, c: 2.5, nx: 1, ny: 1, nz: 2 },
    { id: 'flat', name: 'A flat box', a: 3, c: 1, nx: 2, ny: 1, nz: 1 },
  ],
  compute(s) {
    const E = box3(key(s), s.a, s.c);
    const levels = box3Levels(s.a, s.c);
    const at = levels.findIndex((g) => g.states.some((n) => n.join() === key(s).join()));
    const ground = levels[0].E;
    return { E, levels, at, share: levels[at].states.length, ground, up: E - ground, light: E > ground * (1 + 1e-9) ? HC / (E - ground) : Infinity, next: levels[1].E - ground, gap: 0 };
  },
  verify: (s, c) => gapOf(c.E, box3BySum(key(s), s.a, s.c)),
  grip,
  predictions: [
    { id: 'box3-size', scenario: 'base', ask: 'Make every side half as long again, 3 nm in place of 2 nm. By what factor does the lowest energy change?', apply(s) { s.a = 3; s.c = 3; }, watch: [{ id: 'E', label: 'The energy', get: (c) => c.E }], mode: 'factor', factors: [1, 0.667, 0.444, 0.296], expect: { E: 0.444 }, why: 'Each direction gives n²/L². All three sides grow by 1.5, so all three parts shrink by 1.5² = 2.25. The sum does too.' },
    { id: 'box3-split', scenario: 'three', ask: 'Three states share this level. Stretch the height to 2.5 nm. How many states share the electron’s level now?', apply(s) { s.c = 2.5; }, watch: [{ id: 'g', label: 'States at this level', get: (c) => c.share }], mode: 'dir', expect: { g: 'smaller' }, why: 'The three were equal because the sides were equal. Now z is not like x and y. The state with two half waves along z drops away alone.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const small = tight(free);
    const [left, right] = halves(free, small ? 0.5 : 0.52);
    const V = cut(left, 8, small ? 12 : 24, 8, small ? 20 : 26);
    const k = Math.min((V.x1 - V.x0) / 5.4, (V.y1 - V.y0) / 4.7);
    const [cx, base] = [(V.x0 + V.x1) / 2, (V.y0 + V.y1) / 2 + 1.55 * k];
    // x runs down and to the right, y up and to the right, z straight up.
    const at = (x, y, z) => [cx + k * 0.87 * (x - s.a / 2 + (y - s.a / 2)), base + k * 0.28 * (x - y) - k * z];
    const edge = (p, q, color, o) => stroke(ctx, [at(...p), at(...q)], color, o);
    const { a, c: h } = s;
    const faint = { width: 1.2, dash: [4, 4] };
    edge([0, a, 0], [0, 0, 0], alpha(C.gold, 0.5), { width: 1.6 });
    edge([0, a, 0], [a, a, 0], alpha(C.gold, 0.5), faint); edge([0, a, 0], [0, a, h], alpha(C.gold, 0.5), faint);
    if (!blind) for (const [x, y, z] of catches(key(s), small ? 420 : 900)) { const [px, py] = at(x * a, y * a, z * h); ctx.fillStyle = alpha(C.teal, 0.75); ctx.fillRect(px - 1, py - 1, 2, 2); }
    const solid = { width: 2 };
    for (const [p, q] of [[[0, 0, 0], [a, 0, 0]], [[a, 0, 0], [a, a, 0]], [[0, 0, 0], [0, 0, h]], [[a, 0, 0], [a, 0, h]], [[a, a, 0], [a, a, h]], [[0, 0, h], [a, 0, h]], [[a, 0, h], [a, a, h]], [[a, a, h], [0, a, h]], [[0, a, h], [0, 0, h]]]) edge(p, q, C.gold, solid);
    const top = at(a / 2, a / 2, h);
    bead(ctx, ...top);
    const mid = at(a / 2, 0, 0);
    words(ctx, 'x', mid[0] - 8, mid[1] + 13, { color: C.text });
    const side = at(a, a / 2, 0);
    words(ctx, 'y', side[0] + 10, side[1] + 11, { color: C.text });
    const up = at(0, 0, h / 2);
    words(ctx, 'z', up[0] - 11, up[1], { color: C.text });
    const pull = { x: top[0], y: top[1], r: 40, move: (st, x, y) => { st.c = Math.round(clamp((base - y) / k, 1, 3) * 20) / 20; } };
    grip.put(pull);
    if (blind) return;
    const most = Math.max(c.E * 1.2, c.ground * 4.4);
    const Q = plotIn(B, right, { lo: 0, hi: 6 }, { lo: 0, hi: most }, { left: 42, right: 14, top: 34, bottom: 34 });
    axes(Q, { xLabel: small ? 'States' : 'Each dash is one state', yLabel: small ? 'E, eV' : 'Energy, eV', xTicks: false });
    const spots = [];
    for (const g of c.levels) {
      if (g.E > most) continue;
      const y = Q.Y(g.E);
      g.states.forEach((n, i) => {
        const mine = n.join() === key(s).join();
        stroke(ctx, [[Q.X(i + 0.14), y], [Q.X(i + 0.86), y]], mine ? C.yellow : alpha(C.text, 0.65), { width: mine ? 3.5 : 2 });
        if (mine) bead(ctx, Q.X(i + 0.5), y, 5);
        spots.push({ x: Q.X(i + 0.5), y, n });
      });
    }
    grip.list.push({ box: Q.box, move: (st, x, y) => { const d = (p) => Math.hypot((p.x - x) / 3, p.y - y); const p = spots.reduce((u, v) => (d(v) < d(u) ? v : u)); [st.nx, st.ny, st.nz] = p.n; } });
    words(ctx, `(${key(s).join(', ')}): ${f3(c.E)} eV`, Q.box.x1, Q.box.y0 - 12, { color: C.yellow, align: 'right', bold: true });
  },
  law: () => [String.raw`\psi=\sqrt{\tfrac{8}{a^2c}}\,\sin\tfrac{n_x\pi x}{a}\sin\tfrac{n_y\pi y}{a}\sin\tfrac{n_z\pi z}{c}`, String.raw`E=\frac{\pi^2\hbar^2}{2m}\left(\frac{n_x^2+n_y^2}{a^2}+\frac{n_z^2}{c^2}\right)`],
  live: (s, c) => [['Energy', `${f3(c.E)} eV`], ['States at this level', String(c.share)], ['Above the lowest level', `${f3(c.up)} eV`], ['First step up', `${f3(c.next)} eV`]],
  coach(s, c) {
    if (Math.abs(s.a - s.c) < 1e-9) return c.share === 1 ? { title: 'One state, one energy', body: 'The same count along each side leaves nothing to swap. Pick the next level up and see three dashes.' } : { title: 'Equal sides, shared levels', body: 'Swap the counts among x, y and z and the energy is the same. A level with more than one state is degenerate.' };
    return { title: 'The sharing breaks', body: 'With z unlike x and y, a wave along z has its own energy. States that only swap x and y still share, because those sides are still equal.' };
  },
});

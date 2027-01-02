/** Hydrogen. A slice through the cloud beside the chance at each distance. */
import { bohrEnergy, inside, meanRadius, orbital, peak, radialByIntegral, shell } from '@flux/subjects/physics/qm-three.js';
import { gapOf } from '@flux/subjects/physics/qm-core.js';
import { axes, begin, fillUnder, line, plotIn } from './diagram.js';
import { C, alpha, bead, clamp, f3, grips, halves, heat, makeLab, pc, samples, stroke, tight, words } from './kit.js';

const grip = grips();
const SLIDERS = [
  { key: 'n', label: 'Level n', min: 1, max: 4, step: 1 },
  { key: 'l', label: 'Total turning ℓ', min: 0, max: 3, step: 1 },
  { key: 'm', label: 'Turning about z, |m|', min: 0, max: 3, step: 1 },
  { key: 'Z', label: 'Charge of the nucleus Z', min: 1, max: 3, step: 1 },
  { key: 'r', label: 'Radius of the sphere, nm', min: 0, max: 2, step: 0.001 },
];
const NAMES = 'spdf';
const view = (s) => [0, 0.26, 0.68, 1.3, 2.1][s.n] / s.Z;
export default makeLab({
  id: 'orbital', exam: 'u5', title: 'Inside hydrogen',
  hint: 'Drag the yellow circle. The shaded area is the chance of finding the electron inside that sphere.',
  sliders: SLIDERS, gapLimit: 1e-3,
  tidy: (s) => { for (const k of ['n', 'l', 'm', 'Z']) s[k] = Math.round(s[k]); s.l = clamp(s.l, 0, s.n - 1); s.m = clamp(s.m, 0, s.l); },
  scenarios: [
    { id: 'base', name: '1s, the lowest state', n: 1, l: 0, m: 0, Z: 1, r: 0.0529 },
    { id: 's2', name: '2s, a shell in a shell', n: 2, l: 0, m: 0, Z: 1, r: 0.106 },
    { id: 'p2', name: '2p, along z', n: 2, l: 1, m: 0, Z: 1, r: 0.212 },
    { id: 'd3', name: '3d, a ring', n: 3, l: 2, m: 2, Z: 1, r: 0.476 },
    { id: 'helium', name: 'He⁺, twice the charge', n: 1, l: 0, m: 0, Z: 2, r: 0.0529 },
  ],
  compute(s) {
    const l = clamp(s.l, 0, s.n - 1);
    return { l, E: bohrEnergy(s.n, s.Z), mean: meanRadius(s.n, l, s.Z), peak: peak(s.n, l, s.Z), P: inside(s.n, l, s.Z, s.r), rings: s.n - l - 1, gap: 0 };
  },
  verify(s, c) {
    const i = radialByIntegral(s.n, c.l, s.Z);
    const P = shell(s.n, c.l, s.Z);
    let out = 0;
    const end = s.r + 7 / s.Z;
    for (let k = 0; k < 20000; k++) out += P(s.r + ((k + 0.5) / 20000) * (end - s.r)) * ((end - s.r) / 20000);
    return Math.max(gapOf(i.mean, c.mean), gapOf(i.E, c.E), Math.abs(1 - out - c.P));
  },
  grip,
  predictions: [
    { id: 'orbital-charge', scenario: 'base', ask: 'Swap the proton for a helium nucleus, with twice the charge. By what factor does the average distance change?', apply(s) { s.Z = 2; }, watch: [{ id: 'r', label: 'The average distance', get: (c) => c.mean }], mode: 'factor', factors: [2, 1, 0.5, 0.25], expect: { r: 0.5 }, why: 'The size balances spread energy, 1/r², against pull, Z/r. The balance falls at a distance that goes as 1/Z.' },
    { id: 'orbital-turn', scenario: 's2', ask: 'Keep n = 2 and raise ℓ from 0 to 1. What happens to the energy?', apply(s) { s.l = 1; }, watch: [{ id: 'E', label: 'The energy', get: (c) => c.E }], mode: 'dir', expect: { E: 'same' }, why: 'In the pull of a bare nucleus the energy depends on n alone. The 2s and 2p clouds look different and share one level.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const small = tight(free);
    const [left, right] = halves(free, 0.56);
    const R = view(s);
    const pad = { left: 44, right: 12, top: 30, bottom: 40 };
    const [w, h] = [left.x1 - left.x0 - pad.left - pad.right, left.y1 - left.y0 - pad.top - pad.bottom];
    const k = Math.min(w, h) / (2 * R);
    const P = plotIn(B, left, { lo: -w / 2 / k, hi: w / 2 / k }, { lo: -h / 2 / k, hi: h / 2 / k }, pad);
    const { X, Y, box } = P;
    if (!blind) {
      const f = orbital(s.n, s.l, s.m, s.Z);
      let top = 0;
      const seen = (u, v) => f((u - 0.5) * (w / k), (v - 0.5) * (h / k));
      for (let i = 0; i < 60; i++) for (let j = 0; j < 60; j++) top = Math.max(top, seen((i + 0.5) / 60, (j + 0.5) / 60));
      heat(ctx, box, seen, (v) => alpha(C.teal, 0.95 * Math.min(1, v / top) ** 0.42), small ? 3 : 4);
    }
    axes(P, { xLabel: 'x, nm', yLabel: 'z, nm' });
    ctx.save();
    ctx.beginPath(); ctx.rect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0); ctx.clip();
    ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(X(0), Y(0), 3.5, 0, 7); ctx.fill();
    stroke(ctx, Array.from({ length: 97 }, (_, i) => { const a = (i / 96) * 2 * Math.PI; return [X(s.r * Math.cos(a)), Y(s.r * Math.sin(a))]; }), C.yellow, { width: 2 });
    ctx.restore();
    const set = (st, r) => { st.r = Math.round(clamp(r, 0, 2) * 1000) / 1000; };
    const shown = Math.min(s.r, R * 0.99) * Math.SQRT1_2;
    bead(ctx, X(shown), Y(shown));
    grip.put({ x: X(shown), y: Y(shown), r: 36, move: (st, x, y) => set(st, Math.hypot(X.invert(x), Y.invert(y))) });
    if (blind) return;
    const end = R * 1.25;
    const f = shell(s.n, s.l, s.Z);
    const pts = samples(f, 0, end, 260);
    const top = Math.max(...pts.map((p) => p[1]));
    const Q = plotIn(B, right, { lo: 0, hi: end }, { lo: 0, hi: top * 1.2 }, pad);
    axes(Q, { xLabel: small ? 'Distance r, nm' : 'Distance from the nucleus r, nm', yLabel: small ? 'P(r), per nm' : 'Chance per nm of distance P(r)' });
    const cutAt = Math.min(s.r, end);
    if (cutAt > 0) fillUnder(Q, samples(f, 0, cutAt, 160), alpha(C.teal, 0.4));
    line(Q, pts, { color: C.teal, width: 2.4 });
    stroke(ctx, [[Q.X(cutAt), Q.box.y0 + 12], [Q.X(cutAt), Q.box.y1]], C.yellow, { width: 2 });
    bead(ctx, Q.X(cutAt), Q.box.y0 + 12);
    grip.list.push({ box: { x0: Q.X(cutAt) - 24, x1: Q.X(cutAt) + 24, y0: Q.box.y0 - 10, y1: Q.box.y1 }, move: (st, x) => set(st, Q.X.invert(x)) }, { x: Q.X(cutAt), y: Q.box.y0 + 12, r: 30, move: (st, x) => set(st, Q.X.invert(x)) });
    if (!small) { const [mx, room] = [Q.X(c.mean), Math.abs(Q.X(c.mean) - Q.X(cutAt)) > 50]; stroke(ctx, [[mx, Q.box.y0 + 26], [mx, Q.box.y1]], C.pink, { width: 1.4, dash: [4, 4] }); if (room) words(ctx, 'average', mx, Q.box.y0 + 14, { color: C.pink }); }
    words(ctx, `${s.n}${NAMES[s.l]}: ${f3(c.E)} eV`, box.x1, box.y0 - 11, { color: C.yellow, align: 'right', bold: true });
  },
  law: () => [String.raw`E_n=-\frac{Z^2\,(13.6\ \mathrm{eV})}{n^2}`, String.raw`P(r)=r^2R_{n\ell}(r)^2`],
  live: (s, c) => [['Energy', `${f3(c.E)} eV`], ['Chance inside the sphere', pc(c.P)], ['Average distance', `${f3(c.mean)} nm`], ['Most likely distance', `${f3(c.peak)} nm`], ['Empty shells', String(c.rings)]],
  coach(s) {
    if (s.n === 1) return { title: 'Brightest is not likeliest', body: 'The cloud is densest at the nucleus. But a thin shell there holds almost no space. The likeliest distance is where density times 4πr² is greatest.' };
    if (s.l === s.n - 1) return { title: 'The roundest state of its level', body: 'The largest turning leaves no empty shells. The distance has one hump, at n² times the Bohr radius over Z. This is the closest thing to Bohr’s orbit.' };
    return { title: 'Empty shells', body: 'The function of distance crosses zero n − ℓ − 1 times. Each crossing is a sphere where the electron is never found.' };
  },
});

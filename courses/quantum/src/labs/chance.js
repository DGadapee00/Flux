/** Catch the electron. Drag two fences. The area between them is the chance, and repeated runs bear it out. */
import { SHAPES, chance, chanceBySum, detections } from '@flux/subjects/physics/qm-wave.js';
import { dice, gapOf } from '@flux/subjects/physics/qm-core.js';
import { axes, begin, fillUnder, line, plotIn } from './diagram.js';
import { C, alpha, bead, clamp, f3, grips, makeLab, pc, samples, tight, words } from './kit.js';

const grip = grips();
const SLIDERS = [
  { key: 'a', label: 'Left fence, nm', min: 0, max: 1, step: 0.01 },
  { key: 'b', label: 'Right fence, nm', min: 0, max: 1, step: 0.01 },
  { key: 'N', label: 'Number of runs', min: 1, max: 2000, step: 1 },
];
const TOP = { one: 2.6, two: 2.6, lean: 3.1, tail: 7.6 };
let cached = { key: '', at: [] };
const runs = (s) => {
  const key = `${s.shape}|${s.N}|${s.seed}`;
  if (cached.key !== key) cached = { key, at: detections(s.shape, Math.round(s.N), dice(91 + 7 * s.seed)) };
  return cached.at;
};

const lab = makeLab({
  id: 'chance', exam: 'u1', title: 'Catch the electron',
  hint: 'Drag a fence. The shaded area is the chance of finding the electron between them.',
  sliders: SLIDERS,
  extra: { seed: 1, N: 100 },
  scenarios: [
    { id: 'one', name: 'One hump', shape: 'one', a: 0.25, b: 0.5 },
    { id: 'two', name: 'Two humps', shape: 'two', a: 0.4, b: 0.6 },
    { id: 'lean', name: 'Leaning to the right', shape: 'lean', a: 0.5, b: 0.9 },
    { id: 'tail', name: 'A peak with two tails', shape: 'tail', a: 0.4, b: 0.6 },
  ],
  compute(s) {
    const c = chance(s);
    const at = runs(s);
    const inside = at.filter((x) => x > c.lo && x < c.hi).length;
    return { ...c, inside, share: inside / at.length, gap: 0 };
  },
  verify: (s, c) => (c.width < 1e-9 ? 0 : gapOf(c.P, chanceBySum(s))),
  grip,
  predictions: [
    { id: 'chance-node', scenario: 'two', ask: 'The fences stand around the middle, where this wave is zero. Slide them to 0.15 and 0.35 nm, the same width, around a hump. What happens to the chance?', apply(s) { s.a = 0.15; s.b = 0.35; }, watch: [{ id: 'P', label: 'The chance', get: (c) => c.P }], mode: 'dir', expect: { P: 'bigger' }, why: 'The chance is an area, width times height. The width is the same, and the density is much higher at the hump.' },
    { id: 'chance-mean', scenario: 'lean', ask: 'Move both fences. What happens to the average place where the electron is found?', apply(s) { s.a = 0.1; s.b = 0.4; }, watch: [{ id: 'm', label: 'The average position', get: (c) => c.mean }], mode: 'dir', expect: { m: 'same' }, why: 'The fences only ask a question about the state. The state, and its average, stay as they were.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const small = tight(free);
    const S = SHAPES[s.shape];
    const strip = small ? 34 : 90;
    const P = plotIn(B, { ...free, y1: free.y1 - strip }, { lo: 0, hi: 1 }, { lo: 0, hi: TOP[s.shape] }, { left: 46, right: 16, top: 34, bottom: 40 });
    axes(P, { xLabel: 'Position x, nm', yLabel: 'Probability density |ψ|², per nm' });
    const { X, Y, box } = P;
    const rho = samples((x) => S.psi(x) ** 2, 0, 1, 300);
    fillUnder(P, rho.filter(([x]) => x >= c.lo && x <= c.hi), alpha(C.teal, 0.4));
    line(P, rho, { color: C.teal, width: 2.5 });
    for (const x of [s.a, s.b]) { ctx.fillStyle = C.yellow; ctx.fillRect(X(x) - 1, box.y0, 2, box.y1 - box.y0); }
    bead(ctx, X(s.a), box.y0 + 14);
    bead(ctx, X(s.b), box.y0 + 14);
    const to = (key) => (st, x) => { st[key] = Math.round(clamp(X.invert(x), 0, 1) * 1000) / 1000; };
    grip.put({ x: X(s.a), y: box.y0 + 14, r: 30, move: to('a') }, { x: X(s.b), y: box.y0 + 14, r: 30, move: to('b') },
      { box: { x0: X(s.a) - 14, x1: X(s.a) + 14, y0: box.y0, y1: box.y1 }, move: to('a') }, { box: { x0: X(s.b) - 14, x1: X(s.b) + 14, y0: box.y0, y1: box.y1 }, move: to('b') });
    if (blind) return;
    const mid = clamp(X((c.lo + c.hi) / 2), box.x0 + 46, box.x1 - 46);
    words(ctx, `chance ${pc(c.P)}`, mid, box.y1 - 16, { color: C.text, bold: true });
    const y = free.y1 - strip + (small ? 14 : 34);
    const tall = small ? 9 : 16;
    for (const x of runs(s)) { ctx.fillStyle = alpha(x > c.lo && x < c.hi ? C.teal : C.muted, s.N > 400 ? 0.25 : 0.75); ctx.fillRect(X(clamp(x, 0, 1)) - 0.7, y - tall, 1.4, tall * 2); }
    words(ctx, `${s.N} runs: found between the fences ${c.inside} times, ${pc(c.share)}`, (box.x0 + box.x1) / 2, y + tall + 12, { color: C.muted });
    if (!small) words(ctx, 'Each mark is one run, one electron found once', (box.x0 + box.x1) / 2, y - tall - 12, { color: C.dim });
  },
  law: () => [String.raw`P(a,b)=\int_a^b|\psi|^2\,dx`, String.raw`\int_{-\infty}^{\infty}|\psi|^2\,dx=1`],
  live: (s, c) => [['Chance, from the area', pc(c.P)], ['Share of the runs', pc(c.share)], ['Average position', `${f3(c.mean)} nm`], ['Spread Δx', `${f3(c.spread)} nm`]],
  coach(s, c) {
    if (c.P > 0.999) return { title: 'It is somewhere', body: 'With the fences around everything the chance is 1. That is what normalizing ψ makes sure of.' };
    if (s.shape === 'two' && c.lo > 0.35 && c.hi < 0.65) return { title: 'The dead spot', body: 'ψ is zero in the middle, so the electron is hardly ever found there. Yet it is found on both sides.' };
    if (s.N < 30) return { title: 'A few runs say little', body: 'One run finds one electron in one place. Only many runs, each prepared the same way, show the density.' };
    return { title: 'Area, not height', body: 'The height of the curve is a chance per nanometre. Multiply it by a width to get a chance. Here that is the shaded area.' };
  },
});
const plain = lab.controls;
lab.controls = () => `${plain()}<button type="button" class="btn" id="chance-again">Run it all again</button>`;
const bindOld = lab.bind;
lab.bind = (api) => {
  bindOld(api);
  document.getElementById('chance-again')?.addEventListener('click', () => { api.slice().seed += 1; api.bump(false); });
};
export default lab;

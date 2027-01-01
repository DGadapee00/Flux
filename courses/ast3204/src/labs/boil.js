/** When a layer boils. The learner lifts a blob of gas and lets go. It sinks back, or it keeps going. */
import { FREE, lift, steepness, steepnessBySlab } from '@flux/subjects/physics/starcore.js';
import { C, amount, bead, begin, cells, chart, clamp, css, curve, dot, halves, kv, makeLab, near, onPress, press, quiet, shaft, tag, trace, words } from './kit.js';

/** Round values for each place, near those of models of these stars. */
const PLACES = {
  mid: { T: 3.9e6, P: 6.9e13, m: 0.94, L: 1, kappa: 0.8 },
  outer: { T: 1e6, P: 8.2e11, m: 1, L: 1, kappa: 8 },
  heavy: { T: 3.1e7, P: 3.6e15, m: 1, L: 5000, kappa: 0.035 },
};
const SLIDERS = [
  { key: 'h', label: 'Lift the blob (1 = the pressure falls to 37%)', min: 0, max: 1, step: 0.005 },
  { key: 'logK', label: 'Opacity (× this layer)', min: -1.2, max: 1.2, step: 0.01, log: true },
  { key: 'logL', label: 'Light to carry (× this layer)', min: -1.2, max: 1.2, step: 0.01, log: true },
];
const work = (s) => {
  const p = PLACES[s.place];
  const at = { ...p, kappa: p.kappa * 10 ** s.logK, L: p.L * 10 ** s.logL };
  const grad = steepness(at);
  const up = lift({ T: p.T, grad: Math.min(grad, 3), h: s.h });
  return { ...at, grad, shown: Math.min(grad, 3), ...up, boils: grad > FREE, gap: Math.max(up.gap, Math.abs(grad / steepnessBySlab(at) - 1)) };
};
const MK = (T) => `${amount(T / 1e6)} million K`;
let S = null;
let P = null;

export default makeLab({
  id: 'boil', exam: 'u6', title: 'When a layer boils',
  hint: 'Drag the blob up. Then press Let go.',
  gapLimit: 1e-4,
  sliders: SLIDERS,
  scenarios: [
    { id: 'mid', name: 'Halfway out in the Sun', place: 'mid', h: 0.4, logK: 0, logL: 0 },
    { id: 'outer', name: 'The Sun’s outer layers', place: 'outer', h: 0.15, logK: 0, logL: 0 },
    { id: 'heavy', name: 'The heart of a star of 10 Suns', place: 'heavy', h: 0.4, logK: 0, logL: 0 },
  ],
  extra: { v: 0 },
  buttons: press('star-drop', 'Let go'),
  tip: 'The blob swaps no heat with the gas around it. The surrounding gas is as steep as light alone would need.',
  wire(api) { onPress(api, 'star-drop', (s) => { const up = work(s).boils; if (quiet()) s.h = up ? 1 : 0; else { s.v = 0; if (s.h < 0.02) s.h = 0.02; s.anim = true; } }); },
  tick(dt, s) {
    const c = work(s);
    s.v += dt * (Math.sign(c.push) * Math.min(4, 9 * Math.abs(c.push)) - 1.6 * s.v);
    s.h += dt * s.v;
    if (s.h >= 1 || (s.h <= 0 && Math.abs(s.v) < 0.1)) { s.h = clamp(s.h, 0, 1); s.v = 0; s.anim = false; }
    if (s.h < 0) { s.h = 0; s.v = 0; s.anim = false; }
    return true;
  },
  compute: work,
  hand: {
    near: (s, x, y) => (!!S && Math.hypot(x - S.x, y - S.Y(s.h)) < S.r + 18) || (!!P && near(x, y, P.X(s.h), P.Y(P.now))),
    move(s, x, y) { s.anim = false; s.v = 0; s.h = clamp(P && x > S.right ? P.X.invert(x) : S.Y.invert(y), 0, 1); },
  },
  predictions: [
    { id: 'boil-opacity', scenario: 'mid', ask: 'Make the gas halfway out in the Sun block light 4 times as well. Does the layer boil?', apply(s) { s.logK = Math.log10(4); }, watch: [{ id: 'b', label: 'Does it boil?', mode: 'bool', get: (c) => c.boils }], expect: { b: true }, why: 'Light needs a steeper fall in temperature to get through thicker gas. Past 0.4 the lifted blob stays warmer than its surroundings, and it keeps rising.' },
    { id: 'boil-light', scenario: 'heavy', ask: 'The core of a star of 10 Suns boils. Give it half the light to carry. Does it still boil?', apply(s) { s.logL = Math.log10(0.5); }, watch: [{ id: 'b', label: 'Does it boil?', mode: 'bool', get: (c) => c.boils }], expect: { b: false }, why: 'Half the light needs half the steepness: 0.26, which is under 0.4. Light can carry that without help.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.42);
    const [w, h] = [left.x1 - left.x0, left.y1 - left.y0];
    const x0 = left.x0 + 12; const x1 = left.x1 - 8;
    const [y0, y1] = [left.y0 + 24, left.y1 - 26];
    const r0 = clamp(Math.min(w, h) * 0.085, 13, 30);
    const Y = (v) => y1 - r0 * 1.5 - v * (y1 - y0 - r0 * 3.4);
    Y.invert = (y) => (y1 - r0 * 1.5 - y) / (y1 - y0 - r0 * 3.4);
    S = { x: (x0 + x1) / 2, Y, r: r0, right: right.x0 + 6 };
    // Color is heat. The blob and the gas around it use one scale.
    const tint = (T) => { const u = clamp(1 - Math.log(c.T / T) / 1.2, 0, 1); return css([150 + 105 * u, 50 + 160 * u * u, 40 + 90 * u ** 3]); };
    const g = ctx.createLinearGradient(0, y1, 0, y0);
    for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, blind ? 'rgb(120, 70, 50)' : tint(c.T * Math.exp(-c.shown * (i / 10) * 1.1)));
    ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    const y = Y(s.h);
    const r = r0 * (blind ? 1 : c.size);
    ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(S.x, Y(0), r0, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = blind ? 'rgb(170, 110, 70)' : tint(c.blob); ctx.beginPath(); ctx.arc(S.x, y, r, 0, 2 * Math.PI); ctx.fill();
    ctx.strokeStyle = C.text; ctx.lineWidth = 2; ctx.stroke();
    if (!blind && s.h > 0.01) { const len = clamp(Math.abs(c.push) * 160, 12, 40); const up = c.push > 0; shaft(ctx, S.x + r + 12, y + (up ? len / 2 : -len / 2), S.x + r + 12, y - (up ? len / 2 : -len / 2), up ? C.green : C.blue, 3); }
    words(ctx, 'higher, less pressure', S.x, y0 - 11, { color: C.muted });
    words(ctx, blind ? 'the blob starts at the bottom' : c.boils ? 'this layer boils' : 'this layer is calm', S.x, y1 + 14, { color: blind ? C.muted : c.boils ? C.red : C.teal, bold: !blind });
    if (blind) { P = null; return; }
    const lo = Math.min(Math.exp(-c.shown), Math.exp(-FREE)) * 0.97;
    const pct = [1, 0.8, 0.6, 0.4, 0.2].filter((v) => v > lo);
    P = chart(B, right, { lo: 0, hi: 1, ticks: [[0, 'start'], [0.5, '½'], [1, '1']], label: 'Height' }, { lo, hi: 1.02, ticks: pct.map((v) => [v, `${Math.round(100 * v)}%`]), label: 'Temperature' }, { left: 48, right: 14, top: 38, bottom: 42 });
    trace(P, curve((v) => Math.exp(-c.shown * v), 0, 1, 30), { color: C.red, width: 2.5 });
    trace(P, curve((v) => Math.exp(-FREE * v), 0, 1, 30), { color: C.blue, width: 2.5, dash: [6, 4] });
    P.now = c.blob / c.T;
    dot(P, s.h, c.around / c.T, { color: C.red, r: 4.5 });
    bead(P, s.h, P.now);
    const hi = c.shown < FREE;
    const below = P.box.y1 - 12;
    tag(ctx, P.box, 'dashed: the blob', P.box.x0 + 8, below - 16, C.blue);
    tag(ctx, P.box, 'solid: the gas around it', P.box.x0 + 8, below, C.red);
    void hi;
  },
  law: () => [String.raw`\nabla=\frac{3\,\kappa LP}{64\pi\sigma GmT^4}`, String.raw`\text{boils if }\nabla>0.4`],
  liveRows: (s, c) => kv('Gas at the start', MK(c.T)) + kv('Steepness light needs', amount(c.grad)) + kv('The most a calm layer takes', '0.4') + kv('Blob', MK(c.blob)) + kv('Gas around it', MK(c.around)),
  readout: (s, c) => cells([['Steepness', amount(c.grad)], ['Blob', MK(c.blob)], ['Around it', MK(c.around)], ['Let go', s.h < 0.01 ? 'lift it first' : c.push > 0 ? 'rises' : 'sinks']]),
  coach(s, c) {
    if (c.boils) return { title: 'It boils', body: 'The lifted blob is warmer than the gas around it, so it is lighter and keeps rising. Hot gas streams up, cool gas sinks, and the heat rides along. The layer then needs hardly more than 0.4.' };
    if (c.grad > 0.3) return { title: 'Nearly', body: 'The blob comes out a little cooler than its surroundings, so it sinks back. A bit more opacity or light would tip it.' };
    return { title: 'Calm gas', body: 'The blob cools as it swells, and ends up cooler and heavier than the gas around it. It sinks back. Here light does all the carrying.' };
  },
});

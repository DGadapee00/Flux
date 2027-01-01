/**
 * Ripples grow into galaxies. The learner sets how strong a ripple was when the fog cleared and follows it to today.
 */
import { A_CLEAR, CRITICAL, grow, growCheck, off, ripple } from '@flux/subjects/physics/cosmos-growth.js';
import { STANDARD, ageAt } from '@flux/subjects/physics/cosmos.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, axes, begin, line, plotIn } from './diagram.js';
import { ago, amount, bead, calm, clamp, decade, halves, words } from './kit.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const { log10, hypot, min, cos, sin, exp, floor, PI, sqrt } = Math;
const SLIDERS = [
  { key: 'logD', label: 'Ripple when the fog cleared', min: -5, max: -1.5, step: 0.01, log: true },
  { key: 'logA', label: 'Size of the universe (now = 1)', min: -3.03, max: 0, step: 0.01, log: true },
];
const SCENARIOS = [
  { id: 'dark', name: 'A strong dark ripple, 1 in 316', logD: -2.5, logA: 0 },
  { id: 'gas', name: 'As smooth as the gas was, 1 in 10,000', logD: -4, logA: 0 },
  { id: 'early', name: 'The first lumps, 1 in 50', logD: log10(0.02), logA: -1 },
  { id: 'start', name: 'When the fog cleared', logD: -2.5, logA: log10(A_CLEAR) },
];
const FIRST = ageAt(A_CLEAR, STANDARD);
/** Growth is the same for all ripples, so its curve is worked out once. */
let track = null;
const curve = () => (track ??= Array.from({ length: 49 }, (_, i) => { const a = 10 ** (log10(A_CLEAR) * (1 - i / 48)); return [a, grow(a) / grow(A_CLEAR)]; }));
const toss = (i) => { const v = sin(i * 78.3 + 2.9) * 43758.5453; return v - floor(v); };
const WAVES = Array.from({ length: 30 }, (_, i) => { const a = 2 * PI * toss(i); const q = 2.2 * 5.5 ** toss(i + 60); return [q * cos(a), q * sin(a), 2 * PI * toss(i + 120), 1 / q ** 0.5]; });
const N = 64;
const FIELD = (() => { const f = []; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { let v = 0; for (const [a, b, p, w] of WAVES) v += w * cos(a * ((2 * i) / N - 1) * 1.6 + b * ((2 * j) / N - 1) * 1.6 + p); f.push(v); } const m = f.reduce((x, y) => x + y) / f.length; const d = sqrt(f.reduce((x, y) => x + (y - m) ** 2, 0) / f.length); return f.map((v) => (v - m) / d); })();
let P = null;

export default defineLab({
  id: 'growth',
  exam: 'u7',
  title: 'From ripples to galaxies',
  app: false,
  hint: 'Drag the bead along the years.',
  gapLimit: 3e-3,
  defaultState: () => ({ logD: -2.5, logA: 0, anim: false, scenarioId: 'dark' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) { const { logD, logA } = SCENARIOS.find((x) => x.id === id); Object.assign(s, { logD, logA, anim: false, scenarioId: id }); },
  controls: () => `${sliders(SLIDERS, { logD: -2.5, logA: 0 })}<button type="button" class="btn" id="run-growth">Let time run</button><p class="tiny">Ripples grow by this simple rule only while they are weak. Past the red line a lump falls together and the rule ends. The picture is an invented patch.</p>`,
  bind(api) {
    bindSliders(SLIDERS, { ...api, slice: () => Object.assign(api.slice(), { anim: false }) });
    document.getElementById('run-growth')?.addEventListener('click', () => { const s = api.slice(); if (calm()) s.logA = s.logA > -1 ? log10(A_CLEAR) : 0; else { s.logA = log10(A_CLEAR); s.anim = true; } api.bump(); });
  },
  syncControls: (s) => syncSliders(SLIDERS, s),
  tick(dt, s) { s.logA = min(0, s.logA + 0.45 * dt); if (s.logA >= 0) s.anim = false; return true; },
  compute(s) {
    const a = Math.max(A_CLEAR, 10 ** s.logA);
    const r = ripple({ logD: s.logD, a });
    return { ...r, a, age: ageAt(a, STANDARD), doneAge: r.done ? ageAt(r.done, STANDARD) : null, gap: off(grow(a), growCheck(a)) };
  },
  hand: {
    near: (s, x, y) => !!P && P.at && hypot(x - P.at[0], y - P.at[1]) < 32,
    move(s, x) { s.anim = false; s.logA = clamp(log10(P.X.invert(x)), log10(A_CLEAR), 0); },
  },
  predictions: [
    { id: 'growth-gas', scenario: 'dark', ask: 'Start with a ripple of 1 in 10,000, about what the gas had when the fog cleared. Does it fall together by today?', apply(s) { s.logD = -4; }, watch: [{ id: 'd', label: 'it has fallen together', mode: 'bool', get: (c) => c.done != null }], expect: { d: false }, why: 'Ripples have grown about 700 times since. That makes 0.07 out of 0.0001. Gas alone could not have made us.' },
    { id: 'growth-strong', scenario: 'dark', ask: 'Make the ripple twice as strong at the start. When does it fall together?', apply(s) { s.logD += log10(2); }, watch: [{ id: 't', label: 'age when it falls together', get: (c) => c.doneAge }], expect: { t: 'smaller' }, why: 'It has less far to go. The strongest ripples made the first galaxies, and weaker ones followed.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.42);
    const side = min(left.x1 - left.x0 - 10, left.y1 - left.y0 - 32);
    const [x0, y0] = [(left.x0 + left.x1 - side) / 2, (left.y0 + left.y1 - side) / 2 - 9];
    ctx.fillStyle = 'rgb(6, 7, 11)'; ctx.fillRect(x0, y0, side, side);
    if (blind) words(ctx, '?', x0 + side / 2, y0 + side / 2, { color: C.muted, bold: true });
    else {
      // Brightness goes with the density. Strong ripples draw matter out of the gaps.
      const k = 1.5 * (1 - exp(-c.now / 1.1));
      const cell = side / N;
      FIELD.forEach((v, i) => { const d = exp(k * v - (k * k) / 2); const t = 1 - exp(-0.55 * d); ctx.fillStyle = `rgb(${Math.round(8 + 190 * t ** 1.5)}, ${Math.round(10 + 205 * t ** 1.25)}, ${Math.round(22 + 225 * t)})`; ctx.fillRect(x0 + floor(i / N) * cell, y0 + (i % N) * cell, cell + 0.7, cell + 0.7); });
    }
    words(ctx, blind ? 'a patch of matter' : `${ago(c.age)} old`, x0 + side / 2, y0 + side + 14, { color: C.muted });

    P = plotIn(B, right, { lo: A_CLEAR, hi: 1, log: true }, { lo: 1e-5, hi: 30, log: true }, { left: 44, right: 16, top: 30, bottom: 42 });
    P.at = null;
    axes(P, { xLabel: 'size (now = 1)', yLabel: 'strength of the ripple', xFmt: (v) => (Math.abs(log10(v) - Math.round(log10(v))) < 0.01 ? decade(v) : ''), yFmt: decade });
    line(P, [[A_CLEAR, CRITICAL], [1, CRITICAL]], { color: alpha(C.red, 0.85), width: 1.4, dash: [6, 4] });
    words(ctx, 'falls together', P.box.x0 + 5, P.Y(CRITICAL) - 10, { color: C.red, align: 'left', edge: C.bg });
    if (blind) return;
    line(P, curve().map(([a, g]) => [a, g * c.start]).filter(([, d]) => d < 30), { color: C.blue, width: 2.6 });
    bead(P, c.a, min(30, c.now));
    P.at = [P.X(c.a), P.Y(min(30, c.now))];
  },
  law: () => [String.raw`\delta=\frac{\rho-\bar\rho}{\bar\rho}`, String.raw`\delta\propto a\ \ \text{while matter rules}`],
  liveRows: (s, c) => kv('Age', ago(c.age)) + kv('Ripple at the start', amount(c.start)) + kv('Ripple now', amount(c.now)) + kv('Grown by', `${amount(c.times)} times`) + kv('Falls together', c.done ? `at ${ago(c.doneAge)}` : 'not by today'),
  readout: (s, c) => cells([['Age', ago(c.age)], ['Ripple', amount(c.now)], ['Falls together', c.done ? `z = ${amount(1 / c.done - 1)}` : 'not by today']]),
  coach(s, c) {
    if (c.age < 1.02 * FIRST) return { title: 'Nearly smooth', body: 'This is the moment of the microwave sky. Dark matter had been gathering for 300,000 years already. The gas had been held up by light.' };
    if (c.now >= CRITICAL) return { title: 'It has fallen together', body: 'The lump has stopped growing with space, turned round and collapsed. Gas pools in it and lights up as stars. The simple curve no longer holds.' };
    if (c.today < CRITICAL) return { title: 'Too weak', body: 'This ripple never makes a galaxy. Dark energy has begun to pull space apart faster than it can gather.' };
    return { title: 'The rich get richer', body: 'A place with a bit more matter pulls in more. While matter rules, a ripple grows in step with the size of the universe.' };
  },
});

/**
 * Heat against gravity. The learner drags a star's edge, and sees whether fusion can pay for the light it loses.
 */
import { balance, fusion, leak, settleStep } from '@flux/subjects/physics/stellar.js';
import { T_SUN, starColor } from '@flux/subjects/physics/starlight.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, begin, dot, line, plotIn } from './diagram.js';
import { power } from './hr.js';
import { amount, clamp, disc, halves, kelvin, ring, shaft, words } from './star.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const { log10, max, min, abs } = Math;
const SLIDERS = [
  { key: 'logM', label: 'Mass (Suns)', min: -0.52, max: 1.3, step: 0.01, log: true },
  { key: 'logR', label: 'Radius (Suns)', min: -0.4, max: 1.3, step: 0.001, log: true },
];
const SCENARIOS = [
  { id: 'sun', name: 'The Sun, at rest', M: 1, R: 1 },
  { id: 'young', name: 'A young Sun, still shrinking', M: 1, R: 2 },
  { id: 'squeezed', name: 'The Sun, squeezed', M: 1, R: 0.8 },
  { id: 'big', name: 'Ten Suns of gas', M: 10, R: 8 },
  { id: 'small', name: 'A third of a Sun', M: 0.33, R: 1 },
];
const suns = (x) => `${amount(x)} ${amount(x) === '1' ? 'Sun' : 'Suns'}`;
const steady = (c) => abs(Math.log(c.ratio)) < 0.03;
const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const XS = Array.from({ length: 90 }, (_, i) => 0.3 * (25 / 0.3) ** (i / 89));
let S = null;
let P = null;

export default defineLab({
  id: 'balance',
  exam: 'u3',
  title: 'Heat against gravity',
  app: false,
  hint: 'Drag the star’s edge in or out. Then press Let go.',
  gapLimit: 1e-3,
  defaultState: () => ({ logM: 0, logR: 0, anim: false, scenarioId: 'sun' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) {
    const { M, R } = SCENARIOS.find((x) => x.id === id);
    Object.assign(s, { logM: log10(M), logR: log10(R), anim: false, scenarioId: id });
  },
  controls: () => `${sliders(SLIDERS, { logM: 0, logR: 0 })}<button type="button" class="btn" id="star-go">Let go</button><p class="tiny">Let go, and the star swells or shrinks until its fusion pays for its light. In life that takes millions of years.</p>`,
  bind(api) {
    bindSliders(SLIDERS, { ...api, slice: () => Object.assign(api.slice(), { anim: false }) });
    document.getElementById('star-go')?.addEventListener('click', () => {
      const s = api.slice();
      if (calm()) s.logR = log10(balance(s).rest);
      else s.anim = true;
      api.bump();
    });
  },
  syncControls: (s) => syncSliders(SLIDERS, s),
  tick(dt, s) {
    const M = 10 ** s.logM;
    let R = 10 ** s.logR;
    for (let i = 0; i < 2; i++) R = settleStep(M, R, min(0.02, dt * 0.6));
    s.logR = log10(R);
    if (abs(Math.log(fusion(M, R) / leak(M))) < 0.004) s.anim = false;
    return true;
  },
  compute: (s) => balance(s),
  hand: {
    near: (s, x, y) => (!!S && abs(Math.hypot(x - S.mid[0], y - S.mid[1]) - S.r) < 22) || (!!P && Math.hypot(x - P.X(10 ** s.logR), y - P.at) < 26),
    move(s, x, y) {
      s.anim = false;
      const onChart = P && S && x > S.right;
      const R = onChart ? P.X.invert(x) : Math.hypot(x - S.mid[0], y - S.mid[1]) / S.k;
      s.logR = clamp(log10(clamp(R, 0.55 * S.rest, onChart ? 20 : S.most)), -0.4, 1.3);
    },
  },
  predictions: [
    { id: 'balance-squeeze', scenario: 'sun', ask: 'Squeeze the Sun to 0.8 of its radius. What happens to its fusion?', apply(s) { s.logR = log10(0.8); }, watch: [{ id: 'f', label: 'the fusion power', get: (c) => c.made }], expect: { f: 'bigger' }, why: 'A smaller ball has a hotter and denser core. Fusion climbs steeply with both. The extra heat then pushes the star back out.' },
    { id: 'balance-mass', scenario: 'sun', ask: 'Give the Sun 4 times its mass. By what factor does the light it loses change?', apply(s) { s.logM = log10(4); }, watch: [{ id: 'l', label: 'Light lost', get: (c) => c.lost }], mode: 'factor', factors: [4, 16, 128], expect: { l: 128 }, why: 'The light a star loses grows as about the 3.5th power of its mass. Four to that power is 128.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.46);
    const mid = [(left.x0 + left.x1) / 2, (left.y0 + left.y1) / 2 - 6];
    const room = min(left.x1 - left.x0, left.y1 - left.y0 - 50) / 2 - 14;
    const most = 1.9 * c.rest;
    const k = blind ? (0.6 * room) / c.R : room / max(most, c.R);
    const r = c.R * k;
    S = { mid, r, k, right: right.x0 + 20, most, rest: c.rest };
    disc(ctx, ...mid, r, blind ? [120, 120, 126] : starColor(clamp(T_SUN * (c.lost / c.R ** 2) ** 0.25, 2400, 25000)));
    if (blind) { P = null; return; }
    const still = steady(c);
    const push = still ? 0 : clamp(8 + 7 * abs(Math.log(c.ratio)), 10, min(34, 0.55 * r));
    const out = c.ratio > 1;
    if (!still) {
      for (let i = 0; i < 8; i++) {
        const [ux, uy] = [Math.cos((i * Math.PI) / 4 + 0.39), Math.sin((i * Math.PI) / 4 + 0.39)];
        const [a, b] = out ? [r - push, r] : [r, r - push];
        shaft(ctx, mid[0] + a * ux, mid[1] + a * uy, mid[0] + b * ux, mid[1] + b * uy, out ? '#c8372c' : '#1f6fb5', 3);
      }
      ring(ctx, ...mid, c.rest * k, alpha(C.green, 0.95), [4, 4], 2);
    } else ring(ctx, ...mid, r + 3, alpha(C.green, 0.95), [], 2);
    words(ctx, still ? 'at rest' : out ? 'too hot: it swells' : 'too cool: it shrinks', mid[0], left.y1 - 26, { color: still ? C.green : C.text, bold: true });
    if (!still) words(ctx, 'dashed: where it rests', mid[0], left.y1 - 9, { color: C.muted });

    P = plotIn(B, right, { lo: 0.3, hi: 25, log: true }, { lo: 1e-6, hi: 1e6, log: true }, { left: 46, right: 14, top: 44, bottom: 42 });
    const { box, X, Y } = P;
    for (const R of [0.5, 1, 2, 5, 10, 20]) {
      ctx.fillStyle = C.grid; ctx.fillRect(X(R), box.y0, 1, box.y1 - box.y0);
      words(ctx, `${R}`, X(R), box.y1 + 12, { color: C.dim });
    }
    for (const e of [-4, -2, 0, 2, 4]) {
      ctx.fillStyle = C.grid; ctx.fillRect(box.x0, Y(10 ** e), box.x1 - box.x0, 1);
      words(ctx, power(e), box.x0 - 6, Y(10 ** e), { color: C.dim, align: 'right' });
    }
    words(ctx, 'Fusion ÷ light lost', box.x0 - 34, box.y0 - 14, { color: C.muted, align: 'left' });
    words(ctx, 'Radius, Suns', box.x1, box.y1 + 30, { color: C.muted, align: 'right' });
    line(P, [[0.3, 1], [25, 1]], { color: alpha(C.green, 0.8), width: 1.5, dash: [5, 4] });
    words(ctx, 'balance', box.x1 - 4, Y(1) - 10, { color: C.green, align: 'right' });
    line(P, XS.map((R) => [R, fusion(c.M, R) / c.lost]), { color: C.text, width: 2.5 });
    const y = clamp(c.ratio, 1e-6, 1e6);
    P.at = Y(y);
    dot(P, c.R, y, { color: C.yellow, r: 7, ring: alpha(C.yellow, 0.45) });
  },
  law: () => [String.raw`T_{\text{core}}\propto\frac{M}{R}`, String.raw`L\approx M^{3.5}`],
  liveRows: (s, c) => kv('Core temperature', `${amount(c.core)} million K`) + kv('Fusion makes', suns(c.made)) + kv('Light lost', suns(c.lost)) + kv('Rests at a radius of', suns(c.rest)) + kv('Surface there', kelvin(c.surface)),
  readout: (s, c) => cells([['Core', `${amount(c.core)} million K`], ['Fusion', suns(c.made)], ['Light lost', suns(c.lost)], ['Rests at', suns(c.rest)]]),
  coach(s, c) {
    if (steady(c)) return { title: 'A star is a thermostat', body: 'Fusion makes what the surface loses. Squeeze the star and fusion jumps, so it swells back. Stretch it and fusion fades, so it sinks back. That is why the Sun is steady.' };
    if (c.ratio < 1) return { title: 'Not enough fusion', body: 'The star loses more than it makes, so gravity wins and it shrinks. Shrinking heats the core. Losing energy makes a star hotter.' };
    return { title: 'Too much fusion', body: 'The core makes more than the star can lose. The extra energy pushes the gas out. It thins and cools, and fusion slows.' };
  },
});

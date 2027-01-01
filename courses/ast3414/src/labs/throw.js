/**
 * Newton's ball. A ball of galaxies flies apart under its own gravity. The learner sets how fast its edge moves and how full it is.
 */
import { M_PROTON, ball, criticalByEscape, criticalDensity, history, hubbleTime, off } from '@flux/subjects/physics/cosmos.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, axes, begin, line, plotIn } from './diagram.js';
import { ago, amount, bead, calm, clamp, halves, ring, shaft, words } from './kit.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const { hypot, min, max, cos, sin, sqrt, PI, abs } = Math;
const SLIDERS = [
  { key: 'H', label: 'Rate now, km/s per Mpc', min: 30, max: 130, step: 0.1 },
  { key: 'n', label: 'Density now, atoms in 1 m³', min: 0.2, max: 16, step: 0.01 },
  { key: 't', label: 'Time from now, billion years', min: -8, max: 60, step: 0.1 },
];
const SCENARIOS = [
  { id: 'ours', name: 'All the matter we know of', H: 67.7, n: 1.6 },
  { id: 'edge', name: 'At the critical density', H: 67.7, n: 5.147 },
  { id: 'heavy', name: 'Three times the critical density', H: 67.7, n: 15.44 },
  { id: 'slow', name: 'The same matter, a slower throw', H: 35, n: 1.6 },
];
const DOTS = Array.from({ length: 64 }, (_, i) => { const r = sqrt((i + 0.5) / 64); const a = i * 2.39996; return [r * cos(a), r * sin(a)]; });
const LATE = 60;
let S = null;
let P = null;
let held = 'arrow';
const path = (s) => { const c = criticalDensity(s.H) / M_PROTON; const M = { H: s.H, m: s.n / c, r: 0, L: 0 }; const tH = hubbleTime(s.H); const h = history(M, { back: 1.2, ahead: LATE / tH, steps: 260 }); return [...h.past, [0, 1], ...h.future]; };
const sizeAt = (pts, t) => { if (t <= pts[0][0]) return null; for (let i = 1; i < pts.length; i++) if (pts[i][0] >= t) { const [[t0, a0], [t1, a1]] = [pts[i - 1], pts[i]]; return a0 + ((a1 - a0) * (t - t0)) / (t1 - t0); } return null; };

export default defineLab({
  id: 'throw',
  exam: 'u3',
  title: 'A ball of galaxies',
  app: false,
  hint: 'Drag the tip of the red arrow: how fast the edge flies. Drag the bead through time.',
  gapLimit: 1e-4,
  defaultState: () => ({ H: 67.7, n: 1.6, t: 0, anim: false, scenarioId: 'ours' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) { const { H, n } = SCENARIOS.find((x) => x.id === id); Object.assign(s, { H, n, t: 0, anim: false, scenarioId: id }); },
  controls: () => `${sliders(SLIDERS, { H: 67.7, n: 1.6, t: 0 })}<button type="button" class="btn" id="run-ball">Let time run</button><p class="tiny">Gravity only. No light and no dark energy. An atom here means one proton’s mass of matter of any kind.</p>`,
  bind(api) {
    bindSliders(SLIDERS, { ...api, slice: () => Object.assign(api.slice(), { anim: false }) });
    document.getElementById('run-ball')?.addEventListener('click', () => { const s = api.slice(); if (calm()) s.t = s.t >= 19 ? 0 : 20; else { s.t = -6; s.anim = true; } api.bump(); });
  },
  syncControls: (s) => syncSliders(SLIDERS, s),
  tick(dt, s, c) { s.t = min(LATE, s.t + 9 * dt); if (s.t >= LATE || (c?.crunch && s.t > c.crunch - c.age - 0.3)) s.anim = false; return true; },
  compute(s) {
    const crit = criticalDensity(s.H) / M_PROTON;
    const omega = s.n / crit;
    const b = ball({ omega });
    const tH = hubbleTime(s.H);
    return { crit, omega, top: b.top, age: b.age * tH, back: tH, crunch: b.crunch * tH, closed: omega > 1.005, open: omega < 0.995, gap: max(b.gap, off(criticalDensity(s.H), criticalByEscape(s.H))) };
  },
  hand: {
    near(s, x, y) {
      if (P && P.now && hypot(x - P.now[0], y - P.now[1]) < 26) { held = 'time'; return true; }
      held = 'arrow';
      return !!S && abs(s.t) < 0.05 && hypot(x - S.tip[0], y - S.tip[1]) < 28;
    },
    move(s, x, y) {
      s.anim = false;
      if (held === 'time') s.t = clamp(P.X.invert(x), -8, LATE);
      else s.H = clamp(((x - S.mid[0] - S.r) / S.reach) * 130, 30, 130);
    },
  },
  predictions: [
    { id: 'throw-slow', scenario: 'ours', ask: 'The ball flies apart for ever. Keep its matter and halve the speed of its edge. What happens to its density as a share of the critical density?', apply(s) { s.H /= 2; }, watch: [{ id: 'o', label: 'density ÷ critical', get: (c) => c.omega }], mode: 'factor', factors: [4, 2, 1, 0.5], expect: { o: 4 }, why: 'The critical density goes as the rate squared. Half the speed needs only a quarter of the matter to stop it.' },
    { id: 'throw-full', scenario: 'edge', ask: 'Keep the rate and put in more matter. Is this universe older or younger?', apply(s) { s.n = 15.44; }, watch: [{ id: 'a', label: 'its age now', get: (c) => c.age }], expect: { a: 'smaller' }, why: 'More matter means more slowing. To move at this speed now it must have moved much faster before. So it got here sooner.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.48);
    const w = left.x1 - left.x0;
    const h = left.y1 - left.y0;
    const r = min(h / 2 - 22, w * 0.3);
    const mid = [left.x0 + r + 12 + max(0, (w - 2 * r - 24 - 0.3 * w) / 2), (left.y0 + left.y1) / 2 - 6];
    const pts = blind ? null : path(s);
    const size = blind ? 1 : sizeAt(pts, s.t) ?? 0.02;
    const shown = r * min(1.35, 0.72 * size);
    const reach = left.x1 - 10 - (mid[0] + r * 0.72);
    S = { mid, r: r * 0.72, reach, tip: [mid[0] + r * 0.72 + (s.H / 130) * reach, mid[1]] };
    ctx.save(); ctx.beginPath(); ctx.rect(left.x0, left.y0, w, h); ctx.clip();
    ctx.fillStyle = alpha(C.blue, 0.1); ctx.beginPath(); ctx.arc(...mid, shown, 0, 7); ctx.fill();
    ring(ctx, ...mid, shown, C.blue, [], 1.8);
    const many = Math.round(clamp(4 * s.n, 3, 64));
    DOTS.slice(0, many).forEach(([x, y]) => { const k = shown * sqrt(64 / many); ctx.fillStyle = C.text; ctx.beginPath(); ctx.arc(mid[0] + x * k, mid[1] + y * k, 2, 0, 7); ctx.fill(); });
    if (abs(s.t) < 0.05) {
      shaft(ctx, mid[0] + S.r, mid[1], ...S.tip, C.red, 3);
      ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(...S.tip, 6, 0, 7); ctx.fill();
    }
    ctx.restore();
    words(ctx, blind || abs(s.t) < 0.05 ? 'now' : s.t > 0 ? `in ${amount(s.t)} billion years` : `${amount(-s.t)} billion years ago`, mid[0], left.y1 - 9, { color: C.muted });

    P = plotIn(B, right, { lo: -16, hi: LATE }, { lo: 0, hi: 5 }, { left: 34, right: 14, top: 30, bottom: 42 });
    axes(P, { xLabel: 'billions of years from now', yLabel: 'size (now = 1)' });
    P.now = null;
    if (blind) return;
    const even = path({ H: s.H, n: c.crit });
    line(P, even, { color: alpha(C.text, 0.45), width: 1.3, dash: [5, 4] });
    line(P, pts, { color: c.closed ? C.red : C.blue, width: 2.5 });
    words(ctx, 'dashed: critical', P.box.x1, c.closed ? P.box.y0 + 8 : P.box.y1 - 10, { color: C.dim, align: 'right' });
    const at = [P.X(s.t), P.Y(min(5, size))];
    P.now = at;
    bead(P, s.t, min(5, size));
  },
  law: () => [String.raw`\rho_c=\frac{3H^2}{8\pi G}`, String.raw`\Omega=\frac{\rho}{\rho_c}`],
  liveRows: (s, c) => kv('Critical density', `${amount(c.crit)} atoms in 1 m³`) + kv('Density ÷ critical', amount(c.omega)) + kv('Age now', ago(c.age)) + kv('1/H', ago(c.back)) + (c.closed ? kv('Largest size', `${amount(c.top)} × now`) : kv('Largest size', 'no limit')),
  readout: (s, c) => cells([['Critical', `${amount(c.crit)} atoms/m³`], ['Density ÷ critical', amount(c.omega)], ['Age now', ago(c.age)], ['Ends', c.closed ? `after ${amount(c.crunch)} billion years` : 'never']]),
  coach(s, c) {
    if (c.closed) return { title: 'It falls back', body: 'The edge moves slower than its escape speed. Gravity stops it and pulls it in again, like a stone thrown up from the ground.' };
    if (c.open) return { title: 'It gets away', body: 'The edge moves faster than its escape speed. Gravity slows it but never stops it.' };
    return { title: 'Exactly at escape speed', body: 'The edge slows for ever and never quite stops. The density for which this happens is the critical density. It depends on the rate and on nothing else.' };
  },
});

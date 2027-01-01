/**
 * What fills the universe. The learner drags the size of the universe and sees who is in charge.
 */
import { M_PROTON, STANDARD, contents, equality, off } from '@flux/subjects/physics/cosmos.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, axes, begin, line, plotIn } from './diagram.js';
import { ago, amount, bead, calm, clamp, decade, halves, words } from './kit.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const { log10, min, max, PI, cos, sin, hypot } = Math;
const SLIDERS = [{ key: 'logA', label: 'Size of the universe (now = 1)', min: -5, max: 0.7, step: 0.01, log: true }];
const EVEN = equality();
const SCENARIOS = [
  { id: 'now', name: 'Today', a: 1 },
  { id: 'even', name: 'Light and matter are equal', a: EVEN.light },
  { id: 'clear', name: 'The fog clears, z = 1089', a: 1 / 1090 },
  { id: 'early', name: 'A hundred thousandth of today', a: 1e-5 },
  { id: 'later', name: 'Twice today', a: 2 },
];
const KINDS = [['r', 'light', C.gold], ['m', 'matter', C.blue], ['L', 'dark energy', C.purple]];
let P = null;

export default defineLab({
  id: 'mix',
  exam: 'u3',
  title: 'What fills it',
  app: false,
  hint: 'Drag the bead left into the past, or right into the future.',
  gapLimit: 1e-3,
  defaultState: () => ({ logA: 0, anim: false, scenarioId: 'now' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) { Object.assign(s, { logA: log10(SCENARIOS.find((x) => x.id === id).a), anim: false, scenarioId: id }); },
  controls: () => `${sliders(SLIDERS, { logA: 0 })}<button type="button" class="btn" id="run-mix">Run the history</button><p class="tiny">“Light” here counts neutrinos too. They moved like light until late. The lab treats them as if they had no mass.</p>`,
  bind(api) {
    bindSliders(SLIDERS, { ...api, slice: () => Object.assign(api.slice(), { anim: false }) });
    document.getElementById('run-mix')?.addEventListener('click', () => { const s = api.slice(); if (calm()) s.logA = s.logA < 0 ? 0 : -3.53; else { s.logA = -5; s.anim = true; } api.bump(); });
  },
  syncControls: (s) => syncSliders(SLIDERS, s),
  tick(dt, s) { s.logA = min(0.7, s.logA + 0.7 * dt); if (s.logA >= 0.7) s.anim = false; return true; },
  compute(s) { const c = contents(10 ** s.logA, STANDARD); return { ...c, atoms: c.total / M_PROTON, gap: off(c.age, c.ageCheck) }; },
  hand: {
    near: (s, x, y) => !!P && P.at > 0 && hypot(x - P.X(10 ** s.logA), y - P.at) < 30,
    move(s, x) { s.anim = false; s.logA = clamp(log10(P.X.invert(x)), -5, 0.7); },
  },
  predictions: [
    { id: 'mix-half', scenario: 'even', ask: 'Start where light and matter are equal and double the size. What happens to light’s share?', apply(s) { s.logA += log10(2); }, watch: [{ id: 'r', label: 'light’s share of the whole', get: (c) => c.r }], expect: { r: 'smaller' }, why: 'Matter thins out 8 times. Light thins out 8 times too, and each photon is stretched to half its energy, so light falls 16 times.' },
    { id: 'mix-later', scenario: 'now', ask: 'Double the size of today’s universe. What happens to the density of dark energy?', apply(s) { s.logA = log10(2); }, watch: [{ id: 'L', label: 'density of dark energy', get: (c) => c.rho.L }], expect: { L: 'same' }, why: 'In this model dark energy belongs to space itself. Twice the space holds twice as much of it, so each cubic metre holds the same.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.4);
    const r = min(left.x1 - left.x0 - 20, left.y1 - left.y0 - 66) / 2;
    const mid = [(left.x0 + left.x1) / 2, left.y0 + r + 10];
    if (blind) { ctx.fillStyle = alpha(C.text, 0.08); ctx.beginPath(); ctx.arc(...mid, r, 0, 7); ctx.fill(); words(ctx, '?', ...mid, { color: C.muted, bold: true }); } else {
      let a = -PI / 2;
      for (const [k, , color] of KINDS) {
        const turn = 2 * PI * c[k];
        ctx.fillStyle = alpha(color, 0.85); ctx.beginPath(); ctx.moveTo(...mid); ctx.arc(...mid, r, a, a + turn); ctx.closePath(); ctx.fill();
        if (c[k] > 0.1) { const at = a + turn / 2; const far = c[k] > 0.97 ? 0 : 0.6 * r; words(ctx, `${Math.round(100 * c[k])}%`, mid[0] + far * cos(at), mid[1] + far * sin(at), { color: '#0b0c0f', bold: true }); }
        a += turn;
      }
    }
    KINDS.forEach(([, name, color], i) => { const y = mid[1] + r + 16 + 15 * i; ctx.fillStyle = color; ctx.fillRect(mid[0] - 44, y - 4, 9, 9); words(ctx, name, mid[0] - 30, y, { color: C.text, align: 'left' }); });

    P = plotIn(B, right, { lo: 1e-5, hi: 6, log: true }, { lo: 1e-30, hi: 1e-8, log: true }, { left: 48, right: 16, top: 30, bottom: 42 });
    P.at = -1;
    axes(P, { xLabel: 'size (now = 1)', yLabel: 'density, kg/m³', xFmt: decade, yFmt: (v) => (Math.round(log10(v)) % 4 ? '' : decade(v)) });
    if (blind) return;
    const now = c.rho;
    const A = c.a;
    const rho = { r: now.r * A ** 4, m: now.m * A ** 3, L: now.L };
    const xs = [1e-5, 6];
    line(P, xs.map((a) => [a, rho.r / a ** 4]), { color: C.gold, width: 2.5 });
    line(P, xs.map((a) => [a, rho.m / a ** 3]), { color: C.blue, width: 2.5 });
    line(P, xs.map((a) => [a, rho.L]), { color: C.purple, width: 2.5 });
    const y = max(c.rho.r, c.rho.m, c.rho.L);
    line(P, [[A, 1e-30], [A, y]], { color: alpha(C.yellow, 0.5), width: 1.2, dash: [3, 4] });
    bead(P, A, y);
    P.at = P.Y(y);
  },
  law: () => [String.raw`\rho_m\propto a^{-3},\ \ \rho_r\propto a^{-4}`, String.raw`\rho_\Lambda=\text{constant}`],
  liveRows: (s, c) => kv('Light', `${amount(100 * c.r)}%`) + kv('Matter', `${amount(100 * c.m)}%`) + kv('Dark energy', `${amount(100 * c.L)}%`) + kv('Temperature of the light', `${amount(c.T)} K`) + kv('Rate H', `${amount(c.H)} km/s per Mpc`),
  readout: (s, c) => cells([['Since the start', ago(c.age)], ['Redshift', s.logA > 0 ? 'in the future' : amount(Math.abs(c.z) < 1e-9 ? 0 : c.z)], ['Light is at', `${amount(c.T)} K`], ['Rate', `${amount(c.H)} km/s per Mpc`]]),
  coach(s, c) {
    if (c.r > 0.55) return { title: 'The age of light', body: 'Light holds most of the energy. Nobody would call it dark then. The pull of light and neutrinos sets the rate of expansion.' };
    if (c.r > 0.45) return { title: 'Evenly matched', body: 'From here on matter wins, and its ripples can start to grow into galaxies. Unit 7 is about that.' };
    if (c.L > c.m) return { title: 'Dark energy leads', body: 'Matter has thinned out below the level that dark energy keeps. The expansion is speeding up.' };
    return { title: 'The age of matter', body: 'Matter leads, and its gravity slows the expansion. Galaxies and stars form in this age.' };
  },
});

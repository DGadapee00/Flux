/**
 * The fog clears. The learner cools the young universe and sees electrons settle into atoms and light run free.
 */
import { ETA, T_NOW, clearness, freeShare, freeShareCheck, freezeT, off } from '@flux/subjects/physics/cosmos-hot.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, axes, begin, line, plotIn } from './diagram.js';
import { amount, bead, clamp, halves, kelvin, words } from './kit.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const { log10, hypot, min, max, cos, sin, floor, PI } = Math;
const SLIDERS = [
  { key: 'T', label: 'Temperature, K', min: 2600, max: 4600, step: 1 },
  { key: 'logEta', label: 'Atoms for each photon', min: -10, max: -8, step: 0.01, log: true },
];
const SCENARIOS = [
  { id: 'hot', name: '4200 K: fog', T: 4200, eta: ETA },
  { id: 'half', name: 'Half of the electrons are bound', T: 3736, eta: ETA },
  { id: 'clear', name: '2971 K: the light we see leaves', T: 2971, eta: ETA },
  { id: 'rich', name: 'Ten times more atoms, 3736 K', T: 3736, eta: 10 * ETA },
];
/** A fixed shuffle, so that the picture changes only when the gas does. */
const toss = (i) => { const v = sin(i * 127.1 + 11.7) * 43758.5453; return v - floor(v); };
const GAS = Array.from({ length: 70 }, (_, i) => [toss(i), toss(i + 200), toss(i + 400) * 2 * PI]);
let P = null;

export default defineLab({
  id: 'fog',
  exam: 'u5',
  title: 'Clearing the fog',
  app: false,
  hint: 'Drag the bead left to cool the gas.',
  gapLimit: 1e-4,
  defaultState: () => ({ T: 4200, logEta: log10(ETA), scenarioId: 'hot' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) { const { T, eta } = SCENARIOS.find((x) => x.id === id); Object.assign(s, { T, logEta: log10(eta), scenarioId: id }); },
  controls: () => `${sliders(SLIDERS, { T: 4200, logEta: log10(ETA) })}<p class="tiny">Hydrogen only, always in balance. In truth the last few electrons missed their partners, so about one in some thousands stayed free.</p>`,
  bind: (api) => bindSliders(SLIDERS, api),
  syncControls: (s) => syncSliders(SLIDERS, s),
  compute(s) {
    const eta = 10 ** s.logEta;
    const k = clearness(s.T, eta);
    return { ...k, eta, z: s.T / T_NOW - 1, half: freezeT(0.5, eta), gap: off(k.x, freeShareCheck(s.T, eta)) };
  },
  hand: {
    near: (s, x, y) => !!P && P.at && hypot(x - P.at[0], y - P.at[1]) < 32,
    move(s, x) { s.T = clamp(Math.round(P.X.invert(x)), 2600, 4600); },
  },
  predictions: [
    { id: 'fog-cool', scenario: 'half', ask: 'Half of the electrons are bound. Cool the gas by another 10%. How far does light get before it hits a free electron?', apply(s) { s.T *= 0.9; }, watch: [{ id: 'l', label: 'free path of light', get: (c) => c.path }], expect: { l: 'bigger' }, why: 'Few photons are left that can knock an electron out, so nearly all electrons settle. Ten percent less heat lets light go about ten times farther.' },
    { id: 'fog-rich', scenario: 'half', ask: 'Put ten times more atoms into the same light. At what temperature is half of the gas bound now?', apply(s) { s.logEta += 1; }, watch: [{ id: 'h', label: 'temperature of half and half', get: (c) => c.half }], expect: { h: 'bigger' }, why: 'With fewer photons for each atom the gas need not cool as far. But ten times more atoms shift it by only 6%.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.42);
    const box = { x0: left.x0 + 8, x1: left.x1 - 8, y0: left.y0 + 8, y1: left.y1 - 26 };
    const [w, h] = [box.x1 - box.x0, box.y1 - box.y0];
    ctx.save();
    ctx.beginPath(); ctx.rect(box.x0, box.y0, w, h); ctx.clip();
    ctx.fillStyle = alpha(C.gold, blind ? 0.04 : 0.05 + 0.1 * c.x); ctx.fillRect(box.x0, box.y0, w, h);
    if (blind) words(ctx, '?', box.x0 + w / 2, box.y0 + h / 2, { color: C.muted, bold: true });
    else {
      const many = w > 260 ? 70 : 42;
      GAS.slice(0, many).forEach(([u, v, a], i) => {
        const [x, y] = [box.x0 + 8 + u * (w - 16), box.y0 + 8 + v * (h - 16)];
        const open = (i + 0.5) / many < c.x;
        ctx.fillStyle = alpha(C.red, 0.9); ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 7); ctx.fill();
        const d = open ? 13 : 5.5;
        if (!open) { ctx.strokeStyle = alpha(C.blue, 0.45); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, 5.5, 0, 7); ctx.stroke(); }
        ctx.fillStyle = C.blue; ctx.beginPath(); ctx.arc(x + d * cos(a), y + d * sin(a), 1.8, 0, 7); ctx.fill();
      });
      // One photon. Its steps are drawn shorter in thick fog, on a squeezed scale.
      const step = clamp(0.1 * w * 10 ** (0.55 * log10(c.path / 3000)), 0.07 * w, 3 * w);
      let [x, y, a] = [box.x0, box.y0 + h * 0.52, 0];
      ctx.strokeStyle = C.yellow; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y);
      for (let i = 0; i < 26; i++) {
        x += step * cos(a); y += step * sin(a); ctx.lineTo(x, y);
        if (x > box.x1 || x < box.x0 || y < box.y0 || y > box.y1) break;
        a = (toss(i + 31) - 0.5) * 2 * PI * 0.9;
      }
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = C.grid; ctx.lineWidth = 1; ctx.strokeRect(box.x0, box.y0, w, h);
    words(ctx, 'protons, electrons, one ray', box.x0 + w / 2, box.y1 + 14, { color: C.muted });

    P = plotIn(B, right, { lo: 2600, hi: 4600 }, { lo: 0, hi: 1 }, { left: 40, right: 16, top: 30, bottom: 42 });
    P.at = null;
    axes(P, { xLabel: 'temperature, K', yLabel: 'share of electrons free' });
    if (blind) return;
    const curve = (eta) => Array.from({ length: 81 }, (_, i) => { const T = 2600 + 25 * i; return [T, freeShare(T, eta)]; });
    if (Math.abs(s.logEta - log10(ETA)) > 0.02) { line(P, curve(ETA), { color: alpha(C.text, 0.5), width: 1.3, dash: [5, 4] }); words(ctx, 'dashed: ours', P.box.x1, P.box.y1 - 10, { color: C.dim, align: 'right', edge: C.bg }); }
    line(P, curve(c.eta), { color: C.yellow, width: 2.6 });
    words(ctx, 'clear', P.box.x0 + 6, P.box.y1 - 32, { color: C.blue, align: 'left', edge: C.bg });
    words(ctx, 'fog', P.box.x1 - 6, P.box.y0 + 16, { color: C.gold, align: 'right', edge: C.bg });
    bead(P, s.T, c.x);
    P.at = [P.X(s.T), P.Y(c.x)];
  },
  law: () => [String.raw`\frac{x^2}{1-x}=\frac{1}{n}\left(\frac{2\pi m_ekT}{h^2}\right)^{3/2}e^{-E/kT}`, String.raw`E=13.6\ \text{eV}`],
  liveRows: (s, c) => kv('Electrons free', `${amount(100 * c.x)}%`) + kv('Free path of light', `${amount(c.path)} ly`) + kv('Free path ÷ c/H', amount(c.ratio)) + kv('Half are bound at', kelvin(c.half)) + kv('Photons for each atom', amount(1 / c.eta)),
  readout: (s, c) => cells([['Electrons free', `${amount(100 * c.x)}%`], ['Redshift', amount(c.z)], ['Light goes', `${amount(c.path)} ly`]]),
  coach(s, c) {
    if (c.ratio > 1) return { title: 'Clear', body: 'Light now meets no electron in all the time the universe has existed. Most of it has flown straight ever since. Some of it ends in our telescopes.' };
    if (c.x > 0.9) return { title: 'Thick fog', body: 'Free electrons bounce the light about. It gets a few thousand light-years and then turns. You could not see from one place to the next.' };
    return { title: 'Atoms are forming', body: 'Protons catch electrons and keep them. An atom ignores most of this light, so the fog thins fast.' };
  },
});

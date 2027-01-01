/**
 * Helium from the first minutes. The learner sets how many atoms there are for each photon and sees what comes out.
 */
import { B_D, ETA, MEV_K, firstMinutes, helium, off, startHeat, atHeat, baryons } from '@flux/subjects/physics/cosmos-hot.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, axes, begin, line, plotIn } from './diagram.js';
import { amount, bead, clamp, decade, halves, words } from './kit.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const { log10, hypot, min, round, floor, sqrt, cos, sin } = Math;
const SLIDERS = [
  { key: 'logEta', label: 'Atoms for each photon', min: -10.3, max: -8, step: 0.01, log: true },
  { key: 'kinds', label: 'Kinds of neutrino', min: 2, max: 5, step: 0.1 },
  { key: 'tau', label: 'Life of a free neutron, s', min: 200, max: 1500, step: 0.1 },
];
const SCENARIOS = [
  { id: 'ours', name: 'The measured mix', eta: ETA, kinds: 3, tau: 878.4 },
  { id: 'thin', name: 'Six times fewer atoms', eta: 1e-10, kinds: 3, tau: 878.4 },
  { id: 'four', name: 'A fourth kind of neutrino', eta: ETA, kinds: 4, tau: 878.4 },
  { id: 'short', name: 'Neutrons that live 300 s', eta: ETA, kinds: 3, tau: 300 },
];
const ETAS = Array.from({ length: 24 }, (_, i) => 10 ** (-10.3 + (i * 2.3) / 23));
/** Ninety-six protons and neutrons: a place for each group of four. */
const SEATS = Array.from({ length: 24 }, (_, i) => { const r = sqrt((i + 0.5) / 24); return [r * cos(i * 2.39996), r * sin(i * 2.39996), (i * 7) % 24]; });
let P = null;

export default defineLab({
  id: 'helium',
  exam: 'u6',
  title: 'Helium in the oven',
  app: false,
  hint: 'Drag the bead: more or fewer atoms for each photon.',
  gapLimit: 0.02,
  defaultState: () => ({ logEta: log10(ETA), kinds: 3, tau: 878.4, scenarioId: 'ours' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) { const { eta, kinds, tau } = SCENARIOS.find((x) => x.id === id); Object.assign(s, { logEta: log10(eta), kinds, tau, scenarioId: id }); },
  controls: () => `${sliders(SLIDERS, { logEta: log10(ETA), kinds: 3, tau: 878.4 })}<p class="tiny">A simple rule: when enough deuterium lasts, every neutron left ends in helium. The moment is set so that our own mix gives what full calculations find.</p>`,
  bind: (api) => bindSliders(SLIDERS, api),
  syncControls: (s) => syncSliders(SLIDERS, s),
  compute(s) { const eta = 10 ** s.logEta; const h = helium({ tau: s.tau, kinds: s.kinds, eta }); return { ...h, eta, heat: h.T * MEV_K, each: B_D / h.T, share: 4.9 * (eta / ETA), atoms: baryons() * (eta / ETA), gap: off(h.Y, h.check) }; },
  hand: {
    near: (s, x, y) => !!P && P.at && hypot(x - P.at[0], y - P.at[1]) < 32,
    move(s, x) { s.logEta = clamp(log10(P.X.invert(x)), -10.3, -8); },
  },
  predictions: [
    { id: 'he-four', scenario: 'ours', ask: 'Add a fourth kind of neutrino. How much helium comes out?', apply(s) { s.kinds = 4; }, watch: [{ id: 'y', label: 'helium', get: (c) => c.Y }], expect: { y: 'bigger' }, why: 'Space grows faster, so the swapping stops sooner and leaves more neutrons. This was a way to count the kinds of neutrino before machines on Earth did.' },
    { id: 'he-thin', scenario: 'ours', ask: 'Take six times fewer atoms for the same light. When does fusion start?', apply(s) { s.logEta = -10; }, watch: [{ id: 't', label: 'time when fusion starts', get: (c) => c.t }], expect: { t: 'bigger' }, why: 'Each atom now faces more photons, so it must get colder before deuterium lasts. More neutrons decay meanwhile and there is a little less helium.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.4);
    const mid = [(left.x0 + left.x1) / 2, (left.y0 + left.y1) / 2 - 16];
    const R = min(left.x1 - left.x0, left.y1 - left.y0 - 50) / 2 - 12;
    ctx.fillStyle = alpha(C.gold, 0.05); ctx.beginPath(); ctx.arc(...mid, R + 9, 0, 7); ctx.fill();
    const many = round(24 * c.Y);
    const d = clamp(R / 22, 2, 5);
    if (blind) words(ctx, '?', ...mid, { color: C.muted, bold: true });
    else SEATS.forEach(([x, y, rank]) => {
      const at = [mid[0] + x * R * 0.94, mid[1] + y * R * 0.94];
      const tight = rank < many;
      const far = tight ? d : 2.3 * d;
      if (tight) { ctx.strokeStyle = alpha(C.yellow, 0.7); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(...at, 2.5 * d, 0, 7); ctx.stroke(); }
      for (const [i, [u, v]] of [[1, 0], [0, 1], [-1, 0], [0, -1]].entries()) { ctx.fillStyle = tight && i % 2 ? C.blue : C.red; ctx.beginPath(); ctx.arc(at[0] + u * far, at[1] + v * far, d, 0, 7); ctx.fill(); }
    });
    words(ctx, blind ? 'after the first minutes' : `${floor(100 * c.Y + 0.5)}% helium by weight`, mid[0], mid[1] + R + 24, { color: blind ? C.muted : C.yellow, bold: !blind });
    if (!blind) words(ctx, `${100 - floor(100 * c.Y + 0.5)}% hydrogen`, mid[0], mid[1] + R + 41, { color: C.muted });

    P = plotIn(B, right, { lo: 5e-11, hi: 1e-8, log: true }, { lo: 0, hi: 0.4 }, { left: 40, right: 16, top: 30, bottom: 42 });
    P.at = null;
    axes(P, { xLabel: 'atoms for each photon', yLabel: 'helium, share of the weight', xFmt: (v) => (Math.abs(log10(v) - round(log10(v))) < 0.01 ? decade(v) : '') });
    if (blind) return;
    const rows = firstMinutes({ tau: s.tau, kinds: s.kinds });
    line(P, [[5e-11, 0.25], [1e-8, 0.25]], { color: alpha(C.green, 0.8), width: 1.3, dash: [5, 4] });
    words(ctx, 'dashed: seen in old gas', P.box.x1, P.box.y0 + 8, { color: C.green, align: 'right', edge: C.bg });
    line(P, ETAS.map((e) => [e, 2 * atHeat(rows, startHeat(e)).X]), { color: C.yellow, width: 2.6 });
    bead(P, c.eta, c.Y);
    P.at = [P.X(c.eta), P.Y(c.Y)];
  },
  law: () => [String.raw`n+p\to d+\gamma`, String.raw`Y=\frac{2\,n/p}{1+n/p}=2X_n`],
  liveRows: (s, c) => kv('Fusion starts at', `${amount(c.heat)} K`) + kv('Time then', `${amount(c.t)} s`) + kv('Neutrons left then', `${amount(100 * c.X)}%`) + kv('Atoms in 1 m³ today', amount(c.atoms)) + kv('Ordinary matter ÷ critical', `${amount(c.share)}%`),
  readout: (s, c) => cells([['Helium by weight', `${amount(100 * c.Y)}%`], ['Fusion starts after', `${amount(c.t)} s`], ['Ordinary matter', `${amount(c.share)}% of critical`]]),
  coach(s, c) {
    if (s.kinds > 3.4 || s.kinds < 2.6) return { title: 'Helium counts neutrinos', body: 'Each extra kind of neutrino adds about 1.3% of helium. The helium in old gas fits three kinds and leaves no room for a fourth of the usual sort.' };
    if (s.tau < 800 || s.tau > 960) return { title: 'The neutron’s clock matters', body: 'The life of the free neutron sets both when the swapping stops and how many neutrons die in the wait. That is why it is measured with such care.' };
    if (Math.abs(s.logEta - log10(ETA)) > 0.1) return { title: 'Helium hardly cares', body: 'The curve is nearly flat. A hundred times more atoms changes helium by only a tenth. Deuterium, which the lab leaves out, changes by a large factor. It is the better scale for weighing atoms.' };
    return { title: 'A quarter of the weight', body: 'One neutron for each seven protons, and two of each in a helium nucleus. That makes a quarter by weight, as seen everywhere in the sky.' };
  },
});

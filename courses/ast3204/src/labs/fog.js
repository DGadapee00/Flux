/** How far light gets through gas. The learner drags a detector deeper, and the beam fades. */
import { fog, through } from '@flux/subjects/physics/stargas.js';
import { C, alpha, amount, bead, begin, cells, chart, clamp, css, curve, hash, kv, makeLab, near, ticks, trace, words } from './kit.js';

/** Opacities and densities are round values for each place. The notes say where they come from. */
const PLACES = {
  sun: { rho: 2e-4, kappa: 0.03, win: 1e6, unit: 1e3, in: 'km' },
  deep: { rho: 1410, kappa: 0.07, win: 0.06, unit: 0.01, in: 'cm' },
  road: { rho: 5e-5, kappa: 300, win: 400, unit: 1, in: 'm' },
};
const SLIDERS = [
  { key: 'x', label: 'Distance into the gas (share of the picture)', min: 0, max: 1, step: 0.001 },
  { key: 'logD', label: 'Density (× this gas)', min: -1, max: 1, step: 0.01, log: true },
  { key: 'logK', label: 'Opacity (× this gas)', min: -1.2, max: 1, step: 0.01, log: true },
];
const put = (s) => { const p = PLACES[s.place]; return { ...p, ...fog({ rho: p.rho * 10 ** s.logD, kappa: p.kappa * 10 ** s.logK, L: s.x * p.win }) }; };
const far = (c, x) => `${amount(x / c.unit)} ${c.in}`;
const pct = (x) => (x > 0.999 ? '100%' : x < 1e-4 ? 'under 0.01%' : `${amount(100 * x)}%`);
let S = null;
let P = null;

export default makeLab({
  id: 'fog', exam: 'u5', title: 'How far light gets',
  hint: 'Drag the detector deeper into the gas.',
  gapLimit: 2e-3,
  sliders: SLIDERS,
  scenarios: [
    { id: 'sun', name: 'The Sun’s visible surface', place: 'sun', x: 0.3, logD: 0, logK: 0 },
    { id: 'deep', name: 'An average spot inside the Sun', place: 'deep', x: 0.3, logD: 0, logK: 0 },
    { id: 'road', name: 'Fog on a road', place: 'road', x: 0.5, logD: 0, logK: 0 },
  ],
  tip: 'Each dot is one photon out of 120. It stops where the gas takes it.',
  compute: put,
  hand: {
    near: (s, x, y) => (!!S && Math.abs(x - S.X(s.x)) < 26 && y > S.y0 - 20 && y < S.y1 + 20) || (!!P && near(x, y, P.X(s.x), P.Y(P.now))),
    move(s, x) { const at = S && (x - S.x0) / (S.x1 - S.x0); s.x = clamp(at, 0, 1); },
  },
  predictions: [
    { id: 'fog-double', scenario: 'sun', ask: 'Double the density of the Sun’s visible layer. What happens to the distance light goes before it is absorbed?', apply(s) { s.logD = Math.log10(2); }, watch: [{ id: 'l', label: 'Mean free path', get: (c) => c.free }], mode: 'factor', factors: [4, 2, 1, 0.5, 0.25], expect: { l: 0.5 }, why: 'The mean free path is 1/κρ. Twice as much gas in the way halves it.' },
    { id: 'fog-square', scenario: 'road', ask: 'Go twice as far into the fog. What happens to the optical depth?', apply(s) { s.x *= 2; }, watch: [{ id: 't', label: 'Optical depth', get: (c) => c.tau }], mode: 'factor', factors: [7.4, 4, 2, 1], expect: { t: 2 }, why: 'Optical depth counts mean free paths, so it doubles. The light that is left is squared: half becomes a quarter, a tenth becomes a hundredth.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const H = free.y1 - free.y0;
    const [x0, x1] = [free.x0 + 46, free.x1 - 16];
    const [y0, y1] = [free.y0 + 24, free.y0 + 24 + Math.max(54, 0.3 * H)];
    const X = (v) => x0 + v * (x1 - x0);
    S = { X, x0, x1, y0, y1 };
    // The gas, denser when there is more of it.
    ctx.fillStyle = `rgba(120, 130, 150, ${clamp(0.16 + 0.1 * (s.logD + s.logK), 0.05, 0.36)})`;
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    const mid = (y0 + y1) / 2;
    const half = (y1 - y0) / 2 - 7;
    ctx.fillStyle = '#ffe9b0';
    ctx.fillRect(free.x0 + 14, mid - half, 12, 2 * half);
    const share = c.free / c.win;
    if (!blind) {
      const glow = ctx.createLinearGradient(x0, 0, x1, 0);
      for (let i = 0; i <= 20; i++) glow.addColorStop(i / 20, css([255, 226, 150], 0.75 * through(i / 20 / share)));
      ctx.fillStyle = glow;
      ctx.fillRect(x0, mid - half, x1 - x0, 2 * half);
      for (let i = 0; i < 120; i++) {
        const at = -Math.log(1 - hash(i)) * share;
        if (at > 1) continue;
        ctx.fillStyle = at < s.x ? alpha(C.red, 0.95) : alpha(C.text, 0.35);
        ctx.beginPath(); ctx.arc(X(at), mid - half + 4 + (2 * half - 8) * hash(i + 500), 2, 0, 2 * Math.PI); ctx.fill();
      }
    }
    ctx.fillStyle = C.blue;
    ctx.fillRect(X(s.x) - 2, y0 - 4, 4, y1 - y0 + 8);
    words(ctx, 'light in', free.x0 + 8, y0 - 12, { color: C.muted, align: 'left' });
    words(ctx, 'detector', clamp(X(s.x), x0 + 64, x1 - 28), y0 - 12, { color: C.blue, bold: true });
    if (blind) { P = null; return; }
    const top = { left: 46, right: 16, top: 34, bottom: 42 };
    const t = ticks(0, 0.25, 0.5, 0.75, 1).map(([v]) => [v, amount((v * c.win) / c.unit)]);
    P = chart(B, { ...free, y0: y1 + 12 }, { lo: 0, hi: 1, ticks: t, label: `Distance into the gas, ${c.in}` }, { lo: 0, hi: 1.02, ticks: [[0, '0'], [0.5, '50%'], [1, '100%']], label: 'Light still in the beam' }, top);
    P.now = c.left;
    trace(P, curve((v) => through(v / share), 0, 1), { color: C.text, width: 2.5 });
    if (share < 0.93) {
      trace(P, [[share, 0], [share, through(1)]], { color: C.green, width: 1.5, dash: [4, 4] });
      words(ctx, 'one mean free path: 37% left', P.X(share) + (share > 0.45 ? -8 : 8), P.Y(through(1)) - 12, { color: C.green, align: share > 0.45 ? 'right' : 'left', edge: 'rgba(14, 15, 18, 0.9)' });
    }
    bead(P, s.x, c.left);
  },
  law: () => [String.raw`I = I_0\,e^{-\tau}`, String.raw`\tau=\kappa\rho L=\frac{L}{\ell}`],
  liveRows: (s, c) => kv('Density', `${c.rho < 0.01 ? c.rho.toExponential(1).replace('e-', ' × 10⁻').replace(/⁻(\d)/, (_, d) => `⁻${'⁰¹²³⁴⁵⁶⁷⁸⁹'[d]}`) : amount(c.rho)} kg/m³`) + kv('Opacity', `${amount(c.kappa)} m²/kg`) + kv('Mean free path', far(c, c.free)) + kv('Optical depth', amount(c.tau)) + kv('Light left', pct(c.left)),
  readout: (s, c) => cells([['Depth', far(c, c.L)], ['Mean free path', far(c, c.free)], ['Optical depth', amount(c.tau)], ['Light left', pct(c.left)]]),
  coach(s, c) {
    if (c.tau < 0.3) return { title: 'Thin gas', body: 'The path is a small part of one mean free path. Nearly all the light goes straight through, and you see whatever is behind.' };
    if (c.tau > 3) return { title: 'Thick gas', body: 'Hardly any of this beam arrives. You cannot see this deep. What you would see instead is light that the gas itself sent off nearer to you.' };
    return { title: 'The edge of seeing', body: 'Near an optical depth of 1, some light gets through and some does not. A star’s visible surface is this layer. There is no solid edge there.' };
  },
});

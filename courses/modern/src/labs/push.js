/** Pour energy into a particle and watch its speed stop growing while its momentum does not. */
import { REST, push } from '@flux/subjects/physics/modern-relativity.js';
import { lab } from './kit.js';
import { C, alpha, amount, bead, clamp, curve, dot, graph, halves, log10, mark, min, path, power, small, words } from './paint.js';

const WHO = [['electron', 'electron'], ['muon', 'muon'], ['proton', 'proton']];
const at = (who, K) => ({ who, logK: log10(K) });
export const mev = (x) => (x >= 1e6 ? `${amount(x / 1e6)} TeV` : x >= 1e3 ? `${amount(x / 1e3)} GeV` : x >= 1 ? `${amount(x)} MeV` : `${amount(x * 1000)} keV`);
/** Kinetic energy in MeV and speed squared in units of c², from the Bertozzi runs on Wikipedia's page. */
const RUNS = [[0.5, 0.752], [1, 0.828], [1.5, 0.922], [4.5, 0.974], [15, 1]];
export default lab({
  id: 'push', exam: 'u5', title: 'Push toward c',
  hint: 'Drag the corner of the triangle, or the bead on the graph, to pour in more energy.',
  note: 'The triangle has the rest energy along the bottom and the momentum, times c, up the side. The long side is the total energy.',
  controls: [
    { key: 'who', label: 'Particle', options: WHO },
    { key: 'logK', label: 'Kinetic energy (MeV)', min: -2, max: 7, step: 0.01, log: true },
  ],
  scenarios: [
    { id: 'bertozzi', name: 'An electron with 1.5 MeV', v: at('electron', 1.5) },
    { id: 'tube', name: 'An electron in a 100 kV X-ray tube', v: at('electron', 0.1) },
    { id: 'clinic', name: 'A proton for cancer treatment, 200 MeV', v: at('proton', 200) },
    { id: 'lhc', name: 'A proton with 6.8 TeV', v: at('proton', 6.8e6) },
  ],
  compute: (s) => push({ E0: REST[s.who], K: 10 ** s.logK }),
  gap: 2e-3,
  predictions: [
    { id: 'push-0', scenario: 'lhc', ask: 'The proton has 6.8 TeV. Double its energy. By what factor does its momentum change?', apply(s) { s.logK += log10(2); }, watch: [{ id: 'pc', label: 'Momentum', get: (c) => c.pc }], mode: 'factor', factors: [4, 2, 1.41, 1], tol: 0.01, expect: { pc: 2 }, why: 'Far above its rest energy, E is almost equal to pc. So the two double together. The speed hardly moves.' },
    { id: 'push-1', scenario: 'bertozzi', ask: 'Give the electron ten times the energy: 15 MeV in place of 1.5. By what factor does its speed change, to the nearest choice?', apply(s) { s.logK += 1; }, watch: [{ id: 'v', label: 'Speed', get: (c) => c.beta }], mode: 'factor', factors: [10, 3.16, 1, 0.1], tol: 0.05, expect: { v: 1 }, why: 'It was at 0.967 of light speed already. Now it is at 0.9995. There is almost no speed left to gain.' },
  ],
  draw({ B, ctx, free, s, c, blind, hold }) {
    const [left, right] = halves(free, 0.48);
    const E0 = REST[s.who];
    const box = { x0: left.x0 + 34, x1: left.x1 - 54, y0: left.y0 + 34, y1: left.y1 - 34 };
    const shown = blind ? push({ E0, K: 0.6 * E0 }) : c;
    // The picture keeps its proportions. When the momentum is large, the whole triangle is drawn smaller.
    const k = min((box.x1 - box.x0) / E0, (box.y1 - box.y0) / shown.pc, ((box.y1 - box.y0) / 1.1) / E0);
    const a = [box.x0, box.y1];
    const b = [box.x0 + Math.max(k * E0, 3), box.y1];
    const top = [b[0], box.y1 - k * shown.pc];
    path(ctx, [a, b, top], { color: null, fill: alpha(C.pink, 0.08), close: true });
    path(ctx, [a, b], { color: C.blue, width: 4 });
    path(ctx, [b, top], { color: C.green, width: 4 });
    path(ctx, [a, top], { color: C.pink, width: 4 });
    const thin = b[0] - a[0] < 50;
    words(ctx, `mc² ${mev(E0)}`, a[0] - 8, box.y1 + 16, { color: C.blue, align: 'left' });
    words(ctx, blind ? 'pc' : `pc ${mev(c.pc)}`, b[0] + 10, (b[1] + top[1]) / 2 + 12, { color: C.green, align: 'left', edge: true });
    words(ctx, blind ? 'E' : `E ${mev(c.E)}`, thin ? b[0] + 10 : (a[0] + top[0]) / 2 - 8, thin ? (b[1] + top[1]) / 2 - 14 : (a[1] + top[1]) / 2 - 12, { color: C.pink, align: thin ? 'left' : 'right', edge: true });
    if (!blind) {
      bead(ctx, ...top);
      // Steps, and not places: the picture shrinks as the energy grows. 100 pixels are a factor of ten.
      hold('corner', ...top, (st, x, y, { dy }) => { st.logK = clamp(st.logK - dy / 100, -2, 7); });
    }
    const P = graph(B, right, [-3, 3], [0, 1.3], { xl: 'kinetic energy ÷ mc²', yl: '(v/c)²', xf: (v) => (Math.abs(v - Math.round(v)) < 1e-9 ? power(10 ** v) : '') });
    path(ctx, [[P.box.x0, P.Y(1)], [P.box.x1, P.Y(1)]], { color: alpha(C.yellow, 0.6), dash: [4, 4], width: 1.5 });
    words(ctx, 'light', P.box.x0 + 6, P.Y(1) - 9, { color: C.yellow, align: 'left' });
    if (blind) return;
    const x = (K) => log10(K / E0);
    curve(P, (q) => 2 * 10 ** q, { color: alpha(C.muted, 0.7), dash: [5, 5], width: 1.5 });
    curve(P, (q) => 1 - 1 / (1 + 10 ** q) ** 2, { color: C.pink, width: 2.5 });
    if (s.who === 'electron') for (const [K, b2] of RUNS) dot(P, x(K), b2, { color: C.teal, r: 4 });
    if (s.who === 'electron' && !small(free)) words(ctx, 'green dots: measured in 1964', P.box.x1, P.box.y1 - 12, { color: C.teal, align: 'right' });
    const q = clamp(x(10 ** s.logK), -3, 3);
    mark(P, q, c.beta ** 2);
    hold('graph', P.X(q), P.Y(c.beta ** 2), (st, px) => { st.logK = clamp(P.X.invert(px) + log10(E0), -2, 7); });
  },
  law: () => [String.raw`E=\gamma mc^2=K+mc^2`, String.raw`E^2=(pc)^2+(mc^2)^2`, String.raw`\frac{v}{c}=\frac{pc}{E}`],
  rows: (s, c) => [['Total energy', mev(c.E)], ['Momentum × c', mev(c.pc)], ['γ', amount(c.gamma)], ['Speed', c.beta > 0.9999 ? `c − ${amount((1 - Math.sqrt(1 - 1 / c.gamma ** 2) || 1 / (2 * c.gamma ** 2)) * 299792458)} m/s` : `${amount(c.beta, 4)}c`], ['Newton would say', `${amount(c.newton)}c`]],
  cells: (s, c) => [['Kinetic', mev(10 ** s.logK)], ['γ', amount(c.gamma)], ['Speed', c.beta > 0.9999 ? 'nearly c' : `${amount(c.beta)}c`], ['pc', mev(c.pc)]],
  coach(s, c) {
    if (c.gamma > 20) return { title: 'All energy, no more speed', body: `Here γ is ${amount(c.gamma)}. The triangle is a needle: E and pc are almost the same length. Machines like this sell energy, not speed.` };
    if (c.gamma < 1.05) return { title: 'Newton is still good here', body: 'The kinetic energy is small beside mc², and the dashed line lies on the curve.' };
    if (s.who !== 'electron') return { title: 'Newton falls behind', body: 'The kinetic energy is no longer small beside mc². The curve bends away from the dashed line and stays below c.' };
    return { title: 'A speed limit, measured', body: 'William Bertozzi timed electrons over 8.4 m and then weighed their energy as heat. The speed levelled off at c. The energy did not.' };
  },
});

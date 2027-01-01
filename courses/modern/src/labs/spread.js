/** A wave packet. Squeeze it in space and its momentum spreads. Then let it go. */
import { MASS, packet } from '@flux/subjects/physics/modern-waves.js';
import { lab } from './kit.js';
import { C, alpha, amount, bead, clamp, graph, halves, log10, max, path, shaft, snap, words } from './paint.js';

const at = (who, sx, n = 0) => ({ who, logS: log10(sx), n });
const nm = (x) => (x < 1e-4 ? `${amount(x * 1e6)} fm` : x < 0.1 ? `${amount(x * 1000)} pm` : `${amount(x)} nm`);
export const eV = (x) => (x >= 1e6 ? `${amount(x / 1e6)} MeV` : x >= 1e3 ? `${amount(x / 1e3)} keV` : x >= 0.1 ? `${amount(x)} eV` : x >= 1e-4 ? `${amount(x * 1e3)} meV` : `${amount(x)} eV`);
const sec = (t) => (t === 0 ? '0 s' : t < 1e-15 ? `${amount(t * 1e18)} as` : t < 1e-12 ? `${amount(t * 1e15)} fs` : t < 1e-9 ? `${amount(t * 1e12)} ps` : `${amount(t)} s`);
export default lab({
  id: 'spread', exam: 'u3', title: 'Squeeze a wave',
  hint: 'Drag the edge of the packet to squeeze it. Drag the edge of the momentum hump the other way.',
  note: 'Widths are standard deviations. One spreading time is when the spread of speeds has added as much as the first width.',
  controls: [
    { key: 'who', label: 'Particle', options: [['electron', 'electron'], ['proton', 'proton'], ['c60', 'C60, a ball of 60 carbon atoms']] },
    { key: 'logS', label: 'Width at the start (nm)', min: -6, max: 1, step: 0.01, log: true },
    { key: 'n', label: 'Time passed, in spreading times', min: 0, max: 4, step: 0.01 },
  ],
  scenarios: [
    { id: 'atom', name: 'An electron in the space of an atom', v: at('electron', 0.1) },
    { id: 'dot', name: 'An electron in a 5 nm dot', v: at('electron', 5) },
    { id: 'free', name: 'Let the first one go', v: at('electron', 0.1, 2) },
    { id: 'nucleus', name: 'A proton in a nucleus', v: at('proton', 2e-6) },
    { id: 'ball', name: 'A C60 molecule, 1 nm', v: at('c60', 1) },
  ],
  motion: 6,
  compute: (s) => packet({ mc2: MASS[s.who], sx: 10 ** s.logS, n: s.n }),
  gap: 3e-3,
  predictions: [
    { id: 'spread-0', scenario: 'atom', ask: 'Squeeze the packet to half its width. By what factor does the spread of momentum change?', apply(s) { s.logS -= log10(2); }, watch: [{ id: 'p', label: 'Spread of momentum', get: (c) => c.dpc }], mode: 'factor', factors: [4, 2, 1, 0.5], expect: { p: 2 }, why: 'The product of the two widths stays at ħ/2. Half of one is twice the other.' },
    { id: 'spread-1', scenario: 'atom', ask: 'Use a proton in place of the electron, in the same width. What happens to the least kinetic energy?', apply(s) { s.who = 'proton'; }, watch: [{ id: 'K', label: 'Least kinetic energy', get: (c) => c.Kmin }], expect: { K: 'smaller' }, why: 'The spread of momentum is the same. But p²/2m is 1836 times smaller for the heavier proton.' },
  ],
  draw({ B, ctx, free, s, c, blind, hold, t }) {
    const [top, low] = halves(free, 0.52);
    const sx = 10 ** s.logS;
    // The ruler goes in steps of ten, so that a squeeze shows as a squeeze.
    const pick = (v) => { const e = Math.floor(log10(v)); const m = v / 10 ** e; return (m < 2 ? 2 : m < 5 ? 5 : 10) * 10 ** e; };
    const E = 4 * pick(sx) * 1.0001;
    const P = graph(B, { ...top }, [-E, E], [-1.15, 1.25], { xl: 'place', xf: () => '', yf: () => '', pad: { left: 20, right: 14, top: 26, bottom: 34 } });
    const wide = blind ? sx : c.wide;
    const amp = Math.sqrt(sx / wide);
    const k = (2 * Math.PI) / (E / 9);
    const pts = []; const up = []; const dn = [];
    for (let i = 0; i <= 500; i++) {
      const x = -E + (2 * E * i) / 500;
      const env = amp * Math.exp(-x * x / 4 / wide / wide);
      // Waves of short length run ahead once it has spread.
      const chirp = blind ? 0 : (s.n * x * x) / (4 * wide * wide);
      pts.push([P.X(x), P.Y(env * Math.cos(k * x + chirp - 2 * t))]); up.push([P.X(x), P.Y(env)]); dn.push([P.X(x), P.Y(-env)]);
    }
    path(ctx, [...up, ...dn.reverse()], { color: null, fill: alpha(C.blue, 0.12), close: true });
    path(ctx, pts, { color: C.blue, width: 1.8 });
    const y = P.Y(amp * Math.exp(-0.25));
    path(ctx, [[P.X(0), P.Y(-1.02)], [P.X(Math.min(E, wide)), P.Y(-1.02)]], { color: C.text, width: 2.5 });
    words(ctx, blind ? `Δx ${nm(sx)}` : `Δx = ${nm(wide)}`, P.X(0) - 8, P.Y(-1.02), { color: C.text, align: 'right', bold: true, edge: true });
    // The ruler may change while the edge is pulled, so the width follows steps and not places.
    if (s.n === 0 || blind) { bead(ctx, P.X(sx), y); hold('place', P.X(sx), y, (st, x, y0, { dx }) => { st.n = 0; st.logS = clamp(st.logS + dx / 160, -6, 1); }); }
    else { const px = Math.min(P.box.x1 - 8, P.X(wide)); bead(ctx, px, y); hold('place', px, y, (st, x) => { const r = clamp(P.X.invert(x), sx, E) / sx; st.n = snap(clamp(Math.sqrt(max(0, r * r - 1)), 0, 4), 0.01); }); }
    // Momentum, in units that go with the ruler above.
    const pE = 197.327 / (2 * (E / 4)) * 5;
    const Q = graph(B, low, [-pE, pE], [0, 1.3], { xl: 'momentum × c', xf: () => '', yf: () => '', pad: { left: 20, right: 14, top: 26, bottom: 34 } });
    if (blind) { words(ctx, 'how wide?', (Q.box.x0 + Q.box.x1) / 2, (Q.box.y0 + Q.box.y1) / 2); return; }
    const hump = Array.from({ length: 301 }, (_, i) => { const p = -pE + (2 * pE * i) / 300; return [Q.X(p), Q.Y(Math.exp(-p * p / 2 / c.dpc ** 2))]; });
    path(ctx, [[Q.X(-pE), Q.Y(0)], ...hump, [Q.X(pE), Q.Y(0)]], { color: null, fill: alpha(C.pink, 0.14), close: true });
    path(ctx, hump, { color: C.pink, width: 2.5 });
    const qx = Math.min(Q.X(c.dpc), Q.box.x1 - 8);
    shaft(ctx, Q.X(0), Q.Y(0.12), qx, Q.Y(0.12), C.text, 2.5);
    words(ctx, `Δp·c = ${eV(c.dpc)}`, Q.X(0), Q.Y(1.15), { color: C.text, bold: true, edge: true });
    bead(ctx, qx, Q.Y(Math.exp(-0.5)));
    hold('momentum', qx, Q.Y(Math.exp(-0.5)), (st, x, y0, { dx }) => { st.n = 0; st.logS = clamp(st.logS - dx / 160, -6, 1); });
  },
  law: () => [String.raw`\Delta x\,\Delta p\ge\frac{\hbar}{2}`, String.raw`\Delta x(t)=\Delta x_0\sqrt{1+(t/\tau)^2}`],
  rows: (s, c) => [['Spread of momentum × c', eV(c.dpc)], ['Δx·Δp at the start', 'ħ/2, the least'], ['Least kinetic energy', eV(c.Kmin)], ['One spreading time', sec(c.tau)], ['Width now', nm(c.wide)]],
  cells: (s, c) => [['Width now', nm(c.wide)], ['Δp × c', eV(c.dpc)], ['Least energy', eV(c.Kmin)], ['Time', sec(c.t)]],
  coach(s, c) {
    if (s.n > 0) return { title: 'It spreads, because its speeds differ', body: 'The packet has a range of momenta. The fast parts run ahead. The momentum hump stays as it was, since no force acts.' };
    if (c.Kmin > 1e5) return { title: 'Small means violent', body: `In so small a space the least energy is ${eV(c.Kmin)}. This is the scale of nuclear energies, and it comes from size alone.` };
    return { title: 'No rest in a small box', body: `Hold it within this width, and it must have at least ${eV(c.Kmin)}. So nothing that is held can be at rest.` };
  },
});

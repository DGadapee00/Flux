/** Molecules in a box and the spread of their speeds. Who is faster than the mark? */
import { GASES, gas } from '@flux/subjects/physics/modern-many.js';
import { lab } from './kit.js';
import { C, alpha, amount, ball, bead, clamp, curve, graph, halves, path, seeded, small, snap, words } from './paint.js';

const at = (kind, T, v) => ({ gas: kind, T, v });
const NAME = { hydrogen: 'hydrogen, H₂', helium: 'helium, He', nitrogen: 'nitrogen, N₂', carbon: 'carbon dioxide, CO₂' };
const LOOK = { hydrogen: [3, C.text], helium: [3.5, C.yellow], nitrogen: [5, C.blue], carbon: [6.5, C.red] };
const share = (f) => (f >= 0.001 ? `${amount(100 * f)}%` : f < 1e-60 ? 'none' : `1 in ${amount(1 / f)}`);
export { share };
/** Fixed directions and starting places, and a speed for each dot from the curve itself. */
const DOTS = (() => {
  const R = seeded(11); const out = [];
  while (out.length < 70) { const x = 3 * R(); if (R() < x * x * Math.exp(1 - x * x)) out.push([R(), R(), 2 * Math.PI * R(), x]); }
  return out;
})();
const fold = (q) => { const m = ((q % 2) + 2) % 2; return m < 1 ? m : 2 - m; };
export default lab({
  id: 'gas-speeds', exam: 'u7', title: 'The spread of speeds',
  hint: 'Drag the line on the graph: how many are faster? Drag the green top of the curve sideways to heat or cool.',
  note: 'The dots move in slow motion, and their speeds follow the curve. Those above the mark are bright.',
  controls: [
    { key: 'v', label: 'The mark (m/s)', min: 50, max: 4000, step: 10 },
    { key: 'T', label: 'Temperature (K)', min: 100, max: 1500, step: 5 },
    { key: 'gas', label: 'Gas', options: Object.entries(NAME) },
  ],
  scenarios: [
    { id: 'air', name: 'Nitrogen in a room, 300 K', v: at('nitrogen', 300, 800) },
    { id: 'hot', name: 'The same at 1200 K', v: at('nitrogen', 1200, 800) },
    { id: 'light', name: 'Helium at 300 K', v: at('helium', 300, 2000) },
    { id: 'h2', name: 'Hydrogen at 300 K', v: at('hydrogen', 300, 3000) },
  ],
  motion: 8,
  compute: gas,
  gap: 1e-3,
  predictions: [
    { id: 'gas-speeds-0', scenario: 'air', ask: 'Heat the gas from 300 K to 1200 K, four times as hot. By what factor does the average speed change?', apply(s) { s.T = 1200; }, watch: [{ id: 'v', label: 'Average speed', get: (c) => c.ave }], mode: 'factor', factors: [16, 4, 2, 1.41], expect: { v: 2 }, why: 'Temperature sets the average energy, and energy goes as speed squared. Four times the energy is twice the speed.' },
    { id: 'gas-speeds-1', scenario: 'air', ask: 'Put helium in the box at the same temperature. What happens to the average energy of a particle?', apply(s) { s.gas = 'helium'; }, watch: [{ id: 'K', label: 'Average energy of its flight', get: (c) => c.K }], expect: { K: 'same' }, why: 'The energy is 3kT/2 for every gas. Helium is seven times lighter than nitrogen, so it has to be faster.' },
  ],
  draw({ B, ctx, free, s, c, blind, hold, t }) {
    const [left, right] = halves(free, 0.46);
    const b = { x0: left.x0 + 8, x1: left.x1 - 8, y0: left.y0 + 20, y1: left.y1 - 6 };
    path(ctx, [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]], { color: alpha(C.muted, 0.6), close: true, width: 2 });
    words(ctx, `${NAME[s.gas].split(',')[0]}, ${amount(s.T)} K`, b.x0, left.y0 + 8, { align: 'left', color: C.text });
    const [r, color] = LOOK[s.gas];
    const q = (c.likely / 400) * 0.05;
    for (const [x, y, a, v] of DOTS) {
      const far = v * q * t;
      const px = b.x0 + 8 + fold(x + far * Math.cos(a)) * (b.x1 - b.x0 - 16);
      const py = b.y0 + 8 + fold(y + (far * Math.sin(a) * (b.x1 - b.x0)) / (b.y1 - b.y0)) * (b.y1 - b.y0 - 16);
      const fast = v * c.likely > s.v;
      ball(ctx, px, py, r * (small(free) ? 0.75 : 1), !blind && fast ? C.pink : alpha(color, 0.55));
    }
    const light = s.gas === 'hydrogen' || s.gas === 'helium';
    const E = light ? 5000 : 2500;
    // The height is fixed by the slowest curve that is still easy to read.
    const top = (light ? 1.2e-3 : 3.1e-3);
    const P = graph(B, right, [0, E], [0, top], { xl: 'speed, m/s', yl: 'share of the molecules', yf: () => '', pad: { left: 20, right: 14, top: 26, bottom: 34 } });
    const f = (v) => { const x = v / c.likely; return ((4 / Math.sqrt(Math.PI)) * x * x * Math.exp(-x * x)) / c.likely; };
    const X = P.X(Math.min(s.v, E));
    if (!blind) {
      const pts = [];
      for (let i = 0; i <= 100; i++) { const v = s.v + ((E - s.v) * i) / 100; if (v >= s.v) pts.push([P.X(v), P.Y(Math.min(top, f(v)))]); }
      if (s.v < E) path(ctx, [[X, P.Y(0)], ...pts, [P.X(E), P.Y(0)]], { color: null, fill: alpha(C.pink, 0.4), close: true });
      curve(P, (v) => Math.min(top, f(v)), { color: C.pink, width: 2.5 });
      const py = P.Y(Math.min(top, f(c.likely)));
      ball(ctx, P.X(c.likely), py, 7, C.green); 
      hold('heat', P.X(c.likely), py, (st, x, y, { dx }) => { const v = Math.max(100, c.likely + (dx / (P.X(E) - P.X(0))) * E); st.T = clamp((st.T * v * v) / c.likely ** 2, 100, 1500); });
      words(ctx, `faster: ${share(c.faster)}`, P.box.x1 - 4, P.box.y0 + 10, { color: C.pink, bold: true, align: 'right', edge: true });
    }
    path(ctx, [[X, P.box.y0 + 22], [X, P.box.y1]], { color: C.yellow, width: 2 });
    const by = P.box.y0 + 0.45 * (P.box.y1 - P.box.y0);
    bead(ctx, X, by);
    hold('mark', X, by, (st, x) => { st.v = snap(clamp(P.X.invert(x), 50, Math.min(4000, E)), 10); });
  },
  law: () => [String.raw`\overline{\tfrac12mv^2}=\tfrac32kT`, String.raw`f(v)\propto v^2e^{-mv^2/2kT}`],
  rows: (s, c) => [['Most likely speed', `${amount(c.likely)} m/s`], ['Average speed', `${amount(c.ave)} m/s`], ['Root of the mean square', `${amount(c.rms)} m/s`], ['Average energy', `${amount(c.K)} eV`], ['Faster than the mark', share(c.faster)]],
  cells: (s, c) => [['Most likely', `${amount(c.likely)} m/s`], ['Average', `${amount(c.ave)} m/s`], ['Energy', `${amount(c.K)} eV`], ['Above mark', share(c.faster)]],
  coach(s, c) {
    if (c.faster < 1e-3) return { title: 'A long thin tail', body: 'Hardly any are so fast. Yet there are so many molecules that some always are. Heat the gas a little, and the tail grows by a large factor.' };
    return { title: 'No one speed', body: 'Collisions keep passing energy round. Some molecules are slow and some are fast, and the curve stays the same.' };
  },
});

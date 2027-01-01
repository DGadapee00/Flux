/** A grid of unstable nuclei. Nobody knows which goes next. Everybody knows how many. */
import { ISO, YEARS, decay } from '@flux/subjects/physics/modern-nuclei.js';
import { lab } from './kit.js';
import { C, alpha, amount, ball, bead, clamp, curve, graph, halves, mark, path, seeded, small, snap, words } from './paint.js';

const at = (iso, n) => ({ iso, n });
export const long = (t) => (t === 0 ? '0' : t < 3600 ? `${amount(t)} s` : t < 86400 * 2 ? `${amount(t / 3600)} h` : t < YEARS ? `${amount(t / 86400)} days` : t < 1e5 * YEARS ? `${amount(t / YEARS)} years` : t < 1e9 * YEARS ? `${amount(t / YEARS / 1e6)} million years` : `${amount(t / YEARS / 1e9)} billion years`);
/** Each nucleus gets a life drawn by the same rule: in every half-life it has one chance in two. */
const LIFE = (() => { const R = seeded(77); return Array.from({ length: 400 }, () => -Math.log2(1 - R())); })();
export default lab({
  id: 'decay-clock', exam: 'u8', title: 'The decay clock',
  hint: 'Drag the bead along the curve. Time runs in half-lives of the isotope you choose.',
  note: 'Each dot is given a random life, drawn by the law of decay. So the count of dots strays a little from the curve.',
  controls: [
    { key: 'n', label: 'Time passed, in half-lives', min: 0, max: 8, step: 0.01 },
    { key: 'iso', label: 'Isotope', options: Object.entries(ISO).map(([k, v]) => [k, v.name]) },
  ],
  scenarios: [
    { id: 'one', name: 'Carbon-14 after one half-life', v: at('c14', 1) },
    { id: 'three', name: 'Carbon-14 after three', v: at('c14', 3) },
    { id: 'scan', name: 'Technetium in a patient, after a day', v: at('tc99', Number((24 / 6.0066).toFixed(3))) },
    { id: 'radon', name: 'Radon from a cellar, after a week', v: at('rn222', Number((7 / 3.8215).toFixed(3))) },
  ],
  compute: decay,
  gap: 1e-4,
  predictions: [
    { id: 'decay-clock-0', scenario: 'one', ask: 'One half-life has passed, and half of the nuclei are left. Wait for two more. By what factor does the number left change?', apply(s) { s.n = 3; }, watch: [{ id: 'l', label: 'Nuclei left', get: (c) => c.left }], mode: 'factor', factors: [0.5, 0.33, 0.25, 0], expect: { l: 0.25 }, why: 'Each half-life takes half of what is there, and not half of the first number. Two more leave a half of a half.' },
    { id: 'decay-clock-1', scenario: 'one', ask: 'In place of carbon-14, take a gram of tritium after one half-life. What happens to the number of decays in a second?', apply(s) { s.iso = 'h3'; }, watch: [{ id: 'A', label: 'Decays in a second', get: (c) => c.A }], expect: { A: 'bigger' }, why: 'Tritium’s half-life is 12 years in place of 5700. What is short-lived decays fast. A gram of it also holds more atoms.' },
  ],
  draw({ B, ctx, free, s, c, blind, hold }) {
    const [left, right] = halves(free, 0.52);
    const w = left.x1 - left.x0 - 12; const h = left.y1 - left.y0 - 26;
    const cols = Math.max(10, Math.round(Math.sqrt((400 * w) / h))); const rows = Math.ceil(400 / cols);
    const k = Math.min(w / cols, h / rows);
    const x0 = left.x0 + (w - k * cols) / 2 + 6; const y0 = left.y0 + 22 + (h - k * rows) / 2;
    let alive = 0;
    LIFE.forEach((life, i) => { const on = blind || life > s.n; if (on) alive++; const fresh = !blind && !on && life > s.n - 0.06; ball(ctx, x0 + ((i % cols) + 0.5) * k, y0 + (Math.floor(i / cols) + 0.5) * k, k * 0.36, on ? C.blue : fresh ? C.yellow : alpha(C.muted, 0.22)); });
    words(ctx, blind ? '400 nuclei at the start' : `${alive} of 400 left`, (left.x0 + left.x1) / 2, left.y0 + 9, { color: C.text, bold: true, edge: true });
    const P = graph(B, right, [0, 8], [0, 1.05], { xl: 'time, in half-lives', yl: 'share left' });
    if (!blind) {
      const pts = Array.from({ length: 161 }, (_, i) => [P.X(i / 20), P.Y(LIFE.filter((l) => l > i / 20).length / 400)]);
      path(ctx, pts, { color: alpha(C.blue, 0.5), width: 1.5 });
      curve(P, (n) => 0.5 ** n, { color: C.pink, width: 2.5 });
      mark(P, s.n, c.left);
    } else path(ctx, [[P.X(s.n), P.box.y0], [P.X(s.n), P.box.y1]], { color: C.yellow, dash: [4, 4] });
    if (blind) bead(ctx, P.X(s.n), P.Y(0.5));
    hold('time', P.X(s.n), blind ? P.Y(0.5) : P.Y(c.left), (st, x) => { st.n = snap(clamp(P.X.invert(x), 0, 8), 0.01); });
    if (!small(free)) words(ctx, ISO[s.iso].name, P.box.x1 - 6, P.box.y0 + 12, { align: 'right', color: C.text, edge: true });
  },
  law: () => [String.raw`N=N_0\,2^{-t/t_{1/2}}=N_0e^{-\lambda t}`, String.raw`\text{decays per second}=\lambda N,\quad\lambda=\frac{\ln2}{t_{1/2}}`],
  rows: (s, c) => [['Isotope', ISO[s.iso].name], ['Half-life', long(c.half)], ['Time passed', long(c.t)], ['Share left', `${amount(100 * c.left)}%`], ['Average life', long(c.mean)], ['Decays in a second, from 1 g', amount(c.A)]],
  cells: (s, c) => [['Half-life', long(c.half)], ['Time', long(c.t)], ['Left', `${amount(100 * c.left)}%`], ['Per s, from 1 g', amount(c.A)]],
  coach(s, c) {
    if (s.n > 6) return { title: 'The last few', body: 'After many half-lives only a handful are left, and the count jumps about. Dating with carbon-14 ends near 50,000 years for this reason.' };
    return { title: 'No nucleus grows old', body: 'One that has lasted ten half-lives has the same chance as a new one: one in two for the next. So nobody can say which goes next. In a crowd the share is almost certain.' };
  },
});

/**
 * Lines and heat. The learner drags the temperature, and the dark lines of hydrogen and calcium grow and fade.
 */
import { lines } from '@flux/subjects/physics/spectra.js';
import { planck, peakNm } from '@flux/subjects/physics/starlight.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, begin, dot, line, plotIn } from './diagram.js';
import { power } from './hr.js';
import { SUN, amount, clamp, css, hue, kelvin, words } from './star.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const RANGE = [3000, 30000];
const SLIDERS = [{ key: 'T', label: 'Surface temperature', min: RANGE[0], max: RANGE[1], step: 1 }];
const SCENARIOS = [
  { id: 'sun', name: 'The Sun', T: SUN },
  { id: 'red', name: 'Betelgeuse, 3600 K', T: 3600 },
  { id: 'white', name: 'Vega, 10,000 K', T: 10000 },
  { id: 'blue', name: 'Spica, 25,000 K', T: 25000 },
];
/** The letters of the spectral classes, at the middle of each range in OpenStax Astronomy 2e, table 17.2. */
const CLASSES = [['B', 17000], ['A', 8700], ['F', 6700], ['G', 5600], ['K', 4400], ['M', 3300]];
const HYDROGEN = [656.3, 486.1, 434.0, 410.2];
const CALCIUM = [396.8, 393.4];
const BAND = [384, 690];
const TEMPS = Array.from({ length: 121 }, (_, i) => RANGE[0] * 10 ** (i / 120));
const CURVES = ['hydrogen', 'calcium'].map((key) => TEMPS.map((T) => [T, lines({ T })[key]]));
const classOf = (T) => (T > 30000 ? 'O' : T > 10000 ? 'B' : T > 7500 ? 'A' : T > 6000 ? 'F' : T > 5200 ? 'G' : T > 3700 ? 'K' : 'M');
/** How dark a line is drawn, from 0 to 1. It follows the logarithm of the count. */
const dark = (n) => clamp((Math.log10(n) + 0.5) / 4.5, 0, 1);
const ORANGE = '#ff9f5a';
let P = null;

function strip(ctx, box, s, c, blind) {
  const W = box.x1 - box.x0;
  const X = (nm) => box.x0 + ((nm - BAND[0]) / (BAND[1] - BAND[0])) * W;
  const top = planck(clamp(peakNm(s.T), ...BAND) / 1000, s.T);
  for (let i = 0; i < W; i += 2) {
    const nm = BAND[0] + ((i + 1) / W) * (BAND[1] - BAND[0]);
    ctx.fillStyle = css(hue(nm), blind ? 0.5 : 0.2 + 0.8 * (planck(nm / 1000, s.T) / top));
    ctx.fillRect(box.x0 + i, box.y0, 2.5, box.y1 - box.y0);
  }
  if (blind) return;
  for (const [list, n] of [[HYDROGEN, c.hydrogen], [CALCIUM, c.calcium]]) {
    for (const nm of list) {
      ctx.fillStyle = `rgba(6, 7, 9, ${dark(n)})`;
      const w = 1.5 + 2.5 * dark(n);
      ctx.fillRect(X(nm) - w / 2, box.y0, w, box.y1 - box.y0);
    }
  }
  HYDROGEN.forEach((nm) => words(ctx, 'H', X(nm), box.y1 + 11, { color: C.blue }));
  words(ctx, 'Ca', X(395), box.y1 + 11, { color: ORANGE });
}

export default defineLab({
  id: 'lines',
  exam: 'u2',
  title: 'Lines and heat',
  app: false,
  hint: 'Drag the yellow bead: left is hotter. Watch the dark lines in the strip.',
  gapLimit: 1e-6,
  defaultState: () => ({ T: SUN, scenarioId: 'sun' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) { Object.assign(s, { T: SCENARIOS.find((x) => x.id === id).T, scenarioId: id }); },
  controls: () => `${sliders(SLIDERS, { T: SUN })}<p class="tiny">Every star here has the Sun’s mix of atoms. Only the temperature changes.</p>`,
  bind: (api) => bindSliders(SLIDERS, api),
  syncControls: (s) => syncSliders(SLIDERS, s),
  compute: (s) => lines(s),
  hand: {
    near: (s, x, y) => !!P && y > P.box.y0 - 10 && y < P.box.y1 + 10 && Math.abs(x - P.X(s.T)) < 30,
    move(s, x) { s.T = Math.round(clamp(P.X.invert(x), ...RANGE) / 10) * 10; },
  },
  predictions: [
    { id: 'lines-up', scenario: 'sun', ask: 'Heat the Sun’s surface to 9500 K. What happens to its hydrogen lines?', apply(s) { s.T = 9500; }, watch: [{ id: 'h', label: 'the hydrogen lines', get: (c) => c.hydrogen }], expect: { h: 'bigger' }, why: 'Visible hydrogen lines start from the second level. In the Sun almost no atom is hot enough to be there. At 9500 K far more are.' },
    { id: 'lines-down', scenario: 'white', ask: 'Vega is at 10,000 K. Heat it to 25,000 K. What happens to its hydrogen lines?', apply(s) { s.T = 25000; }, watch: [{ id: 'h', label: 'the hydrogen lines', get: (c) => c.hydrogen }], expect: { h: 'smaller' }, why: 'The gas is now so hot that most hydrogen atoms have lost their electron. With no electron there is nothing to absorb a line.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const high = Math.min(90, (free.y1 - free.y0) * 0.17);
    const box = { x0: free.x0 + 46, x1: free.x1 - 14, y0: free.y0 + 12, y1: free.y0 + 12 + high };
    strip(ctx, box, s, c, blind);
    P = plotIn(B, { ...free, y0: box.y1 + 22 }, { lo: 32000, hi: 2900, log: true }, { lo: 0.1, hi: 1e5, log: true }, { left: 46, right: 14, top: 40, bottom: 42 });
    const { X, Y } = P;
    for (const T of [30000, 20000, 10000, 5000, 3000]) {
      ctx.fillStyle = C.grid;
      ctx.fillRect(X(T), P.box.y0, 1, P.box.y1 - P.box.y0);
      words(ctx, T.toLocaleString('en-US'), X(T), P.box.y1 + 12, { color: C.dim });
    }
    for (const e of [0, 2, 4]) {
      ctx.fillStyle = C.grid;
      ctx.fillRect(P.box.x0, Y(10 ** e), P.box.x1 - P.box.x0, 1);
      words(ctx, power(e), P.box.x0 - 6, Y(10 ** e), { color: C.dim, align: 'right' });
    }
    words(ctx, 'Atoms ready to absorb, per billion hydrogen atoms', P.box.x0 - 34, P.box.y0 - 27, { color: C.muted, align: 'left' });
    words(ctx, '← hotter   Temperature, K', P.box.x1, P.box.y1 + 30, { color: C.muted, align: 'right' });
    for (const [name, T] of CLASSES) words(ctx, name, X(T), P.box.y0 - 8, { color: !blind && name === classOf(s.T) ? C.yellow : C.dim, bold: true });
    if (blind) return;
    line(P, CURVES[0], { color: C.blue, width: 2.5 });
    line(P, CURVES[1], { color: ORANGE, width: 2.5 });
    const edge = 'rgba(14, 15, 18, 0.9)';
    words(ctx, 'hydrogen', X(20000), Y(270) - 16, { color: C.blue, bold: true, edge });
    words(ctx, 'calcium', X(5000), Y(2200) - 14, { color: ORANGE, bold: true, edge });
    ctx.fillStyle = alpha(C.yellow, 0.5);
    ctx.fillRect(X(s.T) - 0.5, P.box.y0, 1, P.box.y1 - P.box.y0);
    dot(P, s.T, Math.max(0.1, c.calcium), { color: ORANGE, r: 4.5 });
    dot(P, s.T, Math.max(0.1, c.hydrogen), { color: C.yellow, r: 7, ring: alpha(C.yellow, 0.45) });
  },
  law: () => [String.raw`\frac{n_2}{n_1}=4\,e^{-E/kT}`, String.raw`E=10.2\ \text{eV}`],
  liveRows: (s, c) => kv('Temperature', kelvin(s.T)) + kv('Spectral class', classOf(s.T)) + kv('Hydrogen ready', `${amount(c.hydrogen)} per billion`) + kv('Calcium ready', `${amount(c.calcium)} per billion`),
  readout: (s, c) => cells([['Temperature', kelvin(s.T)], ['Class', classOf(s.T)], ['Hydrogen', `${amount(c.hydrogen)} per billion`], ['Calcium', `${amount(c.calcium)} per billion`]]),
  coach(s, c) {
    if (s.T > 13000) return { title: 'Too hot for lines', body: 'Most hydrogen atoms have lost their electron, and calcium has lost too many. What is left absorbs little. The atoms are still there.' };
    if (s.T > 7800) return { title: 'Hydrogen at its strongest', body: 'Near 10,000 K, enough electrons sit in the second level, and most atoms still hold on to theirs. Cooler or hotter, one of the two fails.' };
    if (c.calcium > c.hydrogen) return { title: 'Calcium wins with few atoms', body: 'Hydrogen outnumbers calcium by almost half a million to one. But here nearly every calcium atom is ready to absorb, and almost no hydrogen atom is. So a strong line does not mean a common atom.' };
    return { title: 'Two balances', body: 'Heat lifts electrons to the second level. More heat takes them away altogether.' };
  },
});

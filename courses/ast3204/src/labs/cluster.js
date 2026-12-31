/**
 * How old is a cluster? The learner drags the age, and the stars leave the main sequence from the top down.
 */
import { MAIN, cluster, leak, lifetime, surfaceOf } from '@flux/subjects/physics/stellar.js';
import { starColor } from '@flux/subjects/physics/starlight.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, begin, dot, line, plotIn } from './diagram.js';
import { hrAxes } from './hr.js';
import { amount, clamp, css, kelvin, words } from './star.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const { log10 } = Math;
const [LOW, HIGH] = [MAIN[0][0], MAIN.at(-1)[0]];
const AGES = [0.1, 4.7];
const SLIDERS = [{ key: 'logAge', label: 'Age (millions of years)', min: AGES[0], max: AGES[1], step: 0.01, log: true }];
/** Ages from OpenStax Astronomy 2e, section 22.3. */
const SCENARIOS = [
  { id: 'm41', name: 'The cluster M41', age: 100 },
  { id: 'young', name: 'The cluster NGC 3293', age: 10 },
  { id: 'old', name: 'An older cluster', age: 4000 },
  { id: 'globular', name: 'A globular cluster', age: 11000 },
];
/** A number from −1 to 1 that looks random and is the same every time. */
const scatter = (i) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return 2 * (v - Math.floor(v)) - 1; };
/** Eighty stars, many small and few large, a little off the line. Fixed, so that the same star stays the same. */
const STARS = Array.from({ length: 80 }, (_, i) => {
  const u = i / 79;
  const M = LOW * (HIGH / LOW) ** (u ** 1.25);
  const nudge = scatter(i);
  return { M, T: surfaceOf(M) * 10 ** (0.012 * nudge), L: leak(M) * 10 ** (0.16 * scatter(i + 200)), life: lifetime(M), nudge };
});
const years = (t) => (t >= 1e9 ? `${amount(t / 1e9)} billion` : `${amount(t / 1e6)} million`);
const suns = (x) => `${amount(x)} ${amount(x) === '1' ? 'Sun' : 'Suns'}`;
let P = null;

export default defineLab({
  id: 'cluster',
  exam: 'u3',
  title: 'Age of a cluster',
  app: false,
  hint: 'Drag the yellow bead down the main sequence. The cluster grows older.',
  gapLimit: 1e-6,
  defaultState: () => ({ logAge: 2, scenarioId: 'm41' }),
  scenarios: SCENARIOS.map(({ id, name }) => ({ id, name })),
  applyScenario(id, s) { Object.assign(s, { logAge: log10(SCENARIOS.find((x) => x.id === id).age), scenarioId: id }); },
  controls: () => `${sliders(SLIDERS, { logAge: 2 })}<p class="tiny">All the stars formed together. The giants and white dwarfs are placed by hand. The main sequence is computed.</p>`,
  bind: (api) => bindSliders(SLIDERS, api),
  syncControls: (s) => syncSliders(SLIDERS, s),
  compute: (s) => cluster(s),
  hand: {
    near: (s, x, y) => !!P && Math.hypot(x - P.X(P.bead[0]), y - P.Y(P.bead[1])) < 30,
    move(s, x, y) {
      const M = clamp(P.Y.invert(y) ** (1 / 3.5), LOW, HIGH);
      s.logAge = Math.round(100 * clamp(log10(lifetime(M) / 1e6), ...AGES)) / 100;
    },
  },
  predictions: [
    { id: 'cluster-age', scenario: 'm41', ask: 'Wait until M41 is 32 times older. By what factor does the mass of the largest star still on the main sequence change?', apply(s) { s.logAge += log10(32); }, watch: [{ id: 'M', label: 'Largest mass left', get: (c) => c.M }], mode: 'factor', factors: [4, 1, 0.25, 0.03125], expect: { M: 0.25 }, why: 'A star’s life goes as its mass to the power −2.5. A quarter of the mass lives 32 times as long.' },
    { id: 'cluster-light', scenario: 'm41', ask: 'M41 grows older. What happens to the light of its brightest main-sequence star?', apply(s) { s.logAge = 3.6; }, watch: [{ id: 'L', label: 'the brightest one’s light', get: (c) => c.L }], expect: { L: 'smaller' }, why: 'The brightest stars burn out first. Each one that leaves was the brightest, so the top of the main sequence keeps moving down.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx } = B;
    P = plotIn(B, B.free, { lo: 60000, hi: 2700, log: true }, { lo: 10 ** -4, hi: 10 ** 6.4, log: true }, { left: 46, right: 14, top: 34, bottom: 42 });
    const { X, Y, box } = P;
    hrAxes(P, { temps: [40000, 20000, 10000, 5000, 3000] });
    const track = Array.from({ length: 60 }, (_, i) => { const M = LOW * (HIGH / LOW) ** (i / 59); return [surfaceOf(M), leak(M)]; });
    line(P, track, { color: alpha(C.text, 0.28), width: 10 });
    P.bead = [c.T, c.L];
    if (blind) return;
    for (const { M, T, L, life, nudge } of STARS) {
      const gone = c.age / life;
      let [t, l, r] = [T, L, 2.2 + 0.7 * log10(M / LOW)];
      if (gone > 1) {
        // A short time as a giant, then a white dwarf if it was under about 8 Suns, or nothing to see.
        if (gone < 1.6) { [t, l, r] = [4000 + 700 * nudge, Math.max(40, 2 * leak(M)) * 10 ** (0.5 * nudge), 5]; }
        else if (M < 8) { [t, l, r] = [clamp(26000 / gone ** 0.25, 5000, 24000), clamp(0.03 / gone ** 0.6, 2e-4, 0.03) * 10 ** (0.3 * nudge), 1.8]; }
        else continue;
      }
      dot(P, t, l, { color: css(starColor(clamp(t, 2400, 40000))), r });
    }
    const edge = 'rgba(14, 15, 18, 0.9)';
    dot(P, c.T, c.L, { color: C.yellow, r: 7, ring: alpha(C.yellow, 0.45) });
    const low = c.T < 7000;
    words(ctx, suns(c.M), X(c.T) + (low ? -16 : 16), Y(c.L) + (low ? 14 : -10), { color: C.yellow, bold: true, align: low ? 'right' : 'left', edge });
    words(ctx, `${years(c.age)} years old`, box.x1 - 4, box.y0 + 12, { color: C.text, bold: true, align: 'right', edge });
    if (c.age > 4e7) words(ctx, 'giants', X(3300), Y(Math.max(40, 2 * c.L)) - 24, { color: C.muted, edge });
    if (c.age > 6e7) words(ctx, 'white dwarfs', X(15000), Y(10 ** -3.6), { color: C.muted, edge });
  },
  law: () => [String.raw`t\approx 10.5\ \text{billion years}\times\frac{M}{L}`, String.raw`t\approx 10.5\ \text{billion years}\times M^{-2.5}`],
  liveRows: (s, c) => kv('Age', `${years(c.age)} years`) + kv('Largest star left', suns(c.M)) + kv('Its light', suns(c.L)) + kv('Its surface', kelvin(c.T)),
  readout: (s, c) => cells([['Age, years', years(c.age)], ['Largest mass left', suns(c.M)], ['Its light', suns(c.L)], ['Its surface', kelvin(c.T)]]),
  coach(s, c) {
    if (c.age > 1.38e10) return { title: 'Older than the universe', body: 'No cluster like this exists yet. The universe is about 13.8 billion years old. Every star under about 0.9 Suns that ever formed alone is still burning.' };
    if (c.M < 1.05) return { title: 'As old as clusters get', body: 'Even stars like the Sun are leaving. The globular clusters look like this, so the universe must be at least this old.' };
    if (c.M > 12) return { title: 'Still young', body: 'Stars of many Suns are still here, and they last only a few million years. So the cluster formed recently.' };
    return { title: 'The turn-off is a clock', body: 'Every star here is the same age. The largest one still on the main sequence is about to run out. Its lifetime is the age of the cluster.' };
  },
});

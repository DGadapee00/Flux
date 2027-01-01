/** Round an ellipse. The learner drags a planet round its orbit and watches its speed and the area it sweeps. */
import { TAU, path, place, speed, turn } from '@flux/subjects/physics/planets/orbits.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, line } from './diagram.js';
import { flatLab } from './flat.js';
import { ROCK, amount, bead, chart, clamp, halves, middle, shaft, sun, trace, words, world } from './paint.js';

const { min, max, sqrt, atan2, sin, cos, hypot, log10 } = Math;
const au = (x) => `${amount(x)} AU`;
const kms = (v) => `${amount(v)} km/s`;
const long = (y) => (y < 2 ? `${amount(y * 365.25)} days` : `${amount(y)} years`);
const orbitAt = (a, e, n = 181) => Array.from({ length: n }, (_, i) => { const E = (TAU * i) / (n - 1); return [a * (cos(E) - e), a * sqrt(1 - e * e) * sin(E)]; });

export default flatLab({
  id: 'ellipse',
  exam: 'u1',
  title: 'Round an ellipse',
  hint: 'Drag the planet round its orbit. The shaded slice is the next twelfth of its year.',
  sliders: [
    { key: 'phase', label: 'Time since closest point (share of a year)', min: 0, max: 1, step: 0.001 },
    { key: 'e', label: 'Eccentricity', min: 0, max: 0.97, step: 0.001 },
    { key: 'logA', label: 'Semi-major axis (AU)', min: -0.5, max: 1.5, step: 0.001, log: true },
  ],
  scenarios: [
    { id: 'mars', name: 'Mars', logA: log10(1.5237), e: 0.0934, phase: 0.1 },
    { id: 'mercury', name: 'Mercury', logA: log10(0.3871), e: 0.2056, phase: 0.1 },
    { id: 'earth', name: 'Earth', logA: 0, e: 0.0167, phase: 0.1 },
    { id: 'halley', name: 'Halley’s Comet', logA: log10(17.74), e: 0.9666, phase: 0.0008 },
  ],
  compute: (s) => path({ a: 10 ** s.logA, e: s.e, phase: s.phase }),
  predictions: [
    { id: 'ellipse-slice', scenario: 'halley', ask: 'The comet goes from its closest point to its farthest. In one twelfth of its year, how does the area it sweeps change?', apply(s) { s.phase = 0.5; }, watch: [{ id: 'a', label: 'Area in a twelfth of a year', get: (c) => c.share }], expect: { a: 'same' }, tol: 0.002, why: 'Near the Sun the slice is short and wide. Far away it is long and thin. The areas are equal, because the planet keeps its angular momentum.' },
    { id: 'ellipse-size', scenario: 'earth', ask: 'Move Earth to an orbit four times as large. By what factor does its year change?', apply(s) { s.logA = log10(4); }, watch: [{ id: 'p', label: 'The year', get: (c) => c.years }], mode: 'factor', factors: [4, 8, 16, 64], expect: { p: 8 }, why: 'P² = a³. Four cubed is 64, and its square root is 8. The path is four times as long, and the planet also moves at half the speed.' },
  ],
  draw(B, s, c, { blind, hold }) {
    const { ctx } = B;
    const [left, right, slim] = halves(B.free, 0.5, 0.5);
    const [mx, my] = middle(left);
    const k = min((left.x1 - left.x0 - 30) / (2 * c.a), (left.y1 - left.y0 - 76) / (2 * c.a * sqrt(1 - c.e ** 2)));
    const at = ([x, y]) => [mx + k * (x + c.a * c.e), my - 4 - k * y];
    if (!blind) {
      const M = TAU * s.phase;
      const slice = Array.from({ length: 61 }, (_, i) => place(c.a, c.e, M + (TAU * i) / 720));
      trace(ctx, [at([0, 0]), ...slice.map(at)], null, 0, [], alpha(C.teal, 0.32));
    }
    trace(ctx, orbitAt(c.a, c.e).map(at), alpha(C.text, 0.6), 1.5);
    sun(ctx, ...at([0, 0]), slim ? 6 : 8);
    const here = at(blind ? [c.a * (1 - c.e), 0] : c.at);
    world(ctx, ...here, slim ? 7 : 9, ROCK.mars);
    if (blind) return;
    bead(ctx, ...here, 0);
    const arm = clamp(46 * (c.v / c.fast), 9, slim ? 34 : 46);
    shaft(ctx, here[0], here[1], here[0] + arm * c.dir[0], here[1] - arm * c.dir[1], C.pink);
    const move = (st, x, y) => {
      const X = (x - mx) / (k * c.a);
      const Y = (my - 4 - y) / (k * c.a * sqrt(1 - c.e ** 2));
      const E = atan2(Y, X);
      st.phase = turn(E - c.e * sin(E)) / TAU;
    };
    hold(...here, move, 44);
    words(ctx, `${au(c.r)} from the Sun`, mx, left.y1 - 10, { bold: true });
    words(ctx, 'equal times, equal areas', mx, left.y0 + 14, { color: C.teal });
    const top = c.fast * 1.12;
    const step = [1, 2, 5, 10, 20, 50].find((q) => top / q < 6) || 20;
    const P = chart(B, right, { lo: 0, hi: 1, ticks: [[0, '0'], [0.5, long(c.years / 2)], [1, slim ? '' : long(c.years)]], label: slim ? 'Time' : 'Time since the closest point' }, { lo: 0, hi: top, ticks: Array.from({ length: 7 }, (_, i) => i * step).filter((v) => v <= top), label: 'Speed, km/s' });
    const pts = Array.from({ length: 241 }, (_, i) => { const u = i / 240; const q = c.e > 0.7 ? (u < 0.5 ? 4 * u ** 3 : 1 - 4 * (1 - u) ** 3) : u; return [q, speed(hypot(...place(c.a, c.e, TAU * q)), c.a)]; });
    line(P, pts, { color: C.pink, width: 2.5 });
    bead(ctx, P.X(s.phase), P.Y(c.v));
    hold(P.X(s.phase), P.Y(c.v), (st, x) => { st.phase = clamp(P.X.invert(x), 0, 1); });
  },
  law: () => [String.raw`P^2=a^3`, String.raw`v^2=GM\left(\frac{2}{r}-\frac{1}{a}\right)`, String.raw`\tfrac12 r\,v_\perp=\text{constant}`],
  liveRows: (s, c) => kv('Distance from the Sun', au(c.r)) + kv('Speed', kms(c.v)) + kv('Closest, and speed there', `${au(c.near)}, ${kms(c.fast)}`) + kv('Farthest, and speed there', `${au(c.far)}, ${kms(c.slow)}`) + kv('Area in a twelfth of a year', `${(100 * c.share).toFixed(2)}% of the ellipse`),
  readout: (s, c) => cells([['Distance', au(c.r)], ['Speed', kms(c.v)], ['Year', long(c.years)], ['Size a', au(c.a)]]),
  coach(s, c) {
    if (c.e > 0.9) return { title: 'A short, fast visit', body: `It rushes past the Sun at ${kms(c.fast)} and crawls at ${kms(c.slow)} at the far end. So it spends almost all of its ${long(c.years)} far from the Sun, where nobody sees it.` };
    if (c.e < 0.03) return { title: 'Almost a circle', body: 'The distance and the speed hardly change. Raise the eccentricity and the Sun moves away from the middle.' };
    return { title: 'Falling in and climbing out', body: 'Coming closer, the planet falls and gains speed. Going out, it climbs and loses it. The area swept in equal times stays the same.' };
  },
});

/**
 * Finding Mars. Three nights, one guessed Mars year apart, give three sight lines. With the right year they cross
 * at one point, and that point walks round the orbit as the learner drags it.
 */
import { MARS, MARS_YEAR, TAU, mars, miss, turn } from '@flux/subjects/physics/planets/orbits.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, line } from './diagram.js';
import { flatLab } from './flat.js';
import { ROCK, amount, bead, chart, clamp, halves, middle, ring, sun, trace, words, world } from './paint.js';

const { min, hypot, atan2, cos, sin } = Math;
const GUESS = [655, 715];
const CURVE = Array.from({ length: 61 }, (_, i) => [GUESS[0] + i, miss(GUESS[0] + i)]).concat([[MARS_YEAR, miss(MARS_YEAR)]]).sort((a, b) => a[0] - b[0]);
const au = (x) => (x === null ? 'no crossing' : `${x.toFixed(3)} AU`);
const NIGHT = ['1st night', '2nd night', '3rd night'];

export default flatLab({
  id: 'mars',
  exam: 'u1',
  title: 'Finding Mars',
  hint: 'Drag Mars round its orbit, or drag the yellow bead to change the guess for its year.',
  sliders: [
    { key: 'day', label: 'First night (day of the Mars year)', min: 0, max: 687, step: 1 },
    { key: 'guess', label: 'Guess for the Mars year (days)', min: GUESS[0], max: GUESS[1], step: 0.01 },
  ],
  scenarios: [
    { id: 'wrong', name: 'A guess of 670 days', day: 60, guess: 670 },
    { id: 'right', name: 'The right year', day: 60, guess: 686.98 },
    { id: 'near', name: 'Mars nearest the Sun', day: 650, guess: 686.98 },
    { id: 'far', name: 'Mars farthest from the Sun', day: 306, guess: 686.98 },
  ],
  tiny: 'You see only directions: where Mars stands among the stars each night. The sight lines do the rest.',
  compute: (s) => mars(s),
  predictions: [
    { id: 'mars-guess', scenario: 'right', ask: 'Your guess for the Mars year slips from 687 days to 690. What happens to the gaps between the three crossings?', apply(s) { s.guess = 690; }, watch: [{ id: 'm', label: 'The gaps', get: (c) => c.miss }], expect: { m: 'bigger' }, why: 'After a wrong year Mars is not back at the same place. The lines then point at three different spots, so they cross at three different points.' },
    { id: 'mars-far', scenario: 'near', ask: 'Go from Mars’s nearest point to its farthest. By what factor does its distance from the Sun change?', apply(s) { s.day = 306; }, watch: [{ id: 'r', label: 'Distance', get: (c) => c.r }], mode: 'factor', factors: [2, 1.5, 1.2, 1], tol: 0.01, expect: { r: 1.2 }, why: 'Mars goes from 1.38 to 1.67 AU. That is a fifth more, far too much for a circle round the Sun. This is what led Kepler to the ellipse.' },
  ],
  draw(B, s, c, { blind, hold }) {
    const { ctx } = B;
    const [left, right, slim] = halves(B.free, 0.56, 0.54);
    const [cx, cy] = middle(left);
    const k = min(left.x1 - left.x0, left.y1 - left.y0) / 2 / 1.86;
    const at = ([x, y]) => [cx + k * x, cy - k * y];
    sun(ctx, cx, cy, slim ? 6 : 9);
    ring(ctx, cx, cy, k, alpha(C.blue, 0.5), [3, 4]);
    const shown = blind ? c.nights.slice(0, 2) : c.nights;
    const colors = [C.teal, C.purple, C.gold];
    const reach = 2.9;
    shown.forEach((n, i) => {
      const e = at(n.earth);
      if (!blind) {
        const stop = c.at ? hypot(c.at[0] - n.earth[0], c.at[1] - n.earth[1]) + 0.12 : reach;
        trace(ctx, [e, at([n.earth[0] + stop * n.look[0], n.earth[1] + stop * n.look[1]])], alpha(colors[i], 0.9), 1.6);
      }
      world(ctx, ...e, slim ? 5 : 7, ROCK.earth);
    });
    if (blind) { words(ctx, 'Sun', cx, cy + 20, { color: C.muted }); return; }
    for (const p of c.dots) if (p && hypot(...p) < 1.84) { const [x, y] = at(p); ctx.fillStyle = alpha(C.red, 0.55); ctx.beginPath(); ctx.arc(x, y, 2, 0, TAU); ctx.fill(); }
    const grab = c.at && hypot(...c.at) < 1.84 ? c.at : c.truth;
    if (c.at && grab === c.at) { world(ctx, ...at(c.at), slim ? 6 : 8, ROCK.mars); ring(ctx, ...at(c.at), slim ? 11 : 13, alpha(C.yellow, 0.7), [], 2); }
    hold(...at(grab), (st, x, y) => {
      // Turn the pointer's direction from the Sun into a day of the Mars year.
      const lon = atan2(cy - y, x - cx) - (MARS.lon * Math.PI) / 180;
      const E = 2 * atan2(Math.sqrt(1 - MARS.e) * sin(lon / 2), Math.sqrt(1 + MARS.e) * cos(lon / 2));
      const M = E - MARS.e * sin(E);
      st.day = Math.round(((turn(M) - turn((MARS.M0 * Math.PI) / 180) + TAU) % TAU) / TAU * MARS_YEAR);
    }, 44);
    words(ctx, c.at ? `${c.r.toFixed(2)} AU from the Sun` : 'lines side by side', cx, left.y1 - 8, { color: C.text, bold: true });

    const P = chart(B, { ...right, y1: right.y1 - 4 }, { lo: GUESS[0], hi: GUESS[1], ticks: slim ? [660, 687, 710] : [660, 670, 687, 700, 710], label: slim ? 'Mars year, days' : 'Guess for the Mars year, days' }, { lo: -0.06, hi: 0.7, ticks: [0, 0.2, 0.4, 0.6], label: slim ? 'Gaps, AU' : 'Gaps between crossings, AU' });
    line(P, CURVE, { color: C.text, width: 2 });
    bead(ctx, P.X(s.guess), P.Y(c.miss));
    hold(P.X(s.guess), P.Y(c.miss), (st, x) => { const g = P.X.invert(x); st.guess = clamp(Math.abs(g - MARS_YEAR) < 0.6 ? 686.98 : g, ...GUESS); });
  },
  law: () => [String.raw`\frac{1}{S}=\frac{1}{P_{\text{Earth}}}-\frac{1}{P_{\text{Mars}}}`, String.raw`P^2=a^3`],
  liveRows: (s, c) => kv('Crossing, from the Sun', au(c.r)) + kv('Gaps between crossings', `${amount(c.miss, 2)} AU`) + c.nights.map((n, i) => kv(NIGHT[i], `day ${Math.round(n.t)}`)).join(''),
  readout: (s, c) => cells([['Guess', `${s.guess.toFixed(1)} days`], ['Distance found', au(c.r)], ['Gaps', `${amount(c.miss, 2)} AU`], ['First night', `day ${Math.round(s.day)}`]]),
  coach(s, c) {
    if (c.miss > 0.02) return { title: 'The lines do not meet', body: 'Mars was not back at the same place on your three nights. The guess for its year is off. Drag the yellow bead until the gaps close.' };
    if (c.r > 1.64) return { title: 'Farthest from the Sun', body: 'Here Mars is 1.67 AU out. On the other side it is 1.38 AU. The Sun is not at the middle of the orbit.' };
    return { title: 'Three lines, one point', body: 'Mars comes back every 687 days. Earth does not, so you see the same point from three places. That is how Kepler drew its orbit before anyone knew a distance. Drag Mars and watch the red dots.' };
  },
});

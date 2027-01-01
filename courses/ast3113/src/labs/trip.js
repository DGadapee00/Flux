/** Trip to a planet. The learner drags the target's orbit. The ship coasts on half an ellipse that touches both orbits. */
import { days, transfer } from '@flux/subjects/physics/planets/orbits.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, line } from './diagram.js';
import { flatLab } from './flat.js';
import { ROCK, amount, bead, chart, clamp, halves, middle, ring, shaft, sun, trace, words, world } from './paint.js';

const { min, max, log10, PI, cos, sin, hypot, abs } = Math;
const RANGE = [-0.45, 1.5];
const kms = (v) => `${amount(v)} km/s`;
const long = (d) => (d > 1000 ? `${amount(d / 365.25)} years` : `${amount(d)} days`);
const CURVE = Array.from({ length: 196 }, (_, i) => 10 ** (RANGE[0] + i / 100)).map((r) => [r, abs(r - 1) < 0.002 ? 0 : transfer({ r2: r }).total]);
const near1 = (r) => (abs(r - 1) < 0.02 ? (r < 1 ? 0.98 : 1.02) : r);

export default flatLab({
  id: 'trip',
  exam: 'u1',
  title: 'Trip to a planet',
  hint: 'Drag the target planet in or out. The ship’s path bends to meet it.',
  sliders: [{ key: 'logR', label: 'Target’s distance from the Sun (AU)', min: RANGE[0], max: RANGE[1], step: 0.001, log: true }],
  scenarios: [
    { id: 'mars', name: 'Earth to Mars', logR: log10(1.5237) },
    { id: 'venus', name: 'Earth to Venus', logR: log10(0.7233) },
    { id: 'jupiter', name: 'Earth to Jupiter', logR: log10(5.203) },
    { id: 'neptune', name: 'Earth to Neptune', logR: log10(30.07) },
  ],
  tiny: 'Both orbits are drawn as circles. The speeds are changes in the orbit round the Sun. Leaving Earth’s own gravity costs extra.',
  compute: (s) => transfer({ r2: near1(10 ** s.logR) }),
  predictions: [
    { id: 'trip-slow', scenario: 'mars', ask: 'The ship coasts from Earth out to Jupiter instead of Mars. How does its speed on arrival compare?', apply(s) { s.logR = log10(5.203); }, watch: [{ id: 'v', label: 'Speed on arrival', get: (c) => c.v2 }], expect: { v: 'smaller' }, why: 'The ship climbs out of the Sun’s gravity the whole way and slows down as it goes. At Jupiter it has 7.4 km/s left, and Jupiter moves at 13.1. So the ship must speed up again to stay.' },
    { id: 'trip-wait', scenario: 'jupiter', ask: 'You missed a launch and must wait for the planets to line up again. Change the target from Jupiter to Mars. What happens to the wait?', apply(s) { s.logR = log10(1.5237); }, watch: [{ id: 'w', label: 'The wait', get: (c) => c.wait }], expect: { w: 'bigger' }, why: 'Mars moves almost as fast as Earth, so Earth takes 780 days to lap it. Jupiter hardly moves, and Earth laps it in 399.' },
  ],
  draw(B, s, c, { blind, hold }) {
    const { ctx } = B;
    const [left, right, slim] = halves(B.free, 0.54, 0.52);
    const [cx, my] = middle(left);
    const cy = my - 4;
    const k = (min(left.x1 - left.x0, left.y1 - left.y0 - 50) / 2 - 16) / max(1, c.r2);
    const R = (r) => max(r * k, 9);
    ring(ctx, cx, cy, R(1), alpha(C.blue, 0.6), [3, 4]);
    ring(ctx, cx, cy, R(c.r2), alpha(C.red, 0.6), [3, 4]);
    sun(ctx, cx, cy, slim ? 5 : 7);
    const start = [cx + R(1), cy];
    const end = [cx - R(c.r2), cy];
    world(ctx, ...start, slim ? 5 : 7, ROCK.earth);
    if (blind) { world(ctx, ...end, slim ? 6 : 8, ROCK.mars); return; }
    // The path, measured from the Sun, turning with the planets.
    const out = c.r2 > 1;
    const p = (2 * c.r2) / (1 + c.r2);
    const pts = Array.from({ length: 91 }, (_, i) => { const th = (i * PI) / 90; const r = p / (1 + (out ? 1 : -1) * c.e * cos(th)); return [cx + R(r) * cos(th), cy - R(r) * sin(th)]; });
    trace(ctx, pts, C.text, 2.5);
    const go = [cx + R(c.r2) * cos((c.lead * PI) / 180), cy - R(c.r2) * sin((c.lead * PI) / 180)];
    ring(ctx, ...go, slim ? 6 : 8, C.red, [3, 3], 1.5);
    world(ctx, ...end, slim ? 7 : 9, ROCK.mars);
    ring(ctx, ...end, slim ? 11 : 13, alpha(C.yellow, 0.7), [], 2);
    const arm = slim ? 22 : 34;
    if (R(1) > 30) shaft(ctx, start[0], start[1], start[0], start[1] - arm, C.pink);
    const move = (st, x, y) => { st.logR = clamp(log10(max(0.01, hypot(x - cx, y - cy) / k)), ...RANGE); };
    hold(...end, move, 44);
    words(ctx, `${long(c.trip)} to get there`, cx, left.y1 - 9, { bold: true });
    words(ctx, slim ? 'dashed: target at launch' : 'dashed planet: the target when the ship leaves', cx, left.y0 + 12, { color: C.muted });
    const P = chart(B, right, { lo: 10 ** RANGE[0], hi: 10 ** RANGE[1], log: true, ticks: slim ? [1, 5, 30] : [0.4, 1, 1.5, 5, 10, 30], label: slim ? 'Target, AU' : 'Target’s distance, AU' }, { lo: 0, hi: 22, ticks: [0, 5, 10, 15, 20], label: slim ? 'Burns, km/s' : 'Both burns together, km/s' });
    line(P, CURVE, { color: C.pink, width: 2.5 });
    bead(ctx, P.X(c.r2), P.Y(c.total));
    hold(P.X(c.r2), P.Y(c.total), (st, x) => { st.logR = clamp(log10(P.X.invert(x)), ...RANGE); });
  },
  law: () => [String.raw`a=\tfrac12(r_1+r_2)`, String.raw`t=\tfrac12\,a^{3/2}\ \text{years}`, String.raw`v^2=GM\left(\frac{2}{r}-\frac{1}{a}\right)`],
  liveRows: (s, c) => kv('First burn', kms(c.dv1)) + kv('Speed on arrival', kms(c.v2)) + kv('Target’s own speed', kms(c.c2)) + kv('Second burn', kms(c.dv2)) + kv('Target at launch', `${amount(abs(c.lead))}° ${c.lead > 0 ? 'ahead' : 'behind'}`),
  readout: (s, c) => cells([['Trip', long(c.trip)], ['Both burns', kms(c.total)], ['Chance every', long(c.wait)], ['Target’s year', long(days(c.r2))]]),
  coach(s, c) {
    if (c.r2 < 1) return { title: 'To fall in, slow down', body: 'The ship leaves Earth slower than Earth moves. It falls toward the Sun and gains speed, so it reaches the planet too fast to stay without a second burn.' };
    if (c.r2 > 11) return { title: 'Too long to wait', body: `This path takes ${long(c.trip)}. Real ships to the outer planets swing past Jupiter and borrow some of its speed.` };
    return { title: 'Meet it half a turn later', body: `The ship travels half way round the Sun. In that time the planet moves too, so it must be ${Math.round(abs(c.lead))}° ${c.lead > 0 ? 'ahead' : 'behind'} when you leave. That happens once every ${long(c.wait)}.` };
  },
});

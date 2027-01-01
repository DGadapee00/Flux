/** Whose moon is it? The learner puts a moon at some distance and the orbit is run for twelve of the planet's years. */
import { leash, moonRun } from '@flux/subjects/physics/planets/tides.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, line } from './diagram.js';
import { flatLab } from './flat.js';
import { ROCK, amount, bead, chart, clamp, halves, middle, ring, shaft, trace, within, words, world } from './paint.js';

const { min, abs, hypot, sign } = Math;
const RANGE = [0.1, 1.1];
const CURVES = Object.fromEntries([1, -1].map((way) => [way, Array.from({ length: 51 }, (_, i) => { const f = RANGE[0] + i * 0.02; return [f, leash(f, way).out ?? 12]; })]));
const share = (f) => `${amount(f)} of the Hill radius`;

export default flatLab({
  id: 'leash',
  exam: 'u2',
  title: 'Whose moon is it?',
  hint: 'Drag the moon out from the planet and let the orbit run.',
  gapLimit: 0.02,
  sliders: [
    { key: 'f', label: 'Moon’s first distance (Hill radii)', min: RANGE[0], max: RANGE[1], step: 0.001 },
    { key: 'way', label: 'Direction (1 with the planet, −1 against)', min: -1, max: 1, step: 2 },
  ],
  scenarios: [
    { id: 'moon', name: 'Our Moon', f: 0.257, way: 1, km: 1496000 },
    { id: 'twice', name: 'The Moon at twice its distance', f: 0.514, way: 1, km: 1496000 },
    { id: 'back', name: 'Twice as far, going backward', f: 0.514, way: -1, km: 1496000 },
    { id: 'far', name: 'Backward, near the edge', f: 0.9, way: -1, km: 1496000 },
  ],
  tiny: 'Seen from the planet, turning with it, so the Sun stays on the left. The path covers 12 years, or until the moon is lost.',
  compute: (s) => { const way = s.way < 0 ? -1 : 1; return { ...moonRun({ f: s.f, way }), km: s.f * s.km }; },
  predictions: [
    { id: 'leash-twice', scenario: 'moon', ask: 'Put the Moon at twice its distance, still well inside the Hill sphere. Does it stay with Earth?', apply(s) { s.f = 0.514; }, watch: [{ id: 's', label: 'It stays', get: (c) => c.stays }], mode: 'bool', expect: { s: false }, why: 'The Hill radius is where the pulls balance, and it is not a safe line. A moon going the usual way is lost from about half of it, because the Sun’s tide builds up month after month.' },
    { id: 'leash-back', scenario: 'twice', ask: 'Now let that moon go round the other way. Does it stay?', apply(s) { s.way = -1; }, watch: [{ id: 's', label: 'It stays', get: (c) => c.stays }], mode: 'bool', expect: { s: true }, why: 'A moon that goes backward meets the Sun’s pull for a shorter time in each part of its path. Most of Jupiter’s far moons do go backward.' },
  ],
  draw(B, s, c, { blind, hold }) {
    const { ctx } = B;
    const [left, right, slim] = halves(B.free, 0.56, 0.54);
    const [cx, my] = middle(left);
    const cy = my - 2;
    const k = (min(left.x1 - left.x0, left.y1 - left.y0 - 44) / 2 - 8) / 1.45;
    ring(ctx, cx, cy, k, alpha(C.blue, 0.75), [4, 4]);
    const box = { x0: left.x0 + 2, x1: left.x1 - 2, y0: left.y0 + 20, y1: left.y1 - 22 };
    if (!blind) {
      const undo = within(ctx, box);
      trace(ctx, c.path.map(([x, y]) => [cx + k * x, cy - k * y]), alpha(c.stays ? C.teal : C.red, 0.75), 1.3);
      undo();
    }
    world(ctx, cx, cy, slim ? 6 : 9, ROCK.earth);
    const start = [cx, cy - k * (blind ? 0.5 : s.f)];
    world(ctx, ...start, slim ? 5 : 6, ROCK.moon);
    shaft(ctx, left.x0 + 30, cy, left.x0 + 8, cy, C.gold, 2);
    words(ctx, slim ? 'Sun' : 'to the Sun', left.x0 + 6, cy + 16, { color: C.gold, align: 'left', edge: '#0e0f12' });
    words(ctx, 'dashed: Hill sphere', cx, left.y0 + 10, { color: C.blue });
    if (blind) return;
    ring(ctx, ...start, slim ? 10 : 12, alpha(C.yellow, 0.75), [], 2);
    hold(...start, (st, x, y) => { st.f = clamp(hypot(x - cx, y - cy) / k, ...RANGE); }, 42);
    words(ctx, c.stays ? 'it stays' : c.fell ? 'it falls on the planet' : `lost after ${amount(c.out, 2)} years`, cx, left.y1 - 9, { bold: true, color: c.stays ? C.teal : C.red });
    const P = chart(B, right, { lo: 0, hi: RANGE[1] + 0.02, ticks: slim ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1], label: slim ? 'Hill radii' : 'First distance, Hill radii' }, { lo: 0, hi: 13, ticks: [[0, '0'], [4, '4'], [8, '8'], [12, '12+']], label: slim ? 'Years it stays' : 'Years before it is lost' });
    line(P, CURVES[-c.way], { color: alpha(C.muted, 0.6), width: 1.5, dash: [4, 4] });
    line(P, CURVES[c.way], { color: C.teal, width: 2.5 });
    bead(ctx, P.X(s.f), P.Y(min(12, c.out ?? 12)));
    hold(P.X(s.f), P.Y(min(12, c.out ?? 12)), (st, x) => { st.f = clamp(P.X.invert(x), ...RANGE); });
  },
  law: () => [String.raw`r_H=a\left(\frac{m}{3M}\right)^{1/3}`],
  liveRows: (s, c) => kv('First distance', share(c.f)) + kv('For Earth that is', `${amount(c.km)} km`) + kv('Goes round', c.way > 0 ? 'with the planet' : 'backward') + kv('Its month', `${amount(365.25 * c.month)} days`) + kv('Result', c.stays ? 'still there after 12 years' : c.fell ? 'hits the planet' : `gone in ${amount(c.out, 2)} years`),
  readout: (s, c) => cells([['Distance', `${amount(c.km)} km`], ['Hill radii', amount(c.f)], ['Month', `${amount(365.25 * c.month)} days`], ['After 12 years', c.stays ? 'still a moon' : 'lost']]),
  coach(s, c) {
    if (!c.stays && c.f < 0.8 && c.way > 0) return { title: 'Inside the line, and still lost', body: 'The Sun pulls a little harder on one side of the path than on the other. Far from the planet that is enough to stretch the orbit until the moon slips away.' };
    if (!c.stays) return { title: 'The Sun wins', body: 'Out here the Sun’s tide is as strong as the planet’s pull. The moon leaves and goes round the Sun on its own.' };
    if (c.way < 0 && c.f > 0.45) return { title: 'Backward is safer', body: 'The same distance loses a moon that goes the usual way. Jupiter keeps a swarm of small moons far out, and most of them go backward.' };
    return { title: 'A safe moon', body: 'Close in, the planet’s pull is much stronger than the Sun’s tide. Our Moon is at a quarter of the Hill radius. The path wobbles, and it holds.' };
  },
});

/** Two stars that hide each other. The learner drags time along the light curve. */
import { eclipse, seen, separation } from '@flux/subjects/physics/binaries.js';
import { starColor } from '@flux/subjects/physics/starlight.js';
import { C, amount, bead, begin, cells, chart, clamp, curve, disc, kelvin, kv, makeLab, near, trace, words } from './kit.js';

const PAIRS = {
  algol: { R1: 2.73, T1: 13000, T2: 4500, a: separation(3.87, 2.867), days: 2.867 },
  twins: { R1: 0.264, T1: 3130, T2: 3103, a: separation(0.444, 1.268), days: 1.268 },
  small: { R1: 1, T1: 5772, T2: 3400, a: 8, days: 2.3 },
};
const SLIDERS = [
  { key: 'phase', label: 'Time (0 and 1 are one turn apart)', min: -0.25, max: 0.75, step: 0.002 },
  { key: 'R2', label: 'Radius of the cooler star (Suns)', min: 0.1, max: 5, step: 0.01 },
  { key: 'tilt', label: 'Tilt of the orbit (90° is edge on)', min: 60, max: 90, step: 0.1 },
];
const work = (s) => eclipse({ ...PAIRS[s.pair], R2: s.R2, tilt: s.tilt, phase: s.phase });
const pct = (x) => `${amount(100 * x)}%`;
let P = null;

export default makeLab({
  id: 'eclipse', exam: 'u10', title: 'Two stars, one light',
  hint: 'Drag the yellow bead through the dips.',
  gapLimit: 1e-3,
  sliders: SLIDERS,
  scenarios: [
    { id: 'algol', name: 'Algol', pair: 'algol', phase: 0.03, R2: 3.48, tilt: 81.3 },
    { id: 'twins', name: 'Two red dwarfs, CM Draconis', pair: 'twins', phase: 0.02, R2: 0.246, tilt: 89.96 },
    { id: 'small', name: 'A small cool star and a Sun', pair: 'small', phase: 0, R2: 0.3, tilt: 89 },
  ],
  moves: (dt, s) => { s.phase = Math.round((s.phase + dt * 0.09) * 1e4) / 1e4; if (s.phase > 0.75) s.phase -= 1; },
  slow: true,
  tip: 'The stars and their distance share one scale. Each disc glows evenly and stays round.',
  compute: work,
  hand: {
    near: (s, x, y) => !!P && near(x, y, P.X(s.phase), P.Y(P.now), 34),
    move(s, x) { s.phase = clamp(P.X.invert(x), -0.25, 0.75); },
  },
  predictions: [
    { id: 'eclipse-deep', scenario: 'algol', ask: 'In Algol’s deep dip the large cool star stands in front of the small hot one. Shrink the cool star to 1.5 Suns. What happens to the dip?', apply(s) { s.R2 = 1.5; s.phase = 0; }, watch: [{ id: 'd', label: 'light lost in the deep dip', get: (c) => c.first }], expect: { d: 'smaller' }, why: 'A smaller screen hides less of the hot star. The depth is the share of hot surface that is covered.' },
    { id: 'eclipse-tilt', scenario: 'twins', ask: 'Tip the orbit of the two red dwarfs by 12°, to 78°. Do we still see a dip?', apply(s) { s.tilt = 78; s.phase = 0; }, watch: [{ id: 'e', label: 'Is there a dip?', mode: 'bool', get: (c) => c.first > 1e-6 }], expect: { e: false }, why: 'At the closest pass their centres are 0.78 solar radii apart as we see them, and their radii add to 0.51. They miss.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const pair = PAIRS[s.pair];
    const [w, h] = [free.x1 - free.x0, free.y1 - free.y0];
    const split = free.y0 + h * (h < 300 ? 0.38 : 0.42);
    const cx = (free.x0 + free.x1) / 2; const cy = free.y0 + 14 + (split - free.y0 - 14) / 2;
    const big = Math.max(pair.R1, s.R2);
    // The star in front passes this far above or below the middle, and must stay in the picture.
    const tall = Math.max(big + 0.06 * pair.a, pair.a * Math.cos((s.tilt * Math.PI) / 180) + s.R2);
    const k = Math.min((w / 2 - 8) / (pair.a + s.R2), ((split - free.y0 - 22) / 2) / tall);
    const one = () => disc(ctx, cx, cy, Math.max(2, pair.R1 * k), starColor(pair.T1));
    const two = () => disc(ctx, cx + c.x * k, cy - c.y * k, Math.max(2, s.R2 * k), starColor(pair.T2));
    ctx.save(); ctx.beginPath(); ctx.rect(free.x0, free.y0 + 16, w, split - free.y0 - 16); ctx.clip();
    if (c.front === 2) { one(); two(); } else { two(); one(); }
    ctx.restore();
    words(ctx, `one turn: ${amount(pair.days)} days`, cx, free.y0 + 6, { color: C.muted });
    if (blind) { P = null; return; }
    const at = (v) => seen({ ...pair, R2: s.R2, tilt: s.tilt, phase: v }).light;
    const low = Math.min(1 - c.first, 1 - c.second);
    const lo = low > 0.9 ? 0.85 : low > 0.45 ? 0.4 : 0;
    const marks = lo === 0.85 ? [0.9, 1] : lo === 0.4 ? [0.5, 0.75, 1] : [0, 0.5, 1];
    P = chart(B, { x0: free.x0, x1: free.x1, y0: split, y1: free.y1 }, { lo: -0.25, hi: 0.75, ticks: [[0, 'in front'], [0.5, 'behind']], label: 'Where the cooler star is' }, { lo, hi: 1.04, ticks: marks.map((v) => [v, `${Math.round(100 * v)}%`]), label: 'Light of the pair' }, { left: 46, right: 14, top: 34, bottom: 40 });
    trace(P, curve(at, -0.25, 0.75, 700), { color: C.blue, width: 2.5 });
    P.now = c.light;
    bead(P, s.phase, c.light);
  },
  law: () => [String.raw`\text{depth}=\frac{\text{hidden area}\times T^4}{R_1^2T_1^4+R_2^2T_2^4}\cdot\frac1\pi`, String.raw`\text{dips if }a\cos i<R_1+R_2`],
  liveRows: (s, c) => kv('Hotter star', `${kelvin(PAIRS[s.pair].T1)}, ${amount(PAIRS[s.pair].R1)} Suns wide`.replace(' wide', '')) + kv('Cooler star', kelvin(PAIRS[s.pair].T2)) + kv('Distance apart', `${amount(PAIRS[s.pair].a)} solar radii`) + kv('Deep dip', pct(c.first)) + kv('Shallow dip', pct(c.second)) + kv('Least tilt for a dip', `${amount(c.grazes)}°`),
  readout: (s, c) => cells([['Light now', pct(c.light)], ['Deep dip', c.first > 1e-6 ? pct(c.first) : 'none'], ['Shallow dip', c.second > 1e-6 ? pct(c.second) : 'none'], ['Each lasts', c.lasts > 0 ? `${amount(c.lasts * PAIRS[s.pair].days * 24)} hours` : 'no dip']]),
  coach(s, c) {
    if (c.first < 1e-6) return { title: 'They miss', body: 'Seen from here, the stars pass above and below each other. Most pairs are tipped like this, and their light never dips.' };
    if (c.hid > 0) return c.front === 2 ? { title: 'The cooler star is in front', body: 'It hides part of the hotter one. Hot surface gives the most light, so this is the deeper dip.' } : { title: 'The hotter star is in front', body: 'It hides part of the cooler one. The same area is covered, but cool surface gives less light, so the dip is shallower.' };
    return { title: 'Both in view', body: 'Now you see the light of both stars. The dips will tell you how large each is, and which is hotter.' };
  },
});

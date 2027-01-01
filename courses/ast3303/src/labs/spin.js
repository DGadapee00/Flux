/** What holds them? The learner drags a star out through the disc, and a halo up or down, and sees the speed curve. */
import { spin, speedAt } from '@flux/subjects/physics/galaxy-disc.js';
import { MYR_PER } from '@flux/subjects/physics/galaxy-units.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, begin, dot, line } from './diagram.js';
import { makeLab } from './make.js';
import { amount, bead, calm, clamp, disc, fits, graph, halves, inside, middle, percent, ring, slim, spiral, suns, words, years } from './sky.js';

const WIDE = 20;
const TRACERS = [3, 5, 7.2, 9.6, 12.2, 15, 17.8];

export default makeLab({
  id: 'spin', exam: 'u3', title: 'What holds the stars?',
  hint: 'Drag the yellow star out or in. On the graph, drag the white curve to add or take away dark matter.',
  sliders: [
    { key: 'R', label: 'Star’s distance from the center (kpc)', min: 1, max: 20, step: 0.1 },
    { key: 'halo', label: 'Dark halo (1 = Milky Way)', min: 0, max: 2, step: 0.02 },
    { key: 'stars', label: 'Stars and gas (1 = Milky Way)', min: 0.2, max: 2, step: 0.02 },
  ],
  scenarios: [
    { id: 'sun', name: 'The Sun’s place', R: 8.2, halo: 1, stars: 1, t: 0 },
    { id: 'out', name: 'Far out in the disc', R: 20, halo: 1, stars: 1, t: 0 },
    { id: 'bare', name: 'Only what we can see', R: 20, halo: 0, stars: 1, t: 0 },
    { id: 'dim', name: 'A faint galaxy, mostly dark', R: 8, halo: 0.25, stars: 0.2, t: 0 },
  ],
  tiny: 'The disc’s pull is worked out as if its mass were a ball. The dashed line is a flat 230 km/s, close to what is measured.',
  play: 'Let it turn',
  compute: spin,
  tick(dt, s) { s.t = ((s.t || 0) + (calm() ? 0 : dt * 40)) % 1e5; return true; },
  predictions: [
    { id: 'spin-bare', scenario: 'out', ask: 'A star orbits 20 kpc out. Take the dark halo away and keep everything we can see. What happens to the speed it needs to stay on its circle?', apply(s) { s.halo = 0; }, watch: [{ id: 'v', label: 'speed on the circle', get: (c) => c.V }], expect: { v: 'smaller' }, why: 'With less mass inside its orbit, a slower star stays on the circle. Stars and gas alone would give 109 km/s. At 230 the star would fly off.' },
    { id: 'spin-lap', scenario: 'sun', ask: 'The speed is nearly the same all over the outer disc. Move the star to twice the distance. By what factor does the time for one lap change?', apply(s) { s.R *= 2; }, watch: [{ id: 't', label: 'time for one lap', get: (c) => c.lap }], mode: 'factor', factors: [1, 2, 2.83, 4], tol: 0.06, expect: { t: 2 }, why: 'Twice the way round at the same speed takes twice as long. For planets, whose speed falls with distance, it would be 2.83.' },
  ],
  draw(canvas, s, c, blind) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = blind ? [free, free] : halves(free, 0.52, 0.52);
    const mid = middle(left);
    const k = fits(left, 12) / WIDE;
    const a = -0.6 + ((c.V / c.R) * (s.t || 0)) / MYR_PER;
    const star = [mid[0] + c.R * k * Math.cos(a), mid[1] - c.R * k * Math.sin(a)];
    inside(ctx, left, () => {
      if (!blind && s.halo > 0) {
        const g = ctx.createRadialGradient(...mid, 0, ...mid, WIDE * k);
        g.addColorStop(0, `rgba(150, 120, 230, ${0.28 * s.halo})`); g.addColorStop(1, `rgba(150, 120, 230, ${0.08 * s.halo})`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(...mid, WIDE * k, 0, 7); ctx.fill();
      }
      spiral(ctx, ...mid, 14 * k, { fade: blind ? 0.9 : clamp(0.35 + 0.5 * s.stars, 0.3, 1), way: -1, turn: ((speedAt(6, s.stars, s.halo) / 6) * (s.t || 0)) / MYR_PER });
      if (blind) { words(ctx, 'center', mid[0], mid[1] - 16, { edge: '#121316' }); return; }
      if (s.t) for (const R of TRACERS) { const q = 1 + R + ((speedAt(R, s.stars, s.halo) / R) * s.t) / MYR_PER; disc(ctx, mid[0] + R * k * Math.cos(q), mid[1] - R * k * Math.sin(q), 2.6, [170, 205, 255], false); }
      ring(ctx, ...mid, c.R * k, alpha(C.yellow, 0.6), [4, 5]);
      bead(ctx, ...star);
      words(ctx, `${amount(c.V)} km/s`, star[0], star[1] + (star[1] < mid[1] ? 22 : -22), { bold: true, color: C.yellow, edge: '#121316', within: left });
      if (s.halo > 0 && !slim(left)) words(ctx, 'dark halo', mid[0], left.y1 - 12, { color: '#b9a3ff', edge: '#121316', within: left });
    });
    if (blind) return [];
    const top = 400;
    const P = graph(B, right, { lo: 0, hi: WIDE }, { lo: 0, hi: top }, { xLabel: slim(right) ? 'kpc' : 'distance from the center, kpc', yLabel: 'speed, km/s', xFmt: (v) => (v % 5 ? '' : String(v)), yFmt: (v) => (v % 100 ? '' : String(v)), pad: slim(right) ? { left: 34 } : {} });
    const Rs = Array.from({ length: 98 }, (_, i) => 0.6 + i * 0.2);
    line(P, [[0, 230], [WIDE, 230]], { color: alpha(C.text, 0.55), width: 1.5, dash: [5, 5] });
    line(P, Rs.map((R) => [R, speedAt(R, s.stars, 0)]), { color: C.yellow, width: 1.8 });
    if (s.halo > 0) line(P, Rs.map((R) => [R, speedAt(R, 0, s.halo)]), { color: '#b9a3ff', width: 1.8 });
    line(P, Rs.map((R) => [R, speedAt(R, s.stars, s.halo)]), { color: C.text, width: 2.8 });
    dot(P, c.R, c.V, { color: C.yellow, r: 6, ring: alpha(C.yellow, 0.5) });
    const grip = [P.X(16), P.Y(speedAt(16, s.stars, s.halo))];
    ring(ctx, ...grip, 7, C.text, [], 2.5);
    const key = [[slim(right) ? 'all' : 'all together', C.text], [slim(right) ? 'dark' : 'dark halo alone', '#b9a3ff'], [slim(right) ? 'seen' : 'what we can see, alone', C.yellow]];
    if (!slim(right)) key.forEach(([t, color], i) => words(ctx, t, P.box.x1 - 4, P.box.y0 + 10 + 17 * i, { color, align: 'right', edge: '#121316' }));
    else { words(ctx, 'dark', P.box.x1 - 2, P.box.y1 - 27, { color: '#b9a3ff', align: 'right', edge: '#121316' }); words(ctx, 'seen', P.box.x1 - 2, P.box.y1 - 10, { color: C.yellow, align: 'right', edge: '#121316' }); }
    return [
      { id: 'halo', x: grip[0], y: grip[1], r: 30, move(st, _, y) { const V = clamp(top * (P.box.y1 - y) / (P.box.y1 - P.box.y0), 0, top); st.halo = clamp((V ** 2 - speedAt(16, st.stars, 0) ** 2) / speedAt(16, 0, 1) ** 2, 0, 2); } },
      { id: 'dot', x: P.X(c.R), y: P.Y(c.V), r: 28, move(st, x) { st.R = clamp(WIDE * (x - P.box.x0) / (P.box.x1 - P.box.x0), 1, 20); } },
      { id: 'star', x: star[0], y: star[1], r: 36, move(st, x, y) { st.R = clamp(Math.hypot(x - mid[0], y - mid[1]) / k, 1, 20); st.anim = false; st.t = 0; } },
    ];
  },
  law: () => [String.raw`\frac{V^2}{R} = \frac{GM(R)}{R^2}`, String.raw`M(R) = \frac{V^2R}{G}`],
  liveRows: (s, c) => kv('Speed', `${amount(c.V)} km/s`) + kv('Speed if only the seen mass pulled', `${amount(c.Vs)} km/s`) + kv('Mass inside the orbit', suns(c.M)) + kv('Of that, dark', percent(c.dark)) + kv('One lap takes', years(c.lap)),
  readout: (s, c) => cells([['Speed', `${amount(c.V)} km/s`], ['Mass inside', suns(c.M)], ['Dark share', percent(c.dark)], ['One lap', `${amount(c.lap)} Myr`]]),
  coach(s, c) {
    if (s.halo < 0.05) return { title: 'The curve that should be', body: `With only stars and gas, the speed falls as you go out. At ${amount(c.R)} kpc it would be ${amount(c.V)} km/s. Measured curves stay near 230. Drag the white curve up to meet the dashed line.` };
    if (c.dark > 0.6) return { title: 'Mostly dark', body: `${percent(c.dark)} of the mass inside this orbit gives off no light. You know it only by its pull.` };
    return { title: 'Weighing with a speedometer', body: `A star at ${amount(c.R)} kpc going ${amount(c.V)} km/s needs ${suns(c.M)} inside its orbit. A lap takes ${years(c.lap)}.` };
  },
});

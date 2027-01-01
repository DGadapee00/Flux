/** Falling in. The learner sends a small galaxy round a large one and watches its orbit shrink. */
import { along, sink, sinking } from '@flux/subjects/physics/galaxy-groups.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, begin, dot, line } from './diagram.js';
import { makeLab } from './make.js';
import { amount, bead, calm, clamp, disc, graph, halves, inside, middle, path, ring, seeded, slim, spiral, suns, words } from './sky.js';

const u = seeded(52);
const HALO = Array.from({ length: 420 }, () => { const r = 105 * u(); const a = u() * 2 * Math.PI; return [r * Math.cos(a), r * Math.sin(a), u()]; });
const gyr = (x) => (x < 1 ? `${amount(x * 1000)} million years` : x < 1000 ? `${amount(x)} billion years` : 'over a trillion years');
const short = (x) => (x < 1000 ? `${amount(x)} Gyr` : '>1000 Gyr');

export default makeLab({
  id: 'sink', exam: 'u6', title: 'Falling together',
  hint: 'Drag the dashed circle to set where it starts. Drag the yellow bead on the graph to move time.',
  sliders: [
    { key: 'logm', label: 'Mass of the small galaxy (Suns)', min: 8, max: 10.7, step: 0.01, log: true },
    { key: 'r', label: 'Starts at (kpc)', min: 10, max: 100, step: 1 },
    { key: 't', label: 'Time (billions of years)', min: 0, max: 14, step: 0.02 },
  ],
  scenarios: [
    { id: 'cloud', name: 'A galaxy of 20 billion Suns', logm: Math.log10(2e10), r: 50, t: 1.5 },
    { id: 'small', name: 'One of a billion Suns', logm: 9, r: 50, t: 10 },
    { id: 'close', name: 'A billion Suns, close in', logm: 9, r: 20, t: 5 },
    { id: 'heavy', name: 'Nearly as heavy as the disc', logm: 10.7, r: 80, t: 2 },
  ],
  tiny: 'The small galaxy keeps all its mass here and starts on a circle. In truth it is stripped as it sinks, and sinks more slowly as it gets lighter.',
  play: 'Let it fall',
  compute: sink,
  gapLimit: 2e-3,
  tick(dt, s) { const T = Math.min(14, sinking(10 ** s.logm, s.r)); if (calm()) { s.t = T; s.anim = false; return true; } s.t += (dt * T) / 9; if (s.t >= T) { s.t = T; s.anim = false; } return true; },
  predictions: [
    { id: 'sink-mass', scenario: 'cloud', ask: 'Suppose the small galaxy were twice as heavy. By what factor would the time it takes to sink change?', apply(s) { s.logm += Math.log10(2); }, watch: [{ id: 't', label: 'time to sink', get: (c) => c.T }], mode: 'factor', factors: [0.5, 1, 2, 4], expect: { t: 0.5 }, why: 'A heavier galaxy pulls a heavier wake behind it. The drag goes as the square of its mass, so it slows twice as fast.' },
    { id: 'sink-far', scenario: 'cloud', ask: 'It starts twice as far out. By what factor does the time to sink change?', apply(s) { s.r *= 2; }, watch: [{ id: 't', label: 'time to sink', get: (c) => c.T }], mode: 'factor', factors: [1, 2, 4, 8], expect: { t: 4 }, why: 'The time goes as the square of the radius. It has farther to come, and the halo is thinner out there.' },
  ],
  draw(canvas, s, c, blind) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = blind ? [free, free] : halves(free, 0.56, 0.54);
    const mid = middle(left);
    const k = (Math.min(left.x1 - left.x0, left.y1 - left.y0) / 2 - 8) / 104;
    const at = (r, a) => [mid[0] + r * k * Math.cos(a), mid[1] - r * k * Math.sin(a)];
    inside(ctx, left, () => {
      for (const [x, y, p] of HALO) { ctx.fillStyle = `rgba(170, 150, 235, ${0.15 + 0.3 * p})`; ctx.fillRect(mid[0] + x * k, mid[1] + y * k, 1.6, 1.6); }
      spiral(ctx, ...mid, 15 * k + 4, { turn: 0.5, flat: 1, fade: 0.9, way: -1 });
      if (blind) { disc(ctx, ...at(60, 0.8), 5, [255, 215, 165]); words(ctx, 'small galaxy', at(60, 0.8)[0], at(60, 0.8)[1] - 16, { edge: '#121316', within: left }); return; }
      ring(ctx, ...mid, s.r * k, alpha(C.text, 0.5), [4, 6], 1.3);
      const end = Math.min(s.t, c.T);
      const n = clamp(Math.ceil(c.laps * 60), 30, 2400);
      const way = Array.from({ length: n + 1 }, (_, i) => { const p = along(s.r, c.T, end * (1 - (1 - i / n) ** 2)); return at(p[0], p[1]); });
      path(ctx, way, alpha(C.yellow, c.laps > 12 ? 0.35 : 0.75), 1.5);
      const now = way[way.length - 1];
      disc(ctx, ...now, 5 + 1.6 * (s.logm - 8), [255, 215, 165]);
      bead(ctx, ...at(s.r, 2.3), 6);
      words(ctx, c.done ? 'merged' : `${amount(c.left)} kpc out`, mid[0], left.y1 - 12, { bold: true, color: c.done ? '#ff8d76' : C.yellow, edge: '#121316', within: left });
    });
    if (blind) return [];
    const P = graph(B, right, { lo: 0, hi: 14 }, { lo: 0, hi: 105 }, { xLabel: slim(right) ? 'Gyr' : 'billions of years', yLabel: slim(right) ? 'kpc' : 'distance out, kpc', pad: slim(right) ? { left: 32 } : { left: 48 } });
    const end = Math.min(14, c.T);
    line(P, Array.from({ length: 120 }, (_, i) => { const t = end * (1 - (1 - i / 119) ** 2); return [t, s.r * Math.sqrt(Math.max(0, 1 - t / c.T))]; }), { color: '#b9a2ff', width: 2.6 });
    dot(P, s.t, c.left, { color: C.yellow, r: 6, ring: alpha(C.yellow, 0.5) });
    words(ctx, slim(right) ? short(c.T) : `sinks in ${gyr(c.T)}`, (P.box.x0 + P.box.x1) / 2, P.box.y0 + 10, { bold: true, edge: '#121316', within: right });
    const grab = at(s.r, 2.3);
    return [
      { id: 'dot', x: P.X(s.t), y: P.Y(c.left), r: 30, move(st, x) { st.t = clamp((14 * (x - P.box.x0)) / (P.box.x1 - P.box.x0), 0, 14); st.anim = false; } },
      { id: 'start', x: grab[0], y: grab[1], r: 34, move(st, x, y) { st.r = clamp(Math.hypot(x - mid[0], y - mid[1]) / k, 10, 100); } },
    ];
  },
  law: () => [String.raw`F = 0.43\,\ln\Lambda\,\frac{Gm^2}{r^2}`, String.raw`T = \frac{1.17\,r^2V}{\ln\Lambda\;Gm}`],
  liveRows: (s, c) => kv('Mass of the small galaxy', suns(c.m)) + kv('Time to sink', gyr(c.T)) + kv('Where it is now', c.done ? 'merged' : `${amount(c.left)} kpc`) + kv('Laps so far', amount(c.laps)) + kv('ln Λ, a round value', '3'),
  readout: (s, c) => cells([['Sinks in', short(c.T)], ['Time', `${amount(s.t)} Gyr`], ['Now at', c.done ? 'the center' : `${amount(c.left)} kpc`], ['Laps', amount(c.laps)]]),
  coach(s, c) {
    if (c.done) return { title: 'Two become one', body: `After ${gyr(c.T)} the small galaxy is gone. Its stars are mixed into the large one. Large galaxies have eaten many small ones.` };
    if (c.T > 14) return { title: 'It will be there forever', body: `At this mass and distance it would take ${gyr(c.T)}. The universe is 13.8 billion years old. Light galaxies and distant ones keep circling.` };
    return { title: 'A wake behind it', body: 'As it moves, it pulls the dark matter it passes toward its path. The extra mass gathers behind it and holds it back. No contact is needed.' };
  },
});

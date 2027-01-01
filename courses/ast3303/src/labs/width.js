/** Power from a line's width. The learner tilts a turning galaxy and reads its 21 cm line. */
import { horns, width } from '@flux/subjects/physics/galaxy-kinds.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, begin, fillUnder, line } from './diagram.js';
import { makeLab } from './make.js';
import { amount, bead, clamp, graph, halves, inside, middle, path, seeded, shaft, slim, suns, words } from './sky.js';

const u = seeded(44);
const ARMS = Array.from({ length: 520 }, () => { const r = Math.sqrt(u()); return [r, (u() < 0.5 ? 0 : Math.PI) + 3.2 * Math.log(r + 0.05) + (u() + u() - 1) * 1.1, u()]; });
const RED = [255, 130, 110]; const BLUE = [120, 175, 255];

export default makeLab({
  id: 'width', exam: 'u5', title: 'Power from a line’s width',
  hint: 'Drag the top of the galaxy to tilt it. On the graph, drag a horn of the line to change the spin.',
  sliders: [
    { key: 'V', label: 'Speed of the disc (km/s)', min: 80, max: 320, step: 1 },
    { key: 'i', label: 'Tilt (0° is face on, 90° edge on)', min: 5, max: 90, step: 1 },
    { key: 'logD', label: 'Distance (Mpc)', min: 0.3, max: 2.5, step: 0.01, log: true },
  ],
  scenarios: [
    { id: 'spiral', name: 'A bright spiral', V: 220, i: 60, logD: Math.log10(20) },
    { id: 'small', name: 'A small spiral', V: 110, i: 60, logD: Math.log10(20) },
    { id: 'face', name: 'Nearly face on', V: 220, i: 20, logD: Math.log10(20) },
    { id: 'edge', name: 'Edge on', V: 220, i: 90, logD: Math.log10(20) },
  ],
  tiny: 'The rule is a round fit: 20 billion Suns at 200 km/s, and the fourth power of the speed. Real spirals scatter about it by some tens of percent.',
  compute: width,
  gapLimit: 1e-4,
  predictions: [
    { id: 'width-tilt', scenario: 'face', ask: 'Tilt this galaxy from nearly face on to edge on. What happens to the width of its line?', apply(s) { s.i = 90; }, watch: [{ id: 'w', label: 'width of the line', get: (c) => c.W }, { id: 'l', label: 'light it gives off', get: (c) => c.L }], expect: { w: 'bigger', l: 'same' }, why: 'Only motion toward us or away shifts the line. Edge on, the full speed shows. The galaxy has not changed, so you must correct for the tilt before you use the rule.' },
    { id: 'width-four', scenario: 'small', ask: 'A second spiral turns twice as fast as this one. By what factor is it more powerful?', apply(s) { s.V *= 2; }, watch: [{ id: 'l', label: 'light it gives off', get: (c) => c.L }], mode: 'factor', factors: [2, 4, 8, 16], expect: { l: 16 }, why: 'The light goes as the fourth power of the speed: 2⁴ = 16.' },
  ],
  draw(canvas, s, c, blind) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = blind ? [free, free] : halves(free, 0.5, 0.5);
    const mid = middle(left);
    const R = Math.min((left.x1 - left.x0) / 2 - 16, (left.y1 - left.y0) / 2 - 26);
    const q = blind ? 0.5 : Math.max(0.05, c.ratio);
    inside(ctx, left, () => {
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
      g.addColorStop(0, 'rgba(255, 230, 190, 0.95)'); g.addColorStop(0.2, 'rgba(255, 215, 170, 0.35)'); g.addColorStop(1, 'rgba(160, 180, 230, 0)');
      ctx.save(); ctx.translate(...mid); ctx.scale(1, q); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill(); ctx.restore();
      for (const [r, a, p] of ARMS) {
        const [x, y] = [r * Math.cos(a), r * Math.sin(a)];
        const t = blind ? 0 : clamp(Math.abs(x / r) * Math.sqrt(1 - q * q), 0, 1) * 0.9;
        const to = x > 0 ? RED : BLUE;
        ctx.fillStyle = `rgba(${[0, 1, 2].map((j) => Math.round(225 * (1 - t) + to[j] * t)).join(', ')}, ${0.3 + 0.6 * p})`;
        ctx.beginPath(); ctx.arc(mid[0] + x * R, mid[1] + y * R * q, 0.9 + 1.2 * p, 0, 7); ctx.fill();
      }
      if (blind) { words(ctx, 'a tilted disc', mid[0], mid[1] + R * 0.5 + 20, { edge: '#121316' }); return; }
      bead(ctx, mid[0], mid[1] - R * q, 7);
      const len = 30 * Math.sin((s.i * Math.PI) / 180);
      if (len > 6) { shaft(ctx, mid[0] - R * 0.72, mid[1], mid[0] - R * 0.72, mid[1] + len, 'rgb(120, 175, 255)', 2.5); shaft(ctx, mid[0] + R * 0.72, mid[1], mid[0] + R * 0.72, mid[1] - len, 'rgb(255, 130, 110)', 2.5); }
      words(ctx, suns(c.L), mid[0], left.y1 - 11, { bold: true, color: C.yellow, edge: '#121316', within: left });
      words(ctx, `tilt ${amount(s.i)}°`, mid[0], left.y0 + 10, { edge: '#121316', within: left });
    });
    if (blind) return [];
    const half = c.W / 2;
    const P = graph(B, right, { lo: -360, hi: 360 }, { lo: 0, hi: 0.3 }, { xLabel: slim(right) ? 'km/s' : 'speed along our line of sight, km/s', yLabel: '21 cm', xFmt: (v) => (slim(right) && Math.abs(v) === 100 ? '' : String(v).replace('-', '−')), yFmt: () => '', pad: slim(right) ? { left: 20 } : { left: 44 } });
    const pts = Array.from({ length: 180 }, (_, j) => { const v = -360 + 4.0223 * j; return [v, Math.min(0.295, horns(half, v))]; });
    fillUnder(P, pts, alpha(C.green, 0.15));
    line(P, pts, { color: C.green, width: 2.4 });
    const y = P.Y(0.018);
    path(ctx, [[P.X(-half), y], [P.X(half), y]], C.yellow, 3);
    bead(ctx, P.X(half), y, 6);
    words(ctx, `${amount(c.W)} km/s wide`, P.X(0), P.box.y0 + 12, { bold: true, color: C.yellow, edge: '#121316', within: right });
    return [
      { id: 'horn', x: P.X(half), y, r: 32, move(st, x) { const v = ((x - P.box.x0) / (P.box.x1 - P.box.x0)) * 720 - 360; st.V = clamp(Math.abs(v) / Math.sin((st.i * Math.PI) / 180), 80, 320); } },
      { id: 'top', x: mid[0], y: mid[1] - R * q, r: 34, move(st, _, yy) { st.i = clamp((Math.acos(clamp((mid[1] - yy) / R, 0, 1)) * 180) / Math.PI, 5, 90); } },
    ];
  },
  law: () => [String.raw`W = 2V\sin i`, String.raw`\cos i = b/a`, String.raw`L = 2\times10^{10}\left(\frac{V}{200}\right)^4`],
  liveRows: (s, c) => kv('Width of the line', `${amount(c.W)} km/s`) + kv('Short side over long side', c.ratio < 1e-6 ? '0' : amount(c.ratio)) + kv('Speed of the disc', `${amount(s.V)} km/s`) + kv('Light it gives off', suns(c.L)) + kv('Magnitude at 10 pc', amount(c.M).replace('-', '−')) + kv('Magnitude we see', amount(c.m)) + kv('Distance if you forgot the tilt', `${amount(c.wrong)} Mpc`),
  readout: (s, c) => cells([['Line width', `${amount(c.W)} km/s`], ['Power', suns(c.L)], ['We see', `mag ${amount(c.m)}`], ['Distance', `${amount(c.D)} Mpc`]]),
  coach(s, c) {
    if (s.i < 35) return { title: 'Too near face on', body: `The disc turns at ${amount(s.V)} km/s and the line shows a width of only ${amount(c.W)}. A small error in the tilt now makes a large error in the speed. Astronomers leave such galaxies out.` };
    if (s.i > 80) return { title: 'Edge on', body: 'The full speed shows in the line. But here dust in the disc hides much of the light, so the brightness needs care.' };
    return { title: 'A width, a power, a distance', body: `The width and the tilt give the speed. The speed gives ${suns(c.L)}. Then the brightness we see gives the distance: ${amount(c.D)} Mpc.` };
  },
});

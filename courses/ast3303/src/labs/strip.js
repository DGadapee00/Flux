/** Torn by tides. The learner brings a small galaxy in toward a large one until it loses its stars. */
import { grip, strip } from '@flux/subjects/physics/galaxy-groups.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, begin, dot, line } from './diagram.js';
import { makeLab } from './make.js';
import { amount, bead, clamp, graph, halves, inside, path, percent, ring, seeded, slim, spiral, suns, words } from './sky.js';

const u = seeded(23);
const DUST = Array.from({ length: 420 }, () => { const r = u(); const a = u() * 2 * Math.PI; return [r, a, u(), u()]; });

export default makeLab({
  id: 'strip', exam: 'u6', title: 'Torn by the tide',
  hint: 'Drag the small galaxy toward the large one. Drag the yellow bead on the graph as well.',
  sliders: [
    { key: 'R', label: 'Distance from the large galaxy (kpc)', min: 8, max: 100, step: 0.5 },
    { key: 'logm', label: 'Mass of the small galaxy (Suns)', min: 7, max: 10.5, step: 0.01, log: true },
    { key: 'a', label: 'Radius of the small galaxy (kpc)', min: 0.3, max: 6, step: 0.05 },
  ],
  scenarios: [
    { id: 'dwarf', name: 'A dwarf like the one in Sagittarius', R: 20, logm: Math.log10(4e8), a: 2.5 },
    { id: 'safe', name: 'The same, farther out', R: 70, logm: Math.log10(4e8), a: 2.5 },
    { id: 'dense', name: 'Just as heavy, but small', R: 20, logm: Math.log10(4e8), a: 0.6 },
    { id: 'cloud', name: 'Like the Large Magellanic Cloud', R: 50, logm: Math.log10(2e10), a: 5 },
  ],
  tiny: 'The large galaxy has a speed of 230 km/s at every radius, as ours nearly does. The small one is drawn 3 times too wide. The stream is drawn by hand along the orbit.',
  compute: strip,
  gapLimit: 2e-3,
  predictions: [
    { id: 'strip-in', scenario: 'safe', ask: 'The dwarf keeps its stars out to some radius. Bring it from 70 kpc in to 20 kpc. What happens to the radius within which it can hold stars?', apply(s) { s.R = 20; }, watch: [{ id: 'r', label: 'radius it can hold', get: (c) => c.r }, { id: 'l', label: 'its own mass', get: (c) => c.m }], expect: { r: 'smaller', l: 'same' }, why: 'The tide is fiercer close in. The reach of the dwarf’s own gravity shrinks from 4.3 to 1.9 kpc, and stars outside that drift away.' },
    { id: 'strip-mass', scenario: 'dwarf', ask: 'Make the small galaxy 8 times as massive and leave it where it is. By what factor does the radius it can hold change?', apply(s) { s.logm += Math.log10(8); }, watch: [{ id: 'r', label: 'radius it can hold', get: (c) => c.r }], mode: 'factor', factors: [1, 2, 2.83, 8], expect: { r: 2 }, why: 'The radius goes as the cube root of the mass. What counts is how dense it is.' },
  ],
  draw(canvas, s, c, blind) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = blind ? [free, free] : halves(free, 0.6, 0.52);
    const [w, h] = [left.x1 - left.x0, left.y1 - left.y0];
    const tall = h > w;
    const o = tall ? [(left.x0 + left.x1) / 2, left.y0 + 52] : [left.x0 + 56, (left.y0 + left.y1) / 2];
    const k = (Math.max(w, h) - 100) / 100;
    const R = blind ? 60 : s.R;
    const at = (r, a) => (tall ? [o[0] + r * k * Math.sin(a), o[1] + r * k * Math.cos(a)] : [o[0] + r * k * Math.cos(a), o[1] - r * k * Math.sin(a)]);
    const d = at(R, 0);
    const big = blind ? 14 : Math.max(5, 3 * s.a * k);
    const keep = blind ? 1 : c.held;
    inside(ctx, left, () => {
      spiral(ctx, ...o, 16 * k + 8, { turn: 0.6, flat: 1, fade: 0.9, way: -1 });
      if (!blind) {
        ring(ctx, ...o, R * k, alpha(C.text, 0.25), [3, 6], 1.2);
        if (c.loses) for (const [r, a, p, q] of DUST.slice(0, Math.round(60 + 300 * (1 - keep)))) {
          const side = q < 0.5 ? 1 : -1;
          const v = r ** 1.2 * 1.9;
          const [x, y] = at(R - side * (c.r * 2 + 3 * r + (a - 3.14) * 0.35), side * (v + 0.04));
          ctx.fillStyle = `rgba(255, 190, 130, ${0.25 + 0.5 * p * (1 - 0.6 * r)})`; ctx.beginPath(); ctx.arc(x, y, 0.8 + 0.7 * p, 0, 7); ctx.fill();
        }
      }
      for (const [r, a, p] of DUST) { const q = big * keep * r ** 0.8; ctx.fillStyle = `rgba(255, 215, 165, ${0.35 + 0.6 * p})`; ctx.beginPath(); ctx.arc(d[0] + q * Math.cos(a), d[1] + q * Math.sin(a), 0.8 + 0.9 * p, 0, 7); ctx.fill(); }
      if (blind) { words(ctx, 'small galaxy', d[0], d[1] + 32, { edge: '#121316', within: left }); return; }
      ring(ctx, ...d, big, alpha(C.text, 0.5), [4, 4], 1.2);
      ring(ctx, ...d, 3 * c.r * k, '#ff8d76', [], 1.8);
      bead(ctx, ...d, 5);
      words(ctx, c.loses ? `holds out to ${amount(c.r)} kpc` : 'keeps all its stars', tall ? (left.x0 + left.x1) / 2 : left.x0 + 8, left.y1 - 12, { align: tall ? 'center' : 'left', bold: true, color: c.loses ? '#ff8d76' : C.text, edge: '#121316', within: left });
    });
    if (blind) return [];
    const top = Math.max(6, s.a * 1.25, grip(c.m, 100) * 1.05);
    const P = graph(B, right, { lo: 0, hi: 100 }, { lo: 0, hi: top }, { xLabel: slim(right) ? 'kpc' : 'distance from the large galaxy, kpc', yLabel: slim(right) ? 'kpc' : 'radius it can hold, kpc', pad: slim(right) ? { left: 28 } : { left: 44 } });
    line(P, Array.from({ length: 60 }, (_, i) => [1.7 * i, grip(c.m, 1.7 * i)]).filter((p) => p[0] <= 100), { color: '#ff8d76', width: 2.5 });
    path(ctx, [[P.box.x0, P.Y(s.a)], [P.box.x1, P.Y(s.a)]], alpha(C.text, 0.6), 1.4, [5, 5]);
    dot(P, s.R, c.r, { color: C.yellow, r: 6, ring: alpha(C.yellow, 0.5) });
    if (!slim(right)) words(ctx, 'its own radius', P.box.x1 - 6, P.Y(s.a) + (P.Y(s.a) > P.box.y1 - 30 ? -12 : 13), { align: 'right', edge: '#121316' });
    return [
      { id: 'dot', x: P.X(s.R), y: P.Y(c.r), r: 28, move(st, x) { st.R = clamp((100 * (x - P.box.x0)) / (P.box.x1 - P.box.x0), 8, 100); } },
      { id: 'dwarf', x: d[0], y: d[1], r: 36, move(st, x, y) { st.R = clamp((tall ? y - o[1] : x - o[0]) / k, 8, 100); } },
    ];
  },
  law: () => [String.raw`\frac{m}{r^3} = \frac{2M(R)}{R^3}`, String.raw`r = R\left(\frac{m}{2M(R)}\right)^{1/3}`],
  liveRows: (s, c) => kv('Mass of the small galaxy', suns(c.m)) + kv('Large galaxy’s mass inside the orbit', suns(c.host)) + kv('The small one can hold', `${amount(c.r)} kpc`) + kv('Its own radius', `${amount(s.a)} kpc`) + kv('Safe if farther than', `${amount(c.safe)} kpc`) + kv('One lap', `${amount(c.lap)} million years`),
  readout: (s, c) => cells([['Distance', `${amount(s.R)} kpc`], ['Can hold', `${amount(c.r)} kpc`], ['Its radius', `${amount(s.a)} kpc`], ['Safe beyond', `${amount(c.safe)} kpc`]]),
  coach(s, c) {
    if (!c.loses) return { title: 'Safe out here', body: `Its gravity reaches ${amount(c.r)} kpc, farther than its stars. Bring it inside ${amount(c.safe)} kpc.` };
    return { title: 'A stream of stars', body: `It can hold only ${percent(c.held)} of its radius. Stars lost on the near side run ahead, and stars lost on the far side fall behind. So two long streams form along the orbit. The Milky Way’s halo is full of such streams.` };
  },
});

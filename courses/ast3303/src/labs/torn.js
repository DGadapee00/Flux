/** A star torn apart. The learner drags a star toward a black hole and finds where it gives way. */
import { horizon, tornAt, torn } from '@flux/subjects/physics/galaxy-center.js';
import { AU_KM } from '@flux/subjects/physics/galaxy-units.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, begin, dot, line } from './diagram.js';
import { makeLab } from './make.js';
import { amount, bead, clamp, disc, graph, halves, inside, path, ring, seeded, slim, suns, tenths, words } from './sky.js';

const u = seeded(13);
const BITS = Array.from({ length: 150 }, () => [u(), (u() + u() + u() - 1.5) * 0.7, u()]);
const au = (x) => `${amount(x)} AU`;
const tint = (m) => (m > 3 ? [170, 205, 255] : m > 0.7 ? [255, 236, 180] : [255, 170, 110]);

export default makeLab({
  id: 'torn', exam: 'u4', title: 'A star torn apart',
  hint: 'Drag the star toward the black hole. Drag the bead on the graph to change the hole.',
  sliders: [
    { key: 'logM', label: 'Black hole’s mass (Suns)', min: 5, max: 9.5, step: 0.01, log: true },
    { key: 'logm', label: 'Star’s mass (Suns)', min: -1, max: 1.3, step: 0.01, log: true },
    { key: 'x', label: 'Star’s distance (tearing distances)', min: 0.05, max: 4, step: 0.01 },
  ],
  scenarios: [
    { id: 'ours', name: 'The Sun meets our own black hole', logM: Math.log10(4.3e6), logm: 0, x: 2.5 },
    { id: 'inside', name: 'The same, too close', logM: Math.log10(4.3e6), logm: 0, x: 0.8 },
    { id: 'giant', name: 'The Sun meets a hole of a billion Suns', logM: 9, logm: 0, x: 2.5 },
    { id: 'blue', name: 'A star of 10 Suns', logM: Math.log10(4.3e6), logm: 1, x: 2.5 },
  ],
  tiny: 'Distances and the hole are to scale with each other. The star is drawn far too large. Its radius follows a round rule, R = m to the power 0.8.',
  compute: torn,
  gapLimit: 4e-3,
  predictions: [
    { id: 'torn-eight', scenario: 'ours', ask: 'The black hole is 8 times as heavy. By what factor does the distance change at which the star is torn apart?', apply(s) { s.logM += Math.log10(8); }, watch: [{ id: 'r', label: 'tearing distance', get: (c) => c.rt }], mode: 'factor', factors: [1, 2, 2.83, 8], expect: { r: 2 }, why: 'The pull apart goes as M/r³. Eight times the mass is balanced by twice the distance.' },
    { id: 'torn-giant', scenario: 'ours', ask: 'Make the hole a billion Suns. Is the star torn apart before it reaches the edge of the hole?', apply(s) { s.logM = 9; }, watch: [{ id: 't', label: 'torn before the edge', get: (c) => c.seen }], mode: 'bool', expect: { t: false }, why: 'The edge grows in step with M, the tearing distance only as its cube root. Above about a hundred million Suns the edge wins. The star goes in whole, with no flash.' },
  ],
  draw(canvas, s, c, blind) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = blind ? [free, free] : halves(free, 0.56, 0.46);
    const y = (left.y0 + left.y1) / 2;
    const hx = left.x0 + 0.16 * (left.x1 - left.x0);
    const k = (left.x1 - hx - 26) / 4;
    const sx = hx + (blind ? 2.8 : s.x) * k;
    const hole = blind ? 9 : clamp((c.rs / c.rt) * k, 3, 900);
    const color = tint(c.m);
    inside(ctx, left, () => {
      if (!blind) {
        ring(ctx, hx, y, k, '#ff8d76', [6, 5], 1.8);
        if (c.torn) {
          // A stream, half of it caught and half thrown out.
          for (const [q, w, p] of BITS) {
            const a = q * 5.2 * Math.min(1, 1.2 - s.x * 0.6);
            const r = s.x * k * (1 + (q < 0.5 ? -0.35 * q : 0.9 * (q - 0.5))) + w * 16;
            ctx.fillStyle = `rgba(${color.join(', ')}, ${0.35 + 0.6 * p})`;
            ctx.beginPath(); ctx.arc(hx + r * Math.cos(a), y - r * Math.sin(a) * 0.9, 1.1 + 1.5 * p, 0, 7); ctx.fill();
          }
        }
      }
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(hx, y, hole, 0, 7); ctx.fill();
      ring(ctx, hx, y, hole, alpha(C.text, 0.8), [], 1.5);
      if (blind) { disc(ctx, sx, y, 14, color); words(ctx, 'star', sx, y + 30, { edge: '#121316', within: left }); words(ctx, 'black hole', hx, y + 26, { edge: '#121316', within: left }); return; }
      if (!c.gone && !c.torn) {
        const f = 1 + 0.9 / Math.max(1, s.x ** 3);
        ctx.fillStyle = `rgb(${color.join(', ')})`; ctx.beginPath(); ctx.ellipse(sx, y, 13 * f, 13 / Math.sqrt(f), 0, 0, 7); ctx.fill();
      }
      ring(ctx, sx, y, 20, alpha(C.yellow, 0.7), [], 2);
      if (c.torn) bead(ctx, sx, y, 6);
      words(ctx, `${au(c.d / AU_KM)}`, sx, y + 36, { bold: true, color: C.yellow, edge: '#121316', within: left });
      words(ctx, c.gone ? 'swallowed whole' : c.torn ? 'torn apart' : 'holds together', (left.x0 + left.x1) / 2, left.y0 + 12, { bold: true, color: c.gone || c.torn ? '#ff8d76' : C.text, edge: '#121316', within: left });
      words(ctx, slim(left) ? `tears at ${au(c.au)}` : `it gives way inside ${au(c.au)}`, (left.x0 + left.x1) / 2, left.y1 - 12, { color: '#ff8d76', edge: '#121316', within: left });
    });
    if (blind) return [];
    const P = graph(B, right, { lo: 1e5, hi: 10 ** 9.5, log: true }, { lo: 1e-3, hi: 100, log: true }, { xLabel: slim(right) ? 'hole, Suns' : 'mass of the black hole, Suns', yLabel: 'AU', xFmt: (v) => (slim(right) && Math.round(Math.log10(v)) % 2 ? '' : tenths(v)), yFmt: (v) => (tenths(v) ? amount(v) : '') });
    const ms = [1e5, 10 ** 9.5];
    line(P, ms.map((M) => [M, horizon(M) / AU_KM]), { color: C.text, width: 2.4 });
    line(P, ms.map((M) => [M, tornAt(M, c.m) / AU_KM]), { color: '#ff8d76', width: 2.4 });
    dot(P, c.M, c.au, { color: C.yellow, r: 6, ring: alpha(C.yellow, 0.5) });
    path(ctx, [[P.X(c.M), P.box.y0], [P.X(c.M), P.box.y1]], alpha(C.yellow, 0.35), 1.2, [4, 4]);
    words(ctx, slim(right) ? 'tears' : 'where the star is torn', P.box.x1 - 4, P.box.y1 - 27, { color: '#ff8d76', align: 'right', edge: '#121316' });
    words(ctx, slim(right) ? 'edge' : 'edge of the hole', P.box.x1 - 4, P.box.y1 - 10, { align: 'right', edge: '#121316' });
    return [
      { id: 'bead', x: P.X(c.M), y: P.Y(c.au), r: 32, move(st, x) { st.logM = clamp(5 + 4.5 * (x - P.box.x0) / (P.box.x1 - P.box.x0), 5, 9.5); } },
      { id: 'star', x: sx, y, r: 36, move(st, x) { st.x = clamp((x - hx) / k, 0.05, 4); } },
    ];
  },
  law: () => [String.raw`\frac{2GMR}{r^3} = \frac{Gm}{R^2}`, String.raw`r_t = R\left(\frac{2M}{m}\right)^{1/3}`],
  liveRows: (s, c) => kv('Star', `${suns(c.m)}, ${amount(c.R)} km in radius`) + kv('Torn inside', au(c.au)) + kv('Edge of the hole', au(c.rsau)) + kv('Star is now at', au(c.d / AU_KM)) + kv('This star is torn only by holes under', suns(c.limit)),
  readout: (s, c) => cells([['Torn inside', au(c.au)], ['Edge at', au(c.rsau)], ['Star at', au(c.d / AU_KM)], ['The star', c.gone ? 'is gone' : c.torn ? 'is torn' : 'holds']]),
  coach(s, c) {
    if (!c.seen) return { title: 'No flash', body: `For this hole the edge, at ${au(c.rsau)}, lies outside the tearing distance, ${au(c.au)}. The star crosses it in one piece and nobody sees it go.` };
    if (c.torn) return { title: 'A flash from a quiet galaxy', body: 'About half of the star falls back and heats up as it crowds round the hole. The galaxy’s center lights up for months, then fades. Such flashes show us black holes that are dark the rest of the time.' };
    return { title: 'Pulled long', body: `The near side of the star is pulled harder than the far side. At ${au(c.au)} that difference beats the star’s own gravity.` };
  },
});

/** Bent light. The learner slides a far galaxy behind a massive one and sees arcs and rings. */
import { images, lens, ringOf } from '@flux/subjects/physics/galaxy-groups.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, begin, dot, line } from './diagram.js';
import { makeLab } from './make.js';
import { amount, bead, clamp, disc, graph, halves, inside, middle, path, ring, seeded, slim, suns, words } from './sky.js';

const u0 = seeded(19);
const SKY = Array.from({ length: 50 }, () => [u0(), u0(), 0.6 + u0()]);
const CROWD = Array.from({ length: 16 }, () => [(u0() + u0() - 1) * 0.9, (u0() + u0() - 1) * 0.9, 0.5 + u0()]);

/** Image of a round patch of radius s at (bx, by): every point of its rim is sent to its two images. */
function arcs(ctx, at, k, bx, by, s, E, color) {
  const rims = [[], []];
  for (let i = 0; i < 180; i++) {
    const a = (i / 180) * 2 * Math.PI;
    const [x, y] = [bx + s * Math.cos(a), by + s * Math.sin(a)];
    const b = Math.hypot(x, y) || 1e-9;
    images(b, E).forEach((t, j) => rims[j].push(at([(x / b) * t, (y / b) * t])));
  }
  ctx.fillStyle = color; ctx.beginPath();
  for (const rim of rims) { rim.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); }
  ctx.fill('evenodd');
}

export default makeLab({
  id: 'lens', exam: 'u6', title: 'Light bent by a cluster',
  hint: 'Drag the blue galaxy behind the heavy one. Drag the dashed ring to change the mass.',
  sliders: [
    { key: 'logM', label: 'Mass in the way (Suns)', min: 11, max: 15.5, step: 0.01, log: true },
    { key: 'u', label: 'Far galaxy’s offset (ring radii)', min: 0, max: 1.8, step: 0.01 },
    { key: 'DL', label: 'Distance to the mass (Mpc)', min: 200, max: 1800, step: 10 },
    { key: 'DS', label: 'Distance to the far galaxy (Mpc)', min: 2000, max: 4000, step: 10 },
  ],
  scenarios: [
    { id: 'cluster', name: 'A cluster of galaxies', logM: 14.6, u: 0.35, DL: 1000, DS: 2000 },
    { id: 'ring', name: 'Straight behind', logM: 14.6, u: 0, DL: 1000, DS: 2000 },
    { id: 'galaxy', name: 'A quasar behind one galaxy', logM: 12, u: 0.5, DL: 1000, DS: 2000 },
    { id: 'weak', name: 'Well off to the side', logM: 14.6, u: 1.7, DL: 1000, DS: 2000 },
  ],
  tiny: 'All the mass sits at one point here, and space does not stretch. A real cluster is spread out, so it makes more and stranger arcs.',
  compute: lens,
  gapLimit: 1e-4,
  predictions: [
    { id: 'lens-mass', scenario: 'ring', ask: 'The mass in front becomes 4 times as large. By what factor does the ring grow?', apply(s) { s.logM += Math.log10(4); }, watch: [{ id: 'e', label: 'radius of the ring', get: (c) => c.E }], mode: 'factor', factors: [1, 2, 4, 16], expect: { e: 2 }, why: 'The ring’s angle goes as the square root of the mass. So a ring twice as wide weighs 4 times as much.' },
    { id: 'lens-off', scenario: 'cluster', ask: 'Slide the far galaxy farther off to the side. What happens to the total light of its images?', apply(s) { s.u = 1.5; }, watch: [{ id: 'b', label: 'light of the images', get: (c) => c.bright }], expect: { b: 'smaller' }, why: 'The closer to the line, the more the light is gathered. Far off, one image is nearly normal and the other fades away.' },
  ],
  draw(canvas, s, c, blind) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = blind ? [free, free] : halves(free, 0.56, 0.54);
    const mid = middle(left);
    const E = blind ? 20 : c.E;
    const F = !blind && s.win && E < s.win / 1.3 && E > s.win / 8 ? s.win : 2.05 * E; // held still while the ring is dragged
    const k = (Math.min(left.x1 - left.x0, left.y1 - left.y0) / 2 - 6) / F;
    const at = ([x, y]) => [mid[0] + x * k, mid[1] - y * k];
    const t = 0.5; // direction of the source on the sky
    const b = blind ? 0 : c.b;
    const src = at([b * Math.cos(t), b * Math.sin(t)]);
    inside(ctx, left, () => {
      for (const [x, y, r] of SKY) { ctx.fillStyle = `rgba(220, 225, 255, ${0.2 + 0.25 * r / 1.6})`; ctx.fillRect(left.x0 + x * (left.x1 - left.x0), left.y0 + y * (left.y1 - left.y0), r, r); }
      if (!blind) for (const [f, a] of [[1, 0.28], [0.7, 0.4], [0.4, 0.55]]) arcs(ctx, at, k, b * Math.cos(t), b * Math.sin(t), 0.2 * E * f, E, `rgba(110, 190, 255, ${a})`);
      if (s.logM > 13 || blind) for (const [x, y, r] of CROWD) disc(ctx, mid[0] + x * E * k * 0.8, mid[1] + y * E * k * 0.8, 1.2 * r + 0.5, [215, 165, 105]);
      disc(ctx, ...mid, s.logM > 13 || blind ? 4 : 7, [255, 205, 140]);
      if (blind) { words(ctx, 'a massive cluster', mid[0], mid[1] + E * k + 16, { edge: '#121316', within: left }); return; }
      ring(ctx, ...mid, E * k, alpha(C.yellow, 0.8), [6, 5], 1.6);
      ring(ctx, ...src, Math.max(5, 0.2 * E * k), '#8fc8ff', [3, 3], 1.4);
      bead(ctx, ...src, 5);
      bead(ctx, mid[0] - E * k * 0.8, mid[1] + E * k * 0.6, 6);
      words(ctx, `ring of ${amount(E)}″`, mid[0], left.y1 - 12, { bold: true, color: C.yellow, edge: '#121316', within: left });
      if (!slim(left)) words(ctx, 'dashed blue: where the far galaxy would be', mid[0], left.y0 + 12, { color: '#8fc8ff', edge: '#121316', within: left });
    });
    if (blind) return [];
    const P = graph(B, right, { lo: 0, hi: 1.8 }, { lo: -1.5, hi: 3.5 }, { xLabel: slim(right) ? 'offset' : 'offset of the far galaxy, in ring radii', yLabel: slim(right) ? 'images' : 'where the images are, in ring radii', yFmt: (v) => String(v).replace('-', '−'), pad: slim(right) ? { left: 28 } : { left: 44 } });
    const xs = Array.from({ length: 60 }, (_, i) => (1.8 * i) / 59);
    line(P, xs.map((x) => [x, x]), { color: alpha(C.text, 0.4), width: 1.3 });
    line(P, xs.map((x) => [x, images(x, 1)[0]]), { color: '#8fc8ff', width: 2.6 });
    line(P, xs.map((x) => [x, images(x, 1)[1]]), { color: '#8fc8ff', width: 2.6 });
    path(ctx, [[P.X(s.u), P.box.y0], [P.X(s.u), P.box.y1]], alpha(C.yellow, 0.4), 1.2, [4, 4]);
    for (const v of images(s.u, 1)) dot(P, s.u, v, { color: C.yellow, r: 5, ring: alpha(C.yellow, 0.5) });
    if (!slim(right)) words(ctx, 'with no mass in the way', P.X(1.2), P.Y(0.85), { color: C.muted, edge: '#121316', align: 'left', within: right });
    return [
      { id: 'dot', x: P.X(s.u), y: P.Y(images(s.u, 1)[0]), r: 28, move(st, x) { st.u = clamp((1.8 * (x - P.box.x0)) / (P.box.x1 - P.box.x0), 0, 1.8); } },
      { id: 'ring', x: mid[0] - E * k * 0.8, y: mid[1] + E * k * 0.6, r: 30, move(st, x, y) { st.win ??= F; st.logM = clamp(2 * Math.log10(Math.max(0.05 * F, Math.hypot(x - mid[0], y - mid[1]) / k) / ringOf(1, st.DL, st.DS)), 11, 15.5); } },
      { id: 'source', x: src[0], y: src[1], r: 32, move(st, x, y) { st.u = clamp(Math.hypot(x - mid[0], y - mid[1]) / k / E, 0, 1.8); if (st.u < 0.05) st.u = 0; } },
    ];
  },
  law: () => [String.raw`\theta_E = \sqrt{\frac{4GM}{c^2}\,\frac{D_S-D_L}{D_LD_S}}`, String.raw`\theta = \tfrac12\left(\beta\pm\sqrt{\beta^2+4\theta_E^2}\right)`],
  liveRows: (s, c) => kv('Mass in the way', suns(c.M)) + kv('Radius of the ring', `${amount(c.E)}″`) + kv('At the mass, that is', `${amount(c.kpc)} kpc`) + kv('Images are at', `${amount(c.far)}″ and ${amount(Math.abs(c.near))}″`) + kv('Light gathered', Number.isFinite(c.bright) ? `${amount(c.bright)} times` : 'a whole ring of it'),
  readout: (s, c) => cells([['Mass', suns(c.M)], ['Ring radius', `${amount(c.E)}″`], ['Images apart', `${amount(c.apart)}″`], ['Brighter by', Number.isFinite(c.bright) ? `${amount(c.bright)}×` : 'the most']]),
  coach(s, c) {
    if (s.u < 0.08) return { title: 'A ring', body: `The far galaxy is straight behind. Its light comes round on every side, so you see a ring ${amount(c.E)}″ in radius. Its size gives the mass inside it: ${suns(c.M)}.` };
    if (s.u > 1.5) return { title: 'Hardly bent', body: 'One image is close to where it should be. The other is faint and hugs the mass in front. Slide the galaxy in.' };
    return { title: 'Two images of one galaxy', body: `They are ${amount(c.apart)}″ apart, on opposite sides. Together they are ${amount(c.bright)} times as bright as the far one would be. ${s.logM > 13.5 ? 'Astronomers use such clusters as telescopes.' : 'One galaxy is enough to do this.'}` };
  },
});

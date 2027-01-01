/** Where is the light? The learner opens a ring on a galaxy and sees how its light is spread. */
import { glow, holding, light, shareIn } from '@flux/subjects/physics/galaxy-kinds.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, begin, dot, fillUnder, line } from './diagram.js';
import { makeLab } from './make.js';
import { amount, bead, clamp, graph, halves, inside, middle, path, percent, ring, seeded, slim, spiral, words } from './sky.js';

const u = seeded(31);
const SKY = Array.from({ length: 60 }, () => [u(), u(), 0.6 + u()]);
const kind = (n) => (n < 1.7 ? 'a disc' : n < 3 ? 'a disc with a large bulge' : 'an elliptical');

/** The galaxy itself: n sets how sharply the light is gathered, k is pixels for each half-light radius. */
function galaxy(ctx, x, y, n, k, far) {
  const flat = n < 1.7 ? 0.92 : n < 3 ? 0.8 : 0.86;
  const R = far * k;
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.3); ctx.scale(1, flat);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
  const warm = n < 1.7 ? [200, 212, 240] : n < 3 ? [235, 220, 205] : [255, 214, 165];
  for (let i = 0; i <= 24; i++) { const f = (i / 24) ** 2; const b = clamp(0.44 * Math.asinh(2.2 * glow(n, Math.max(f * far, 0.02))) - 0.06, 0, 1) * (1 - f ** 3); g.addColorStop(f, `rgba(${warm.join(', ')}, ${b.toFixed(3)})`); }
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
  ctx.restore();
  if (n < 3) spiral(ctx, x, y, 2.3 * k, { turn: 0.4, flat, fade: n < 1.7 ? 0.75 : 0.4, way: -1 });
}

export default makeLab({
  id: 'light', exam: 'u5', title: 'Where is the light?',
  hint: 'Drag the yellow ring to open it. On the graph, drag the white bead to gather or spread the light.',
  sliders: [
    { key: 'r', label: 'Radius of your ring (kpc)', min: 0.2, max: 30, step: 0.1 },
    { key: 'Re', label: 'Half-light radius (kpc)', min: 1, max: 12, step: 0.1 },
    { key: 'n', label: 'How gathered the light is, n', min: 0.6, max: 6, step: 0.1 },
  ],
  scenarios: [
    { id: 'disc', name: 'A disc', r: 5, Re: 5, n: 1 },
    { id: 'round', name: 'An elliptical', r: 5, Re: 5, n: 4 },
    { id: 'wide', name: 'A disc, with the ring twice as wide', r: 10, Re: 5, n: 1 },
    { id: 'halo', name: 'An elliptical, with the ring twice as wide', r: 10, Re: 5, n: 4 },
  ],
  tiny: 'The picture is stretched so that faint parts show. The arms are painted on. The numbers use the smooth light.',
  compute: light,
  gapLimit: 2e-3,
  predictions: [
    { id: 'light-half', scenario: 'disc', ask: 'The ring holds half the light. You make it twice as wide, so it covers 4 times the area. Does it now hold all the light?', apply(s) { s.r = 10; }, watch: [{ id: 'a', label: 'it holds over 99%', get: (c) => c.share > 0.99 }], mode: 'bool', expect: { a: false }, why: 'It holds 85%. Galaxies have no edge. The light fades out and out.' },
    { id: 'light-gather', scenario: 'wide', ask: 'Swap the disc for an elliptical with the same half-light radius. The ring stays at twice that radius. What happens to the share of light inside it?', apply(s) { s.n = 4; }, watch: [{ id: 'a', label: 'share inside the ring', get: (c) => c.share }], expect: { a: 'smaller' }, why: 'An elliptical is brighter in the middle, and it also has far more light in its outskirts. Inside two half-light radii it has 69%, against 85%.' },
  ],
  draw(canvas, s, c, blind) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = blind ? [free, free] : halves(free, 0.54, 0.52);
    const mid = middle(left);
    const size = Math.min(left.x1 - left.x0, left.y1 - left.y0) / 2 - 14;
    const k = size / 22; // pixels for each kpc
    let rim;
    inside(ctx, left, () => {
      for (const [x, y, r] of SKY) { ctx.fillStyle = `rgba(220, 225, 255, ${0.2 + 0.3 * r / 1.6})`; ctx.fillRect(left.x0 + x * (left.x1 - left.x0), left.y0 + y * (left.y1 - left.y0), r, r); }
      if (blind) { galaxy(ctx, ...mid, 2.4, 5 * k, 5); words(ctx, 'a galaxy', mid[0], mid[1] + 15 * k, { edge: '#121316' }); return; }
      galaxy(ctx, ...mid, s.n, s.Re * k, 5.5);
      ring(ctx, ...mid, s.Re * k, alpha(C.text, 0.6), [4, 5], 1.3);
      ring(ctx, ...mid, s.r * k, C.yellow, [], 2.5);
      const q = clamp(s.r * k, 10, size + 6);
      rim = [mid[0] + q * 0.8, mid[1] - q * 0.6];
      bead(ctx, ...rim, 7);
      words(ctx, `${percent(c.share)} inside`, mid[0], left.y1 - 12, { bold: true, color: C.yellow, edge: '#121316', within: left });
      words(ctx, slim(left) ? kind(s.n) : `looks like ${kind(s.n)}`, mid[0], left.y0 + 12, { edge: '#121316', within: left });
    });
    if (blind) return [];
    const P = graph(B, right, { lo: 0, hi: 30 }, { lo: 0, hi: 100 }, { xLabel: slim(right) ? 'kpc' : 'radius of the ring, kpc', yLabel: 'light inside, %', pad: slim(right) ? { left: 32 } : { left: 48 } });
    const xs = Array.from({ length: 90 }, (_, i) => 30 * (i / 89) ** 2);
    const pts = xs.map((x) => [x, 100 * shareIn(s.n, x / s.Re)]);
    fillUnder(P, pts.filter((p) => p[0] <= s.r).concat([[s.r, 100 * c.share]]), alpha(C.yellow, 0.16));
    path(ctx, [[P.X(0), P.Y(50)], [P.X(s.Re), P.Y(50)], [P.X(s.Re), P.Y(0)]], alpha(C.text, 0.5), 1.2, [4, 5]);
    line(P, pts, { color: C.blue, width: 2.5 });
    dot(P, s.r, 100 * c.share, { color: C.yellow, r: 6, ring: alpha(C.yellow, 0.5) });
    const far = Math.min(28, 3 * s.Re);
    dot(P, far, 100 * shareIn(s.n, far / s.Re), { color: C.text, r: 5, ring: alpha(C.text, 0.5) });
    return [
      { id: 'gather', x: P.X(far), y: P.Y(100 * shareIn(s.n, far / s.Re)), r: 28, move(st, _, y) { const want = clamp(1 - (y - P.box.y0) / (P.box.y1 - P.box.y0), 0, 1); const f = Math.min(28, 3 * st.Re) / st.Re; let best = [9, st.n]; for (let n = 0.6; n <= 6.01; n += 0.1) { const d = Math.abs(shareIn(Number(n.toFixed(1)), f) - want); if (d < best[0]) best = [d, Number(n.toFixed(1))]; } st.n = best[1]; } },
      { id: 'dot', x: P.X(s.r), y: P.Y(100 * c.share), r: 26, move(st, x) { st.r = clamp((30 * (x - P.box.x0)) / (P.box.x1 - P.box.x0), 0.2, 30); } },
      { id: 'rim', x: rim[0], y: rim[1], r: 34, move(st, x, y) { st.r = clamp(Math.hypot(x - mid[0], y - mid[1]) / k, 0.2, 30); } },
    ];
  },
  law: () => [String.raw`I(R) = I_e\,e^{-b\left[(R/R_e)^{1/n}-1\right]}`, String.raw`C = 5\log_{10}\frac{R_{80}}{R_{20}}`],
  liveRows: (s, c) => kv('Light inside the ring', percent(c.share)) + kv('Your ring makes it look fainter by', `${amount(c.dim)} mag`) + kv('20% of the light is inside', `${amount(c.r20)} kpc`) + kv('80% of the light is inside', `${amount(c.r80)} kpc`) + kv('Concentration C', amount(c.C)),
  readout: (s, c) => cells([['Inside', percent(c.share)], ['Half inside', `${amount(s.Re)} kpc`], ['80% inside', `${amount(c.r80)} kpc`], ['C', amount(c.C)]]),
  coach(s, c) {
    if (Math.abs(c.share - 0.5) < 0.02) return { title: 'Half the light', body: 'This ring is the half-light radius. It is a fair way to say how large a galaxy is, since there is no edge to measure to.' };
    if (c.share < 0.5) return { title: 'Open it up', body: `Your ring holds ${percent(c.share)}. Drag it out to the dashed circle.` };
    return { title: s.n < 1.7 ? 'A disc fades evenly' : 'Bright heart, wide skirts', body: `C = ${amount(c.C)}. Discs come out near 2.8 and large ellipticals near 5. A computer can sort a million galaxies that way.` };
  },
});

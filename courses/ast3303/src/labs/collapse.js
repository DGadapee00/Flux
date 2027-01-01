/** Will it fall? The learner drags a cloud's rim past the size its own warmth can hold, and lets it go. */
import { collapse, jeansMass, shrunk } from '@flux/subjects/physics/galaxy-gas.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, begin, dot, line } from './diagram.js';
import { makeLab } from './make.js';
import { amount, bead, calm, clamp, fits, graph, halves, inside, middle, ring, seeded, shaft, slim, suns, tenths, words, years } from './sky.js';

const u = seeded(5);
const PUFFS = Array.from({ length: 90 }, () => { const a = u() * 6.283; const r = Math.sqrt(u()); return [r * Math.cos(a), r * Math.sin(a), 0.12 + 0.16 * u()]; });
const pc = (x) => `${amount(x)} pc`;

export default makeLab({
  id: 'collapse', exam: 'u2', title: 'Will it fall?',
  hint: 'Drag the rim of the cloud past the dashed ring. Then let it go.',
  sliders: [
    { key: 'logM', label: 'Cloud’s mass (Suns)', min: -1, max: 4, step: 0.01, log: true },
    { key: 'T', label: 'Temperature (K)', min: 5, max: 100, step: 1 },
    { key: 'logn', label: 'Particles per cm³', min: 2, max: 6, step: 0.02, log: true },
  ],
  scenarios: [
    { id: 'cloud', name: 'A cold cloud, 100 Suns', logM: 2, T: 10, logn: 3, fall: 0 },
    { id: 'small', name: 'A small cloud, 5 Suns', logM: Math.log10(5), T: 10, logn: 3, fall: 0 },
    { id: 'core', name: 'A dense core, 3 Suns', logM: Math.log10(3), T: 10, logn: 5, fall: 0 },
    { id: 'warm', name: 'The first cloud, warmed', logM: 2, T: 50, logn: 3, fall: 0 },
  ],
  tiny: 'The dashed ring is the largest cloud that warmth can hold at this temperature and density. Sizes against it are squeezed to fit.',
  play: 'Let it go',
  compute: (s) => ({ ...collapse(s), now: shrunk(s.fall || 0) }),
  tick(dt, s) {
    if (s.logM <= Math.log10(jeansMass(s.T, 10 ** s.logn))) { s.anim = false; s.fall = 0; return true; }
    if (s.fall >= 1) s.fall = 0;
    s.fall = calm() ? 1 : Math.min(1, s.fall + dt / 5);
    if (s.fall >= 1) s.anim = false;
    return true;
  },
  predictions: [
    { id: 'collapse-warm', scenario: 'cloud', ask: 'Warm the gas to 4 times the temperature. By what factor does the smallest mass that can fall change?', apply(s) { s.T *= 4; }, watch: [{ id: 'm', label: 'smallest mass that falls', get: (c) => c.MJ }], mode: 'factor', factors: [2, 4, 8, 16], expect: { m: 8 }, why: 'The limit goes as T to the power 3/2. Four to the 3/2 is 8. Stars form in cold clouds.' },
    { id: 'collapse-time', scenario: 'cloud', ask: 'The cloud is 4 times as dense. By what factor does the time to fall change?', apply(s) { s.logn += Math.log10(4); }, watch: [{ id: 't', label: 'time to fall', get: (c) => c.fall }], mode: 'factor', factors: [0.25, 0.5, 1, 2], expect: { t: 0.5 }, why: 'The time goes as one over the square root of the density. The cloud’s mass does not come into it.' },
  ],
  draw(canvas, s, c, blind) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = blind ? [free, free] : halves(free, 0.52, 0.55);
    const mid = [middle(left)[0], middle(left)[1]];
    const J = fits(left, 20) * 0.52;
    const big = (ratio) => clamp(J * ratio ** 0.4, 7, J * 1.85);
    const whole = blind ? J : big(c.R / c.RJ);
    const r = blind ? whole : Math.max(3, whole * c.now);
    inside(ctx, left, () => {
      const thick = blind ? 0.2 : clamp(0.12 + 0.06 * (s.logn - 2) + 0.4 * (1 - c.now), 0.1, 0.6);
      for (const [a, b, q] of PUFFS) { ctx.fillStyle = `rgba(150, 120, 105, ${thick * 0.5})`; ctx.beginPath(); ctx.arc(mid[0] + a * r * 0.86, mid[1] + b * r * 0.86, q * r, 0, 7); ctx.fill(); }
      if (blind) { ring(ctx, ...mid, r, alpha(C.text, 0.5), [], 1.5); words(ctx, 'cold cloud', ...mid, { edge: '#121316' }); return; }
      ring(ctx, ...mid, J, alpha(C.blue, 0.9), [5, 5]);
      ring(ctx, ...mid, r, C.text, [], 2);
      // Pull in, push out: longer arrows are stronger.
      const [pull, push] = c.ratio > 1 ? [30, 30 / c.ratio] : [30 * c.ratio, 30];
      if (r > 34) for (let i = 0; i < 3; i++) {
        const a = 2.2 + i * 1.45;
        const [x, y] = [Math.cos(a), Math.sin(a)];
        shaft(ctx, mid[0] + x * r, mid[1] + y * r, mid[0] + x * (r - pull), mid[1] + y * (r - pull), C.blue);
        shaft(ctx, mid[0] + x * (r + 3), mid[1] + y * (r + 3), mid[0] + x * (r + 3 + push), mid[1] + y * (r + 3 + push), C.red);
      }
      if (c.now > 0.97) bead(ctx, mid[0] + r, mid[1]);
      words(ctx, suns(c.M), mid[0], left.y0 + 12, { bold: true, color: C.yellow, edge: '#121316', within: left });
      words(ctx, `warmth can hold ${suns(c.MJ)}`, mid[0], left.y1 - 12, { color: C.blue, edge: '#121316', within: left });
    });
    if (blind) return [];
    const e = (m) => [0.6 * m ** (5 / 3) / c.MJ ** (2 / 3), 0.6 * m];
    const P = graph(B, right, { lo: 0.1, hi: 1e4, log: true }, { lo: Math.min(...e(0.1)), hi: Math.max(...e(1e4)), log: true }, { xLabel: slim(right) ? 'mass, Suns' : 'mass of the cloud, Suns', yLabel: 'energy', xFmt: (v) => (slim(right) && Math.round(Math.log10(v)) % 2 ? '' : tenths(v)), yFmt: () => '', pad: slim(right) ? { left: 20 } : {} });
    const ms = [0.1, 1e4];
    line(P, ms.map((m) => [m, e(m)[1]]), { color: C.red, width: 2.5 });
    line(P, ms.map((m) => [m, e(m)[0]]), { color: C.blue, width: 2.5 });
    line(P, [[c.M, e(c.M)[0]], [c.M, e(c.M)[1]]], { color: alpha(C.yellow, 0.6), width: 1.5 });
    dot(P, c.M, e(c.M)[0], { color: C.yellow, r: 7, ring: alpha(C.yellow, 0.5) });
    words(ctx, slim(right) ? 'gravity' : 'gravity’s hold', P.box.x1 - 4, P.box.y1 - 27, { color: C.blue, align: 'right' });
    words(ctx, slim(right) ? 'warmth' : 'twice the energy of warmth', P.box.x1 - 4, P.box.y1 - 10, { color: C.red, align: 'right' });
    return [
      { id: 'rim', x: mid[0] + r, y: mid[1], r: 36, move(st, x, y) { const d = Math.hypot(x - mid[0], y - mid[1]); st.fall = 0; st.anim = false; st.logM = clamp(Math.log10(c.MJ) + 7.5 * Math.log10(Math.max(4, d) / J), -1, 4); } },
      { id: 'bead', x: P.X(c.M), y: P.Y(e(c.M)[0]), r: 32, move(st, x) { st.fall = 0; st.anim = false; st.logM = clamp(-1 + 5 * (x - P.box.x0) / (P.box.x1 - P.box.x0), -1, 4); } },
    ];
  },
  law: () => [String.raw`2K < |U|\ \text{: it falls}`, String.raw`M_J = \left(\frac{5kT}{G\mu m_H}\right)^{3/2}\left(\frac{3}{4\pi\rho}\right)^{1/2}`, String.raw`t = \sqrt{\frac{3\pi}{32G\rho}}`],
  liveRows: (s, c) => kv('Cloud’s radius', pc(c.R)) + kv('Warmth can hold up', suns(c.MJ)) + kv('Gravity against warmth', `${amount(c.ratio)} to ${amount(1)}`) + kv('Time to fall', years(c.fall)) + kv('Radius now', pc(c.R * c.now)),
  readout: (s, c) => cells([['Mass', suns(c.M)], ['Limit', suns(c.MJ)], ['Time to fall', years(c.fall)], ['It will', c.falls ? 'fall' : 'hold']]),
  coach(s, c) {
    if (!c.falls) return { title: 'Warmth wins', body: `This cloud is under its limit of ${suns(c.MJ)}. Squeeze it and it springs back. Cool it, or press more gas together, and it can fall.` };
    if (c.now < 0.3) return { title: 'Falling in on itself', body: 'The fall starts slowly and ends fast. As it shrinks it gets denser, so smaller and smaller pieces pass the limit. One cloud makes a cluster of stars.' };
    return { title: 'Gravity wins', body: `The cloud holds ${amount(c.cores)} times what its warmth can carry. With nothing else to hold it, it falls in about ${years(c.fall)}.` };
  },
});

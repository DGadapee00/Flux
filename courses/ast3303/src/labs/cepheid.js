/** The star that tells its distance. The learner reads the beat and the brightness of a Cepheid. */
import { beat, cepheid } from '@flux/subjects/physics/galaxy-kinds.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, begin, dot, line } from './diagram.js';
import { makeLab } from './make.js';
import { amount, bead, calm, clamp, disc, graph, halves, inside, middle, path, seeded, slim, suns, words } from './sky.js';

const u = seeded(77);
const FIELD = Array.from({ length: 260 }, () => [u() * 2 - 1, u() * 2 - 1, u()]);
const DATA = Array.from({ length: 26 }, (_, i) => [(i + 0.15 + 0.7 * u()) / 26, (u() + u() - 1) * 0.07]);
const SPAN = 120;
const far = (mpc) => (mpc < 0.1 ? `${amount(mpc * 1000)} kpc` : `${amount(mpc)} Mpc`);

export default makeLab({
  id: 'cepheid', exam: 'u5', title: 'The star that tells its distance',
  hint: 'On the graph, drag the peak sideways to change the beat and up or down to change the brightness.',
  sliders: [
    { key: 'logP', label: 'Time between peaks (days)', min: 0.5, max: 1.9, step: 0.01, log: true },
    { key: 'm', label: 'Average magnitude we see', min: 10, max: 28, step: 0.05 },
    { key: 'A', label: 'Dust in the way (magnitudes)', min: 0, max: 2, step: 0.05 },
  ],
  scenarios: [
    { id: 'm100', name: 'A Cepheid in the galaxy M100', logP: Math.log10(30), m: 26, A: 0 },
    { id: 'm31', name: 'Like Hubble’s, in Andromeda', logP: Math.log10(31.4), m: 19.2, A: 0 },
    { id: 'quick', name: 'A quick, weak one', logP: Math.log10(5), m: 22, A: 0 },
    { id: 'dusty', name: 'Behind some dust', logP: Math.log10(30), m: 26, A: 1 },
  ],
  tiny: 'The rule is a round fit: −4.0 at ten days, and 2.4 magnitudes more for ten times the period. The swing in size is drawn too large.',
  play: 'Let it beat',
  compute: cepheid,
  gapLimit: 1e-9,
  tick(dt, s) { s.beat = calm() ? 0 : ((s.beat || 0) + dt / (1.2 + 2.2 * s.logP)) % 1; if (calm()) s.anim = false; return true; },
  predictions: [
    { id: 'cep-five', scenario: 'm100', ask: 'You find another Cepheid with the same beat. It looks 5 magnitudes brighter. By what factor does its distance differ from this one’s?', apply(s) { s.m -= 5; }, watch: [{ id: 'd', label: 'distance', get: (c) => c.d }], mode: 'factor', factors: [0.01, 0.1, 0.2, 10], expect: { d: 0.1 }, why: 'The same beat means the same power. Five magnitudes are a factor of 100 in light, and light falls as the square of the distance. So it is 10 times closer.' },
    { id: 'cep-dust', scenario: 'm100', ask: 'You learn that there is some dust between you and the star. You had not counted it. Is the star really closer or farther than you said?', apply(s) { s.A = 0.5; }, watch: [{ id: 'd', label: 'distance', get: (c) => c.d }], expect: { d: 'smaller' }, why: 'Dust made the star look faint. You took that for distance. Allow for the dust and the star comes closer.' },
  ],
  draw(canvas, s, c, blind) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = blind ? [free, free] : halves(free, 0.42, 0.42);
    const mid = middle(left);
    const f = s.beat || 0;
    const now = blind ? 0 : beat(f);
    inside(ctx, left, () => {
      const [w, h] = [left.x1 - left.x0, left.y1 - left.y0];
      for (const [x, y, p] of FIELD) { const d = Math.exp(-2 * (x * x + y * y)); ctx.fillStyle = `rgba(${p > 0.8 ? '170, 200, 255' : '230, 222, 210'}, ${0.12 + 0.45 * p * d})`; ctx.beginPath(); ctx.arc(mid[0] + x * w / 2, mid[1] + y * h / 2, 0.7 + p, 0, 7); ctx.fill(); }
      const big = Math.min(w, h) * (blind ? 0.11 : 0.1 + 0.035 * s.logP);
      const r = big * (1 + 0.16 * Math.cos(2 * Math.PI * (f - 0.45)));
      const hot = clamp(0.5 - now, 0, 1);
      disc(ctx, ...mid, r, [255, Math.round(205 + 40 * hot), Math.round(130 + 110 * hot)]);
      if (blind) { words(ctx, 'a star that beats', mid[0], mid[1] + big * 1.5 + 18, { edge: '#121316' }); return; }
      words(ctx, `${slim(left) ? 'like' : 'as bright as'} ${suns(c.L)}`, mid[0], left.y1 - 12, { bold: true, color: C.yellow, edge: '#121316', within: left });
      words(ctx, far(c.mpc), mid[0], left.y0 + 12, { bold: true, color: C.blue, edge: '#121316', within: left });
    });
    if (blind) return [];
    // Brighter is up, so the graph runs on minus the magnitude.
    const P = graph(B, right, { lo: 0, hi: SPAN }, { lo: -29, hi: -6 }, { xLabel: 'days', yLabel: slim(right) ? 'magnitude' : 'magnitude we see', yFmt: (v) => String(-v), pad: slim(right) ? { left: 32 } : { left: 44 } });
    const at = (t) => -(s.m + 2.2 * beat(t / c.P + 0.17));
    const pts = Array.from({ length: 360 }, (_, i) => [(SPAN * i) / 359, at((SPAN * i) / 359)]);
    path(ctx, [[P.box.x0, P.Y(-s.m)], [P.box.x1, P.Y(-s.m)]], alpha(C.text, 0.4), 1.2, [4, 5]);
    line(P, pts, { color: alpha(C.yellow, 0.75), width: 1.8 });
    for (const [x, e] of DATA) dot(P, x * SPAN, at(x * SPAN) + 2.2 * e, { color: C.text, r: 2.4 });
    const top = [P.X(c.P), P.Y(at(c.P))];
    path(ctx, [[P.X(0), top[1] - 14], [top[0], top[1] - 14]], C.green, 2.5);
    bead(ctx, ...top, 7);
    words(ctx, `${amount(c.P)} days`, Math.max(P.X(c.P / 2), P.box.x0 + 30), top[1] - 26, { color: C.green, bold: true, edge: '#121316', within: right });
    return [
      { id: 'peak', x: top[0], y: top[1], r: 38, move(st, x, y) {
        st.logP = clamp(Math.log10(Math.max(1, (SPAN * (x - P.box.x0)) / (P.box.x1 - P.box.x0))), 0.5, 1.9);
        st.m = clamp(6 + (23 * (y - P.box.y0)) / (P.box.y1 - P.box.y0) - 2.2 * beat(0.17), 10, 28);
      } },
    ];
  },
  law: () => [String.raw`M = -4.0-2.4\,(\log_{10}P-1)`, String.raw`m-M = 5\log_{10}d-5+A`],
  liveRows: (s, c) => kv('Time between peaks', `${amount(c.P)} days`) + kv('Magnitude at 10 pc', amount(c.M).replace('-', '−')) + kv('That is the light of', suns(c.L)) + kv('Magnitude we see', amount(s.m)) + kv('Distance', far(c.mpc)) + kv('Light set out', `${amount(c.mly)} million years ago`),
  readout: (s, c) => cells([['Beat', `${amount(c.P)} days`], ['At 10 pc', amount(c.M).replace('-', '−')], ['We see', amount(s.m)], ['Distance', far(c.mpc)]]),
  coach(s, c) {
    if (s.A > 0) return { title: 'Allow for dust', body: `Without the dust you would have said ${far(c.clear)}. With it the star is at ${far(c.mpc)}. Infrared light, which dust hardly stops, makes this error small.` };
    if (c.mpc > 30) return { title: 'Past the reach of Cepheids', body: 'At this distance a single star is lost among its neighbors. Farther out you need something brighter, such as an exploding white dwarf.' };
    return { title: 'A beat gives a power', body: `A peak every ${amount(c.P)} days means ${suns(c.L)}. From how faint it looks, it is ${far(c.mpc)} away.` };
  },
});

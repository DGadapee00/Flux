/** A star wobbles. Swing a planet round, and watch the star's lines shift to the red and to the blue. */
import { wobble } from '@flux/subjects/physics/planets/others.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, line } from './diagram.js';
import { flatLab } from './flat.js';
import { amount, bead, chart, clamp, halves, ring, sun, trace, words, world } from './paint.js';
import { place } from '@flux/subjects/physics/planets/orbits.js';

const { PI, log10, max, cos, sin, hypot } = Math;
const TAU = 2 * PI;
const pace = (v) => (v < 1 ? `${amount(v * 100)} cm/s` : `${amount(v)} m/s`);
const one = (v, n) => `${amount(v)} ${n}${amount(v) === '1' ? '' : 's'}`;
const heavy = (m) => (m < 0.2 ? one(m * 317.8, 'Earth') : one(m, 'Jupiter'));
const turn = (P) => (P > 800 ? `${amount(P / 365.25)} years` : `${amount(P)} days`);

export default flatLab({
  id: 'wobble',
  exam: 'u8',
  title: 'Wobbling star',
  hint: 'Drag the planet round its orbit.',
  gapLimit: 1e-4,
  sliders: [
    { key: 'f', label: 'Part of the orbit gone by', min: 0, max: 1, step: 0.002 },
    { key: 'logm', label: 'Mass of the planet (Jupiter = 1)', min: -2.6, max: 1, step: 0.001, log: true },
    { key: 'logP', label: 'Time for one orbit (days)', min: 0, max: 4, step: 0.001, log: true },
    { key: 'tilt', label: 'Tilt of the orbit (90° is edge on)', min: 0, max: 90, step: 0.1 },
    { key: 'e', label: 'How oval the orbit is, e', min: 0, max: 0.8, step: 0.01 },
  ],
  scenarios: [
    { id: 'peg', name: '51 Pegasi b, the first round a star like ours', f: 0.12, logm: log10(0.61), logP: log10(4.2308), tilt: 49.8, e: 0, M: 1.1, w: 0 },
    { id: 'jupiter', name: 'Jupiter and the Sun', f: 0.12, logm: 0, logP: log10(4333), tilt: 90, e: 0.05, M: 1, w: 0 },
    { id: 'earth', name: 'Earth and the Sun', f: 0.12, logm: log10(1 / 317.8), logP: log10(365.25), tilt: 90, e: 0.02, M: 1, w: 0 },
    { id: 'oval', name: 'A giant on a long oval', f: 0.9, logm: log10(2), logP: log10(300), tilt: 90, e: 0.6, M: 1, w: 50 },
  ],
  tiny: 'The star’s own small circle and the shift of its lines are drawn far too large. We look up from the bottom of the picture.',
  compute: (s) => wobble({ m: 10 ** s.logm, M: s.M, P: 10 ** s.logP, tilt: s.tilt, e: s.e, w: s.w, f: s.f }),
  predictions: [
    { id: 'wobble-far', scenario: 'peg', ask: 'Move the planet out until its orbit takes eight times as long. By what factor does the wobble change?', apply(s) { s.logP += log10(8); }, watch: [{ id: 'k', label: 'Top speed of the star', get: (c) => c.K }], mode: 'factor', factors: [0.125, 0.5, 1, 2], expect: { k: 0.5 }, why: 'The planet goes slower, and the star must match its momentum. An orbit eight times as long is four times as wide, and the speed on it is half.' },
    { id: 'wobble-tilt', scenario: 'jupiter', ask: 'Tilt the orbit to 30°, nearly face on. By what factor does the swing that we see change?', apply(s) { s.tilt = 30; }, watch: [{ id: 'k', label: 'Top speed toward or away', get: (c) => c.K }], mode: 'factor', factors: [0.25, 0.5, 0.87, 1], expect: { k: 0.5 }, why: 'We see only the motion toward us and away. At a tilt of 30° that is sin 30°, one half.' },
  ],
  draw(B, s, c, { blind, hold }) {
    const { ctx } = B;
    const [left, right, slim] = halves(B.free, 0.56, 0.52);
    const W = left.x1 - left.x0;
    const strip = slim ? 15 : 22;
    const floor = left.y1 - 22 - strip - (slim ? 20 : 24);
    const cy0 = (left.y0 + 4 + floor) / 2; const cx0 = left.x0 + W / 2;
    const w = (s.w * PI) / 180; const e = blind ? 0 : s.e;
    const at = (q) => { const [x, y] = place(1, e, TAU * q); return [x * cos(w) - y * sin(w), x * sin(w) + y * cos(w)]; };
    const pts = Array.from({ length: 121 }, (_, i) => at(i / 120));
    const [x0, x1, y0, y1] = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))];
    const k = 0.86 * Math.min(W / (x1 - x0), (floor - left.y0) / (y1 - y0));
    const at2 = ([x, y]) => [cx0 + k * (x - (x0 + x1) / 2), cy0 - k * (y - (y0 + y1) / 2)];
    const swing = 0.13;
    trace(ctx, pts.map(at2), alpha(C.muted, 0.6), 1.2, [4, 4]);
    const p = at(blind ? 0.1 : s.f);
    const star = at2([-swing * p[0], -swing * p[1]]); const planet = at2(p);
    if (!blind) trace(ctx, pts.map(([x, y]) => at2([-swing * x, -swing * y])), alpha(C.gold, 0.7), 1.1);
    sun(ctx, ...star, slim ? 8 : 13);
    world(ctx, ...planet, slim ? 4 : 6, [150, 168, 190]);
    if (blind) { words(ctx, 'we look from down here', left.x0 + W / 2, left.y1 - 9, { color: C.muted }); return; }
    ring(ctx, ...planet, slim ? 10 : 14, C.yellow, [], 2);
    hold(...planet, (st, mx, my) => {
      let [best, where] = [1e9, 0];
      for (let i = 0; i < 400; i++) { const [x, y] = at2(at(i / 400)); const d = hypot(x - mx, y - my); if (d < best) { best = d; where = i / 400; } }
      st.f = where;
    }, 44);
    // The star's light, spread out: dark lines move from their rest places (dashed).
    const y = floor + (slim ? 12 : 14);
    const gr = ctx.createLinearGradient(left.x0, 0, left.x1, 0); gr.addColorStop(0, '#3348b8'); gr.addColorStop(0.35, '#2f9a8a'); gr.addColorStop(0.65, '#c8b23a'); gr.addColorStop(1, '#b43a2a');
    ctx.fillStyle = gr; ctx.fillRect(left.x0, y, W, strip);
    const shift = (c.now / max(c.K * (1 + s.e), 1e-9)) * (slim ? 9 : 14) * (c.K > 0.001 ? 1 : 0);
    for (const u of [0.2, 0.42, 0.58, 0.83]) { const x = left.x0 + u * W; trace(ctx, [[x, y], [x, y + strip]], 'rgba(255, 255, 255, 0.55)', 1, [2, 3]); ctx.fillStyle = '#0b0c10'; ctx.fillRect(x + shift - 1.5, y, 3, strip); }
    const calm = Math.abs(c.now) < 0.02 * c.K || c.K < 1e-3;
    words(ctx, calm ? 'no shift' : c.now > 0 ? (slim ? 'goes away: red' : 'star goes away: lines move to the red') : (slim ? 'comes near: blue' : 'star comes nearer: lines move to the blue'), left.x0 + W / 2, left.y1 - 9, { bold: true, color: calm ? C.text : c.now > 0 ? C.red : C.blue });
    const top = max(c.K * (1 + s.e), 0.02) * 1.2;
    const nice = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000].find((v) => top / v < 2.6) ?? 2000;
    const P = chart(B, right, { lo: 0, hi: 1, ticks: slim ? [[0, '0'], [0.5, '½'], [1, '1']] : [[0, '0'], [0.25, '¼'], [0.5, '½'], [0.75, '¾'], [1, '1']], label: slim ? 'Orbits' : `Orbits, each of ${turn(10 ** s.logP)}` }, { lo: -top, hi: top, ticks: [-2, -1, 0, 1, 2].map((i) => i * nice).filter((v) => Math.abs(v) < top).map((v) => [v, `${Number(v.toFixed(2))}`.replace('-', '−')]), label: slim ? 'Speed, m/s' : 'Speed away from us, m/s' });
    line(P, Array.from({ length: 161 }, (_, i) => i / 160).map((q) => [q, c.speed(q)]), { color: C.teal, width: 2.4 });
    trace(ctx, [[P.box.x0, P.Y(0)], [P.box.x1, P.Y(0)]], alpha(C.muted, 0.7), 1, [3, 4]);
    bead(ctx, P.X(s.f), P.Y(c.now));
    hold(P.X(s.f), P.Y(c.now), (st, mx) => { st.f = clamp(P.X.invert(mx), 0, 1); });
  },
  law: () => [String.raw`K=\left(\frac{2\pi G}{P}\right)^{1/3}\frac{m\sin i}{M^{2/3}\sqrt{1-e^2}}`],
  liveRows: (s, c) => kv('Planet', heavy(10 ** s.logm)) + kv('One orbit', turn(10 ** s.logP)) + kv('Distance from the star', `${amount(c.a)} AU`) + kv('Swing, K', pace(c.K)) + kv('Speed away, now', c.now < 0 ? `−${pace(-c.now)}` : pace(c.now)) + kv('m sin i, what we can work out', c.least > 1e-6 ? heavy(c.least) : 'nothing'),
  readout: (s, c) => cells([['Swing, K', pace(c.K)], ['One orbit', turn(10 ** s.logP)], ['Distance', `${amount(c.a)} AU`], ['m sin i', c.least > 1e-6 ? heavy(c.least) : 'nothing']]),
  coach(s, c) {
    if (s.tilt < 3) return { title: 'Face on', body: 'The star circles without coming nearer or going away. Its lines stay put, and the planet hides from this method.' };
    if (c.K < 0.3) return { title: 'Slower than a tortoise', body: 'The Earth moves the Sun at 9 cm/s. The best instruments come near to this, but the star’s own boiling surface moves far faster.' };
    if (s.e > 0.3) return { title: 'A lopsided curve', body: 'On an oval orbit the planet whips past the near point and lingers at the far one. So the star’s speed has a sharp peak and a long low stretch.' };
    return { title: 'Lines that swing', body: 'We measure how far the dark lines shift, and how long one swing takes. With the star’s mass, that gives m sin i. The true mass is that or more.' };
  },
});

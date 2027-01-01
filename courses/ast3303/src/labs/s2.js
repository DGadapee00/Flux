/** Weigh the dark. The learner fits an orbit to the star S2 and reads the mass it goes round. */
import { orbit, place } from '@flux/subjects/physics/galaxy-center.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, begin, dot, line } from './diagram.js';
import { makeLab } from './make.js';
import { amount, bead, calm, clamp, disc, graph, halves, inside, path, ring, seeded, shaft, slim, suns, words } from './sky.js';

const u = seeded(8);
const SKY = Array.from({ length: 90 }, () => [u(), u(), 0.6 + u()]);
const REAL = { a: 1030, e: 0.885, P: 16.05 };
const around = (o) => Array.from({ length: 181 }, (_, i) => { const E = (i / 180) * 2 * Math.PI; return [o.a * (Math.cos(E) - o.e), o.a * Math.sqrt(1 - o.e ** 2) * Math.sin(E)]; });

export default makeLab({
  id: 's2', exam: 'u4', title: 'Weigh the dark',
  hint: 'Drag the far end of the orbit to size it. Drag the star to move it along.',
  sliders: [
    { key: 'a', label: 'Half the long axis (AU)', min: 300, max: 1500, step: 10 },
    { key: 'e', label: 'How stretched (0 is a circle)', min: 0, max: 0.95, step: 0.005 },
    { key: 'P', label: 'Time for one lap (years)', min: 5, max: 60, step: 0.05 },
    { key: 't', label: 'Years since the closest pass', min: 0, max: 60, step: 0.05 },
  ],
  scenarios: [
    { id: 'real', name: 'S2, as measured', a: 1030, e: 0.885, P: 16.05, t: 2 },
    { id: 'pass', name: 'S2 at its closest', a: 1030, e: 0.885, P: 16.05, t: 0 },
    { id: 'guess', name: 'A first guess to improve', a: 700, e: 0.6, P: 16.05, t: 5 },
    { id: 'round', name: 'A round orbit, a wider star', a: 1500, e: 0, P: 28, t: 4 },
  ],
  tiny: 'The dashed path has the size and shape measured for S2, seen face on. Newton’s gravity is used all the way.',
  play: 'Let it move',
  compute: (s) => orbit({ ...s, t: s.t % s.P }),
  gapLimit: 1e-3,
  tick(dt, s) { s.t = calm() ? s.P / 2 : (s.t + dt * s.P / 9) % s.P; if (calm()) s.anim = false; return true; },
  predictions: [
    { id: 's2-time', scenario: 'real', ask: 'Suppose a star went round this same path in half the time. By what factor would the mass in the middle have to change?', apply(s) { s.P /= 2; s.t /= 2; }, watch: [{ id: 'm', label: 'mass in the middle', get: (c) => c.M }], mode: 'factor', factors: [0.25, 1, 2, 4], expect: { m: 4 }, why: 'Twice the speed on the same path needs four times the pull. M = a³/P².' },
    { id: 's2-size', scenario: 'guess', ask: 'Make the orbit twice as long and keep the time for a lap. By what factor does the mass change?', apply(s) { s.a *= 2; }, watch: [{ id: 'm', label: 'mass in the middle', get: (c) => c.M }], mode: 'factor', factors: [2, 4, 8, 16], expect: { m: 8 }, why: 'The mass goes as the cube of the size. So an error of 1% in the distance to the center becomes 3% in the mass.' },
  ],
  draw(canvas, s, c, blind) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = blind ? [free, free] : halves(free, 0.52, 0.52);
    const [w, h] = [left.x1 - left.x0, left.y1 - left.y0];
    const tall = h > w;
    const k = Math.min((Math.max(w, h) - 50) / 2850, (Math.min(w, h) - 30) / 1950);
    // The long axis runs down a tall box or across a wide one. The dark mass stays in one place.
    const o = tall ? [(left.x0 + left.x1) / 2, left.y0 + 34 + 540 * k] : [left.x0 + 34 + 540 * k, (left.y0 + left.y1) / 2];
    const at = ([x, y]) => (tall ? [o[0] + y * k, o[1] - x * k] : [o[0] - x * k, o[1] - y * k]);
    let end; let star;
    inside(ctx, left, () => {
      for (const [x, y, r] of SKY) { ctx.fillStyle = `rgba(255, 214, 170, ${0.25 + 0.3 * r / 1.6})`; ctx.fillRect(left.x0 + x * w, left.y0 + y * h, r, r); }
      path(ctx, around(REAL).map(at), alpha(C.blue, 0.85), 1.6, [6, 5]);
      ring(ctx, ...o, 5, C.text, [], 1.5);
      if (blind) { disc(ctx, ...at(place(REAL, 2)), 6, [190, 215, 255]); words(ctx, 'dark mass', o[0], o[1] - 16, { edge: '#121316', within: left }); words(ctx, 'path of the star', ...at([-REAL.a * 1.1, REAL.a * 0.75]), { color: C.blue, edge: '#121316', within: left }); return; }
      path(ctx, around(s).map(at), C.yellow, 2);
      star = at([c.x, c.y]); end = at([-c.far, 0]);
      const q = place(s, (s.t % s.P) + s.P * 1e-4);
      const dir = at(q); const L = Math.hypot(dir[0] - star[0], dir[1] - star[1]) || 1; const len = clamp(c.v / 90, 8, 60);
      shaft(ctx, ...star, star[0] + ((dir[0] - star[0]) / L) * len, star[1] + ((dir[1] - star[1]) / L) * len, C.green, 2.5);
      disc(ctx, ...star, 8, [190, 215, 255]);
      bead(ctx, ...end, 7);
      words(ctx, suns(c.M), o[0] + (tall ? 12 : 0), o[1] + (tall ? -14 : -18), { bold: true, color: C.yellow, edge: '#121316', align: tall ? 'left' : 'center', within: left });
      words(ctx, `${amount(c.v)} km/s`, left.x0 + 4, left.y1 - 12, { color: C.green, align: 'left', edge: '#121316', within: left });
    });
    if (blind) return [];
    const ts = Array.from({ length: 200 }, (_, i) => (i / 199 - 0.5) * s.P);
    const now = (s.t % s.P) > s.P / 2 ? (s.t % s.P) - s.P : s.t % s.P;
    const top = Math.max(1000, c.top * 1.12);
    const P = graph(B, right, { lo: -s.P / 2, hi: s.P / 2 }, { lo: 0, hi: top }, { xLabel: slim(right) ? 'years' : 'years from the closest pass', yLabel: 'speed, km/s', xFmt: (v) => String(Number(v.toPrecision(3))).replace('-', '−'), yFmt: (v) => (slim(right) ? (v ? `${Number((v / 1000).toPrecision(2))}k` : '0') : v.toLocaleString('en-US')), pad: slim(right) ? { left: 34 } : { left: 54 } });
    const dense = [...ts, ...Array.from({ length: 80 }, (_, i) => (i / 79 - 0.5) * 0.04 * s.P)].sort((x, y) => x - y);
    line(P, dense.map((t) => [t, orbit({ ...s, t }).v]), { color: C.green, width: 2.4 });
    dot(P, now, c.v, { color: C.yellow, r: 6, ring: alpha(C.yellow, 0.5) });
    return [
      { id: 'dot', x: P.X(now), y: P.Y(c.v), r: 28, move(st, x) { const q = ((x - P.box.x0) / (P.box.x1 - P.box.x0) - 0.5) * st.P; st.t = clamp((q + st.P) % st.P, 0, 60); st.anim = false; } },
      { id: 'end', x: end[0], y: end[1], r: 32, move(st, x, y) { const far = (tall ? y - o[1] : x - o[0]) / k; st.a = clamp(Math.round(far / (1 + st.e) / 10) * 10, 300, 1500); } },
      { id: 'star', x: star[0], y: star[1], r: 30, move(st, x, y) {
        st.anim = false;
        let best = [1e9, st.t];
        for (let i = 0; i < 360; i++) { const E = (i / 360) * 2 * Math.PI; const p = at([st.a * (Math.cos(E) - st.e), st.a * Math.sqrt(1 - st.e ** 2) * Math.sin(E)]); const d = Math.hypot(p[0] - x, p[1] - y); if (d < best[0]) best = [d, ((E - st.e * Math.sin(E)) / (2 * Math.PI)) * st.P]; }
        st.t = clamp(best[1], 0, 60);
      } },
    ];
  },
  law: () => [String.raw`M = \frac{a^3}{P^2}`, String.raw`v^2 = GM\left(\frac2r-\frac1a\right)`],
  liveRows: (s, c) => kv('Mass in the middle', suns(c.M)) + kv('Closest point', `${amount(c.near)} AU`) + kv('Farthest point', `${amount(c.far)} AU`) + kv('Speed now', `${amount(c.v)} km/s`) + kv('Speed at the closest point', `${amount(c.top)} km/s`) + kv('A black hole of that mass is', `${amount(c.rs)} AU in radius`),
  readout: (s, c) => cells([['Mass', suns(c.M)], ['Closest', `${amount(c.near)} AU`], ['Speed now', `${amount(c.v)} km/s`], ['Top speed', `${amount(c.top)} km/s`]]),
  coach(s, c) {
    if (Math.abs(s.a - REAL.a) > 40 || Math.abs(s.e - REAL.e) > 0.02) return { title: 'Fit the path', body: 'Drag the far end and set the stretch until the yellow path lies on the dashed one. Then set the lap to the 16.05 years that was measured. The mass follows.' };
    if (c.r < 300) return { title: 'The fast end', body: `Here S2 is ${amount(c.r)} AU from the dark mass and goes ${amount(c.v)} km/s. That is ${amount((100 * c.v) / 299792)}% of the speed of light.` };
    return { title: 'Millions of Suns, no light', body: `Something of ${suns(c.M)} sits at one end of this path, inside ${amount(c.near)} AU. No cluster of stars could hide there.` };
  },
});

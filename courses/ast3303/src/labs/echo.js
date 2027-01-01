/** Weigh by echo. The learner matches a flicker with its echo and reads the size of a place too small to see. */
import { answer, echo, flicker } from '@flux/subjects/physics/galaxy-active.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, begin, line } from './diagram.js';
import { makeLab } from './make.js';
import { amount, bead, calm, clamp, disc, graph, halves, inside, middle, path, ring, seeded, shaft, slim, suns, words } from './sky.js';

const u = seeded(37);
const CLOUDS = Array.from({ length: 130 }, () => [u() * 2 * Math.PI, 0.94 + 0.12 * u(), u()]);
const DAYS = 400;

export default makeLab({
  id: 'echo', exam: 'u7', title: 'Weigh it by its echo',
  hint: 'Drag the ring of clouds to move it. On the graph, drag the lower curve sideways.',
  sliders: [
    { key: 'lag', label: 'Delay of the echo (days)', min: 2, max: 120, step: 0.5 },
    { key: 'v', label: 'Speed of the clouds (km/s)', min: 800, max: 6000, step: 50 },
  ],
  scenarios: [
    { id: 'seyfert', name: 'A modest active galaxy', lag: 20, v: 2000 },
    { id: 'quasar', name: 'A heavier one', lag: 100, v: 3000 },
    { id: 'small', name: 'A light one', lag: 4, v: 1200 },
    { id: 'fast', name: 'The same delay, faster clouds', lag: 20, v: 4000 },
  ],
  tiny: 'The clouds lie on a thin round shell. The factor 4 for the shape is a round value. It is the least sure part of the method.',
  play: 'Send a flash',
  compute: echo,
  gapLimit: 1e-3,
  tick(dt, s) { s.wave = calm() ? 0.6 : ((s.wave ?? 0) + dt / 4) % 1; if (calm()) s.anim = false; return true; },
  predictions: [
    { id: 'echo-fast', scenario: 'seyfert', ask: 'The echo comes after the same delay, but the clouds move twice as fast. By what factor does the black hole’s mass change?', apply(s) { s.v *= 2; }, watch: [{ id: 'm', label: 'mass of the hole', get: (c) => c.M }], mode: 'factor', factors: [1, 2, 4, 8], expect: { m: 4 }, why: 'M goes as Rv². The size is the same and the speed is doubled: four times.' },
    { id: 'echo-late', scenario: 'seyfert', ask: 'In another galaxy the clouds have the same speed, but the echo takes 3 times as long. By what factor is the hole heavier?', apply(s) { s.lag *= 3; }, watch: [{ id: 'm', label: 'mass of the hole', get: (c) => c.M }], mode: 'factor', factors: [1.73, 3, 9, 27], expect: { m: 3 }, why: 'The delay gives the size, and M goes as the size. Holding the same speed farther out takes more mass.' },
  ],
  draw(canvas, s, c, blind) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = blind ? [free, free] : halves(free, 0.5, 0.5);
    const mid = middle(left);
    const size = Math.min(left.x1 - left.x0, left.y1 - left.y0) / 2 - 20;
    const k = size / 124; // pixels for each light-day
    const R = blind ? 60 * k : s.lag * k;
    const rim = [mid[0] + R * 0.77, mid[1] - R * 0.64];
    inside(ctx, left, () => {
      disc(ctx, ...mid, 5, [190, 215, 255]);
      const wave = blind || s.wave === undefined ? null : s.wave * 1.9 * s.lag * k;
      for (const [a, f, p] of CLOUDS) { const r = R * f; const lit = wave !== null && Math.abs(wave - r) < 0.14 * R; ctx.fillStyle = lit ? 'rgba(255, 245, 190, 1)' : `rgba(230, 120, 130, ${0.4 + 0.5 * p})`; ctx.beginPath(); ctx.arc(mid[0] + r * Math.cos(a), mid[1] + r * Math.sin(a), (lit ? 2.8 : 1.5) + p, 0, 7); ctx.fill(); }
      if (blind) { words(ctx, 'clouds', mid[0], mid[1] - R - 14, { edge: '#121316' }); words(ctx, 'hole and disc', mid[0], mid[1] + 18, { edge: '#121316' }); return; }
      if (wave !== null) ring(ctx, ...mid, wave, alpha(C.yellow, 0.7), [], 2);
      shaft(ctx, mid[0] - R, mid[1], mid[0] - R, mid[1] + clamp(s.v / 90, 10, 60), C.green, 2.4);
      bead(ctx, ...rim, 7);
      words(ctx, suns(c.M), mid[0], left.y1 - 11, { bold: true, color: C.yellow, edge: '#121316', within: left });
      words(ctx, `${amount(s.lag)} light-days`, mid[0], left.y0 + 11, { edge: '#121316', within: left });
    });
    if (blind) return [];
    const P = graph(B, right, { lo: 0, hi: DAYS }, { lo: -8, hi: 4.2 }, { xLabel: 'days', yLabel: 'brightness', yFmt: () => '', pad: slim(right) ? { left: 20 } : { left: 44 } });
    const ts = Array.from({ length: 200 }, (_, i) => (DAYS * i) / 199);
    line(P, ts.map((t) => [t, flicker(t) + 0.9]), { color: '#8fc8ff', width: 2.4 });
    line(P, ts.map((t) => [t, answer(t, s.lag) - 5]), { color: '#ef8790', width: 2.4 });
    // The same high point in both.
    let t0 = 60; for (let t = 20; t < 250; t += 1) if (flicker(t) > flicker(t0)) t0 = t;
    const [y0, y1] = [P.Y(flicker(t0) + 0.9), P.Y(answer(t0 + s.lag, s.lag) - 5)];
    path(ctx, [[P.X(t0), y0], [P.X(t0), y1]], alpha(C.text, 0.4), 1.1, [3, 4]);
    path(ctx, [[P.X(t0), y1], [P.X(t0 + s.lag), y1]], C.yellow, 3);
    bead(ctx, P.X(t0 + s.lag), y1, 6);
    words(ctx, `${amount(s.lag)} days`, P.X(t0) + 6, y1 - 18, { align: 'left', bold: true, color: C.yellow, edge: '#121316', within: right });
    words(ctx, 'disc', P.box.x1 - 4, P.box.y0 + 9, { align: 'right', color: '#8fc8ff', edge: '#121316' });
    words(ctx, 'clouds', P.box.x1 - 4, P.box.y1 - 9, { align: 'right', color: '#ef8790', edge: '#121316' });
    return [
      { id: 'curve', x: P.X(t0 + s.lag), y: y1, r: 32, move(st, x) { st.lag = clamp((DAYS * (x - P.box.x0)) / (P.box.x1 - P.box.x0) - t0, 2, 120); } },
      { id: 'rim', x: rim[0], y: rim[1], r: 34, move(st, x, y) { st.lag = clamp(Math.hypot(x - mid[0], y - mid[1]) / k, 2, 120); } },
    ];
  },
  law: () => [String.raw`R = c\,\Delta t`, String.raw`M = \frac{4Rv^2}{G}`],
  liveRows: (s, c) => kv('Delay', `${amount(s.lag)} days`) + kv('Clouds are at', `${amount(c.R)} AU`) + kv('Speed of the clouds', `${amount(s.v)} km/s`) + kv('Mass of the hole', suns(c.M)) + kv('Its horizon radius', `${amount(c.rs)} AU`) + kv('A cloud’s lap', `${amount(c.lap)} years`),
  readout: (s, c) => cells([['Delay', `${amount(s.lag)} days`], ['Clouds at', `${amount(c.R)} AU`], ['Speed', `${amount(s.v)} km/s`], ['Mass', suns(c.M)]]),
  coach(s, c) {
    if (s.lag < 8) return { title: 'A quick echo', body: `The clouds are only ${amount(c.R)} AU out. You must watch every night, or you will miss the delay.` };
    return { title: 'A ruler made of time', body: `Almost every telescope sees these clouds as one point. But their light flickers ${amount(s.lag)} days after the disc’s. So they are ${amount(s.lag)} light-days out, and with their speed that gives ${suns(c.M)}.` };
  },
});

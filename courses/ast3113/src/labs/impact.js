/** A rock falls. Send one into Earth's air and see where its energy goes. */
import { fall } from '@flux/subjects/physics/planets/small.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, line } from './diagram.js';
import { flatLab } from './flat.js';
import { amount, bead, chart, clamp, halves, mix, ring, rgba, trace, words, within } from './paint.js';

const { PI, cos, sin, log10, max, min, atan2, sqrt } = Math;
const TOP = 70;
const size = (L) => (L >= 1000 ? `${amount(L / 1000)} km` : `${amount(L)} m`);
const bang = (mt) => (mt < 1e-3 ? `${amount(mt * 1e6)} tons` : mt < 1 ? `${amount(mt * 1000)} kilotons` : mt < 1e4 ? `${amount(mt)} megatons` : `${amount(mt)} megatons`);

export default flatLab({
  id: 'impact',
  exam: 'u6',
  title: 'A rock falls',
  hint: 'Drag the rock round to change the slope of its path.',
  gapLimit: 0.02,
  sliders: [
    { key: 'logL', label: 'Size of the rock (m)', min: 0, max: 4, step: 0.01, log: true },
    { key: 'v', label: 'Speed (km/s)', min: 11.2, max: 40, step: 0.1 },
    { key: 'angle', label: 'Slope of its path (degrees)', min: 10, max: 90, step: 1 },
  ],
  scenarios: [
    { id: 'chelyabinsk', name: 'Chelyabinsk, 2013', logL: log10(20), v: 19, angle: 18, rho: 3300, strength: 2 },
    { id: 'small', name: 'A rock of one metre', logL: 0, v: 19, angle: 45, rho: 3300, strength: 2 },
    { id: 'big', name: 'A rock of 200 metres', logL: log10(200), v: 19, angle: 45, rho: 3300, strength: 2 },
    { id: 'chicxulub', name: 'Chicxulub, 66 million years ago', logL: 4, v: 20, angle: 55, rho: 2600, strength: 5 },
  ],
  tiny: 'The rock is drawn far larger than life. Past its strength it breaks, and the pieces spread as one flat cloud.',
  compute: (s) => fall({ L: 10 ** s.logL, v: s.v, angle: s.angle, rho: s.rho, strength: s.strength }),
  predictions: [
    { id: 'impact-speed', scenario: 'chelyabinsk', ask: 'The same rock comes in at twice the speed. By what factor does its energy change?', apply(s) { s.v *= 2; }, watch: [{ id: 'e', label: 'Energy', get: (c) => c.joules }], mode: 'factor', factors: [1, 2, 4, 8], expect: { e: 4 }, why: 'Energy of motion is mv²/2, so it goes as the speed squared.' },
    { id: 'impact-big', scenario: 'chelyabinsk', ask: 'Make the rock 200 m across. Does it reach the ground with most of its energy?', apply(s) { s.logL = log10(200); }, watch: [{ id: 'l', label: 'Reaches the ground with most of it', get: (c) => c.left > 0.5 }], mode: 'bool', expect: { l: false }, why: 'It comes in at a low slope, so it meets a lot of air and breaks. It still sheds much of its energy close to the ground. Steeper, it would strike.' },
  ],
  draw(B, s, c, { blind, hold }) {
    const { ctx } = B;
    const [left, right, slim] = halves(B.free, 0.5, 0.5);
    const W = left.x1 - left.x0;
    const box = { x0: left.x0, x1: left.x1, y0: left.y0, y1: left.y1 - (slim ? 22 : 24) };
    const H = box.y1 - box.y0 - 6;
    const sky = ctx.createLinearGradient(0, box.y0, 0, box.y1); sky.addColorStop(0, '#0c0f1a'); sky.addColorStop(0.55, '#16243f'); sky.addColorStop(1, '#4d7fa8');
    const undo = within(ctx, box);
    ctx.fillStyle = sky; ctx.fillRect(box.x0, box.y0, W, box.y1 - box.y0);
    ctx.fillStyle = '#4b5a3f'; ctx.fillRect(box.x0, box.y1 - 6, W, 6);
    const Y = (z) => box.y1 - 6 - (H * z) / TOP;
    const gx = left.x0 + W * 0.7; const gy = Y(0);
    const arm = Math.min(W * 0.6, H * 0.86);
    const a = (blind ? 40 : s.angle) * (PI / 180);
    const rx = gx - arm * cos(a); const ry = gy - arm * sin(a);
    const rock = clamp(3 + 2.2 * (blind ? 1.3 : s.logL), 3, 12);
    trace(ctx, [[rx, ry], [gx, gy]], alpha(C.muted, 0.6), 1.2, [4, 5]);
    if (!blind) {
      // The glow along the path is as bright as the energy shed there. Height is to scale along the path.
      const most = max(...c.track.map((t) => t.dep));
      const at = (z) => { const u = clamp(1 - z / TOP, 0, 1); return [rx + (gx - rx) * u, ry + (gy - ry) * u]; };
      for (const t of c.track) { if (t.z > TOP || t.dep < 0.02 * most) continue; const q = sqrt(t.dep / most); const [x, y] = at(t.z); ctx.fillStyle = rgba(mix([255, 120, 50], [255, 244, 200], q), 0.3 * q); ctx.beginPath(); ctx.arc(x, y, 2 + q * (slim ? 7 : 12) * clamp(0.5 + s.logL / 4, 0.5, 1.2), 0, 2 * PI); ctx.fill(); }
      if (c.lands) { ctx.fillStyle = 'rgba(255, 210, 130, 0.9)'; ctx.beginPath(); ctx.arc(gx, gy, (slim ? 14 : 24) * clamp(s.logL / 3.2, 0.5, 1.2), PI, 2 * PI); ctx.fill(); }
      else { const [x, y] = at(c.burst); ring(ctx, x, y, slim ? 12 : 18, C.red, [3, 3], 1.5); }
    }
    ctx.beginPath(); for (let i = 0; i <= 9; i++) { const t = (i / 9) * 2 * PI; const q = rock * (1 + 0.14 * sin(3 * t + 1)); ctx.lineTo(rx + q * cos(t), ry + q * sin(t)); } ctx.fillStyle = rgba([150, 138, 124]); ctx.fill();
    undo();
    if (blind) { words(ctx, 'does it reach the ground?', left.x0 + W / 2, left.y1 - 9, { color: C.muted }); return; }
    ring(ctx, rx, ry, rock + 6, C.yellow, [], 2);
    hold(rx, ry, (st, x, y) => { st.angle = clamp(atan2(max(0, gy - y), max(1e-6, gx - x)) * (180 / PI), 10, 90); }, 44);
    words(ctx, c.lands ? (slim ? 'strikes the ground' : 'strikes the ground at speed') : `bursts ${amount(c.burst, 2)} km up`, left.x0 + W / 2, left.y1 - 9, { bold: true, color: c.lands ? C.red : C.gold });
    const top = max(...c.track.map((t) => t.dep), 1e-6) * 1.15;
    const P = chart(B, right, { lo: 0, hi: top, ticks: [], label: slim ? 'Energy shed' : 'Energy shed in each km of height' }, { lo: 0, hi: TOP, ticks: [0, 20, 40, 60], label: slim ? 'Height, km' : 'Height, km' });
    line(P, c.track.filter((t) => t.z <= TOP).filter((_, i) => i % 4 === 0).map((t) => [t.dep, t.z]), { color: C.gold, width: 2.4 });
    const peak = c.track.reduce((p, t) => (t.dep > p.dep ? t : p));
    bead(ctx, P.X(peak.dep), P.Y(min(TOP, peak.z)));
  },
  law: () => [String.raw`E=\tfrac12\,mv^2`, String.raw`m\,\frac{dv}{dt}=-\tfrac12 C\rho_{\text{air}}Av^2`],
  liveRows: (s, c) => kv('Size', size(c.L)) + kv('Mass', `${amount(c.kg)} kg`) + kv('Energy', `${amount(c.joules)} J`) + kv('The same as TNT', bang(c.mt)) + kv('Starts to break at', c.broke === null ? 'it does not' : `${amount(c.broke, 2)} km`) + kv('Energy left at the ground', `${amount(100 * c.left, 2)}%`),
  readout: (s, c) => cells([['Size', size(c.L)], ['Energy', bang(c.mt)], [c.lands ? 'Ends' : 'Bursts at', c.lands ? 'on the ground' : `${amount(c.burst, 2)} km`], ['Left at ground', c.left < 1e-4 ? 'none' : `${amount(100 * c.left, 2)}%`]]),
  coach(s, c) {
    if (c.L > 2000) return { title: 'The air does not matter', body: 'A rock of this size is as tall as the lower sky is deep. It strikes as if there were no air. One like it ended the age of the great dinosaurs.' };
    if (c.lands) return { title: 'It gets through', body: 'The rock outweighs the air in its way, and there is no time for the pieces to spread. What is left of its energy digs a hole.' };
    if (c.L < 3) return { title: 'A shooting star', body: 'It is gone high in the sky. Small ones like this come every few days, and most fall over sea.' };
    return { title: 'It bursts in the air', body: 'Once it breaks, the pieces spread and meet more air. So they slow faster and break more. Nearly all the energy goes in a few km of height, and that is a blast.' };
  },
});

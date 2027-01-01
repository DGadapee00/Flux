/** Pulling in the rocks. A growing body bends the paths of rocks that pass. Aim one and see if it hits. */
import { gather, leave, pass } from '@flux/subjects/physics/planets/making.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, line } from './diagram.js';
import { flatLab } from './flat.js';
import { ROCK, amount, bead, chart, clamp, halves, ring, trace, words, within, world } from './paint.js';

const { log10, max, min } = Math;
const BIG = [0, 4];
const pace = (v) => (v < 1 ? `${amount(v * 1000)} m/s` : `${amount(v)} km/s`);

export default flatLab({
  id: 'gather',
  exam: 'u7',
  title: 'Pulling in the rocks',
  hint: 'Drag the yellow rock up or down to aim it.',
  gapLimit: 1e-4,
  sliders: [
    { key: 'aim', label: 'Aimed this far off center (body radii)', min: -9, max: 9, step: 0.05 },
    { key: 'logR', label: 'Radius of the growing body (km)', min: BIG[0], max: BIG[1], step: 0.001, log: true },
    { key: 'logv', label: 'Speed of the rocks far away (km/s)', min: -2.5, max: 1.3, step: 0.001, log: true },
  ],
  scenarios: [
    { id: 'slow', name: 'A 500 km body among slow rocks', aim: 3, logR: log10(500), logv: log10(0.2), rho: 3000 },
    { id: 'small', name: 'A 20 km body, same rocks', aim: 3, logR: log10(20), logv: log10(0.2), rho: 3000 },
    { id: 'fast', name: 'A 500 km body, rocks stirred up', aim: 3, logR: log10(500), logv: log10(3), rho: 3000 },
    { id: 'earth', name: 'Earth and an asteroid', aim: 1.1, logR: log10(6371), logv: log10(15), rho: 5515 },
  ],
  tiny: 'Young bodies have 3000 kg/m³ and the Earth 5515. The pull of the Sun is left out.',
  compute: (s) => gather({ R: 10 ** s.logR, v: 10 ** s.logv, rho: s.rho, aim: s.aim }),
  predictions: [
    { id: 'gather-fast', scenario: 'slow', ask: 'A large neighbor stirs the rocks up to fifteen times the speed, 3 km/s. Does a rock aimed 3 radii off center still hit?', apply(s) { s.logv = log10(3); }, watch: [{ id: 'h', label: 'It hits', get: (c) => c.hit }], mode: 'bool', expect: { h: false }, why: 'A fast rock is past before it can be pulled in. Now the body only meets what is straight in front of it.' },
    { id: 'gather-size', scenario: 'slow', ask: 'The body grows from 500 km to 1000 km. What happens to its catching area, as a multiple of its own disc?', apply(s) { s.logR = 3; }, watch: [{ id: 't', label: 'Catching area ÷ own disc', get: (c) => c.times }], expect: { t: 'bigger' }, why: 'Its escape speed doubles, so it pulls harder. Large bodies grow faster than small ones, even for their size. The largest runs away from the rest.' },
  ],
  draw(B, s, c, { blind, hold }) {
    const { ctx } = B;
    const [left, right, slim] = halves(B.free, 0.56, 0.52);
    const W = left.x1 - left.x0;
    const box = { x0: left.x0, x1: left.x1, y0: left.y0, y1: left.y1 - 20 };
    const H = box.y1 - box.y0;
    const half = blind ? 5 : clamp(max(1.5 * min(c.wide, 7), Math.abs(s.aim) * 1.15), 2.6, 10.4);
    const k = H / 2 / half;
    const cx = left.x0 + W * 0.58; const cy = (box.y0 + box.y1) / 2;
    const at = ([x, y]) => [cx + k * x, cy - k * y];
    const undo = within(ctx, box);
    if (!blind) {
      for (let i = -6; i <= 6; i++) { const b = (i * half) / 6.5; const q = pass(b, c.w, 16); trace(ctx, q.pts.map(at), q.hit ? alpha(C.red, 0.6) : alpha(C.muted, 0.45), 1.2); }
      if (c.wide < half) for (const sg of [-1, 1]) trace(ctx, [[left.x0, cy - sg * c.wide * k], [cx - k, cy - sg * c.wide * k]], alpha(C.teal, 0.9), 1.3, [5, 4]);
      trace(ctx, c.pts.map(at), C.yellow, 2.6);
    } else for (const i of [-3, -1.5, 1.5, 3]) trace(ctx, [[left.x0 + 6, cy - i * k], [left.x0 + 6 + W * 0.18, cy - i * k]], alpha(C.muted, 0.7), 1.4);
    world(ctx, cx, cy, max(3, k), c.R > 5000 && !blind ? ROCK.earth : [168, 140, 116]);
    undo();
    if (blind) { words(ctx, slim ? 'rocks come by' : 'rocks come by from the left', left.x0 + W / 2, left.y1 - 9, { color: C.muted }); return; }
    // The rock sits where its bent path comes into view.
    const hx = left.x0 + 12; const seen = c.pts.map(at).find(([x]) => x >= hx);
    const hy = clamp(seen ? seen[1] : cy - s.aim * k, box.y0 + 8, box.y1 - 8);
    const bent = Math.abs(cy - hy) > 2 && Math.abs(s.aim) > 0.1 ? clamp((s.aim * k) / (cy - hy), 1, 6) : 1;
    ctx.beginPath(); ctx.arc(hx, hy, 4, 0, 7); ctx.fillStyle = '#b8a48c'; ctx.fill();
    ring(ctx, hx, hy, 10, C.yellow, [], 2);
    hold(hx, hy, (st, x, y) => { st.aim = clamp((bent * (cy - y)) / k, -9, 9); }, 42);
    words(ctx, c.hit ? 'hits' : slim ? `misses by ${amount(c.near - 1, 2)} radii` : `misses the ground by ${amount(c.near - 1, 2)} radii`, left.x0 + W / 2, left.y1 - 9, { bold: true, color: c.hit ? C.red : C.teal });
    const [lo, hi] = [0.7, 3000];
    const P = chart(B, right, { lo: 1, hi: 10000, log: true, ticks: (slim ? [10, 1000] : [1, 10, 100, 1000, 10000]).map((v) => [v, v.toLocaleString('en-US')]), label: slim ? 'Radius, km' : 'Radius of the body, km' }, { lo, hi, log: true, ticks: (slim ? [1, 30, 1000] : [1, 10, 100, 1000]).map((v) => [v, v.toLocaleString('en-US')]), label: slim ? 'Catch ÷ disc' : 'Catching area ÷ its own disc' });
    line(P, Array.from({ length: 70 }, (_, i) => 10 ** ((4 * i) / 69)).map((R) => [R, 1 + (leave(R, s.rho) / c.v) ** 2]).filter(([, t]) => t <= hi), { color: C.teal, width: 2.4 });
    bead(ctx, P.X(c.R), P.Y(clamp(c.times, lo, hi)));
    hold(P.X(c.R), P.Y(clamp(c.times, lo, hi)), (st, mx) => { st.logR = clamp(log10(max(0.5, P.X.invert(mx))), ...BIG); });
  },
  law: () => [String.raw`b_{\text{most}}=R\sqrt{1+\frac{v_{\text{esc}}^2}{v^2}}`],
  liveRows: (s, c) => kv('Radius', `${amount(c.R)} km`) + kv('Escape speed', pace(c.out)) + kv('Rocks far away', pace(c.v)) + kv('Farthest aim that hits', `${amount(c.wide)} radii`) + kv('Catching area ÷ own disc', amount(c.times)) + kv('Strikes the ground at', pace(c.strike)),
  readout: (s, c) => cells([['Escape speed', pace(c.out)], ['Rocks', pace(c.v)], ['Hits within', `${amount(c.wide)} radii`], ['Catch ÷ disc', amount(c.times)]]),
  coach(s, c) {
    if (c.times > 4) return { title: 'It pulls them in', body: 'Rocks that would pass wide are bent onto the ground. The catching area grows as the fourth power of the radius, and the body’s own disc as the second. The largest body grows fastest.' };
    if (c.times < 1.2) return { title: 'No help from gravity', body: 'The rocks are too fast, or the body is too small. It meets only what is straight in front of it. Growth is slow.' };
    return { title: 'The pull starts to count', body: 'The rocks’ speed is close to the escape speed. Here a growing body passes from luck to gravity.' };
  },
});

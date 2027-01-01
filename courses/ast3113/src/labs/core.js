/** Find the core. Drag the edge of the core until the ball weighs right and spins right. */
import { WORLDS, core, spinOf } from '@flux/subjects/physics/planets/inside.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, line } from './diagram.js';
import { flatLab } from './flat.js';
import { ROCK, amount, bead, chart, clamp, halves, middle, ring, rgba, trace, words } from './paint.js';

const { min, abs, hypot, PI, round } = Math;
const RANGE = [0.05, 0.85];
const skins = { earth: ROCK.earth, moon: ROCK.moon, mars: ROCK.mars, ganymede: ROCK.ice };
const near = (c) => abs(c.miss) < 0.0008;
const g = (v) => `${amount(v)} g/cm³`;

export default flatLab({
  id: 'core',
  exam: 'u4',
  title: 'Find the core',
  hint: 'Drag the edge of the core in or out until the bead meets the dashed line.',
  sliders: [
    { key: 'x', label: 'Core’s share of the radius', min: RANGE[0], max: RANGE[1], step: 0.001 },
    { key: 'dense', label: 'Density of the core (g/cm³)', min: 2, max: 13, step: 0.1 },
  ],
  scenarios: [
    { id: 'guess', name: 'Mars, with a first guess', x: 0.35, dense: 6.2, world: 'mars' },
    { id: 'earth', name: 'Earth, solved', x: 0.597, dense: 11, world: 'earth' },
    { id: 'moon', name: 'The Moon, solved', x: 0.258, dense: 7, world: 'moon' },
    { id: 'ganymede', name: 'Ganymede: rock and iron under ice', x: 0.521, dense: 5.5, world: 'ganymede' },
  ],
  tiny: 'The ball always has the right total weight. The density outside the core is set by that.',
  compute(s) { const w = WORLDS[s.world]; return { ...core({ x: s.x, dense: s.dense, mean: w.mean, k: w.k }), R: w.R, km: s.x * w.R }; },
  predictions: [
    { id: 'core-grow', scenario: 'guess', ask: 'Make the core larger, and keep the total mass. What happens to the spin factor?', apply(s) { s.x = 0.5; }, watch: [{ id: 'k', label: 'Spin factor', get: (c) => c.k }], expect: { k: 'smaller' }, why: 'More of the mass now sits close to the axis. So the ball is easier to spin, and the factor drops.' },
    { id: 'core-rock', scenario: 'earth', ask: 'Use a lighter core of the same size, and keep the total mass. What happens to the density of the rock around it?', apply(s) { s.dense = 9; }, watch: [{ id: 'r', label: 'Rock density', get: (c) => c.rock }], expect: { r: 'bigger' }, why: 'The total mass is known. What the core loses, the rock must make up.' },
  ],
  draw(B, s, c, { blind, hold }) {
    const { ctx } = B;
    const [left, right, slim] = halves(B.free, 0.54, 0.52);
    const [cx, my] = middle(left);
    const cy = my - 6;
    const r = min(left.x1 - left.x0 - 8, left.y1 - left.y0 - 44) / 2;
    const x = blind ? 0 : c.x;
    const skin = skins[s.world];
    const disc = (q, color) => { ctx.beginPath(); ctx.arc(cx, cy, q, 0, 2 * PI); ctx.fillStyle = color; ctx.fill(); };
    disc(r, rgba(skin));
    disc(r * 0.965, rgba(s.world === 'ganymede' ? [120, 148, 172] : [112, 92, 78]));
    if (!blind) {
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * x);
      grad.addColorStop(0, rgba([255, 214, 140])); grad.addColorStop(1, rgba(s.world === 'ganymede' ? [176, 112, 74] : [214, 110, 52]));
      disc(r * x, grad);
      ring(ctx, cx, cy, r * x, C.yellow, [], 2);
      ring(ctx, cx + r * x, cy, slim ? 7 : 9, C.yellow, [], 2);
      hold(cx + r * x, cy, (st, px, py) => { st.x = clamp(hypot(px - cx, py - cy) / r, ...RANGE); }, 42);
      words(ctx, slim ? `core ${amount(c.km)} km` : `core: ${amount(c.km)} km in radius`, cx, left.y1 - 9, { bold: true, color: near(c) ? C.teal : C.text });
    } else words(ctx, 'what is inside?', cx, left.y1 - 9, { color: C.muted });
    trace(ctx, [[cx, cy - r - (slim ? 7 : 12)], [cx, cy - r]], alpha(C.text, 0.6), 1.5);
    trace(ctx, [[cx, cy + r], [cx, cy + r + (slim ? 4 : 8)]], alpha(C.text, 0.6), 1.5);
    if (blind) return;
    const P = chart(B, right, { lo: 0, hi: 0.9, ticks: [[0, '0'], [0.25, slim ? '¼' : '0.25'], [0.5, slim ? '½' : '0.5'], [0.75, slim ? '¾' : '0.75']], label: slim ? 'Core ÷ radius' : 'Core’s share of the radius' }, { lo: 0.2, hi: 0.44, ticks: [0.2, 0.25, 0.3, 0.35, 0.4].map((v) => [v, v.toFixed(2)]), label: slim ? 'Spin factor' : 'Spin factor, C ÷ MR²' });
    trace(ctx, [[P.box.x0, P.Y(c.target)], [P.box.x1, P.Y(c.target)]], alpha(C.pink, 0.95), 1.8, [5, 4]);
    if (slim) words(ctx, '- - measured', P.box.x0 + 5, P.box.y1 - 9, { color: C.pink, align: 'left' });
    else words(ctx, `measured: ${c.target}`, P.box.x1 - 2, P.Y(c.target) + 12, { color: C.pink, align: 'right', edge: '#0e0f12' });
    const pts = [];
    for (let i = 0; i <= 90; i++) { const q = i / 100; const v = spinOf(q, s.dense, c.mean); if (v < 0.2 || v > 0.44) break; pts.push([q, v]); }
    line(P, pts, { color: C.yellow, width: 2.4 });
    const ky = clamp(c.k, 0.2, 0.44);
    bead(ctx, P.X(c.x), P.Y(ky));
    hold(P.X(c.x), P.Y(ky), (st, px) => { st.x = clamp(P.X.invert(px), ...RANGE); });
  },
  law: () => [String.raw`\bar\rho=\rho_c x^3+\rho_r(1-x^3)`, String.raw`\frac{C}{MR^2}=\frac{0.4}{\bar\rho}\left[\rho_c x^5+\rho_r(1-x^5)\right]`],
  liveRows: (s, c) => kv('Mean density, measured', g(c.mean)) + kv('Around the core it must be', c.rock > 0 ? g(c.rock) : 'less than nothing') + kv('Spin factor of this model', c.k.toFixed(4)) + kv('Spin factor, measured', c.target.toFixed(4)) + kv('Core’s share of the mass', `${round(100 * c.massShare)}%`),
  readout: (s, c) => cells([['Core', `${amount(c.km)} km`], ['Outside it', c.rock > 0 ? g(c.rock) : 'impossible'], ['Spin factor', c.k.toFixed(4)], ['Measured', c.target.toFixed(4)]]),
  coach(s, c) {
    if (c.rock < 0.5) return { title: 'Too much core', body: 'This core alone weighs as much as the whole world, or more. Nothing is left for the rock. Make it smaller or lighter.' };
    if (c.rock > c.dense) return { title: 'Upside down', body: 'Here the outside is denser than the core. Heavy stuff sinks while a world is molten, so this cannot last.' };
    if (near(c)) return { title: 'It weighs right and spins right', body: { earth: 'Earthquake waves give 3480 km for the real core. The model says 3800, because it leaves out how the deep rock is squeezed. It is a good first guess from two numbers.', moon: 'The Moon is almost the same all through. Its core holds only a few percent of its mass.', mars: 'The model gives a little over 1900 km. Waves from marsquakes give about 1650 to 1675. The model leaves out how deep rock is squeezed.', ganymede: 'Outside the core the stuff is not much denser than water. So Ganymede is a ball of rock and metal inside a deep shell of ice and water.' }[s.world] };
    return c.miss > 0 ? { title: 'Too hard to spin', body: 'The model has too much mass far from the axis. Move the edge of the core outward, so that more of the mass sits near the middle.' } : { title: 'Too easy to spin', body: 'The model has too much mass near the middle. Move the edge of the core inward.' };
  },
});

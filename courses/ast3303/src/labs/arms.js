/** Why are there arms? The learner turns the disc by hand: painted arms wind up, and a wave keeps its shape. */
import { armAngle, arms } from '@flux/subjects/physics/galaxy-disc.js';
import { MYR_PER, R0, V0 } from '@flux/subjects/physics/galaxy-units.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, begin } from './diagram.js';
import { makeLab } from './make.js';
import { amount, bead, calm, clamp, disc, fits, halves, inside, middle, path, ring, seeded, slim, words, years } from './sky.js';

const WIDE = 15;
const u = seeded(21);
const DOTS = Array.from({ length: 420 }, () => [1.5 + 13 * Math.sqrt(u()), u() * 6.283, u()]);

export default makeLab({
  id: 'arms', exam: 'u3', title: 'Why are there arms?',
  hint: 'Painted arms: drag the Sun round to let time pass. Wave: drag the dashed ring to change how fast the pattern turns.',
  sliders: [
    { key: 't', label: 'Time passed (million years)', min: 0, max: 3000, step: 5 },
    { key: 'op', label: 'Turning rate of the pattern (km/s per kpc)', min: 16, max: 60, step: 0.5 },
    { key: 'i0', label: 'How open the arms start (degrees)', min: 8, max: 45, step: 1 },
  ],
  scenarios: [
    { id: 'start', name: 'Two arms, drawn in paint', t: 0, op: 25, i0: 20 },
    { id: 'lap', name: 'One lap of the Sun later', t: 219, op: 25, i0: 20 },
    { id: 'billion', name: 'A billion years later', t: 1000, op: 25, i0: 20 },
    { id: 'fast', name: 'A faster pattern', t: 1000, op: 46, i0: 20 },
  ],
  tiny: 'Paint: arms made of the same stars for ever. Wave: arms that are a crowded place, which stars enter and leave.',
  play: 'Let it turn',
  compute: arms,
  tick(dt, s) { if (s.t >= 3000) s.t = 0; s.t = calm() ? 3000 : Math.min(3000, s.t + dt * 90); if (s.t >= 3000) s.anim = false; return true; },
  predictions: [
    { id: 'arms-wind', scenario: 'billion', ask: 'The painted arms have wound for a billion years. Wait until two billion. By what factor does the angle between an arm and a circle change?', apply(s) { s.t *= 2; }, watch: [{ id: 'p', label: 'how open the painted arms are', get: (c) => c.pitch }], mode: 'factor', factors: [0.25, 0.5, 1, 2], tol: 0.08, expect: { p: 0.5 }, why: 'After many laps the angle is close to R/(Vt). Twice the time, half the angle. Real spirals have been turning for ten billion years and are still open.' },
    { id: 'arms-co', scenario: 'start', ask: 'The pattern turns twice as fast. By what factor does the radius change where stars and pattern keep step?', apply(s) { s.op *= 2; }, watch: [{ id: 'r', label: 'radius where they keep step', get: (c) => c.co }], mode: 'factor', factors: [0.25, 0.5, 1, 2], expect: { r: 0.5 }, why: 'Stars turn at V/R. To match twice the rate at the same V you have to go to half the radius.' },
  ],
  draw(canvas, s, c, blind) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const boxes = blind ? [free] : halves(free, 0.5, 0.5);
    const k = fits(boxes[0], 22) / WIDE;
    const turn = (R) => (V0 * s.t) / (MYR_PER * R);
    const time = blind ? 0 : s.t;
    const arm = (mid, t, shift, color, width) => {
      for (const half of [0, Math.PI]) {
        const pts = [];
        for (let R = 2.5; R <= 14; R *= 1.004) { const a = armAngle(s.i0, t, R) + half + shift; pts.push([mid[0] + R * k * Math.cos(a), mid[1] - R * k * Math.sin(a)]); }
        path(ctx, pts, color, width);
      }
    };
    const items = [];
    boxes.forEach((box, wave) => {
      const mid = [middle(box)[0], middle(box)[1] + 6];
      inside(ctx, box, () => {
        const pat = (c.op * time) / MYR_PER;
        if (wave) { arm(mid, 0, pat, 'rgba(140, 180, 255, 0.28)', 1.9 * k); arm(mid, 0, pat, 'rgba(170, 205, 255, 0.45)', 0.8 * k); }
        for (const [R, a, q] of DOTS) {
          const b = a + (blind ? 0 : turn(R));
          let size = 1.3; let color = 'rgba(225, 225, 235, 0.55)';
          if (wave) {
            // How far this star is from the nearest arm, in angle.
            const off = Math.abs(((b - armAngle(s.i0, 0, R) - pat) % Math.PI + 1.5 * Math.PI) % Math.PI - Math.PI / 2);
            if (off < 0.35) { size = 1.3 + 2 * (1 - off / 0.35); color = q < 0.5 ? '#a9c9ff' : '#ffd9ec'; }
          }
          ctx.fillStyle = color;
          ctx.beginPath(); ctx.arc(mid[0] + R * k * Math.cos(b), mid[1] - R * k * Math.sin(b), size, 0, 7); ctx.fill();
        }
        if (!wave) arm(mid, time, 0, '#ffb26b', blind ? 3 : clamp(3 - c.wraps * 0.12, 1, 3));
        disc(ctx, ...mid, 0.9 * k, [255, 222, 170]);
        if (blind) { words(ctx, 'two arms, drawn in paint', mid[0], box.y0 + 12, { edge: '#121316', within: box }); return; }
        words(ctx, wave ? (slim(box) ? 'arms as a wave' : 'arms as a wave: stars pass through') : (slim(box) ? 'arms in paint' : 'arms in paint: the same stars for ever'), mid[0], box.y0 + 12, { bold: true, color: wave ? '#a9c9ff' : '#ffb26b', edge: '#121316', within: box });
        const a = turn(R0);
        const sun = [mid[0] + R0 * k * Math.cos(a), mid[1] - R0 * k * Math.sin(a)];
        if (!wave) {
          bead(ctx, ...sun);
          words(ctx, 'Sun', sun[0], sun[1] + 20, { color: C.yellow, edge: '#121316', within: box });
          words(ctx, `after ${amount(s.t)} million years`, mid[0], box.y1 - 10, { edge: '#121316', within: box });
          items.push({ id: 'sun', x: sun[0], y: sun[1], r: 36, move(st, x, y) { let da = Math.atan2(mid[1] - y, x - mid[0]) - (V0 * st.t) / (MYR_PER * R0); da -= 2 * Math.PI * Math.round(da / (2 * Math.PI)); st.t = clamp(st.t + (da * MYR_PER * R0) / V0, 0, 3000); st.anim = false; } });
        } else {
          disc(ctx, ...sun, 5, [244, 211, 69], false);
          const r = Math.min(c.co * k, 15 * k);
          ring(ctx, ...mid, r, C.green, [6, 5], 2);
          ring(ctx, mid[0] - r * 0.707, mid[1] + r * 0.707, 7, C.green, [], 2.5);
          words(ctx, slim(box) ? `in step at ${amount(c.co)} kpc` : `stars and pattern in step at ${amount(c.co)} kpc`, mid[0], box.y1 - 10, { color: C.green, edge: '#121316', within: box });
          items.push({ id: 'ring', x: mid[0] - r * 0.707, y: mid[1] + r * 0.707, r: 30, far: (x, y) => Math.min(Math.hypot(x - mid[0] + r * 0.707, y - mid[1] - r * 0.707), Math.abs(Math.hypot(x - mid[0], y - mid[1]) - r) + 10), move(st, x, y) { st.op = clamp(V0 / Math.max(0.5, Math.hypot(x - mid[0], y - mid[1]) / k), 16, 60); } });
        }
      });
    });
    return blind ? [] : items;
  },
  law: () => [String.raw`\Omega = \frac{V}{R}`, String.raw`\cot i = \cot i_0 + \frac{Vt}{R}`, String.raw`R_{\text{in step}} = \frac{V}{\Omega_p}`],
  liveRows: (s, c) => kv('Laps of the Sun', amount(c.turns)) + kv('Painted arms now open by', `${amount(c.pitch)}°`) + kv('Times wound, 4 to 12 kpc', amount(c.wraps)) + kv('Stars keep step with the pattern at', `${amount(c.co)} kpc`) + kv('The Sun meets an arm every', c.between < 1e5 ? years(c.between) : 'never'),
  readout: (s, c) => cells([['Time', `${amount(s.t)} Myr`], ['Paint: open by', `${amount(c.pitch)}°`], ['Wave: open by', `${s.i0}°`], ['In step at', `${amount(c.co)} kpc`]]),
  coach(s, c) {
    if (s.t < 1) return { title: 'Paint two arms', body: 'Let time pass. The inner stars finish a lap sooner than the outer ones, so paint cannot keep its shape.' };
    if (c.pitch > 6) return { title: 'Already winding', body: `After ${amount(c.turns)} ${amount(c.turns) === '1' ? 'lap' : 'laps'} of the Sun the painted arms have closed from ${s.i0}° to ${amount(c.pitch)}°. The wave has turned and kept its shape.` };
    return { title: 'The winding problem', body: `The painted arms are down to ${amount(c.pitch)}°, tighter than any real spiral. Real arms stay open, so they cannot be the same stars for ever. They are more like a traffic jam: cars come and go and the jam stays.` };
  },
});

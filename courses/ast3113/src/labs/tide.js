/** Pulled apart. The learner drags a moon toward its planet and watches the tide stretch it, and then win. */
import { MU_MOST, tide } from '@flux/subjects/physics/planets/tides.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, line } from './diagram.js';
import { flatLab } from './flat.js';
import { ROCK, amount, bead, chart, clamp, halves, ring, shaft, trace, words, world } from './paint.js';

const { log10, max, min, PI, cos, sin, sqrt } = Math;
const RANGE = [0.03, 1.85];
const pct = (x) => (x > 0.1 ? `${Math.round(100 * x)}%` : `${amount(100 * x, 2)}%`);
const radii = (d) => `${amount(d)} planet radii`;
/** Grains of a broken moon: fixed places, so the picture does not flicker. */
const GRAINS = Array.from({ length: 46 }, (_, i) => { const a = i * 2.39996; const r = sqrt((i + 0.5) / 46); return [r * cos(a), r * sin(a), 0.07 + 0.07 * ((i * 7) % 5) / 5]; });

export default flatLab({
  id: 'tide',
  exam: 'u2',
  title: 'Pulled apart',
  hint: 'Drag the moon toward the planet, or drag the yellow bead.',
  sliders: [
    { key: 'logD', label: 'Distance (planet radii)', min: RANGE[0], max: RANGE[1], step: 0.001, log: true },
    { key: 'dense', label: 'Planet’s density ÷ moon’s density', min: 0.2, max: 4, step: 0.001 },
  ],
  scenarios: [
    { id: 'phobos', name: 'Phobos, Mars’s inner moon', logD: log10(2.76), dense: 2.123 },
    { id: 'rings', name: 'Ice at the edge of Saturn’s rings', logD: log10(2.267), dense: 0.749 },
    { id: 'levy', name: 'Comet Shoemaker–Levy 9 at Jupiter', logD: log10(1.33), dense: 2.65 },
    { id: 'moon', name: 'The Moon, far from Earth', logD: log10(60.3), dense: 1.649 },
  ],
  tiny: 'The shape is that of a liquid moon that keeps one face to its planet. The moon is drawn much enlarged.',
  compute: (s) => tide({ d: 10 ** s.logD, dense: s.dense }),
  predictions: [
    { id: 'tide-half', scenario: 'moon', ask: 'Bring the Moon to half its distance. By what factor does the tide on it change?', apply(s) { s.logD -= log10(2); }, watch: [{ id: 't', label: 'The tide', get: (c) => c.ratio }], mode: 'factor', factors: [2, 4, 8, 16], expect: { t: 8 }, why: 'The pull itself grows 4 times. The tide is the difference of the pull across the Moon, and that grows with the cube: 8 times.' },
    { id: 'tide-dense', scenario: 'rings', ask: 'Swap the ice for rock three times as dense. What happens to the distance at which it breaks?', apply(s) { s.dense = 0.749 / 3; }, watch: [{ id: 'd', label: 'Breaking distance', get: (c) => c.liquid }], expect: { d: 'smaller' }, why: 'Denser stuff holds itself together better, so it can come closer. The change is gentle, because density enters under a cube root.' },
  ],
  draw(B, s, c, { blind, hold }) {
    const { ctx } = B;
    const [left, right, slim] = halves(B.free, 0.52, 0.52);
    const W = left.x1 - left.x0;
    // Above: the planet, its breaking distance, and the moon, to scale.
    const y = left.y0 + (slim ? 64 : 104);
    const far = max(3.9, 1.12 * c.d);
    const x0 = left.x0 + (slim ? 8 : 14);
    const k = (W - (slim ? 22 : 40)) / far;
    const mx = x0 + k * c.d;
    ctx.save();
    ctx.beginPath(); ctx.rect(left.x0, y - (slim ? 42 : 76), W, slim ? 84 : 152); ctx.clip();
    world(ctx, x0, y, max(3, k), ROCK.saturn);
    if (!blind) { ctx.strokeStyle = alpha(C.red, 0.85); ctx.setLineDash([4, 4]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x0, y, k * c.liquid, -PI / 2, PI / 2); ctx.stroke(); }
    ctx.restore();
    world(ctx, mx, y, slim ? 5 : 6, ROCK.ice);
    if (blind) { words(ctx, 'planet and moon', left.x0 + W / 2, left.y1 - 10, { color: C.muted }); return; }
    ring(ctx, mx, y, slim ? 10 : 12, alpha(C.yellow, 0.7), [], 2);
    hold(mx, y, (st, px) => { st.logD = clamp(log10(max(1, (px - x0) / k)), ...RANGE); }, 40);

    // Below: the moon itself.
    const cy = (y * 1 + (slim ? 46 : 78) + left.y1 - 24) / 2;
    const cx = left.x0 + W / 2;
    const r = min(W / 2 / 2.1, (left.y1 - 24 - (y + (slim ? 46 : 78))) / 2.1);
    if (c.holds) {
      const [a, , q] = c.axes;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(a, q); world(ctx, 0, 0, r, ROCK.ice); ctx.restore();
      if (a > 1.02) ring(ctx, cx, cy, r, alpha(C.text, 0.35), [3, 4], 1);
      const arm = clamp(10 + 120 * c.ratio, 8, r * 0.62);
      shaft(ctx, cx - a * r, cy, cx - a * r - arm, cy, C.pink);
      shaft(ctx, cx + a * r, cy, cx + a * r + arm, cy, C.pink);
    } else {
      const sway = 1.7;
      for (const [gx, gy, gr] of GRAINS) world(ctx, cx + r * sway * gx, cy + r * 0.55 * gy - r * 0.35 * gx, r * gr, ROCK.ice);
    }
    words(ctx, c.holds ? (slim ? 'held by its gravity' : 'its own gravity holds it') : 'gravity cannot hold it', cx, left.y1 - 10, { bold: true, color: c.holds ? C.text : C.red });
    words(ctx, slim ? 'dashed: it breaks' : 'dashed: a liquid moon breaks here', left.x0 + 6, left.y0 + 9, { color: C.red, align: 'left' });

    const P = chart(B, right, { lo: 1, hi: 80, log: true, ticks: slim ? [1, 3, 10, 60] : [1, 2, 3, 5, 10, 20, 60], label: slim ? 'Planet radii' : 'Distance, planet radii' }, { lo: 1e-6, hi: 10, log: true, ticks: [[1, '1'], [0.01, '1%'], [0.0001, '0.01%']], label: slim ? 'Tide ÷ gravity' : 'Tide ÷ the moon’s own gravity' });
    line(P, Array.from({ length: 60 }, (_, i) => 80 ** (i / 59)).map((d) => [d, (2 * s.dense) / d ** 3]), { color: C.pink, width: 2.5 });
    const top = 1.5 * MU_MOST;
    trace(ctx, [[P.box.x0, P.Y(top)], [P.box.x1, P.Y(top)]], alpha(C.red, 0.8), 1.5, [4, 4]);
    words(ctx, slim ? 'breaks' : 'breaks above 14%', P.box.x1 - 2, P.Y(top) - 10, { color: C.red, align: 'right', edge: '#0e0f12' });
    bead(ctx, P.X(c.d), P.Y(c.ratio));
    hold(P.X(c.d), P.Y(c.ratio), (st, px) => { st.logD = clamp(log10(P.X.invert(px)), ...RANGE); });
  },
  law: () => [String.raw`\frac{\text{tide}}{\text{gravity}}=2\,\frac{\rho_p}{\rho_m}\left(\frac{R}{d}\right)^3`, String.raw`d_{\text{Roche}}=2.44\,R\left(\frac{\rho_p}{\rho_m}\right)^{1/3}`],
  liveRows: (s, c) => kv('Tide, share of its gravity', pct(c.ratio)) + kv('A liquid moon breaks at', radii(c.liquid)) + kv('Loose stones lift off at', radii(c.stiff)) + kv('Stretched to', c.holds ? `${amount(c.axes[0])} × a ball` : 'pieces'),
  readout: (s, c) => cells([['Distance', `${amount(c.d)} R`], ['Tide ÷ gravity', pct(c.ratio)], ['Breaks at', `${amount(c.liquid)} R`], ['Now', c.holds ? 'holds' : 'breaks']]),
  coach(s, c) {
    if (s.scenarioId === 'phobos' && Math.abs(c.d - 2.76) < 0.05) return { title: 'Phobos should be in pieces', body: 'A liquid moon would break at 3.16 Mars radii, and Phobos is already at 2.76. Its rock still has some strength. Mars pulls it lower by about 2 cm a year. When it reaches about 2.1 radii it will become a ring.' };
    if (!c.holds) return { title: 'Inside the Roche limit', body: 'The near side is pulled so much harder than the far side that the moon’s own gravity loses. Loose pieces here can never gather into a moon. They spread into a ring.' };
    if (c.ratio < 0.001) return { title: 'Hardly stretched', body: 'Far out the tide is tiny. It grows as the cube of the closeness, so it does not matter for a long time, and then it matters all at once.' };
    return { title: 'Stretched toward the planet', body: 'The near side is pulled harder than the middle, and the middle harder than the far side. So both ends bulge, along the line to the planet.' };
  },
});

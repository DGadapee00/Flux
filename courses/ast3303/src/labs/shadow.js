/** The shadow. The learner aims light past a black hole, and moves the hole nearer until a telescope can see it. */
import { EDGE, ray, shadow } from '@flux/subjects/physics/galaxy-center.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, begin } from './diagram.js';
import { makeLab } from './make.js';
import { amount, bead, clamp, halves, inside, middle, path, ring, slim, suns, words } from './sky.js';

const FAN = [-7, -6, -5, -4, -3.2, -2.75, -2.3, -1.5, -0.7, 0.7, 1.5, 2.3, 2.75, 3.2, 4, 5, 6, 7].map((b) => ({ b, ...ray(Math.abs(b), 0.02, 2) }));
const BLUR = 20;
const SPAN = 150;
const far = (kpc) => (kpc >= 1000 ? `${amount(kpc / 1000)} Mpc` : `${amount(kpc)} kpc`);

export default makeLab({
  id: 'shadow', exam: 'u4', title: 'The shadow of a black hole',
  hint: 'Drag the yellow bead up or down to aim a ray of light. Drag the ring to bring the hole nearer.',
  sliders: [
    { key: 'logM', label: 'Mass (Suns)', min: 6, max: 10, step: 0.01, log: true },
    { key: 'logD', label: 'Distance (kpc)', min: 0.5, max: 5, step: 0.01, log: true },
    { key: 'b', label: 'Aim of the ray (horizon radii off center)', min: 0.5, max: 7, step: 0.05 },
  ],
  scenarios: [
    { id: 'milky', name: 'The center of the Milky Way', logM: Math.log10(4.3e6), logD: Math.log10(8.2), b: 3.5 },
    { id: 'm87', name: 'The giant galaxy M87', logM: Math.log10(6.5e9), logD: Math.log10(16400), b: 3.5 },
    { id: 'graze', name: 'A ray that barely gets away', logM: Math.log10(4.3e6), logD: Math.log10(8.2), b: 2.65 },
    { id: 'lost', name: 'A ray that falls in', logM: Math.log10(4.3e6), logD: Math.log10(8.2), b: 2.3 },
  ],
  tiny: 'The hole does not turn here. The white spot shows the finest detail a dish as wide as Earth can see at a wavelength of 1.3 mm.',
  compute: shadow,
  gapLimit: 1e-3,
  predictions: [
    { id: 'shadow-aim', scenario: 'milky', ask: 'The hole has radius 1 in this picture. You aim a ray 2.3 to one side of its center. It would miss by a wide margin on a straight line. Does it fall in?', apply(s) { s.b = 2.3; }, watch: [{ id: 'f', label: 'it falls in', get: (c) => c.falls }], mode: 'bool', expect: { f: true }, why: 'Gravity bends the ray inward. Everything aimed closer than 2.6 radii is caught. So the dark patch is 2.6 times as wide as the hole.' },
    { id: 'shadow-far', scenario: 'milky', ask: 'The same hole is moved to twice the distance. By what factor does the width of its shadow on the sky change?', apply(s) { s.logD += Math.log10(2); }, watch: [{ id: 's', label: 'width on the sky', get: (c) => c.size }], mode: 'factor', factors: [0.25, 0.5, 1, 2], expect: { s: 0.5 }, why: 'It is an ordinary angle: size over distance. M87’s hole is 2000 times as far and 1500 times as heavy, so the two look nearly the same size.' },
  ],
  draw(canvas, s, c, blind) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = blind ? [free, free] : halves(free, 0.52, 0.52);
    const mid = middle(left);
    const k = Math.min((left.x1 - left.x0) / 17, (left.y1 - left.y0) / 15.6);
    const at = ([x, y]) => [mid[0] + x * k, mid[1] - y * k];
    const aim = [left.x0 + 14, mid[1] - s.b * k];
    inside(ctx, left, () => {
      if (!blind) {
        for (const r of FAN) path(ctx, [[left.x0 - 5, mid[1] - r.b * k], ...r.pts.filter((p) => p[0] > -9 && Math.hypot(...p) < 14).map(([x, y]) => at([x, r.b < 0 ? -y : y]))], r.falls ? 'rgba(240, 120, 100, 0.3)' : 'rgba(150, 190, 255, 0.32)', 1.2);
        ring(ctx, ...mid, 1.5 * k, alpha(C.copper || '#e0a060', 0.8), [4, 4], 1.3);
        const light = ray(s.b, 0.01, 2);
        path(ctx, [[left.x0, aim[1]], ...light.pts.filter((p) => p[0] > -(mid[0] - left.x0) / k && Math.hypot(...p) < 16).map(at)], c.falls ? '#ff8d76' : C.yellow, 3);
      }
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(...mid, k, 0, 7); ctx.fill();
      ring(ctx, ...mid, k, alpha(C.text, 0.8), [], 1.5);
      if (blind) { path(ctx, [[left.x0 + 10, mid[1] - 3.5 * k], [mid[0] - 3 * k, mid[1] - 3.5 * k]], C.yellow, 3); words(ctx, 'light', left.x0 + 30, mid[1] - 3.5 * k - 14, { color: C.yellow, within: left }); words(ctx, 'black hole', mid[0], mid[1] + k + 16, { edge: '#121316' }); return; }
      bead(ctx, ...aim, 7);
      words(ctx, c.falls ? 'it falls in' : `it turns by ${amount(c.turn)}°`, mid[0], left.y1 - 12, { bold: true, color: c.falls ? '#ff8d76' : C.yellow, edge: '#121316', within: left });
      if (!slim(left)) words(ctx, 'light can circle here', mid[0], mid[1] + 1.5 * k + 13, { color: C.muted, edge: '#121316' });
    });
    if (blind) return [];
    // What you would see: a bright ring round a dark patch, to scale on the sky.
    const m = [middle(right)[0], middle(right)[1] - 4];
    const q = (Math.min(right.x1 - right.x0, right.y1 - right.y0 - 44)) / SPAN;
    const R = (c.size / 2) * q;
    const show = Math.min(R, 400);
    inside(ctx, { ...right, y0: right.y0 + 20, y1: right.y1 - 20 }, () => {
      const g = ctx.createRadialGradient(...m, Math.max(0, show * 0.86), ...m, show * 1.7 + 6);
      g.addColorStop(0, 'rgba(255, 170, 80, 0.05)'); g.addColorStop(0.15, 'rgba(255, 190, 100, 0.95)'); g.addColorStop(0.45, 'rgba(240, 110, 40, 0.5)'); g.addColorStop(1, 'rgba(200, 60, 20, 0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(...m, show * 1.7 + 6, 0, 7); ctx.fill();
      ctx.fillStyle = '#050506'; ctx.beginPath(); ctx.arc(...m, show * 0.9, 0, 7); ctx.fill();
    });
    const rim = clamp(R, 12, Math.min(right.x1 - right.x0, right.y1 - right.y0) / 2 - 18);
    bead(ctx, m[0] + rim, m[1], 6);
    ctx.fillStyle = 'rgba(240, 240, 245, 0.85)'; ctx.beginPath(); ctx.arc(right.x0 + 18, right.y1 - 34, Math.max(2, (BLUR / 2) * q), 0, 7); ctx.fill();
    words(ctx, slim(right) ? 'on the sky' : 'what you would see on the sky', m[0], right.y0 + 10, { color: C.muted, within: right });
    words(ctx, slim(right) ? `${amount(c.size)} µas wide` : `${amount(c.size)} millionths of an arcsecond wide`, m[0], right.y1 - 10, { bold: true, color: C.yellow, edge: '#121316', within: right });
    return [
      { id: 'aim', x: aim[0], y: aim[1], r: 34, move(st, _, y) { st.b = clamp((mid[1] - y) / k, 0.5, 7); } },
      { id: 'rim', x: m[0] + rim, y: m[1], r: 32, move(st, x, y) { const size = (2 * Math.max(6, Math.hypot(x - m[0], y - m[1]))) / q; st.logD = clamp(Math.log10(shadow({ ...st, logD: 0, b: 7 }).size / size), 0.5, 5); } },
    ];
  },
  law: () => [String.raw`r_s = \frac{2GM}{c^2}`, String.raw`b_{\text{edge}} = \frac{\sqrt{27}}{2}\,r_s = 2.6\,r_s`, String.raw`\theta = \frac{2b_{\text{edge}}}{D}`],
  liveRows: (s, c) => kv('Mass', suns(c.M)) + kv('Radius of the hole', `${amount(c.rs)} km`) + kv('That is', `${amount(c.au)} AU`) + kv('Distance', far(c.D)) + kv('Shadow on the sky', `${amount(c.size)} µas`) + (c.closest ? kv('The ray comes as close as', `${amount(c.closest)} radii`) : ''),
  readout: (s, c) => cells([['Radius', `${amount(c.au)} AU`], ['Shadow', `${amount(c.size)} µas`], ['Ray aimed at', `${amount(s.b)} radii`], ['The ray', c.falls ? 'falls in' : `turns ${amount(c.turn)}°`]]),
  coach(s, c) {
    if (c.size < BLUR) return { title: 'Too small to see', body: `The shadow is ${amount(c.size)} µas wide, and the finest detail we can see is about ${BLUR}. Bring the hole closer, or choose a heavier one.` };
    if (c.falls) return { title: 'Caught', body: `Any ray aimed closer than ${amount(EDGE)} radii spirals in. Seen from far off, no light reaches you from that patch. That is the shadow.` };
    if (s.b < 2.8) return { title: 'Nearly caught', body: `This ray turns by ${amount(c.turn)}° before it leaves. Light that swings round like this piles up into the bright ring at the edge of the shadow.` };
    return { title: 'Bent, and gone', body: `The ray passes at ${amount(c.closest)} radii and turns by ${amount(c.turn)}°. Aim it lower.` };
  },
});

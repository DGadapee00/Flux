/** Look through a cloud of dust. The learner changes the wavelength, and the stars behind it come out. */
import { dimming, dust, passes } from '@flux/subjects/physics/starbirth.js';
import { C, alpha, amount, bead, begin, cells, chart, clamp, css, curve, halves, hash, hue, kv, makeLab, near, power, trace, words } from './kit.js';

const SLIDERS = [
  { key: 'nm', label: 'Wavelength you look in (nm)', min: 400, max: 2400, step: 5 },
  { key: 'AV', label: 'Dust (magnitudes of dimming at 550 nm)', min: 0, max: 30, step: 0.1 },
];
const STARS = Array.from({ length: 170 }, (_, i) => ({ x: 2 * hash(i + 50) - 1, y: 2 * hash(i + 150) - 1, size: 1.3 + 2.4 * hash(i + 250) ** 3, light: 0.35 + 0.65 * hash(i + 350) }));
const share = (x) => (x >= 0.001 ? `${amount(100 * x)}%` : x > 1e-12 ? `1 part in ${Number((1 / x).toPrecision(2)).toLocaleString('en-US')}` : 'nothing');
/** The chart stops here. Less light than this counts as none. */
const LEAST = 1e-9;
let P = null;

export default makeLab({
  id: 'dust', exam: 'u8', title: 'Look through the dust',
  hint: 'Drag the yellow bead to longer waves.',
  gapLimit: 5e-3,
  sliders: SLIDERS,
  scenarios: [
    { id: 'dark', name: 'A dark cloud', nm: 550, AV: 20 },
    { id: 'veil', name: 'A thin veil of dust', nm: 550, AV: 2 },
    { id: 'centre', name: 'Toward the middle of the galaxy', nm: 2200, AV: 30 },
  ],
  tip: 'Each star has the same true light at every wavelength here. Infrared is shown in red, since we cannot see it.',
  compute: dust,
  hand: {
    near: (s, x, y) => !!P && near(x, y, P.X(s.nm), P.Y(P.now)),
    move(s, x) { s.nm = clamp(Math.round(P.X.invert(x) / 5) * 5, 400, 2400); },
  },
  predictions: [
    { id: 'dust-red', scenario: 'veil', ask: 'A star shines through a thin veil of dust. Look at it in red light of 700 nm, and not in green of 550 nm. What happens to the share of its light that gets through?', apply(s) { s.nm = 700; }, watch: [{ id: 't', label: 'the share that gets through', get: (c) => c.through }], expect: { t: 'bigger' }, why: 'The grains are about as small as the waves of blue light, and they stop short waves best. So a star behind dust looks redder than it is.' },
    { id: 'dust-more', scenario: 'veil', ask: 'Add dust worth 2.5 more magnitudes in green light. By what factor does the green light that gets through change?', apply(s) { s.AV += 2.5; }, mode: 'factor', factors: [0.4, 0.1, 0.04, 0.01], watch: [{ id: 't', label: 'Light that gets through', get: (c) => c.through }], expect: { t: 0.1 }, why: 'Magnitudes add, and shares multiply. Each 2.5 magnitudes divides the light by 10, whatever was there before.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.44);
    const [w, h] = [left.x1 - left.x0, left.y1 - left.y0];
    const [x0, y0, x1, y1] = [left.x0 + 4, left.y0 + 20, left.x1 - 6, left.y1 - 20];
    const cx = (x0 + x1) / 2; const cy = (y0 + y1) / 2; const [rx, ry] = [(x1 - x0) * 0.37, (y1 - y0) * 0.37];
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
    ctx.fillStyle = '#05060a'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    const tone = (s.nm > 750 ? [255, 120, 95] : hue(s.nm)).map((v) => 0.6 * v + 0.4 * 255);
    const inside = (x, y) => { const d = Math.hypot((x - cx) / rx, (y - cy) / ry); return clamp((1.12 - d) / 0.24, 0, 1); };
    const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1.12);
    shade.addColorStop(0, 'rgba(70,52,40,.55)'); shade.addColorStop(0.75, 'rgba(70,52,40,.45)'); shade.addColorStop(1, 'rgba(70,52,40,0)');
    ctx.save(); ctx.translate(cx, cy); ctx.scale(rx, ry); ctx.fillStyle = shade; ctx.beginPath(); ctx.arc(0, 0, 1.12, 0, 2 * Math.PI); ctx.fill(); ctx.restore();
    for (const q of STARS) {
      const x = cx + q.x * (x1 - x0) * 0.49; const y = cy + q.y * (y1 - y0) * 0.49; const d = inside(x, y);
      // The eye answers to light far less than in step, and so does this picture.
      const seenAt = q.light * (d ? (blind ? 0 : passes(c.mag * d)) : 1) ** 0.25;
      if (seenAt < 0.05) continue;
      ctx.fillStyle = css(tone, seenAt); ctx.beginPath(); ctx.arc(x, y, q.size * (0.6 + 0.4 * seenAt), 0, 2 * Math.PI); ctx.fill();
    }
    ctx.restore();
    words(ctx, blind ? 'which stars come out?' : s.nm > 750 ? 'in infrared light' : `in light of ${s.nm} nm`, left.x0 + w / 2, left.y0 + 8, { color: blind ? C.muted : C.text, bold: !blind });
    words(ctx, 'stars behind a cloud of dust', left.x0 + w / 2, left.y1 - 7, { color: C.muted });
    if (blind) { P = null; return; }
    P = chart(B, right, { lo: 400, hi: 2400, ticks: [[550, '550'], [1200, '1,200'], [2200, '2,200']], label: 'Wavelength, nm' }, { lo: LEAST, hi: 2, log: true, ticks: [[1e-6, power(-6)], [1e-4, power(-4)], [0.01, '1%'], [1, '100%']], label: 'Light that gets through' }, { left: 44, right: 18, top: 38, bottom: 42 });
    ctx.fillStyle = alpha(C.text, 0.06); ctx.fillRect(P.X(400), P.box.y0, P.X(750) - P.X(400), P.box.y1 - P.box.y0);
    words(ctx, 'eye', (P.X(400) + P.X(750)) / 2, P.box.y0 + 10, { color: C.muted });
    trace(P, curve((nm) => passes(dimming(nm, s.AV)), 400, 2400, 200).filter(([, v]) => v >= LEAST), { color: C.yellow, width: 2.5 });
    P.now = Math.max(LEAST, c.through);
    bead(P, s.nm, P.now);
  },
  law: () => [String.raw`A_\lambda\approx A_V\left(\frac{550\text{ nm}}{\lambda}\right)^{1.25}`, String.raw`\text{share}=10^{-0.4A_\lambda}`],
  liveRows: (s, c) => kv('Dimming here', `${amount(c.mag)} magnitudes`) + kv('Gets through here', share(c.through)) + kv('Gets through at 550 nm', share(c.green)),
  readout: (s, c) => cells([['Wavelength', `${s.nm.toLocaleString('en-US')} nm`], ['Dimming', `${amount(c.mag)} mag`], ['Gets through', share(c.through)], ['At 550 nm', share(c.green)]]),
  coach(s, c) {
    if (s.AV < 0.3) return { title: 'Clear sky', body: 'Hardly any dust lies in the way. Every wavelength gets through.' };
    if (c.through > 0.02 && c.green < 0.001) return { title: 'The stars come out', body: 'In green light this cloud is black. Long waves slip past the small grains, and the stars behind it and inside it appear. This is how we watch stars being born.' };
    if (c.through < 0.01) return { title: 'A hole in the sky', body: 'It looks as if there were no stars here. There are. Dust stops their light.' };
    return { title: 'Dimmed and reddened', body: 'Short waves are stopped more than long ones. So the stars behind look fainter and redder than they are.' };
  },
});

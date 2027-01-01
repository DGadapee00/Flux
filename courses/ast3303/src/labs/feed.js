/** Feed the hole. The learner pours gas onto a black hole and sees how hot and how bright its disc gets. */
import { INNER, feed, heat } from '@flux/subjects/physics/galaxy-active.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, begin, dot, line } from './diagram.js';
import { makeLab } from './make.js';
import { amount, bead, clamp, graph, halves, inside, middle, path, percent, seeded, slim, suns, tenths, words } from './sky.js';

const u = seeded(61);
const GAS = Array.from({ length: 420 }, () => [u(), u(), u()]);
/** A color for a temperature, and how strongly it glows. */
const tint = (T) => { const k = clamp((Math.log10(Math.max(T, 1)) - 3.3) / 1.9, 0, 1); return k < 0.5 ? [255, Math.round(110 + 270 * k), Math.round(50 + 340 * k)] : [Math.round(255 - 170 * (k - 0.5)), Math.round(245 - 60 * (k - 0.5)), Math.round(220 + 70 * (k - 0.5))]; };
const gyr = (y) => (y < 1e9 ? `${amount(y / 1e6)} million years` : `${amount(y / 1e9)} billion years`);

export default makeLab({
  id: 'feed', exam: 'u7', title: 'Feed the black hole',
  hint: 'Drag the yellow bead on the stream up or down to pour more or less gas. Drag the bead on the graph too.',
  sliders: [
    { key: 'logM', label: 'Black hole’s mass (Suns)', min: 6, max: 10, step: 0.01, log: true },
    { key: 'logD', label: 'Gas falling in (Suns a year)', min: -5, max: 2, step: 0.01, log: true },
  ],
  scenarios: [
    { id: 'quasar', name: 'A bright quasar', logM: 9, logD: Math.log10(5) },
    { id: 'seyfert', name: 'A modest active galaxy', logM: 7, logD: -2 },
    { id: 'ours', name: 'Our own black hole, if it were fed', logM: Math.log10(4.3e6), logD: -3 },
    { id: 'starve', name: 'The quasar, nearly starved', logM: 9, logD: -3 },
  ],
  tiny: 'Each kilogram gives off a tenth of mc². The disc ends 2.5 horizon radii out, which gives that tenth. The picture shows its inner part, tilted. Colors follow the heat.',
  compute: feed,
  gapLimit: 2e-3,
  predictions: [
    { id: 'feed-more', scenario: 'starve', ask: 'You pour in 16 times as much gas. By what factor does the light grow?', apply(s) { s.logD += Math.log10(16); }, watch: [{ id: 'l', label: 'light', get: (c) => c.L }], mode: 'factor', factors: [2, 4, 16, 256], expect: { l: 16 }, why: 'Each kilogram gives the same. The temperature rises only by the fourth root, a factor of 2.' },
    { id: 'feed-mass', scenario: 'seyfert', ask: 'The same stream of gas now falls on a black hole 100 times as heavy. What happens to the temperature of the disc?', apply(s) { s.logM += 2; }, watch: [{ id: 't', label: 'temperature of the disc', get: (c) => c.T }, { id: 'l', label: 'light', get: (c) => c.L }], expect: { t: 'smaller', l: 'same' }, why: 'The light is the same. But the heavier hole is larger, so the same light comes from a larger disc. A larger disc can be cooler.' },
  ],
  draw(canvas, s, c, blind) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = blind ? [free, free] : halves(free, 0.54, 0.5);
    const mid = middle(left);
    mid[1] += 8;
    const q = Math.min((left.x1 - left.x0) / 2 - 10, (left.y1 - left.y0) * 0.9);
    const hole = blind ? 16 : clamp(q * 0.06 + 3.2 * (s.logM - 6), 6, 40);
    const k = q / 24; // pixels for each horizon radius in the disc
    const flat = 0.36;
    let grab;
    inside(ctx, left, () => {
      const ringAt = (x, a0, a1) => { ctx.beginPath(); ctx.ellipse(mid[0], mid[1], x * k, x * k * flat, 0, a0, a1); ctx.stroke(); };
      const paint = (a0, a1) => { for (let x = 23; x >= Math.max(INNER + 0.3, hole / k); x -= 0.5) { const T = blind ? 0 : heat(c.M, c.D, x); ctx.strokeStyle = blind ? 'rgba(170, 160, 150, 0.16)' : `rgba(${tint(T).join(', ')}, ${clamp(0.12 + 0.3 * (s.logD + 5) / 5 * (6 / (x + 3)) + 0.1, 0.06, 0.9) * (x > 19 ? (23.5 - x) / 4.5 : 1)})`; ctx.lineWidth = 0.56 * k + 1; ringAt(x, a0, a1); } };
      paint(Math.PI, 2 * Math.PI);
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(...mid, hole, 0, 7); ctx.fill();
      ctx.strokeStyle = alpha(C.text, 0.6); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(...mid, hole, 0, 7); ctx.stroke();
      paint(0, Math.PI);
      if (blind) { words(ctx, 'black hole', mid[0], mid[1] - hole - 14, { edge: '#121316' }); words(ctx, 'disc of gas', mid[0], mid[1] + q * flat + 14, { edge: '#121316', within: left }); return; }
      // The stream that feeds it comes in from the upper left.
      const rise = 12 + 9 * (s.logD + 5);
      const wide = 1.5 + 2.6 * (s.logD + 5);
      for (const [f, w, p] of GAS) { const x = left.x0 + f * (mid[0] - 17 * k - left.x0 + 8); const y = mid[1] - 4 - (1 - f) ** 1.6 * rise + (w - 0.5) * wide * 2; ctx.fillStyle = `rgba(255, 190, 120, ${0.25 + 0.5 * p})`; ctx.fillRect(x, y, 1.7, 1.7); }
      const gx = left.x0 + 16;
      grab = [gx, mid[1] - rise];
      bead(ctx, ...grab, 7);
      words(ctx, `${suns(c.suns)} of light`, mid[0], left.y1 - 12, { bold: true, color: C.yellow, edge: '#121316', within: left });
      words(ctx, c.f > 1 ? 'light blows the gas away' : slim(left) ? `${percent(c.f)} of limit` : `${percent(c.f)} of the limit`, mid[0], left.y0 + 12, { color: c.f > 1 ? '#ff8d76' : C.text, bold: c.f > 1, edge: '#121316', within: left });
    });
    if (blind) return [];
    const P = graph(B, right, { lo: 2, hi: 1000, log: true }, { lo: 100, hi: 1e7, log: true }, { xLabel: slim(right) ? 'horizon radii' : 'distance from the hole, in horizon radii', yLabel: slim(right) ? 'K' : 'temperature of the disc, K', xFmt: tenths, yFmt: tenths, pad: slim(right) ? { left: 34 } : { left: 48 } });
    const wl = P.box.x1 - 4;
    for (const [T, name] of [[6000, 'visible light'], [3e6, 'X-rays']]) { path(ctx, [[P.box.x0, P.Y(T)], [P.box.x1, P.Y(T)]], alpha(C.text, 0.3), 1, [3, 5]); words(ctx, slim(right) ? name.split(' ')[0] : name, wl, P.Y(T) - 10, { align: 'right', color: C.muted, edge: '#121316' }); }
    line(P, Array.from({ length: 120 }, (_, i) => INNER * 1.002 * 400 ** (i / 119)).map((x) => [x, Math.max(100, heat(c.M, c.D, x))]), { color: C.copper || '#e0a060', width: 2.6 });
    dot(P, c.peak, c.T, { color: C.yellow, r: 6, ring: alpha(C.yellow, 0.5) });
    return [
      { id: 'peak', x: P.X(c.peak), y: P.Y(c.T), r: 30, move(st, _, y) { const T = 10 ** (2 + 5 * (1 - (y - P.box.y0) / (P.box.y1 - P.box.y0))); st.logD = clamp(st.logD + 4 * Math.log10(T / feed(st).T), -5, 2); } },
      { id: 'stream', x: grab[0], y: grab[1], r: 36, move(st, _, y) { st.logD = clamp((mid[1] - 12 - y) / 9 - 5, -5, 2); } },
    ];
  },
  law: () => [String.raw`L = 0.1\,\dot Mc^2`, String.raw`L_{\max} = 3.28\times10^4\,M`, String.raw`T\propto\left(\frac{M\dot M}{r^3}\right)^{1/4}`],
  liveRows: (s, c) => kv('Light', suns(c.suns)) + kv('Share of the limit', percent(c.f)) + kv('Hottest ring', `${amount(c.T)} K`) + kv('Shines most at', `${amount(c.wave)} nm`) + kv('Radius of the hole', `${amount(c.au)} AU`) + kv('Grows 2.7-fold in', gyr(c.fold)),
  readout: (s, c) => cells([['Light', suns(c.suns)], ['Of the limit', percent(c.f)], ['Hottest', `${amount(c.T)} K`], ['Gas', `${amount(c.D)} Suns/yr`]]),
  coach(s, c) {
    if (c.f > 1) return { title: 'Too much', body: 'The light pushes outward on the gas harder than the hole pulls in. A steady stream like this cannot last. Pour less, or choose a heavier hole.' };
    if (c.suns > 1e12) return { title: 'A quasar', body: `${amount(c.D)} Suns of gas a year, and it gives ${suns(c.suns)} of light. That is more than a hundred times the whole Milky Way, from a region the size of the Solar System.` };
    if (c.f < 1e-4) return { title: 'A sleeping giant', body: 'With so little gas, a real disc swells into thin hot gas and gives off even less than this. Most large galaxies have a hole like that in the middle. Ours does.' };
    return { title: 'Hotter toward the middle', body: `The inner edge is at ${amount(c.T)} K and shines mostly at ${amount(c.wave)} nm, in the ultraviolet. Farther out the disc is cooler and redder.` };
  },
});

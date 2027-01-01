/** A star that beats. Its beat gives its true light, and that gives its distance. */
import { beat, cepheid, lightOf, trueMagnitude } from '@flux/subjects/physics/giants.js';
import { starColor } from '@flux/subjects/physics/starlight.js';
import { C, amount, bead, begin, cells, chart, clamp, curve, disc, halves, kv, makeLab, near, power, trace, words } from './kit.js';

const SLIDERS = [
  { key: 'logP', label: 'Length of one beat (days)', min: 0.48, max: 1.78, step: 0.005, log: true },
  { key: 'm', label: 'How bright it looks (magnitude, larger is fainter)', min: 3, max: 27, step: 0.05 },
  { key: 'dust', label: 'Dimmed by dust (magnitudes)', min: 0, max: 2, step: 0.05 },
];
const SPAN = 60;
const away = (pc) => (pc < 1e4 ? `${amount(pc)} parsecs` : pc < 1e6 ? `${amount(pc / 1000)} thousand parsecs` : `${amount(pc / 1e6)} million parsecs`);
const ly = (pc) => { const v = pc * 3.2616; return v < 1e4 ? `${amount(v)} light-years` : v < 1e6 ? `${amount(v / 1000)} thousand light-years` : `${amount(v / 1e6)} million light-years`; };
let P = null;

export default makeLab({
  id: 'cepheid', exam: 'u9', title: 'A star that beats',
  hint: 'Drag the yellow bead to a longer beat.',
  gapLimit: 1e-6,
  sliders: SLIDERS,
  scenarios: [
    { id: 'delta', name: 'Delta Cephei', logP: Math.log10(5.366), m: 3.95, dust: 0.2 },
    { id: 'next', name: 'A Cepheid in a nearby galaxy', logP: 1.5, m: 19.4, dust: 0.3 },
    { id: 'far', name: 'The faintest a large telescope can follow', logP: 1.6, m: 26, dust: 0 },
  ],
  extra: { t: 0 },
  moves: (dt, s) => { s.t += dt * 4; },
  slow: true,
  tip: 'One second here is four days. The star’s change of size is drawn larger than life.',
  compute: cepheid,
  hand: {
    near: (s, x, y) => !!P && near(x, y, P.X(10 ** s.logP), P.Y(P.now)),
    move(s, x) { s.logP = clamp(Math.round(Math.log10(P.X.invert(x)) * 200) / 200, 0.48, 1.78); },
  },
  predictions: [
    { id: 'cepheid-beat', scenario: 'delta', ask: 'Another Cepheid looks as bright as Delta Cephei, but takes 30 days for one beat. Is it nearer or farther?', apply(s) { s.logP = Math.log10(30); }, watch: [{ id: 'd', label: 'its distance', get: (c) => c.d }], expect: { d: 'bigger' }, why: 'A slow beat belongs to a large, bright star. It gives about 5 times the light and looks the same, so it must be farther.' },
    { id: 'cepheid-faint', scenario: 'next', ask: 'A second Cepheid has the same beat and looks 5 magnitudes fainter. By what factor is it farther away?', apply(s) { s.m += 5; }, mode: 'factor', factors: [100, 10, 5, 2.5], watch: [{ id: 'd', label: 'Distance', get: (c) => c.d }], expect: { d: 10 }, why: 'Five magnitudes are 100 times less light. Light thins as the distance squared, so that is 10 times as far.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.42);
    const [w, h] = [left.x1 - left.x0, left.y1 - left.y0];
    const phase = s.t / c.P;
    const b = beat(phase); // magnitudes brighter than the middle
    const cx = (left.x0 + left.x1) / 2;
    const r0 = Math.min(w * 0.3, h * 0.24);
    const r = r0 * (1 + 0.16 * Math.cos(2 * Math.PI * (phase - 0.55)));
    const heat = starColor(5900 + 1300 * b);
    const cy = left.y0 + h * 0.34;
    disc(ctx, cx, cy, r, heat.map((v) => v * (0.9 + 0.22 * b)));
    words(ctx, `one beat: ${amount(c.P)} days`, cx, left.y0 + 8, { color: C.text, bold: true });
    // Its light over the last stretch of days.
    const [x0, x1, y0, y1] = [left.x0 + 14, left.x1 - 12, left.y0 + h * 0.68, left.y1 - 22];
    ctx.strokeStyle = C.axis; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = C.yellow; ctx.lineWidth = 1.8; ctx.beginPath();
    for (let i = 0; i <= 400; i++) { const day = s.t - SPAN + (SPAN * i) / 400; const y = (y0 + y1) / 2 - beat(day / c.P) * (y1 - y0) * 0.85; if (i) ctx.lineTo(x0 + ((x1 - x0) * i) / 400, y); else ctx.moveTo(x0, y); }
    ctx.stroke();
    words(ctx, `its light over ${SPAN} days`, cx, left.y1 - 8, { color: C.muted });
    if (blind) { P = null; return; }
    P = chart(B, right, { lo: 2.8, hi: 65, log: true, ticks: [[3, '3'], [10, '10'], [30, '30']], label: 'One beat, days' }, { lo: 600, hi: 30000, log: true, ticks: [[1000, power(3)], [10000, power(4)]], label: 'True light, Suns' }, { left: 44, right: 14, top: 38, bottom: 42 });
    trace(P, curve((p) => lightOf(trueMagnitude(p)), 2.8, 65, 20, true), { color: C.blue, width: 2.5 });
    P.now = c.L;
    ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = C.muted; ctx.beginPath(); ctx.moveTo(P.X(c.P), P.box.y1); ctx.lineTo(P.X(c.P), P.Y(c.L)); ctx.lineTo(P.box.x0, P.Y(c.L)); ctx.stroke(); ctx.restore();
    bead(P, c.P, c.L);
  },
  law: () => [String.raw`M=-2.43(\log_{10}P-1)-4.05`, String.raw`d=10^{(m-A-M)/5+1}\text{ parsecs}`],
  liveRows: (s, c) => kv('One beat', `${amount(c.P)} days`) + kv('True magnitude M', amount(c.M).replace('-', '−')) + kv('True light', `${Math.round(c.L).toLocaleString('en-US')} Suns`) + kv('Distance', away(c.d)) + kv('If you forgot the dust', away(c.fooled)),
  readout: (s, c) => cells([['One beat', `${amount(c.P)} days`], ['True light', `${Number(c.L.toPrecision(3)).toLocaleString('en-US')} Suns`], ['Distance', away(c.d)], ['or', ly(c.d)]]),
  coach(s, c) {
    if (c.d > 2e6) return { title: 'Millions of light-years', body: 'Cepheids are bright enough to be picked out one by one in other galaxies. This is how the distances to galaxies were first measured.' };
    if (s.dust > 0.8) return { title: 'Dust makes it look far', body: 'Dust dims the star, as distance does. Forget it, and you place the star too far away. Dust also reddens, and that gives it away.' };
    return { title: 'The beat tells the light', body: 'Time the beat and read the true light off the line. Compare it with how bright the star looks, and you have its distance.' };
  },
});

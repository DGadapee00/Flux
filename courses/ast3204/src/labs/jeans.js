/** Will this cloud fall in? The learner squeezes it, cools it, or adds gas, and lets go. */
import { cloud, jeans } from '@flux/subjects/physics/starbirth.js';
import { C, alpha, amount, bead, begin, cells, chart, clamp, curve, halves, hash, kv, legend, makeLab, near, onPress, power, press, quiet, shaft, suns, trace, words } from './kit.js';

const SLIDERS = [
  { key: 'logN', label: 'Particles in each cm³', min: 1, max: 7, step: 0.02, log: true },
  { key: 'logM', label: 'Mass of the cloud (Suns)', min: -1, max: 4, step: 0.02, log: true },
  { key: 'T', label: 'Temperature (K)', min: 5, max: 100, step: 1 },
];
const DOTS = Array.from({ length: 130 }, (_, i) => { const r = Math.sqrt(hash(i)); const a = 2 * Math.PI * hash(i + 400); return [r * Math.cos(a), r * Math.sin(a), hash(i + 800)]; });
const away = (ly) => (ly >= 0.1 ? `${amount(ly)} light-year${amount(ly) === '1' ? '' : 's'}` : `${amount(ly * 63241)} AU`);
const years = (t) => (t >= 1e6 ? `${amount(t / 1e6)} million years` : `${amount(t / 1000)} thousand years`);
let P = null;

export default makeLab({
  id: 'jeans', exam: 'u8', title: 'Will this cloud fall in?',
  hint: 'Drag the yellow bead. Then press Let go.',
  gapLimit: 1e-6,
  sliders: SLIDERS,
  scenarios: [
    { id: 'bok', name: 'A Bok globule', logN: 4.06, logM: 1, T: 10 },
    { id: 'b68', name: 'The dark cloud Barnard 68', logN: 4.3, logM: 0.3, T: 10 },
    { id: 'thin', name: 'Warm, thin gas between the stars', logN: 1.5, logM: 2, T: 80 },
  ],
  extra: { t: 0, fall: 0 },
  buttons: press('star-drop', 'Let go'),
  tip: 'The cloud is round, even and still. The fall is shown faster than life.',
  wire(api) { onPress(api, 'star-drop', (s) => { s.t = 0; s.fall = quiet() ? 0.5 : 0; s.anim = !quiet(); }); },
  tick(dt, s) {
    const c = cloud(s); s.t += dt;
    // A heavy cloud drops to a third of its size. A light one trembles and settles.
    s.fall = c.falls ? Math.min(1, (s.t / 2.2) ** 2) : 0.16 * Math.sin(5 * s.t) * Math.exp(-1.3 * s.t);
    if (s.t > 4) { s.anim = false; if (!c.falls) s.fall = 0; }
    return true;
  },
  compute: cloud,
  hand: {
    near: (s, x, y) => !!P && near(x, y, P.X(10 ** s.logN), P.Y(10 ** s.logM)),
    move(s, x, y) { s.anim = false; s.fall = 0; s.logN = clamp(Math.log10(P.X.invert(x)), 1, 7); s.logM = clamp(Math.log10(P.Y.invert(y)), -1, 4); },
  },
  predictions: [
    { id: 'jeans-warm', scenario: 'bok', ask: 'Warm this globule from 10 K to 20 K. Does it still fall in?', apply(s) { s.T = 20; }, watch: [{ id: 'f', label: 'Does it fall in?', mode: 'bool', get: (c) => c.falls }], expect: { f: false }, why: 'The mass it needs goes as the temperature to the power 1.5. At 20 K it needs 14 Suns and has 10.' },
    { id: 'jeans-dense', scenario: 'b68', ask: 'Squeeze the gas of Barnard 68 to 100 times its density. What happens to the mass it needs to fall in?', apply(s) { s.logN += 2; }, mode: 'factor', factors: [10, 1, 0.1, 0.01], watch: [{ id: 'm', label: 'Mass needed', get: (c) => c.need }], expect: { m: 0.1 }, why: 'The mass needed goes as one over the root of the density. So as a cloud falls in, smaller and smaller pieces can fall by themselves. That is why stars are born in groups.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.44);
    const [w, h] = [left.x1 - left.x0, left.y1 - left.y0];
    const cx = (left.x0 + left.x1) / 2; const cy = (left.y0 + left.y1) / 2;
    const r = (Math.min(w, h - 48) / 2 - 6) * 0.86 * (1 - (c.falls ? 0.66 : 1) * (blind ? 0 : s.fall || 0));
    const warm = clamp((s.T - 5) / 95, 0, 1);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    const rgb = [90 + 120 * warm, 110 + 20 * warm, 170 - 70 * warm].map(Math.round).join(',');
    g.addColorStop(0, `rgba(${rgb},.75)`); g.addColorStop(0.8, `rgba(${rgb},.45)`); g.addColorStop(1, `rgba(${rgb},.08)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * Math.PI); ctx.fill();
    const many = Math.round(20 + (110 * (s.logN - 1)) / 6);
    ctx.fillStyle = alpha(C.text, 0.8);
    DOTS.slice(0, many).forEach(([x, y, v]) => { ctx.beginPath(); ctx.arc(cx + x * r * 0.96, cy + y * r * 0.96, 0.8 + v, 0, 2 * Math.PI); ctx.fill(); });
    if (!blind) {
      // Lengths show the two sides of the balance: pull against push.
      const pull = clamp(0.32 * c.parts ** (2 / 3), 0.1, 0.55); const push = 0.32;
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + (i * Math.PI) / 2;
        const [o, n] = [a + 0.17, a - 0.17];
        shaft(ctx, cx + r * Math.cos(o), cy + r * Math.sin(o), cx + r * (1 - pull) * Math.cos(o), cy + r * (1 - pull) * Math.sin(o), C.red, 3);
        shaft(ctx, cx + r * (1 - push) * Math.cos(n), cy + r * (1 - push) * Math.sin(n), cx + r * Math.cos(n), cy + r * Math.sin(n), C.teal, 3);
      }
    }
    words(ctx, blind ? 'will it fall in?' : c.falls ? 'it falls in' : 'it holds', cx, left.y0 + 8, { color: blind ? C.muted : c.falls ? C.red : C.teal, bold: !blind });
    words(ctx, `${away(2 * c.R)} across`, cx, left.y1 - 6, { color: C.muted });
    if (blind) { P = null; return; }
    P = chart(B, right, { lo: 10, hi: 1e7, log: true, ticks: [[10, '10'], [1e3, power(3)], [1e5, power(5)], [1e7, power(7)]], label: 'Particles in a cm³' }, { lo: 0.1, hi: 1e4, log: true, ticks: [[0.1, '0.1'], [1, '1'], [10, '10'], [100, '100'], [1000, power(3)]], label: 'Mass, Suns' }, { left: 40, right: 20, top: 38, bottom: 42 });
    const line = curve((n) => jeans(n, s.T), 10, 1e7, 60, true).filter(([, m]) => m > 0.1 && m < 1e4);
    ctx.save(); ctx.fillStyle = alpha(C.red, 0.12); ctx.beginPath(); ctx.moveTo(P.X(line[0][0]), P.box.y0); line.forEach(([a, b]) => ctx.lineTo(P.X(a), P.Y(b))); ctx.lineTo(P.X(line.at(-1)[0]), P.Y(line.at(-1)[1])); ctx.lineTo(P.box.x1, P.Y(line.at(-1)[1])); ctx.lineTo(P.box.x1, P.box.y0); ctx.closePath(); ctx.fill(); ctx.restore();
    trace(P, line, { color: C.red, width: 2.5 });
    bead(P, c.n, c.M);
    legend(P, [['above the line:', C.red], ['it falls in', C.red]], [line], [[c.n, c.M]]);
  },
  law: () => [String.raw`M_J=\left(\frac{5kT}{G\mu m_H}\right)^{3/2}\left(\frac{3}{4\pi\rho}\right)^{1/2}`, String.raw`t=\sqrt{\frac{3\pi}{32G\rho}}`],
  liveRows: (s, c) => kv('Mass it has', suns(c.M, amount)) + kv('Mass it needs', suns(c.need, amount)) + kv('Size', `${away(2 * c.R)} across`) + kv('Time to fall, if nothing pushed back', years(c.time)),
  readout: (s, c) => cells([['It has', suns(c.M, amount)], ['It needs', suns(c.need, amount)], ['Falls in', c.falls ? 'yes' : 'no'], ['Time to fall', c.falls ? years(c.time) : 'it holds']]),
  coach(s, c) {
    if (c.parts > 8) return { title: 'Enough for many stars', body: 'This cloud has many times the mass it needs. As it falls and grows denser it breaks into pieces, and each makes a star or two.' };
    if (c.falls) return { title: 'Gravity wins', body: 'The pull inward is more than the push of the gas. Once it starts, the gas gets denser and gravity wins by more.' };
    return { title: 'The gas holds', body: 'Squeeze it and it springs back. To make it fall, cool it, squeeze it harder, or add gas. A shock from a nearby blast can do it.' };
  },
});

/** A moving lamp. Its wave crests are crowded ahead and spread behind, and its color changes. */
import { doppler, gammaOf } from '@flux/subjects/physics/modern-relativity.js';
import { lab } from './kit.js';
import { C, alpha, amount, bead, clamp, curve, graph, hue, lightName, mark, max, min, path, ring, rows, shaft, snap, words } from './paint.js';

const LO = 200; const HI = 2000;
export default lab({
  id: 'doppler', exam: 'u5', title: 'Color of a moving lamp',
  hint: 'Drag the lamp’s arrow. Right is toward the eye, left is away.',
  note: 'Rings are wave crests, drawn where they are now. Each one was sent from where the lamp was then.',
  controls: [
    { key: 'beta', label: 'Speed away from you (negative: toward you)', min: -0.9, max: 0.9, step: 0.01 },
    { key: 'nm', label: 'Wavelength the lamp sends (nm)', min: 380, max: 700, step: 1 },
  ],
  scenarios: [
    { id: 'away', name: 'A hydrogen lamp moving away at 0.2', v: { beta: 0.2, nm: 656.3 } },
    { id: 'near', name: 'The same lamp coming at you', v: { beta: -0.2, nm: 656.3 } },
    { id: 'quasar', name: 'Light from a far galaxy', v: { beta: 0.6, nm: 486.1 } },
    { id: 'fast', name: 'A green lamp at 0.6 toward you', v: { beta: -0.6, nm: 540 } },
  ],
  motion: 6,
  compute: doppler,
  gap: 1e-9,
  predictions: [
    { id: 'doppler-0', scenario: 'away', ask: 'The lamp goes away at 0.2. Raise that to 0.6. By what factor does the wavelength you see change, compared with what the lamp sends?', apply(s) { s.beta = 0.6; }, prep(s) { s.beta = 0; }, watch: [{ id: 'seen', label: 'The wavelength you see', get: (c) => c.seen }], mode: 'factor', factors: [4, 2, 1.6, 1], expect: { seen: 2 }, why: 'The factor is √(1.6/0.4), which is 2. The crests are spread by the motion, and the lamp’s clock runs slow as well.' },
    { id: 'doppler-1', scenario: 'near', ask: 'The lamp comes toward you at 0.2. Turn it round, so that it leaves at 0.2. What happens to the wavelength you see?', apply(s) { s.beta = 0.2; }, watch: [{ id: 'seen', label: 'The wavelength you see', get: (c) => c.seen }], expect: { seen: 'bigger' }, why: 'Ahead of the lamp the crests are crowded. Behind it they are spread.' },
  ],
  draw({ B, ctx, free, s, c, blind, hold, t }) {
    const [top, low] = rows(free, 0.56);
    const scene = { ...top, y1: top.y1 - 44 };
    const cy = (scene.y0 + scene.y1) / 2;
    const cx = scene.x0 + (scene.x1 - scene.x0) * 0.46;
    const eye = scene.x1 - 18;
    ctx.save();
    ctx.beginPath(); ctx.rect(scene.x0, scene.y0, scene.x1 - scene.x0, scene.y1 - scene.y0); ctx.clip();
    // The eye is on the right, so "toward you" is motion to the right.
    const b = blind ? 0 : -s.beta;
    const step = max(13, (scene.y1 - scene.y0) * 0.1) * (s.nm / 656);
    const g = gammaOf(b);
    for (let n = 0; n < 26; n++) {
      const age = (n + ((t * 1.2) % 1)) * g;
      const r = age * step;
      ring(ctx, cx - b * r, cy, r, alpha(hue(s.nm), max(0.12, 0.85 - n * 0.045)), [], 1.8);
    }
    ctx.restore();
    const L = 26 + 64 * Math.abs(s.beta);
    const dir = s.beta > 0 ? -1 : 1;
    const tx = s.beta === 0 ? cx : cx + dir * L;
    if (s.beta !== 0) shaft(ctx, cx, cy, tx - dir * 8, cy, C.text, 2.5);
    bead(ctx, tx, cy, 6);
    hold('lamp', tx, cy, (st, x) => { const d = x - cx; st.beta = snap(clamp(Math.abs(d) < 26 ? 0 : -Math.sign(d) * (Math.abs(d) - 26) / 64, -0.9, 0.9), 0.01); });
    path(ctx, [[eye - 14, cy - 9], [eye + 2, cy], [eye - 14, cy + 9]], { color: C.text, width: 2 });
    words(ctx, 'you', eye - 4, cy + 22, { color: C.text });
    // The spectrum, on a scale of equal ratios.
    const X = (nm) => top.x0 + 16 + (Math.log(nm / LO) / Math.log(HI / LO)) * (top.x1 - top.x0 - 32);
    const sy = top.y1 - 30;
    for (let x = X(LO); x < X(HI); x += 2) { const nm = LO * (HI / LO) ** ((x - X(LO)) / (X(HI) - X(LO))); ctx.fillStyle = nm > 380 && nm < 750 ? hue(nm) : '#26272c'; ctx.fillRect(x, sy - 8, 2.5, 16); }
    const pin = (nm, color, text, up) => { const x = clamp(X(nm), X(LO), X(HI)); path(ctx, [[x, sy - 12], [x, sy + 12]], { color, width: 2.5 }); words(ctx, text, clamp(x, top.x0 + 46, top.x1 - 46), up ? sy - 20 : sy + 20, { color, edge: true }); };
    pin(s.nm, C.text, `sent ${amount(s.nm, 4)}`, true);
    if (!blind) pin(c.seen, C.yellow, `seen ${amount(c.seen)} nm`, false);
    const P = graph(B, low, [-0.95, 0.95], [0, 4.5], { xl: 'speed away ÷ c', yl: 'seen ÷ sent' });
    if (blind) return;
    curve(P, (x) => 1 + x, { color: alpha(C.muted, 0.7), dash: [5, 5], width: 1.5 });
    curve(P, (x) => Math.sqrt((1 + x) / (1 - x)), { color: C.pink, width: 2.5 });
    words(ctx, '1 + v/c', P.X(0.86), P.Y(1.45), { align: 'right', edge: true });
    mark(P, s.beta, min(4.5, c.ratio));
    hold('graph', P.X(s.beta), P.Y(min(4.5, c.ratio)), (st, x) => { st.beta = snap(clamp(P.X.invert(x), -0.9, 0.9), 0.01); });
  },
  law: () => [String.raw`\frac{\lambda_{\text{seen}}}{\lambda_{\text{sent}}}=\sqrt{\frac{1+v/c}{1-v/c}}`],
  rows: (s, c) => [['Sent', `${amount(s.nm, 4)} nm, ${lightName(s.nm)}`], ['Seen', `${amount(c.seen, 4)} nm, ${lightName(c.seen)}`], ['Wavelength factor', amount(c.ratio)], ['Clocks there seem to run at', `${amount(100 * c.freq)}%`], ['Without γ', `${amount(c.slow, 4)} nm`]],
  cells: (s, c) => [['Sent', `${amount(s.nm)} nm`], ['Seen', `${amount(c.seen)} nm`], ['Factor', amount(c.ratio)], ['Looks', lightName(c.seen)]],
  coach(s) {
    if (Math.abs(s.beta) < 0.02) return { title: 'Evenly spaced', body: 'A lamp at rest sends round, even ripples. Drag the bead to set it moving.' };
    if (s.beta < 0) return { title: 'Shifted to the blue', body: 'Each crest starts a little closer to you than the last. So they arrive crowded together. The slow clock of the lamp works the other way, and loses.' };
    return { title: 'Two effects, one direction', body: 'Each crest starts farther away, and the lamp’s clock runs slow. Both stretch the wave. The dashed line is the first effect alone.' };
  },
});

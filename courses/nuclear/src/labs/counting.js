/** Signal and background. The learner splits a fixed time between the source and an empty bench, and sees how sure the answer is. */
import { netCount, repeats } from '@flux/subjects/physics/nuclear-counting.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, clamp, fmt, makeLab, span } from './make.js';

const { log10 } = Math;
const COUNT = 400;

export default makeLab({
  id: 'counting',
  exam: 'u4',
  title: 'Signal and background',
  hint: 'Drag the split between source and empty bench. Drag the total time on the lower bar.',
  scenarios: [
    { id: 'base', name: 'A weak source on a bench', set: { logS: log10(2), logB: log10(3), logT: log10(600), f: 0.3, seed: 1 } },
    { id: 'salt', name: 'Is this salt radioactive?', set: { logS: log10(0.1), logB: log10(0.5), logT: log10(600), f: 0.5, seed: 2 } },
    { id: 'strong', name: 'A strong source', set: { logS: log10(80), logB: log10(0.5), logT: log10(60), f: 0.5, seed: 3 } },
  ],
  sliders: [
    { key: 'logS', label: 'Source alone (counts a second)', min: -2, max: 3, step: 0.001, log: true },
    { key: 'logB', label: 'Background (counts a second)', min: -2, max: 2, step: 0.001, log: true },
    { key: 'logT', label: 'Time in all (s)', min: 1, max: 5, step: 0.001, log: true },
    { key: 'f', label: 'Share of it on the source', min: 0.05, max: 0.95, step: 0.005 },
  ],
  buttons: [{ key: 'again', label: 'Measure again', act(s) { s.seed = (s.seed % 60) + 1; } }],
  note: 'The gray bars are 400 repeats of the whole measurement. The curve is what the square-root rule expects.',
  compute: (s) => netCount({ S: 10 ** s.logS, B: 10 ** s.logB, T: 10 ** s.logT, f: s.f }),
  predictions: [
    { id: 'counting-four', scenario: 'base', ask: 'Count for four times as long, 40 minutes and not 10. By what factor does the uncertainty change?', apply(s) { s.logT = log10(2400); }, watch: [{ id: 's', label: 'Uncertainty of the rate', get: (c) => c.sigma }], mode: 'factor', factors: [0.25, 0.5, 1, 2], tol: 0.01, expect: { s: 0.5 }, why: 'Four times the counts scatter by only twice as much. Divide by four times the time, and the uncertainty is half. To halve it again takes another factor of four.' },
    { id: 'counting-background', scenario: 'base', ask: 'Put lead round the detector, so the background falls from 3 to 0.3 a second. What happens to the net rate, and to its uncertainty?', apply(s) { s.logB = log10(0.3); }, watch: [{ id: 'r', label: 'Net rate, on average', get: (c) => c.rate }, { id: 's', label: 'Uncertainty', get: (c) => c.sigma }], expect: { r: 'same', s: 'smaller' }, why: 'You take the background away either way, so the answer is the same on average. But you cannot take away its scatter. Less background means less scatter.' },
  ],
  draw(B, s, c) {
    const [a, b] = B.halves(B.small ? 0.5 : 0.42);
    const [x0, x1] = [a.x0 + 12, a.x1 - 12];
    const h = a.y1 - a.y0;
    // Two tubes that fill with counts, one for the source with its background, one for the background.
    const bar = { y: a.y0 + h * 0.6 };
    const cut = x0 + (x1 - x0) * s.f;
    const tall = h * 0.34;
    const base = a.y0 + h * 0.47;
    const most = Math.max(c.S + c.B, c.B);
    const wide = Math.min(56, (x1 - x0) * 0.2);
    const rates = [[x0 + (x1 - x0) * 0.27, c.S + c.B, c.S, 'source on'], [x0 + (x1 - x0) * 0.75, c.B, 0, 'empty bench']];
    for (const [x, rate, own, name] of rates) {
      const up = (v) => base - tall * (v / most);
      B.rect(x - wide / 2, base - tall, x + wide / 2, base, null, alpha(C.text, 0.35));
      if (!B.blind) {
        B.rect(x - wide / 2, up(rate - own), x + wide / 2, base, alpha(C.muted, 0.55));
        if (own) B.rect(x - wide / 2, up(rate), x + wide / 2, up(rate - own), alpha(C.teal, 0.6));
        const e = Math.sqrt(rate / (own ? c.tg : c.tb));
        B.line(x + wide / 2 + 8, up(rate + e), x + wide / 2 + 8, up(Math.max(0, rate - e)), C.yellow, 2);
      }
      B.say(name, x, base + 12, { color: C.text });
    }
    B.rect(x0, bar.y, cut, bar.y + 20, alpha(C.teal, 0.5));
    B.rect(cut, bar.y, x1, bar.y + 20, alpha(C.muted, 0.45));
    B.say(B.small ? 'how the time is split' : 'how the time is split between them', (x0 + x1) / 2, bar.y + 32, { size: 11 });
    const ty = a.y0 + h * 0.86;
    B.line(x0, ty, x1, ty, C.axis, 2);
    const at = x0 + ((x1 - x0) * (s.logT - 1)) / 4;
    B.line(x0, ty, at, ty, C.gold, 4);
    B.say(span(c.T), (x0 + x1) / 2, ty + 15, { color: C.gold, bold: true });
    if (B.blind) return;
    B.bead('f', cut, bar.y + 10, (t, x) => { t.f = clamp((x - x0) / (x1 - x0), 0.05, 0.95); });
    B.bead('T', at, ty, (t, x) => { t.logT = clamp(1 + (4 * (x - x0)) / (x1 - x0), 1, 5); });
    const list = repeats({ S: c.S, B: c.B, T: c.T, f: s.f }, COUNT, s.seed * 101);
    const reach = 4 * c.sigma;
    const [lo, hi] = [Math.min(-0.4 * c.sigma, c.S - reach), c.S + reach];
    const bins = 24;
    const step = (hi - lo) / bins;
    const n = new Array(bins).fill(0);
    for (const v of list) { const i = Math.floor((v - lo) / step); if (i >= 0 && i < bins) n[i]++; }
    const peak = (COUNT * step) / (c.sigma * Math.sqrt(2 * Math.PI));
    const P = B.chart(b, { lo, hi, label: 'Net counts a second' }, { lo: 0, hi: Math.max(peak, ...n) * 1.12, label: 'How often', text: () => '' }, { left: 26 });
    n.forEach((k, i) => { if (k) B.rect(P.X(lo + i * step) + 1, P.Y(k), P.X(lo + (i + 1) * step) - 1, P.box.y1, alpha(C.muted, 0.45)); });
    P.curve(Array.from({ length: 121 }, (_, i) => { const x = lo + ((hi - lo) * i) / 120; return [x, peak * Math.exp(-0.5 * ((x - c.S) / c.sigma) ** 2)]; }), { color: C.teal, width: 2.5 });
    P.up(c.S, alpha(C.teal, 0.8));
    if (lo < 0) { P.up(0, C.red); P.note('no source', 0, Math.max(peak, ...n) * 1.12, { dy: 8, dx: 32, color: C.red, size: 11, over: true }); }
  },
  law: () => [String.raw`r = \frac{G}{t_G} - \frac{K}{t_K}`, String.raw`\sigma_r = \sqrt{\frac{G}{t_G^2} + \frac{K}{t_K^2}}`],
  liveRows: (s, c) => kv('Counts with the source', fmt(c.G, 4)) + kv('Counts on the empty bench', fmt(c.K, 4)) + kv('Net rate', `${fmt(c.rate)} ± ${fmt(c.sigma, 2)} /s`) + kv('Away from zero by', `${fmt(c.sure)} σ`) + kv('Best share on the source', `${fmt(100 * c.best)}%`),
  readout: (s, c) => cells([['Net rate', `${fmt(c.rate)} /s`], ['Uncertainty', `${fmt(c.sigma)} /s`], ['Away from zero', `${fmt(c.sure)} σ`]]),
  coach(s, c) {
    if (c.sure < 2) return { title: 'You cannot tell', body: 'Chance alone often gives a result this far from zero. Count for longer, or cut the background. Do not count again and again and keep the run you like.' };
    if (c.sure < 3) return { title: 'Maybe', body: 'With no source there, chance gives a result this high somewhere between once in 40 tries and once in 700. That is a reason to go on counting.' };
    if (Math.abs(s.f - c.best) > 0.18) return { title: 'The time is badly split', body: `The source is there. But the same minutes would tell you more with ${fmt(100 * c.best, 2)}% of them on the source.` };
    return { title: 'A clear signal', body: 'The result is well away from zero. Each count is a surprise, but the scatter of many counts is not. It is the square root of the count.' };
  },
});

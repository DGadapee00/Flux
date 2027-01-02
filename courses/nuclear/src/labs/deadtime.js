/** Blind for a moment. After each count a detector sees nothing for a while. The learner drags that while, and the rate. */
import { deadTime } from '@flux/subjects/physics/nuclear-counting.js';
import { chances } from '@flux/subjects/physics/nuclear-decay.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, clamp, fmt, makeLab } from './make.js';

const { log10 } = Math;
const SEEN = 16;
/** Arrival times, in mean gaps. */
const hits = (() => { const r = chances(12); const out = []; let t = 0.5; while (t < SEEN) { out.push(t); t -= Math.log(1 - r()); } return out; })();
const time = (s) => (s < 9.995e-4 ? `${fmt(s * 1e6)} µs` : s < 1 ? `${fmt(s * 1e3)} ms` : `${fmt(s)} s`);

export default makeLab({
  id: 'deadtime',
  exam: 'u4',
  title: 'Blind for a moment',
  hint: 'Drag the edge of the first gray block to change the blind time. Drag the bead to change the rate.',
  scenarios: [
    { id: 'geiger', name: 'A Geiger counter near a hot source', set: { logn: log10(3000), logt: 2, kind: 'hold' } },
    { id: 'quiet', name: 'A Geiger counter on a quiet day', set: { logn: log10(20), logt: 2, kind: 'hold' } },
    { id: 'crystal', name: 'A crystal detector, 2 µs', set: { logn: log10(50000), logt: log10(2), kind: 'hold' } },
    { id: 'choke', name: 'A counter that chokes', set: { logn: log10(15000), logt: 2, kind: 'extend' } },
  ],
  menus: [{ key: 'kind', label: 'While it is blind', options: [['hold', 'it ignores what comes'], ['extend', 'each arrival starts the blind time again']] }],
  sliders: [
    { key: 'logn', label: 'True rate (each second)', min: 0, max: 6, step: 0.001, log: true },
    { key: 'logt', label: 'Blind time (µs)', min: 0, max: 3, step: 0.001, log: true },
  ],
  settle(s) { s.logn = Math.min(s.logn, 6 - s.logt + log10(5)); },
  compute: (s) => deadTime({ n: 10 ** s.logn, tau: 10 ** s.logt * 1e-6, kind: s.kind }),
  predictions: [
    { id: 'deadtime-most', scenario: 'geiger', ask: 'Raise the true rate from 3,000 to 30,000 a second, ten times as much. By what factor does the counted rate grow?', apply(s) { s.logn = log10(30000); }, watch: [{ id: 'm', label: 'Counted rate', get: (c) => c.m }], mode: 'factor', factors: [1, 3.25, 10, 30], tol: 0.01, expect: { m: 3.25 }, why: 'A counter that is blind for 100 µs after each count can never pass 10,000 a second. At 30,000 it is blind three quarters of the time.' },
    { id: 'deadtime-choke', scenario: 'choke', ask: 'Here each arrival starts the blind time again. Raise the true rate from 15,000 to 40,000 a second. What does the counter show?', apply(s) { s.logn = log10(40000); }, watch: [{ id: 'm', label: 'Counted rate', get: (c) => c.m }, { id: 'lost', label: 'Share lost', get: (c) => c.lost }], expect: { m: 'smaller', lost: 'bigger' }, why: 'The arrivals come so close together that the counter hardly ever wakes. The needle falls as the danger grows. Never trust a low reading near a strong source until you have backed away and checked.' },
  ],
  draw(B, s, c) {
    const [a, b] = B.halves(0.36, { stack: true });
    const P = B.chart(b, { lo: 0, hi: 5, label: 'True rate × blind time' }, { lo: 0, hi: 1.05, label: 'Counted rate × blind time', ticks: [0, 0.25, 0.5, 0.75, 1] });
    const { x0, x1 } = P.box;
    const y = a.y0 + (a.y1 - a.y0) * 0.62;
    const tall = Math.min(34, (a.y1 - a.y0) * 0.26);
    const X = (t) => x0 + ((x1 - x0) * t) / SEEN;
    B.line(x0, y, x1, y, C.axis, 2);
    B.say(B.blind || B.small ? 'arrivals, one after another' : `arrivals, one after another: ${time(SEEN / c.n)} of them`, x0, a.y0 + 12, { align: 'left' });
    let until = -1;
    let got = 0;
    let first = true;
    for (const t of hits) {
      const free = t >= until;
      if (!B.blind && (free || s.kind === 'extend')) { const end = Math.min(SEEN, t + c.x); B.rect(X(Math.max(t, free ? t : until)), y - tall, X(end), y, alpha(C.muted, 0.35)); until = t + c.x; }
      if (free) got++;
      B.line(X(t), y, X(t), y - tall - 8, B.blind ? C.teal : free ? C.teal : alpha(C.red, 0.9), free ? 3 : 1.5);
      if (!B.blind && first) { const edge = Math.min(X(t + c.x), x1); B.line(edge, y - tall, edge, y + 6, C.yellow, 3); B.grip('tau', edge, y - tall / 2, (q, x) => { q.logt = clamp(log10((((Math.max(x, X(t) + 2) - X(t)) / (X(1) - X(0))) / 10 ** q.logn) * 1e6), 0, 3); }, 24); first = false; }
    }
    if (B.blind) return;
    B.say(`${got} counted, ${hits.length - got} missed`, x1, y + 16, { align: 'right', color: C.text, bold: true });
    const xs = Array.from({ length: 101 }, (_, i) => i / 20);
    P.curve([[0, 0], [1.05, 1.05]], { color: alpha(C.text, 0.4), width: 1.5, dash: [4, 4] });
    P.curve(xs.map((x) => [x, x / (1 + x)]), { color: s.kind === 'hold' ? C.teal : alpha(C.teal, 0.35), width: s.kind === 'hold' ? 2.5 : 1.5 });
    P.curve(xs.map((x) => [x, x * Math.exp(-x)]), { color: s.kind === 'extend' ? C.pink : alpha(C.pink, 0.35), width: s.kind === 'extend' ? 2.5 : 1.5 });
    if (!B.small) P.note('if it never went blind', 1.05, 1, { dx: 10, dy: 6, align: 'left', size: 11 });
    P.bead('n', c.x, c.m * c.tau, (q, x) => { q.logn = clamp(log10(Math.max(1e-3, x) / (10 ** q.logt * 1e-6)), 0, 6); });
  },
  law: () => [String.raw`m = \frac{n}{1+n\tau}`, String.raw`m = n\,e^{-n\tau}\ \text{if each restarts it}`],
  liveRows: (s, c) => kv('True rate', `${fmt(c.n)} /s`) + kv('Counted', `${fmt(c.m)} /s`) + kv('Blind time', time(c.tau)) + kv('Blind', `${fmt(100 * c.blind)}% of the time`) + kv('Most it can ever show', `${fmt(c.most)} /s`),
  readout: (s, c) => cells([['True rate', `${fmt(c.n)} /s`], ['Counted', `${fmt(c.m)} /s`], ['Missed', `${fmt(100 * c.lost)}%`]]),
  coach(s, c) {
    if (c.lost < 0.02) return { title: 'Nothing to correct', body: 'The gaps between arrivals are far longer than the blind time. Hardly any are missed.' };
    if (s.kind === 'extend' && c.x > 1) return { title: 'Past the peak', body: 'More radiation now gives a lower reading. Two quite different rates give the same number on the dial.' };
    if (c.x > 2) return { title: 'Near the ceiling', body: 'The counter fires as fast as it can. A large change in the source now makes only a small change in the reading.' };
    return { title: 'Some are missed', body: 'The red arrivals came while the counter was blind. You can put them back: divide the counted rate by the share of time it was awake.' };
  },
});

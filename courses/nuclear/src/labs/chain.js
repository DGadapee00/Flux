/** Parent and daughter. A generator makes a short-lived daughter. The learner drags time, and drags when it was last milked. */
import { HOUR, twoStep, twoStepNumeric } from '@flux/subjects/physics/nuclear-decay.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, clamp, fmt, makeLab, span } from './make.js';

const { log10, max, min } = Math;
const hours = (h) => span(h * HOUR);
const MOST = 10;
/** A share as a percent. Next to nothing is called that. */
const part = (x) => (x > 0 && x < 1e-4 ? 'under 0.01%' : `${fmt(100 * x)}%`);

export default makeLab({
  id: 'chain',
  exam: 'u2',
  title: 'Parent and daughter',
  hint: 'Drag the bead through time. Drag the flag to choose when the daughter was last taken out.',
  scenarios: [
    { id: 'moly', name: 'The hospital’s technetium generator', set: { logP: log10(65.93), logD: log10(6.007), x: 4, m: 0, a: 'molybdenum-99', b: 'technetium-99m' } },
    { id: 'milked', name: 'The generator, milked after a day', set: { logP: log10(65.93), logD: log10(6.007), x: 6, m: 4, a: 'molybdenum-99', b: 'technetium-99m' } },
    { id: 'strontium', name: 'Strontium-90 and yttrium-90', set: { logP: 5.404, logD: log10(64.05), x: 3, m: 0, a: 'strontium-90', b: 'yttrium-90' } },
    { id: 'lead', name: 'Short parent, long daughter', set: { logP: 0, logD: 1, x: 1, m: 0, a: 'the parent', b: 'the daughter' } },
  ],
  sliders: [
    { key: 'logP', label: 'Parent’s half-life (hours)', min: -1, max: 5.5, step: 0.001, log: true },
    { key: 'logD', label: 'Daughter’s half-life (hours)', min: -1, max: 2.5, step: 0.001, log: true },
    { key: 'x', label: 'Time, in daughter half-lives', min: 0, max: MOST, step: 0.01 },
    { key: 'm', label: 'Last milked at', min: 0, max: MOST, step: 0.01 },
  ],
  settle(s) { if (s.m > s.x) s.m = s.x; },
  compute(s) {
    const T1 = 10 ** s.logP;
    let T2 = 10 ** s.logD;
    if (Math.abs(T2 / T1 - 1) < 1e-4) T2 = T1 * 1.0001;
    const q = { T1, T2, t: s.x * T2, since: s.m * T2 };
    const c = twoStep(q);
    const n = twoStepNumeric(q, 600);
    const start = c.a;
    return { ...c, T1, T2, t: q.t, one: c.A1 / start, two: c.A2 / start, at: (x) => { const r = twoStep({ ...q, t: x * T2 }); return [r.A1 / start, r.A2 / start]; }, ratio: c.A2 / c.A1, best: (c.peak - q.since) / T2, gap: max(Math.abs(c.N1 - n.N1), Math.abs(c.N2 - n.N2)) / max(1e-3, c.N1, c.N2) };
  },
  predictions: [
    { id: 'chain-milk', scenario: 'moly', ask: 'The daughter was last taken out at the start. Take it out again just now, at 4 half-lives. What is the daughter’s activity now?', apply(s) { s.m = 4; }, watch: [{ id: 'A2', label: 'Daughter’s activity', get: (c) => c.two }, { id: 'A1', label: 'Parent’s activity', get: (c) => c.one }], expect: { A2: 'smaller', A1: 'same' }, why: 'Milking washes out the daughter and leaves the parent on the column. The parent then makes more, and a day later there is another dose.' },
    { id: 'chain-long', scenario: 'moly', ask: 'Give the parent a half-life of 20,000 hours instead of 66. After the same 4 daughter half-lives, how does the daughter’s activity compare with the parent’s?', apply(s) { s.logP = 4.301; }, watch: [{ id: 'r', label: 'Daughter’s ÷ parent’s activity', get: (c) => c.ratio }], expect: { r: 'smaller' }, why: 'With a parent that hardly fades, the daughter climbs toward the same activity from below and never passes it. A parent that fades on the way lets the daughter run a little ahead.' },
  ],
  draw(B, s, c) {
    const [a, b] = B.halves(B.small ? 0.4 : 0.42);
    const [w, h] = [a.x1 - a.x0, a.y1 - a.y0];
    const jar = min(w * 0.3, 110);
    const tall = h - 74;
    const top = a.y0 + 40;
    const full = B.blind ? [1, 0] : [c.one, c.two];
    const X = [a.x0 + w * 0.27, a.x0 + w * 0.75];
    const ink = [C.pink, C.teal];
    X.forEach((x, k) => {
      const y = top + tall * (1 - clamp(full[k], 0, 1.12) / 1.12);
      B.rect(x - jar / 2, y, x + jar / 2, top + tall, alpha(ink[k], 0.45));
      B.path([[x - jar / 2, top], [x - jar / 2, top + tall], [x + jar / 2, top + tall], [x + jar / 2, top]], { color: C.text, width: 2 });
      B.say(k ? 'daughter' : 'parent', x, top + tall + 16, { color: ink[k], bold: true });
      if (!B.blind) B.say(`${part(full[k])}`, x, top - 14, { color: C.text });
    });
    B.arrow(X[0] + jar / 2 + 4, top + tall * 0.5, X[1] - jar / 2 - 4, top + tall * 0.5, C.muted, 3);
    if (!B.small) B.say('level in each jar: its activity', a.x0 + w / 2, a.y0 + 10);
    if (B.blind) return;
    const P = B.chart(b, { lo: 0, hi: MOST, label: 'Time, daughter half-lives' }, { lo: 0, hi: 1.1, label: 'Activity', text: (v) => `${Math.round(v * 100)}%`, ticks: [0, 0.25, 0.5, 0.75, 1] });
    const xs = Array.from({ length: 201 }, (_, i) => (i * MOST) / 200);
    P.curve(xs.map((x) => [x, c.at(x)[0]]), { color: C.pink, width: 2.5 });
    P.curve(xs.filter((x) => x >= s.m).map((x) => [x, c.at(x)[1]]), { color: C.teal, width: 2.5 });
    // The flag: when the daughter was last washed out.
    const [fx, fy] = [P.X(s.m), P.box.y1];
    B.line(fx, fy, fx, fy - 34, C.gold, 2);
    B.path([[fx, fy - 34], [fx + 18, fy - 28], [fx, fy - 21]], { color: null, fill: C.gold, close: true });
    B.grip('flag', fx + 6, fy - 24, (t, x) => { t.m = clamp(P.X.invert(x), 0, t.x); }, 28);
    P.up(s.x, alpha(C.yellow, 0.5));
    P.bead('time', s.x, c.two, (t, x) => { t.x = x; });
  },
  law: () => [String.raw`\frac{dN_2}{dt} = \lambda_1N_1 - \lambda_2N_2`, String.raw`\frac{A_2}{A_1}\to\frac{\lambda_2}{\lambda_2-\lambda_1}`],
  liveRows: (s, c) => kv('Time', hours(c.t)) + kv('Since the last milking', hours(c.t - s.m * c.T2)) + kv('Daughter ÷ parent', fmt(c.ratio)) + kv('Most daughter after', hours(c.best * c.T2)),
  readout: (s, c) => cells([['Time', hours(c.t)], ['Parent', `${part(c.one)}`], ['Daughter', `${part(c.two)}`], ['Daughter ÷ parent', fmt(c.ratio)]]),
  coach(s, c) {
    const r = c.T1 / c.T2;
    if (s.x - s.m < 0.3) return { title: 'Freshly milked', body: 'The daughter has been washed out. The parent is still making it at the same rate, so it starts to fill again at once.' };
    if (r < 1) return { title: 'The parent runs out first', body: 'The daughter piles up, the parent is soon gone, and then the daughter decays at its own pace. The two never settle to a fixed ratio.' };
    if (r > 50) return { title: 'In step: secular equilibrium', body: 'The parent hardly fades. The daughter grows until it decays as fast as it is made, and then the two activities are equal. A rock with uranium in it holds fourteen nuclides in step like this.' };
    return { title: 'A daughter on demand', body: 'The daughter catches up and then fades with the parent, a little ahead of it. Milk it, wait about a day, and milk it again. A hospital gets a week of scans from one delivery.' };
  },
});

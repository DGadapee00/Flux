/** Step back. A person stands near a source. The learner drags the person, and the lead between them. */
import { SOURCES, doseRate } from '@flux/subjects/physics/nuclear-counting.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, clamp, fmt, makeLab, span } from './make.js';

const { log10 } = Math;
const FAR = 5;
/** Natural background, world average: 2.4 mSv a year, in µSv an hour. */
const NATURAL = 2400 / 8766;
/** Micrograys, or microsieverts for gammas, in a unit that fits. */
const big = (u) => (u >= 1e6 ? `${fmt(u / 1e6)} Sv` : u >= 1000 ? `${fmt(u / 1000)} mSv` : `${fmt(u)} µSv`);

export default makeLab({
  id: 'dose',
  exam: 'u4',
  title: 'Step back',
  hint: 'Drag the person away from the source. Drag the edge of the lead to thicken it.',
  scenarios: [
    { id: 'class', name: 'A cesium source on a teacher’s bench', set: { key: 'Cs-137', logA: log10(0.4), r: 0.5, x: 0, h: 1 } },
    { id: 'scan', name: 'Beside a patient after a bone scan', set: { key: 'Tc-99m', logA: log10(600), r: 1, x: 0, h: 1 } },
    { id: 'thyroid', name: 'Beside a patient treated with iodine', set: { key: 'I-131', logA: log10(3700), r: 1, x: 0, h: 8 } },
    { id: 'weld', name: 'A cobalt source that X-rays welds', set: { key: 'Co-60', logA: 6, r: 3, x: 4, h: 0.1 } },
  ],
  menus: [{ key: 'key', label: 'Source', options: Object.entries(SOURCES).map(([k, o]) => [k, o.name]) }],
  sliders: [
    { key: 'logA', label: 'Activity (MBq)', min: -1, max: 6, step: 0.001, log: true },
    { key: 'r', label: 'Distance (m)', min: 0.2, max: 5, step: 0.01 },
    { key: 'x', label: 'Lead (cm)', min: 0, max: 6, step: 0.01 },
    { key: 'h', label: 'Time there (hours)', min: 0.1, max: 12, step: 0.1 },
  ],
  note: 'This counts gammas that come straight from a small source. A patient’s own body would stop some of them. For gammas a gray and a sievert are the same size.',
  compute(s) { const d = doseRate({ key: s.key, A: 10 ** s.logA, r: s.r, x: s.x }); return { ...d, dose: d.rate * s.h, year: 1000 / d.rate }; },
  predictions: [
    { id: 'dose-double', scenario: 'scan', ask: 'Stand 2 m from the patient, not 1 m. By what factor does the dose rate change?', apply(s) { s.r = 2; }, watch: [{ id: 'd', label: 'Dose rate', get: (c) => c.rate }], mode: 'factor', factors: [1, 0.5, 0.25, 0.1], expect: { d: 0.25 }, why: 'The same photons are spread over a sphere twice as wide. Its area is four times as large, so a quarter as many hit you.' },
    { id: 'dose-lead', scenario: 'weld', ask: 'You stand 3 m from the cobalt, behind 4 cm of lead. Leave the lead out and stand 5 m away. What happens to the dose rate?', apply(s) { s.x = 0; s.r = 5; }, watch: [{ id: 'd', label: 'Dose rate', get: (c) => c.rate }], expect: { d: 'bigger' }, why: 'Going from 3 m to 5 m divides the rate by 2.8. But 4 cm of lead is four half-layers for cobalt, which divides it by about 14. Here the lead did more.' },
  ],
  draw(B, s, c) {
    const [a, b] = B.halves(B.small ? 0.46 : 0.45, { stack: true });
    const P = B.chart(b, { lo: 0, hi: FAR, label: 'Distance, m' }, { lo: 0, hi: 1.08, label: 'Dose rate, next to that at half a meter', ticks: [0, 0.25, 0.5, 0.75, 1] });
    const { x0 } = P.box;
    const floor = a.y1 - 8;
    const h = floor - a.y0;
    const sx = x0 + 2;
    const sy = a.y0 + h * 0.48;
    const px = P.X(s.r);
    B.line(a.x0 + 2, floor, a.x1 - 2, floor, C.axis, 2);
    // Rays spread out, and thin when there is lead in the way.
    const shown = B.blind ? 1 : clamp(c.through ** 0.35, 0.05, 1);
    for (let i = -6; i <= 6; i++) { const t = i * 0.13; const room = t > 0 ? (floor - sy) / Math.sin(t) : t < 0 ? (sy - a.y0) / -Math.sin(t) : Infinity; const L = Math.min(P.box.x1 - sx, room); B.line(sx, sy, sx + L * Math.cos(t), sy + L * Math.sin(t), alpha(C.yellow, 0.34 * shown), 1.2); }
    const scale = (x1) => (x1 / 6) * (B.small ? 34 : 60);
    const face = sx + 12;
    const edge = face + scale(s.x);
    if (s.x > 0) { B.rect(face, a.y0 + 18, edge, floor, C.purple); }
    B.rect(sx - 7, sy - 7, sx + 7, sy + 7, C.red);
    B.line(sx, sy + 7, sx, floor, C.dim, 3);
    B.say(SOURCES[s.key].name, a.x0 + 4, a.y0 + 8, { align: 'left', color: C.red, bold: true });
    // The person.
    const k = h * 0.8;
    const top = floor - k;
    B.dot(px, top + k * 0.1, k * 0.1, C.text);
    B.path([[px - k * 0.13, top + k * 0.24], [px + k * 0.13, top + k * 0.24], [px + k * 0.1, top + k * 0.6], [px - k * 0.1, top + k * 0.6]], { color: null, fill: C.text, close: true });
    B.line(px - k * 0.05, top + k * 0.58, px - k * 0.06, floor, C.text, Math.max(3, k * 0.06));
    B.line(px + k * 0.05, top + k * 0.58, px + k * 0.06, floor, C.text, Math.max(3, k * 0.06));
    if (B.blind) return;
    B.line(edge, a.y0 + 18, edge, floor, C.yellow, 3);
    B.say(s.x > 0 ? `${fmt(s.x)} cm of lead` : 'no lead', Math.max(edge + 6, a.x0 + (B.small ? 104 : 120)), a.y0 + 8, { align: 'left', color: C.purple, bold: true });
    B.edge('lead', edge, a.y0 + 18, edge, floor, (t, x) => { t.x = clamp(((x - face) / (B.small ? 34 : 60)) * 6, 0, 6); }, 20);
    B.bead('r', px, top + k * 0.42, (t, x) => { t.r = clamp(P.X.invert(x), 0.2, 5); });
    const f = (r) => 0.25 / (r * r);
    P.curve(Array.from({ length: 141 }, (_, i) => { const r = 0.45 + (i * (FAR - 0.45)) / 140; return [r, f(r)]; }), { color: C.teal, width: 2.5 });
    P.dot(Math.max(s.r, 0.49), Math.min(1.04, f(s.r)), 6, C.yellow);
    P.note(`${big(c.rate)} an hour`, Math.max(s.r, 0.5), Math.min(B.small ? 0.82 : 1, f(s.r)), { dx: 14, dy: B.small && f(s.r) > 0.82 ? 0 : -14, align: 'left', color: C.yellow, bold: true, over: true });
  },
  law: () => [String.raw`\dot D = \frac{\Gamma A}{r^2}\,e^{-\mu x}`, String.raw`D = \dot D\,t`],
  liveRows: (s, c) => kv('With no lead', `${big(c.open)} an hour`) + kv('Lead lets through', `${fmt(100 * c.through)}%`) + kv('Dose rate', `${big(c.rate)} an hour`) + kv('Next to natural background', `${fmt(c.rate / NATURAL)} times`) + kv('1 mSv would take', span(c.year * 3600)),
  readout: (s, c) => cells([['Dose rate', `${big(c.rate)}/h`], ['Time', span(s.h * 3600)], ['Dose', big(c.dose)]]),
  coach(s, c) {
    if (c.dose > 1e5) return { title: 'This would be an emergency', body: 'Over 100 mSv, the added risk of cancer can be measured in large groups. Above about 1 Sv at once, a person falls ill. Get out, then think.' };
    if (c.dose > 1000) return { title: 'Over the public limit', body: 'The limit for the public is 1 mSv a year above nature, not counting medicine. Three things bring it down: less time, more distance, more lead.' };
    if (c.rate < NATURAL) return { title: 'Lost in the background', body: 'Rock, radon and the sky give you about 0.27 µSv an hour all your life. This source adds less than that.' };
    return { title: 'Distance is the cheapest shield', body: 'The first step back does the most. From half a meter to one meter the rate falls by four. Tongs are safer than gloves.' };
  },
});

/** Through the wall. An alpha sits in a well behind the electric push. The learner raises its energy and watches the half-life fall. */
import { ALPHAS, alphaDecay } from '@flux/subjects/physics/nuclear-decay.js';
import { E2 } from '@flux/subjects/physics/nuclear-nucleus.js';
import { nuclide, pretty } from '@flux/subjects/physics/nuclear-masses.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, clamp, fmt, makeLab, span } from './make.js';

const OF = Object.fromEntries(ALPHAS.map((a) => [a.key, a]));
const q3 = (x) => Number(x.toFixed(2));
const set = (id) => ({ id, Q: q3(OF[id].Q) });
const YEAR = 3.15576e7;
const MARKS = [[1e-6, '1 µs'], [1, '1 s'], [YEAR, '1 year'], [1e9 * YEAR, '10⁹ years'], [1e18 * YEAR, '10¹⁸ years']];

export default makeLab({
  id: 'alpha',
  exam: 'u2',
  title: 'Through the wall',
  hint: 'Drag the alpha’s energy up or down. Watch the wall get thinner and the half-life fall.',
  scenarios: [
    { id: 'radium', name: 'Radium-226', set: set('Ra-226') },
    { id: 'uranium', name: 'Uranium-238', set: set('U-238') },
    { id: 'radon', name: 'Radon-222', set: set('Rn-222') },
    { id: 'fast', name: 'Polonium-212, gone in a flash', set: set('Po-212') },
    { id: 'slow', name: 'Polonium-210, slower than it should be', set: set('Po-210') },
  ],
  menus: [{ key: 'id', label: 'Nucleus', options: ALPHAS.map((a) => [a.key, `${nuclide(a.key).name}-${nuclide(a.key).A}`]) }],
  sliders: [{ key: 'Q', label: 'Energy released, Q (MeV)', min: 4, max: 9.2, step: 0.01 }],
  note: 'The radius is 1.2 fm × (A^⅓ + 4^⅓), and the alpha is taken as already made. The line is this model. The dots are measured.',
  settle(s, key) { if (key === 'id') s.Q = q3(OF[s.id].Q); },
  compute(s) { const o = OF[s.id]; return { ...o, ...alphaDecay({ Z: o.Z, A: o.A, Q: s.Q }), Q: s.Q, real: Math.abs(s.Q - q3(o.Q)) < 0.006 }; },
  predictions: [
    { id: 'alpha-up', scenario: 'radium', ask: 'Raise the alpha’s energy from 4.87 to 5.87 MeV, one fifth more. What happens to the half-life?', apply(s) { s.Q = 5.87; }, watch: [{ id: 'half', label: 'Half-life', get: (c) => c.half }], mode: 'factor', factors: [0.8, 0.5, 0.01, 1e-6], tol: 1.5, expect: { half: 1e-6 }, why: 'The chance to get through goes as e to a large negative number. One more MeV makes that number smaller by 13 or so, and e to the 13 is about half a million.' },
    { id: 'alpha-wall', scenario: 'radium', ask: 'Raise the energy to 6 MeV. What happens to the distance at which the alpha comes out of the wall?', apply(s) { s.Q = 6; }, watch: [{ id: 'out', label: 'Outer edge of the wall', get: (c) => c.out }, { id: 'height', label: 'Top of the wall', get: (c) => c.height }], expect: { out: 'smaller', height: 'same' }, why: 'The wall ends where the electric energy has fallen to Q. A higher Q meets the slope closer in. The top of the wall depends only on charge and radius.' },
  ],
  draw(B, s, c) {
    const [a, b] = B.halves(B.small ? 0.52 : 0.52);
    const P = B.chart(a, { lo: 0, hi: 80, label: 'Distance, fm', ticks: [0, 20, 40, 60, 80], ...(B.blind ? { text: () => '' } : {}) }, { lo: -12, hi: 32, label: 'Energy, MeV', ticks: [0, 10, 20, 30], ...(B.blind ? { text: () => '' } : {}) });
    const V = (r) => (r < c.R ? -12 : (2 * c.Z * E2) / r);
    const wall = [[c.R, c.height], ...Array.from({ length: 120 }, (_, i) => { const r = c.R + ((80 - c.R) * (i + 1)) / 120; return [r, V(r)]; })];
    if (!B.blind) P.area([...wall.filter(([r]) => r <= c.out)].map(([r, v]) => [r, v]), alpha(C.red, 0.12));
    P.curve([[0, -11.6], [c.R, -11.6], ...wall], { color: C.text, width: 2.5 });
    const y = s.Q;
    P.curve([[0, y], [80, y]], { color: alpha(C.yellow, 0.6), width: 1.5, dash: [5, 4] });
    if (!B.blind) {
      // The wave: full inside, dying through the wall, a trace outside. The drop is drawn on a gentle scale.
      const last = 0.14 + 0.5 * Math.exp(-c.G / 40);
      const wave = Array.from({ length: 321 }, (_, i) => {
        const r = i / 4;
        if (r < c.R) return [r, y + 4 * Math.sin((r / c.R) * 4.5 * Math.PI)];
        if (r < c.out) return [r, y + 4 * last ** ((r - c.R) / (c.out - c.R))];
        return [r, y + 4 * last * Math.cos((r - c.out) * 0.75)];
      });
      P.curve(wave, { color: C.teal, width: 2 });
      if (c.out < 74) { P.up(c.out, alpha(C.red, 0.5)); }
      if (!B.small) P.note('the electric wall', (c.R + c.out) / 2 + 8, 24, { align: 'left', color: C.red });
    }
    P.bead('Q', B.small ? 70 : 72, y, (t, x, v) => { t.Q = clamp(v, 4, 9.2); });
    B.say(pretty(s.id), P.box.x1 - 4, P.box.y0 + 8, { align: 'right', color: C.text, bold: true, size: 15 });
    if (B.blind) return;
    const G = B.chart(b, { lo: 4, hi: 9.2, label: 'Q, MeV', ticks: [4, 5, 6, 7, 8, 9] }, { lo: 1e-9, hi: 1e27, log: true, label: 'Half-life', ticks: MARKS.map(([v]) => v), text: (v) => MARKS.find(([m]) => m === v)?.[1] ?? '' });
    G.curve(Array.from({ length: 80 }, (_, i) => { const Q = 4 + (i * 5.2) / 79; return [Q, alphaDecay({ Z: c.Z, A: c.A, Q }).half]; }), { color: alpha(C.teal, 0.8), width: 2 });
    for (const o of ALPHAS) G.dot(o.Q, o.measured, o.key === s.id ? 5 : 3, o.key === s.id ? C.pink : alpha(C.pink, 0.6));
    G.bead('half', s.Q, c.half, (t, Q) => { t.Q = Q; });
  },
  law: () => [String.raw`P = e^{-G}`, String.raw`G = \frac{2}{\hbar}\int_R^{b}\!\sqrt{2m\,(V-Q)}\;dr`],
  liveRows: (s, c) => kv('Top of the wall', `${fmt(c.height)} MeV`) + kv('Wall, from and to', `${fmt(c.R)} to ${fmt(c.out)} fm`) + kv('Exponent G', fmt(c.G)) + kv('Chance at each try', fmt(c.pass)) + kv('Tries each second', fmt(c.hits)),
  readout: (s, c) => cells([['Q', `${fmt(s.Q)} MeV`], ['Chance at each try', fmt(c.pass)], ['Half-life, model', span(c.half)], ...(c.real ? [['Measured', span(c.measured)]] : [])]),
  coach(s, c) {
    if (!c.real) return { title: 'A small push, a huge change', body: 'Energy sits under a square root, and that root sits in an exponent. So half-lives run from under a microsecond to ten billion years while the energy only doubles.' };
    if (s.id === 'Po-210') return { title: 'The model is a hundred times too fast', body: 'Polonium-210 has 126 neutrons, a magic number. Its pieces are so well settled that an alpha rarely forms. The model takes it as already made.' };
    return { title: 'It should not get out', body: `The alpha has ${fmt(s.Q)} MeV and the wall is ${fmt(c.height)} MeV high. It never goes over. It knocks ${fmt(c.hits)} times a second, and once in a long while it is found outside.` };
  },
});

/** Build a particle from quarks. Three of them, or a quark and an antiquark. */
import { hadron } from '@flux/subjects/physics/modern-nuclei.js';
import { lab } from './kit.js';
import { C, alpha, amount, ball, bead, clamp, graph, halves, path, ring, small, words } from './paint.js';

const at = (kind, a, b, c = 'd') => ({ kind, a, b, c });
const ORDER = ['u', 'd', 's'];
const TONE = { u: C.yellow, d: C.blue, s: C.pink };
const FLAVOR = [['u', 'up'], ['d', 'down'], ['s', 'strange']];
const sign = (q) => (q > 0 ? `+${q}` : q < 0 ? `−${-q}` : '0');
const third = { u: '+⅔', d: '−⅓', s: '−⅓' };
const anti = { u: '−⅔', d: '+⅓', s: '+⅓' };
export default lab({
  id: 'quarks', exam: 'u8', title: 'Three kinds of quark',
  hint: 'Drag a quark up or down to change its kind: up, down or strange.',
  note: 'Masses are measured ones, for the lightest particle of each kind. For two quarks, the second one is an antiquark.',
  controls: [
    { key: 'kind', label: 'Build', options: [['baryon', 'a baryon: three quarks'], ['meson', 'a meson: quark and antiquark']] },
    { key: 'a', label: 'First quark', options: FLAVOR },
    { key: 'b', label: 'Second (an antiquark in a meson)', options: FLAVOR },
    { key: 'c', label: 'Third (baryons only)', options: FLAVOR },
  ],
  scenarios: [
    { id: 'proton', name: 'Two up and one down', v: at('baryon', 'u', 'u', 'd') },
    { id: 'neutron', name: 'One up and two down', v: at('baryon', 'u', 'd', 'd') },
    { id: 'omega', name: 'Three strange quarks', v: at('baryon', 's', 's', 's') },
    { id: 'pion', name: 'Up and anti-down', v: at('meson', 'u', 'd') },
    { id: 'kaon', name: 'Up and anti-strange', v: at('meson', 'u', 's') },
  ],
  compute: hadron,
  gap: 1e-9,
  predictions: [
    { id: 'quarks-0', scenario: 'proton', ask: 'In two up and one down, turn one up quark into a down quark. What happens to the charge?', apply(s) { s.b = 'd'; }, watch: [{ id: 'q', label: 'Charge', get: (c) => c.Q }], expect: { q: 'smaller' }, why: 'Up has +⅔ and down has −⅓. So the charge drops by one whole unit, from +1 to 0. Beta decay does this step, or the reverse.' },
    { id: 'quarks-1', scenario: 'neutron', ask: 'In one up and two down, turn one down quark into a strange one. What happens to the charge?', apply(s) { s.c = 's'; }, watch: [{ id: 'q', label: 'Charge', get: (c) => c.Q }], expect: { q: 'same' }, why: 'Down and strange both have −⅓. What changes is the mass: the strange quark is heavier.' },
  ],
  draw({ B, ctx, free, s, c, blind, hold }) {
    const [left, right] = halves(free, 0.55);
    const keys = s.kind === 'baryon' ? ['a', 'b', 'c'] : ['a', 'b'];
    const phone = small(free);
    const r = Math.min(phone ? 15 : 24, (left.y1 - left.y0) / 9);
    const x0 = left.x0 + (phone ? 20 : 60); const x1 = left.x1 - 8;
    const Y = (f) => left.y0 + 34 + ((ORDER.indexOf(f) + 0.5) / 3) * (left.y1 - left.y0 - 42);
    const X = (i) => x0 + ((i + 0.5) / keys.length) * (x1 - x0);
    for (const [f, name] of FLAVOR) { path(ctx, [[x0, Y(f)], [x1, Y(f)]], { color: alpha(TONE[f], 0.25), width: 2 }); words(ctx, phone ? f : name, x0 - 8, Y(f), { align: 'right', color: TONE[f] }); }
    // The bag: a loop round the quarks that are in it.
    for (let i = 0; i + 1 < keys.length; i++) path(ctx, [[X(i), Y(s[keys[i]])], [X(i + 1), Y(s[keys[i + 1]])]], { color: alpha(C.text, 0.35), width: 3, dash: [2, 5] });
    keys.forEach((key, i) => {
      const f = s[key]; const bar = s.kind === 'meson' && i === 1;
      const [x, y] = [X(i), Y(f)];
      ball(ctx, x, y, r, bar ? '#17181d' : TONE[f], { edge: TONE[f] }); ring(ctx, x, y, r + 4, alpha(C.yellow, 0.5));
      const ink = bar ? TONE[f] : '#101114';
      words(ctx, f, x, y - r * 0.28, { color: ink, bold: true, size: phone ? 12 : 16 });
      if (bar) path(ctx, [[x - 5, y - r * 0.28 - (phone ? 7 : 9)], [x + 5, y - r * 0.28 - (phone ? 7 : 9)]], { color: ink, width: 1.8 });
      words(ctx, (bar ? anti : third)[f], x, y + r * 0.5, { color: ink, size: phone ? 9 : 12 });
      hold(key, x, y, (st, px, py) => { st[key] = ORDER[clamp(Math.floor(((py - left.y0 - 34) / (left.y1 - left.y0 - 42)) * 3), 0, 2)]; }, r + 10);
    });
    words(ctx, blind ? 'what is it?' : `${c.name}, charge ${sign(c.Q)}`, (left.x0 + left.x1) / 2, left.y0 + 10, { color: C.text, bold: true, size: phone ? 12 : 15, edge: true });
    const P = graph(B, right, [-2, 3], [-3.5, 1.5], { xl: 'charge', yl: 'strangeness', xf: (v) => (Number.isInteger(v) ? sign(v) : ''), yf: (v) => (Number.isInteger(v) ? sign(v) : '') });
    const all = {};
    for (const a of ORDER) for (const b of ORDER) for (const d of s.kind === 'baryon' ? ORDER : ['u']) { const h = hadron({ kind: s.kind, a, b, c: d }); all[`${h.Q},${h.S}`] = h; }
    for (const h of Object.values(all)) ball(ctx, P.X(h.Q), P.Y(h.S), 4, alpha(C.muted, 0.7));
    if (blind) return;
    ball(ctx, P.X(c.Q), P.Y(c.S), 7, C.green, { glow: 8 });
    words(ctx, c.name, P.X(c.Q) + 12, P.Y(c.S) - 12, { color: C.green, bold: true, align: 'left', edge: true });
  },
  law: () => [String.raw`\text{up: }+\tfrac23e\qquad\text{down, strange: }-\tfrac13e`, String.raw`\text{baryon: }qqq\qquad\text{meson: }q\bar q`],
  rows: (s, c) => [['Particle', c.name], ['Charge', sign(c.Q)], ['Strangeness', sign(c.S)], ['Baryon number', String(c.B)], ['Mass', `${amount(c.mass, 4)} MeV`]],
  cells: (s, c) => [['Particle', c.name], ['Charge', sign(c.Q)], ['Strangeness', sign(c.S)], ['Mass', `${amount(c.mass, 4)} MeV`]],
  coach(s, c) {
    if (c.name === 'proton') return { title: 'The one that lasts', body: 'The proton is the lightest baryon. There is nothing lighter for it to turn into. So far nobody has seen one decay.' };
    if (c.name === 'neutron') return { title: 'Slightly too heavy', body: 'Alone, a neutron lasts about 15 minutes. A down quark turns into an up quark, and an electron and an antineutrino fly off.' };
    if (c.S !== 0) return { title: 'Strange, and slow to go', body: 'The strong force cannot change the kind of a quark. Only the weak force can. So most strange particles live far longer than one would expect.' };
    return { title: 'Whole charges only', body: 'Quarks have thirds of a charge. But three quarks, or a quark and an antiquark, always add up to a whole number.' };
  },
});

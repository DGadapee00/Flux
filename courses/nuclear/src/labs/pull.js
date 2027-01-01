/** Pull one out. The learner lifts the top neutron out of its well, and walks along a chain of isotopes. */
import { bindingOf, has, keyOf, neutronSeparation, nuclide, pretty, SYMBOLS } from '@flux/subjects/physics/nuclear-masses.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, clamp, fmt, makeLab } from './make.js';

const ELEMENTS = ['O', 'Ca', 'Sn', 'Pb'];
const CHAIN = Object.fromEntries(ELEMENTS.map((e) => {
  const Z = SYMBOLS.indexOf(e);
  return [e, Array.from({ length: 220 }, (_, A) => A).filter((A) => has(`${e}-${A}`) && has(`${e}-${A - 1}`)).map((A) => ({ A, N: A - Z, ...neutronSeparation(keyOf(Z, A)) }))];
}));
const MAGIC = [8, 20, 28, 50, 82, 126];
const settle = (s) => { const c = CHAIN[s.el]; s.A = clamp(s.A, c[0].A, c[c.length - 1].A); };

export default makeLab({
  id: 'pull',
  exam: 'u1',
  title: 'Pull one out',
  hint: 'Drag the top neutron up out of the well. Drag the bead to add or take neutrons.',
  scenarios: [
    { id: 'calcium', name: 'Calcium-40', set: { el: 'Ca', A: 40, E: 8 } },
    { id: 'after', name: 'Calcium-41, one neutron more', set: { el: 'Ca', A: 41, E: 8 } },
    { id: 'oxygen', name: 'Oxygen-16', set: { el: 'O', A: 16, E: 10 } },
    { id: 'tin', name: 'Tin-120', set: { el: 'Sn', A: 120, E: 8 } },
    { id: 'lead', name: 'Lead-208', set: { el: 'Pb', A: 208, E: 8 } },
  ],
  menus: [{ key: 'el', label: 'Element', options: ELEMENTS.map((e) => [e, nuclide(`${e}-${CHAIN[e][3].A}`).name]) }],
  sliders: [{ key: 'E', label: 'Energy given to the neutron (MeV)', min: 0, max: 20, step: 0.1 }],
  buttons: [{ key: 'less', label: 'One fewer', act: (s) => { s.A -= 1; settle(s); } }, { key: 'more', label: 'One more neutron', act: (s) => { s.A += 1; settle(s); } }],
  settle,
  compute(s) {
    const key = `${s.el}-${s.A}`;
    const b = bindingOf(key);
    const n = neutronSeparation(key);
    return { ...b, S: n.S, left: n.left, out: s.E > n.S, spare: Math.max(0, s.E - n.S), chain: CHAIN[s.el], gap: Math.max(b.gap, n.gap) };
  },
  predictions: [
    { id: 'pull-magic', scenario: 'calcium', ask: 'Calcium-40 has 20 neutrons. Add one, to make calcium-41. What happens to the energy that frees a neutron?', apply(s) { s.A = 41; }, watch: [{ id: 'S', label: 'Energy to free one neutron', get: (c) => c.S }], expect: { S: 'smaller' }, why: 'Twenty neutrons fill a shell. The next one sits alone on a higher level, so it comes out for half the energy.' },
    { id: 'pull-pair', scenario: 'tin', ask: 'Tin-120 has 70 neutrons, an even number. Take one away. What happens to the energy that frees the next?', apply(s) { s.A = 119; }, watch: [{ id: 'S', label: 'Energy to free one neutron', get: (c) => c.S }], expect: { S: 'smaller' }, why: 'Neutrons pair up, and a pair is held more tightly. With an odd number, the last one has no partner.' },
  ],
  draw(B, s, c) {
    const [a, b] = B.halves(B.small ? 0.46 : 0.52);
    const [w, h] = [a.x1 - a.x0, a.y1 - a.y0];
    const cx = a.x0 + w * 0.5;
    const half = Math.min(w * 0.26, 90);
    const y0 = a.y0 + h * 0.42;
    const per = (h * 0.52) / 26;
    const Y = (E) => y0 - per * E;
    const base = Y(-25);
    // The well.
    B.path([[a.x0 + 10, y0], [cx - half, y0], [cx - half, base], [cx + half, base], [cx + half, y0], [a.x1 - 10, y0]], { color: C.text, width: 2.5 });
    B.say('free', a.x1 - 10, y0 - 10, { align: 'right' });
    B.say(pretty(c.key), a.x0 + 8, a.y0 + 12, { align: 'left', color: C.text, bold: true, size: 15 });
    const topE = B.blind ? -9 : -c.S;
    const r = B.small ? 6 : 9;
    const odd = c.N % 2 === 1;
    const rows = Math.min(4, Math.ceil(c.N / 2));
    const drop = Math.max(2.6, (r * 2 + 3) / per);
    for (let i = 0; i < rows; i++) {
      const y = Y(topE - i * drop);
      if (y > base - r) break;
      B.line(cx - half + 6, y, cx + half - 6, y, C.dim, 1);
      B.dot(cx - r - 3, y, r, C.blue, C.bg);
      if (i > 0) B.dot(cx + r + 3, y, r, C.blue, C.bg);
      else if (!odd) { /* the partner is the one being lifted */ }
    }
    const spot = [odd ? cx - r - 3 : cx + r + 3, Y(topE)];
    if (odd) B.dot(spot[0], spot[1], r + 0.5, C.bg);
    B.ring(...spot, r, C.blue, { dash: [3, 3] });
    const e = clamp(topE + s.E, -25, 12.5);
    const y = Math.max(a.y0 + 24, Y(e));
    B.arrow(spot[0], spot[1] - r, spot[0], y + r + 3, alpha(C.yellow, 0.7), 2);
    B.dot(spot[0], y, r + 1, C.yellow, C.bg);
    B.grip('neutron', spot[0], y, (t, x, py) => { t.E = clamp((y0 - py) / per - topE, 0, 20); }, 34);
    if (B.blind) return;
    B.say(c.out ? `free, ${fmt(c.spare)} MeV to spare` : 'falls back', cx, base + 14, { color: c.out ? C.green : C.muted, bold: true });
    const list = c.chain;
    const P = B.chart(b, { lo: list[0].N - 1, hi: list[list.length - 1].N + 1, label: 'Neutrons, N' }, { lo: 0, hi: 20, label: 'MeV to free one' });
    for (const m of MAGIC) if (m > list[0].N && m <= list[list.length - 1].N) { P.up(m, alpha(C.gold, 0.6)); P.note(`${m}`, m, 20, { dy: 8, color: C.gold, over: true }); }
    P.curve(list.map((x) => [x.N, x.S]), { color: alpha(C.teal, 0.7), width: 1.5 });
    for (const x of list) P.dot(x.N, x.S, 2.5, x.N % 2 ? C.pink : C.teal);
    P.bead('A', c.N, c.S, (t, N) => { t.A = Math.round(N) + c.Z; settle(t); });
  },
  law: () => [String.raw`S_n = \left[M(A-1) + m_n - M(A)\right]c^2`],
  liveRows: (s, c) => kv('Protons, neutrons', `${c.Z}, ${c.N}`) + kv('To free one neutron', `${fmt(c.S)} MeV`) + kv('Average for all', `${fmt(c.per)} MeV`) + kv('What is left', pretty(c.left)),
  readout: (s, c) => cells([['Nucleus', pretty(c.key)], ['Frees a neutron', `${fmt(c.S)} MeV`], ['You gave', `${fmt(s.E)} MeV`]]),
  coach(s, c) {
    if (MAGIC.includes(c.N)) return { title: `A full shell: N = ${c.N}`, body: 'These neutrons fill their levels exactly, so the last one is held hard. Add one more and the energy drops at once. The numbers 8, 20, 28, 50, 82 and 126 are called magic.' };
    if (MAGIC.includes(c.N - 1)) return { title: 'Alone on a new level', body: 'The shell below is full. This neutron had to take a higher level, so it comes out cheaply.' };
    if (c.N % 2) return { title: 'The odd one out', body: 'An odd neutron has no partner. It comes out for less than its even neighbors on either side. That is the sawtooth on the graph.' };
    return { title: 'A pair holds tighter', body: 'Two neutrons on one level pair up and bind more. To take one you must break the pair, which costs about 2 to 3 MeV more in these nuclei.' };
  },
});

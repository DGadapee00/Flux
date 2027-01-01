/** Capillary rise: surface tension lifts or lowers a liquid in a narrow tube, and the lift goes as 1/r. */
import { LIQUIDS, riseChecked, riseClosed } from '@flux/subjects/mechanics/capillary.js';
import { fig } from '../ui/format.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, INK, alpha, chart, clamp, dot, line, range, rect, scene, shape } from './pic.js';

const [LOW, HIGH] = [-60, 160]; // mm shown
const WIDE = 14; // the tube is drawn this many times wider than it is

export default defineLab({
  id: 'capillary',
  exam: 'u1',
  title: 'Capillary rise',
  hint: 'Drag the wall of the tube in and out. Watch the height of the liquid.',
  gapLimit: 1e-7,
  knobs: [
    { key: 'liquid', label: 'Liquid', options: Object.entries(LIQUIDS).map(([id, f]) => [id, f.name]) },
    { key: 'rmm', label: 'Radius of the tube (mm)', min: 0.1, max: 2, step: 0.01 },
  ],
  note: 'The tube is drawn 14 times wider than it is.',
  scenarios: [
    { id: 'water', name: 'Water, 0.5 mm tube', liquid: 'water', rmm: 0.5 },
    { id: 'thin', name: 'Water, 0.1 mm tube', liquid: 'water', rmm: 0.1 },
    { id: 'mercury', name: 'Mercury, 0.5 mm tube', liquid: 'mercury', rmm: 0.5 },
    { id: 'ethanol', name: 'Ethanol, 1 mm tube', liquid: 'ethanol', rmm: 1 },
  ],
  sweep: () => ({ key: 'rmm', lo: 0.1, hi: 2 }),
  compute: (s) => riseChecked(s),
  paint(B, s, c) {
    const [a, b] = B.split(0.5, 0.58);
    const S = scene(B, a, { x0: -60, x1: 60, y0: LOW, y1: HIGH }, { stretch: true });
    const color = { water: C.blue, ethanol: C.green, mercury: '#b9bcc4' }[s.liquid];
    const r = s.rmm * WIDE;
    // The dish.
    rect(S, -52, -52, 52, 0, alpha(color, 0.32));
    line(S, [[-52, 12], [-52, -52], [52, -52], [52, 12]], { color: INK.wall, width: 2.5 });
    line(S, [[-52, 0], [-r - 3, 0]], { color, width: 1.5 });
    line(S, [[r + 3, 0], [52, 0]], { color, width: 1.5 });
    // The tube, with its column. The curve of the surface is drawn to the contact angle.
    const h = B.blind ? 0 : clamp(c.hmm, LOW + 14, HIGH - 8);
    rect(S, -r, -40, r, HIGH - 4, '#15161a');
    const bow = B.blind ? 0 : Math.sign(c.cos) * Math.min(r * 0.9 * (S.k / S.ky), 14) * Math.abs(c.cos);
    shape(S, [[-r, -40], ...range(-1, 1, 16).map((x) => [x * r, h + bow * (1 - Math.sqrt(1 - x * x * 0.98)) - bow * 0.4]), [r, -40]], alpha(color, 0.5), color);
    for (const x of [-r, r]) line(S, [[x, -40], [x, HIGH - 4]], { color: C.text, width: 2.5 });
    B.say(S, LIQUIDS[s.liquid].name.split(' ')[0], [-34, -28], { color, side: 'c', d: 0 });
    B.say(S, `radius ${fig(s.rmm)} mm`, [r, HIGH - 20], { color: C.text, side: 'r' });
    if (!B.blind) B.say(S, `${c.hmm < 0 ? '−' : '+'}${fig(Math.abs(c.hmm))} mm`, [r, h], { color: C.pink, side: 'r', bold: true });
    B.bead(S.X(r), S.Y(70), (x, y, st) => { st.rmm = S.x(x) / WIDE; });

    const P = chart(B, b, { lo: 0, hi: 2, label: 'radius (mm)' }, { lo: -60, hi: 160, label: 'rise (mm)' });
    line(P, [[0, 0], [2, 0]], { color: INK.ghost, width: 1 });
    if (B.blind) return;
    for (const id of Object.keys(LIQUIDS)) {
      const mine = id === s.liquid;
      const at = (x) => riseClosed({ liquid: id, rmm: x }).hmm;
      line(P, range(0.05, 2, 160).map((x) => [x, at(x)]), { color: mine ? color : alpha(C.text, 0.3), width: mine ? 2.5 : 1.3 });
      const x = { water: 0.35, ethanol: 1.3, mercury: 1 }[id];
      B.say(P, LIQUIDS[id].name.split(' ')[0].toLowerCase(), [x, at(x)], { color: mine ? color : C.muted, side: id === 'mercury' ? 'b' : 'tr', opt: true });
    }
    dot(P, [s.rmm, c.hmm]);
  },
  law: () => [String.raw`h = \frac{2\sigma\cos\theta}{\rho g r}`, String.raw`\Delta p = \sigma\left(\frac{1}{R_1} + \frac{1}{R_2}\right) = \frac{2\sigma}{R}\ \text{(sphere)}`],
  liveRows: (s, c) => [kv('Rise', `${fig(c.hmm)} mm`), kv('cos θ', fig(c.cos)), kv('Pressure jump across the curved surface', `${fig(c.dp)} Pa`), kv('Force balance against energy minimum', c.gap.toExponential(0))].join(''),
  readout: (s, c) => cells([['rise', `${fig(c.hmm)} mm`], ['radius', `${fig(s.rmm)} mm`], ['Δp', `${fig(c.dp)} Pa`], ['wets glass', c.cos > 0 ? 'yes' : 'no']]),
  coach(s, c) {
    const out = '<b>What the model leaves out.</b> The liquid in the curved surface itself, which matters in wide tubes. Dirt on the glass, which cuts the rise. Warmth, which lowers σ.';
    if (c.cos < 0) return { title: 'It does not wet glass, so it sinks', body: `Mercury meets glass at 140°. The wall pushes the column down, and it sits ${fig(-c.hmm)} mm below the level in the dish. ${out}` };
    return { title: 'Narrower tubes, higher columns', body: `The wall pulls up with 2πrσ cos θ. The column weighs ρgπr²h. They balance at ${fig(c.hmm)} mm. Halve the radius and the rise doubles. ${out}` };
  },
});

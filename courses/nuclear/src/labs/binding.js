/** Mass defect. The nucleus and its loose pieces sit on a balance. The learner runs a bead along the curve of binding energy. */
import { CURVE, bindingOf, nuclide, pretty } from '@flux/subjects/physics/nuclear-masses.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, fmt, makeLab } from './make.js';

const ALL = CURVE.map((k) => bindingOf(k));
const five = (x) => x.toFixed(x > 100 ? 4 : 5);

export default makeLab({
  id: 'binding',
  exam: 'u1',
  title: 'Mass defect',
  hint: 'Drag the yellow bead along the curve to weigh another nucleus.',
  scenarios: [
    { id: 'base', name: 'Helium-4', set: { id: 'He-4', A: 4 } },
    { id: 'deuteron', name: 'Hydrogen-2, the loosest', set: { id: 'H-2', A: 2 } },
    { id: 'carbon', name: 'Carbon-12', set: { id: 'C-12', A: 12 } },
    { id: 'iron', name: 'Iron-56', set: { id: 'Fe-56', A: 56 } },
    { id: 'nickel', name: 'Nickel-62', set: { id: 'Ni-62', A: 62 } },
    { id: 'uranium', name: 'Uranium-235', set: { id: 'U-235', A: 235 } },
  ],
  menus: [{ key: 'id', label: 'Nucleus', options: CURVE.map((k) => [k, `${nuclide(k).name}-${nuclide(k).A}`]) }],
  sliders: [{ key: 'A', label: 'Nucleons, A', min: 2, max: 239, step: 1 }],
  settle(s, key) {
    if (key === 'id') s.A = nuclide(s.id).A;
    else if (nuclide(s.id).A !== s.A) s.id = ALL.reduce((best, x) => (Math.abs(x.A - s.A) < Math.abs(best.A - s.A) ? x : best)).key;
  },
  note: 'The slider goes to the nearest nucleus on the curve. Masses are for whole atoms. The electrons are the same on both sides, so they cancel.',
  compute: (s) => bindingOf(s.id),
  predictions: [
    { id: 'binding-iron', scenario: 'base', ask: 'Swap helium-4 for iron-56. What happens to the binding energy of each nucleon?', apply(s) { Object.assign(s, { id: 'Fe-56', A: 56 }); }, watch: [{ id: 'per', label: 'Binding energy per nucleon', get: (c) => c.per }], expect: { per: 'bigger' }, why: 'The force between nucleons is short. Up to iron, each new nucleon has more neighbors close enough to pull on it.' },
    { id: 'binding-uranium', scenario: 'iron', ask: 'Swap iron-56 for uranium-235. Watch both the total and the share of each nucleon.', apply(s) { Object.assign(s, { id: 'U-235', A: 235 }); }, watch: [{ id: 'B', label: 'Total binding energy', get: (c) => c.B }, { id: 'per', label: 'Per nucleon', get: (c) => c.per }], expect: { B: 'bigger', per: 'smaller' }, why: 'There are four times as many nucleons, so the total is larger. But 92 protons push each other apart across the whole nucleus, so each nucleon is held less tightly.' },
  ],
  draw(B, s, c) {
    const [a, b] = B.halves(B.small ? 0.47 : 0.48);
    // The balance.
    const cx = (a.x0 + a.x1) / 2;
    const w = a.x1 - a.x0;
    const h = a.y1 - a.y0;
    const arm = Math.min(w * 0.3, h * 0.42);
    const top = a.y0 + h * 0.2;
    const tilt = B.blind ? 0 : (c.defect / c.free / 0.0095) * 0.24;
    const R = Math.min(arm * 0.52, h * 0.16);
    const ends = [-1, 1].map((k) => [cx + k * arm * Math.cos(tilt), top + k * arm * Math.sin(tilt)]);
    B.line(cx, top, cx, a.y1 - 30, C.axis, 3);
    B.path([[cx - 26, a.y1 - 28], [cx + 26, a.y1 - 28], [cx, a.y1 - 40]], { color: null, fill: C.axis, close: true });
    B.line(...ends[0], ...ends[1], C.text, 4);
    B.dot(cx, top, 5, C.text);
    const size = R * Math.cbrt(c.A / 240) * 0.9 + 4;
    ends.forEach(([x, y], k) => {
      const pan = y + h * 0.1 + 2 * R;
      for (const e of [-1, 1]) B.line(x, y, x + e * R * 1.15, pan, C.dim, 1);
      B.path([[x - R * 1.25, pan], [x + R * 1.25, pan], [x + R * 0.9, pan + 7], [x - R * 0.9, pan + 7]], { color: null, fill: C.dim, close: true });
      if (k === 0) B.nucleus(x, pan - size - 1, size, c.Z, c.N);
      else {
        const per = Math.ceil(Math.sqrt(c.A * 1.3));
        const gap = (2.1 * R) / Math.max(per, 4);
        for (let i = 0; i < c.A; i++) {
          const row = Math.floor(i / per);
          const count = Math.min(per, c.A - row * per);
          const proton = Math.floor(((i + 1) * c.Z) / c.A) > Math.floor((i * c.Z) / c.A);
          B.dot(x + (i % per - (count - 1) / 2) * gap, pan - 2 - gap * (row + 0.5), gap * 0.33, proton ? C.red : C.blue);
        }
      }
    });
    B.say(B.small ? 'bound' : 'bound together', cx - arm, a.y1 - 12, { color: C.text });
    B.say(B.small ? 'loose' : 'the same pieces, loose', cx + arm, a.y1 - 12, { color: C.text });
    B.say(pretty(c.key), a.x0 + 8, a.y0 + 12, { color: C.text, bold: true, size: 15, align: 'left' });
    if (B.blind) return;
    B.say(`${fmt(100 * (c.defect / c.free), 2)}% missing`, a.x1 - 6, a.y0 + 12, { color: C.gold, align: 'right', bold: true });
    const P = B.chart(b, { lo: 0, hi: 245, label: 'Nucleons, A' }, { lo: 0, hi: 9.4, label: 'MeV per nucleon', ticks: [0, 2, 4, 6, 8] });
    P.curve(ALL.map((x) => [x.A, x.per]), { color: alpha(C.teal, 0.8), width: 1.5 });
    for (const x of ALL) P.dot(x.A, x.per, 2, C.teal);
    P.bead('nucleus', c.A, c.per, (q, A, per) => { const x0 = ALL.reduce((best, x) => (Math.abs(x.A - A) + 3 * Math.abs(x.per - per) < Math.abs(best.A - A) + 3 * Math.abs(best.per - per) ? x : best)); Object.assign(q, { id: x0.key, A: x0.A }); });
    P.note(`${fmt(c.per)} MeV`, c.A, c.per, { dy: 20, dx: c.A < 40 ? 34 : 0, color: C.yellow, bold: true, over: true });
  },
  law: () => [String.raw`\Delta m = Z m_{\text{H}} + N m_n - M`, String.raw`B = \Delta m\,c^2`],
  liveRows: (s, c) => kv('Protons, neutrons', `${c.Z}, ${c.N}`) + kv('Loose pieces', `${five(c.free)} u`) + kv('The atom', `${five(c.mass)} u`) + kv('Missing', `${five(c.defect)} u`) + kv('Binding energy', `${fmt(c.B, 4)} MeV`),
  readout: (s, c) => cells([['Missing mass', `${five(c.defect)} u`], ['Binding energy', `${fmt(c.B, 4)} MeV`], ['Per nucleon', `${fmt(c.per)} MeV`]]),
  coach(s, c) {
    if (c.A < 4) return { title: 'Barely held', body: 'One or two neighbors are not enough. Hydrogen-2 comes apart for 2.2 MeV, the least of any stable nucleus.' };
    if (c.key === 'He-4') return { title: 'A tight little ball', body: 'Helium-4 stands high above its neighbors on the curve. Two protons and two neutrons fill the lowest level. This is why heavy nuclei throw out alphas and not single protons.' };
    if (c.A < 50) return { title: 'Still climbing', body: 'Join light nuclei and each nucleon ends up more tightly held. The difference comes out as energy. That is fusion.' };
    if (c.A < 75) return { title: 'The top of the curve', body: 'Nickel-62 has the most binding for each nucleon, 8.79 MeV. Iron-56 is close behind. Nothing more can be won here by joining or by splitting.' };
    return { title: 'Going down', body: 'Split a heavy nucleus and the pieces sit higher on the curve. The difference, near 1 MeV for each nucleon, comes out. That is fission.' };
  },
});

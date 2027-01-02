/** Stop a proton. A charged particle runs into matter and stops. The learner drags where. */
import { MATTER, PARTICLES, depthDose, energyFor, track } from '@flux/subjects/physics/nuclear-matter.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, clamp, fmt, makeLab } from './make.js';

/** A length in the unit a person would use. */
const len = (cm) => (cm >= 1 ? `${fmt(cm)} cm` : cm >= 0.1 ? `${fmt(cm * 10)} mm` : `${fmt(cm * 1e4)} µm`);
const mev = (E) => (E < 0.01 ? 'stopped' : `${fmt(E)} MeV`);
const UNITS = [[1, 'cm'], [0.1, 'mm'], [1e-4, 'µm']];

export default makeLab({
  id: 'range',
  exam: 'u3',
  title: 'Stop a proton',
  hint: 'Drag the yellow end of the track. Make it stop in the gold ring.',
  scenarios: [
    { id: 'tumor', name: 'A tumor 16 cm deep', set: { what: 'proton', mat: 'water', logE: Math.log10(120), logD: Math.log10(25), spot: 0.64 } },
    { id: 'eye', name: 'A tumor in the eye, 3 cm deep', set: { what: 'proton', mat: 'water', logE: Math.log10(50), logD: Math.log10(6), spot: 0.5 } },
    { id: 'air', name: 'An alpha in air', set: { what: 'alpha', mat: 'air', logE: Math.log10(5.486), logD: Math.log10(6), spot: 0.5 } },
    { id: 'skin', name: 'An alpha on skin', set: { what: 'alpha', mat: 'water', logE: Math.log10(5.486), logD: -2, spot: 0.7 } },
  ],
  menus: [
    { key: 'what', label: 'Particle', options: Object.entries(PARTICLES).map(([k, o]) => [k, o.name]) },
    { key: 'mat', label: 'Material', options: Object.entries(MATTER).map(([k, o]) => [k, o.name]) },
  ],
  sliders: [
    { key: 'logE', label: 'Energy going in (MeV)', min: 0, max: 2.4, step: 0.001, log: true },
    { key: 'logD', label: 'Slab drawn, cm thick', min: -3, max: 1.6, step: 0.001, log: true },
    { key: 'spot', label: 'Target, as a share of the slab', min: 0.05, max: 0.95, step: 0.01 },
  ],
  note: 'A body is nearly all water, so water stands for it. The ranges in the beam are spread by 1.2%, as in real beams. The formula fails for the last few microns.',
  compute(s) {
    const E = 10 ** s.logE;
    const deep = 10 ** s.logD;
    const t = track({ what: s.what, mat: s.mat, E });
    const at = s.spot * deep;
    return { ...t, deep, at, atSpot: t.left(at), miss: (t.R - at) / at };
  },
  predictions: [
    { id: 'range-double', scenario: 'tumor', ask: 'Give the proton twice the energy, from 120 to 240 MeV. By what factor does its range grow?', apply(s) { s.logE = Math.log10(240); }, watch: [{ id: 'R', label: 'Range', get: (c) => c.R }], mode: 'factor', factors: [1.4, 2, 3.3, 8], tol: 0.06, expect: { R: 3.3 }, why: 'A faster proton loses less energy in each centimeter, because it spends less time beside each electron. So twice the energy goes more than twice as far.' },
    { id: 'range-alpha', scenario: 'tumor', ask: 'Swap the proton for an alpha with the same 120 MeV. What happens to the energy lost in the first millimeter, and to the range?', apply(s) { s.what = 'alpha'; }, watch: [{ id: 'loss', label: 'Energy lost for each cm', get: (c) => c.loss }, { id: 'R', label: 'Range', get: (c) => c.R }], expect: { loss: 'bigger', R: 'smaller' }, why: 'An alpha has twice the charge, so at one speed it loses four times as much in each step. It is also four times heavier, so at the same energy it is slower, and a slow particle loses more.' },
  ],
  draw(B, s, c) {
    const [a, b] = B.halves(B.small ? 0.43 : 0.4, { stack: true });
    const [k, unit] = UNITS.find(([v]) => c.deep >= v * 0.999) || UNITS[2];
    const pts = B.blind ? [] : depthDose({ what: s.what, mat: s.mat, E: c.E, deep: c.deep, n: B.small ? 120 : 200 });
    const top = Math.max(1e-9, ...pts.map((p) => p[1]));
    const P = B.chart(b, { lo: 0, hi: c.deep / k, label: `Depth, ${unit}` }, { lo: 0, hi: 1.08, label: 'Energy left behind in each layer', ticks: [0, 0.5, 1], text: () => '' });
    const { x0, x1 } = P.box;
    const [y0, y1] = [a.y0 + 24, a.y1 - 6];
    const mid = (y0 + y1) / 2;
    B.rect(x0, y0, x1, y1, alpha(C.blue, 0.13), alpha(C.blue, 0.5));
    B.say(MATTER[s.mat].name, x1 - 4, a.y0 + 10, { align: 'right', color: C.blue });
    B.arrow(a.x0 + 4, mid, x0 - 2, mid, C.pink, 3);
    B.say(s.what, a.x0 + 4, a.y0 + 10, { align: 'left', color: C.pink, bold: true });
    // The target ring, and its handle on the top edge.
    const tx = P.X(c.at / k);
    const r = Math.min(B.small ? 15 : 26, (y1 - y0) * 0.3);
    B.ring(tx, mid, r, C.gold, { width: 2.5 });
    B.line(tx, y0, tx, mid - r, alpha(C.gold, 0.6), 1.5, [3, 3]);
    B.path([[tx - 7, y0 - 9], [tx + 7, y0 - 9], [tx, y0 + 2]], { color: null, fill: C.gold, close: true });
    B.grip('spot', tx, y0 - 2, (t, x) => { t.spot = clamp((x - x0) / (x1 - x0), 0.05, 0.95); }, 20);
    if (B.blind) return;
    // The track: thicker where it loses more.
    const end = Math.min(c.R, c.deep);
    const n = 40;
    for (let i = 0; i < n; i++) {
      const [p, q] = [(end * i) / n, (end * (i + 1)) / n];
      const lost = (c.left(p) - c.left(q)) / (q - p);
      B.line(P.X(p / k), mid, P.X(q / k) + 0.5, mid, C.pink, clamp(1.5 * Math.sqrt(lost / c.loss), 1.5, B.small ? 9 : 14));
    }
    if (c.R <= c.deep) B.bead('end', P.X(c.R / k), mid, (t, x) => { t.logE = Math.log10(clamp(energyFor({ what: t.what, mat: t.mat, R: Math.max(1e-5, P.X.invert(x) * k) }), 1, 250)); });
    else { B.arrow(x1 - 30, mid, x1 + 8, mid, C.pink, 3); B.bead('end', x1 - 6, mid, (t, x) => { t.logE = Math.log10(clamp(energyFor({ what: t.what, mat: t.mat, R: Math.max(1e-5, P.X.invert(x) * k) }), 1, 250)); }); }
    P.area(pts.map(([x, y]) => [x / k, y / top]), alpha(C.pink, 0.16));
    P.curve(pts.map(([x, y]) => [x / k, y / top]), { color: C.pink, width: 2.5 });
    P.up(c.at / k, alpha(C.gold, 0.8));
  },
  law: () => [String.raw`-\frac{dE}{dx} \propto \frac{z^2}{v^2}\,n_e`, String.raw`R = \int_0^{E}\frac{dE'}{-dE'/dx}`],
  liveRows: (s, c) => kv('Speed going in', `${fmt(c.speed)} c`) + kv('Lost at the surface', `${fmt(c.loss / 10)} MeV per mm`) + kv('Target depth', len(c.at)) + kv('Energy at the target', mev(c.atSpot)) + kv('Range', len(c.R)),
  readout: (s, c) => cells([['Energy in', `${fmt(c.E)} MeV`], ['Range', len(c.R)], ['Target', len(c.at)], ['Left at the target', mev(c.atSpot)]]),
  coach(s, c) {
    if (Math.abs(c.miss) < 0.025) return { title: 'On target', body: 'Most of the energy is left in the last stretch, and nothing goes past it. X-rays cannot do this. They leave the most near the skin and carry on out of the far side.' };
    if (c.R > c.deep) return { title: 'Right through', body: 'The particle comes out of the far side with energy to spare. Lower its energy, or draw a thicker slab.' };
    if (s.what === 'alpha' && c.R < 0.01) return { title: 'A sheet of paper is enough', body: 'An alpha is slow and doubly charged. It pulls electrons off atoms so fast that it stops within the dead outer layer of skin. Breathed in, it does all that harm to living cells.' };
    return { title: c.miss < 0 ? 'It stops short' : 'It goes too far', body: 'The slower it gets, the more it loses in each step. So the energy piles up at the end of the track. This is the Bragg peak.' };
  },
});

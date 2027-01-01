/** Decay and activity. A tray of 400 atoms, each with the same chance in every moment. The learner drags time. */
import { HALF, ages, decayOf } from '@flux/subjects/physics/nuclear-decay.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, clamp, fmt, makeLab, span } from './make.js';

const ISO = { 'Tc-99m': 'technetium-99m, in scans', 'F-18': 'fluorine-18, in PET scans', 'I-131': 'iodine-131, for the thyroid', 'Rn-222': 'radon-222, in basements', 'Co-60': 'cobalt-60, in clinics', 'H-3': 'hydrogen-3', 'Cs-137': 'cesium-137, from fission', 'C-14': 'carbon-14, in living things', 'Ra-226': 'radium-226' };
const COUNT = 400;
const SIDE = 20;
const sets = new Map();
const batch = (seed) => { if (!sets.has(seed)) sets.set(seed, ages(COUNT, seed * 7919)); return sets.get(seed); };
const MOST = 6;

export default makeLab({
  id: 'decay',
  exam: 'u2',
  title: 'Decay and activity',
  hint: 'Drag the bead along the curve, or drag across the tray, to move through time.',
  scenarios: [
    { id: 'base', name: 'Technetium-99m after a day', set: { iso: 'Tc-99m', x: 3.995, logN: 13, seed: 1 } },
    { id: 'start', name: 'Iodine-131, one half-life', set: { iso: 'I-131', x: 1, logN: 15, seed: 2 } },
    { id: 'radon', name: 'Radon-222 in a sealed room', set: { iso: 'Rn-222', x: 2, logN: 10, seed: 3 } },
    { id: 'old', name: 'Carbon-14 in old wood', set: { iso: 'C-14', x: 1.5, logN: 20, seed: 4 } },
  ],
  menus: [{ key: 'iso', label: 'Nuclide', options: Object.entries(ISO) }],
  sliders: [
    { key: 'x', label: 'Time, in half-lives', min: 0, max: MOST, step: 0.01 },
    { key: 'logN', label: 'Atoms at the start', min: 6, max: 24, step: 0.01, log: true },
  ],
  buttons: [
    { key: 'run', label: 'Let it run', act(s, calm) { if (calm) s.x = MOST; else Object.assign(s, { x: 0, anim: true }); } },
    { key: 'again', label: 'Another tray', act(s) { s.seed = (s.seed % 50) + 1; } },
  ],
  note: 'The tray holds 400 atoms. A real sample holds far more, so its curve has no steps.',
  tick(dt, s) { s.x = Math.min(MOST, s.x + dt * 0.7); if (s.x >= MOST) s.anim = false; return true; },
  compute(s) {
    const c = decayOf({ half: HALF[s.iso], x: s.x, N0: 10 ** s.logN });
    const list = batch(s.seed);
    return { ...c, list, here: list.filter((a) => a > s.x).length, wait: COUNT * c.left };
  },
  predictions: [
    { id: 'decay-two', scenario: 'start', ask: 'One half-life has passed. Let one more pass. By what factor does the activity change?', apply(s) { s.x = 2; }, watch: [{ id: 'A', label: 'Activity', get: (c) => c.A }], mode: 'factor', factors: [2, 1, 0.5, 0.25], expect: { A: 0.5 }, why: 'An old nucleus is no more likely to decay than a new one. So each half-life halves what is left, however many have passed.' },
    { id: 'decay-short', scenario: 'start', ask: 'Swap iodine-131 (8 days) for technetium-99m (6 hours), with the same number of atoms and one half-life gone. What happens to the activity?', apply(s) { s.iso = 'Tc-99m'; }, watch: [{ id: 'A', label: 'Activity', get: (c) => c.A }], expect: { A: 'bigger' }, why: 'The same atoms must all go in a shorter time, so more go each second. Activity is λN, and a short half-life means a large λ.' },
  ],
  draw(B, s, c) {
    const [a, b] = B.halves(B.small ? 0.46 : 0.5);
    const [w, h] = [a.x1 - a.x0, a.y1 - a.y0];
    const size = Math.min(w - 20, h - 44);
    const [x0, y0] = [a.x0 + (w - size) / 2, a.y0 + 6];
    const g = size / SIDE;
    for (let i = 0; i < COUNT; i++) {
      const x = x0 + ((i % SIDE) + 0.5) * g;
      const y = y0 + (Math.floor(i / SIDE) + 0.5) * g;
      const on = B.blind || c.list[i] > s.x;
      const flash = !B.blind && !on && c.list[i] > s.x - 0.06 && s.x > 0;
      B.dot(x, y, flash ? g * 0.48 : g * 0.36, on ? C.teal : flash ? C.yellow : alpha(C.muted, 0.16));
    }
    if (!B.blind) B.grip('tray', x0 + size / 2, y0 + size / 2, (t, x) => { t.x = clamp(((x - x0) / size) * MOST, 0, MOST); }, size / 2);
    if (B.blind) { B.say('the tray at the start', a.x0 + w / 2, y0 + size + 16, { color: C.text }); return; }
    B.say(B.small ? `${c.here} of 400 left` : `${c.here} of 400 left. The law expects ${fmt(c.wait)}.`, a.x0 + w / 2, y0 + size + 16, { color: C.text, bold: true });
    const P = B.chart(b, { lo: 0, hi: MOST, label: 'Time, half-lives' }, { lo: 0, hi: 100, label: '% left' });
    const pts = Array.from({ length: 121 }, (_, i) => [(i * MOST) / 120, 100 * 2 ** -((i * MOST) / 120)]);
    P.area(pts.filter(([x]) => x <= s.x), alpha(C.teal, 0.12));
    const steps = [...c.list].sort((p, q) => p - q).slice(0, COUNT);
    P.curve([[0, 100], ...steps.flatMap((t, i) => [[t, (100 * (COUNT - i)) / COUNT], [t, (100 * (COUNT - i - 1)) / COUNT]]), [MOST, (100 * steps.filter((t) => t > MOST).length) / COUNT]].filter(([t]) => t <= MOST), { color: alpha(C.gold, 0.7), width: 1.2 });
    P.curve(pts, { color: C.teal, width: 2.5 });
    P.bead('time', s.x, 100 * c.left, (t, x) => { t.x = x; });
    P.note(span(c.t), s.x, 100 * c.left, { dx: 46, dy: -16, color: C.yellow, bold: true, over: true });
  },
  law: () => [String.raw`N = N_0\,e^{-\lambda t}`, String.raw`\lambda = \frac{\ln 2}{T_{1/2}}, \quad A = \lambda N`],
  liveRows: (s, c) => kv('Half-life', span(c.half)) + kv('Chance each second', fmt(c.lambda)) + kv('Atoms left', fmt(c.N)) + kv('Activity', `${fmt(c.A)} Bq`) + kv('Activity at the start', `${fmt(c.A0)} Bq`),
  readout: (s, c) => cells([['Time', span(c.t)], ['Left', `${fmt(100 * c.left)}%`], ['Atoms', fmt(c.N)], ['Activity', `${fmt(c.A)} Bq`]]),
  coach(s, c) {
    if (s.x < 0.15) return { title: 'No atom knows its age', body: 'Each one has the same small chance in every second. You cannot tell which will go next. You can tell how many.' };
    if (Math.abs(c.here - c.wait) > 1.4 * Math.sqrt(Math.max(1, c.wait * (1 - c.left)))) return { title: 'Chance shows in a small sample', body: `The law expects ${fmt(c.wait)} here and this tray has ${c.here}. With a million times more atoms, you would never see the difference.` };
    return { title: 'Halving, again and again', body: 'After two half-lives a quarter is left, not nothing. After ten, a thousandth. It never reaches zero on paper. In life the last atom does go.' };
  },
});

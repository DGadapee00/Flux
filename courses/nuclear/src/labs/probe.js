/** How big is a nucleus? The learner swings a detector round and finds the dark ring of scattered electrons. */
import { HBARC, scatter } from '@flux/subjects/physics/nuclear-nucleus.js';
import { nuclide, pretty } from '@flux/subjects/physics/nuclear-masses.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, clamp, fmt, makeLab } from './make.js';

const TARGETS = ['C-12', 'O-16', 'Ca-40', 'Ni-58', 'Sn-120', 'Au-197', 'Pb-208'];
const rad = Math.PI / 180;

export default makeLab({
  id: 'probe',
  exam: 'u1',
  title: 'Measure its size',
  hint: 'Drag the detector round the target. Find the angle where the electrons go missing.',
  scenarios: [
    { id: 'lead', name: 'Lead at 250 MeV', set: { id: 'Pb-208', E: 250, angle: 25 } },
    { id: 'calcium', name: 'Calcium at 400 MeV', set: { id: 'Ca-40', E: 400, angle: 20 } },
    { id: 'carbon', name: 'Carbon at 420 MeV', set: { id: 'C-12', E: 420, angle: 30 } },
    { id: 'slow', name: 'Lead at 60 MeV: too slow to see it', set: { id: 'Pb-208', E: 60, angle: 90 } },
  ],
  menus: [{ key: 'id', label: 'Target', options: TARGETS.map((k) => [k, `${nuclide(k).name}-${nuclide(k).A}`]) }],
  sliders: [
    { key: 'E', label: 'Electron energy (MeV)', min: 50, max: 600, step: 10 },
    { key: 'angle', label: 'Detector angle (degrees)', min: 10, max: 120, step: 0.5 },
  ],
  note: 'The nucleus is drawn far too large. On the scale of the detector it is a speck.',
  compute: (s) => scatter({ A: nuclide(s.id).A, E: s.E, angle: s.angle }),
  predictions: [
    { id: 'probe-energy', scenario: 'lead', ask: 'Double the electron energy to 500 MeV. Where does the first dark ring go?', apply(s) { s.E = 500; }, watch: [{ id: 'dark', label: 'Angle of the dark ring', get: (c) => c.dark }], expect: { dark: 'smaller' }, why: 'Twice the energy is half the wavelength. Waves spread less round the same object when they are shorter.' },
    { id: 'probe-size', scenario: 'calcium', ask: 'Swap calcium-40 for carbon-12. Where does the first dark ring go?', apply(s) { s.id = 'C-12'; }, watch: [{ id: 'dark', label: 'Angle of the dark ring', get: (c) => c.dark }], expect: { dark: 'bigger' }, why: 'A smaller object spreads the waves through a larger angle. That is how the angle measures the size.' },
  ],
  draw(B, s, c) {
    const [a, b] = B.halves(B.small ? 0.47 : 0.5);
    const w = a.x1 - a.x0;
    const h = a.y1 - a.y0;
    const mid = [a.x0 + w * 0.42, a.y0 + h * 0.66];
    const reach = Math.min(w * 0.5, h * 0.55, B.small ? 110 : 240);
    const at = (deg, r = reach) => [mid[0] + r * Math.cos(deg * rad), mid[1] - r * Math.sin(deg * rad)];
    // Ring of brightness: where the electrons go.
    if (!B.blind) for (let d = 10; d < 120; d += 2) {
      const glow = clamp((Math.log10(c.rateAt(d + 1)) + 7) / 7, 0, 1);
      B.path([at(d), at(d + 2)], { color: alpha(C.teal, 0.06 + 0.9 * glow), width: 7 });
    } else B.path(Array.from({ length: 56 }, (_, i) => at(10 + 2 * i)), { color: alpha(C.teal, 0.25), width: 7 });
    B.arrow(a.x0 + 8, mid[1], mid[0] - 24, mid[1], C.yellow);
    B.say('electrons', a.x0 + 8, mid[1] - 14, { align: 'left', color: C.yellow });
    B.line(mid[0], mid[1], ...at(0, reach * 1.02), C.dim, 1, [4, 4]);
    const R = (B.small ? 6 : 9) + c.R * (B.small ? 1.3 : 2.6);
    B.nucleus(...mid, R, nuclide(s.id).Z, nuclide(s.id).N);
    B.say(pretty(s.id), mid[0], mid[1] + R + 14, { color: C.text, bold: true });
    const q = at(s.angle);
    B.line(...mid, ...q, alpha(C.text, 0.6), 1.5);
    const turn = (x, y) => clamp(Math.atan2(mid[1] - y, x - mid[0]) / rad, 10, 120);
    const [u, v] = [Math.cos(s.angle * rad), -Math.sin(s.angle * rad)];
    B.path([[q[0] - v * 13, q[1] + u * 13], [q[0] + v * 13, q[1] - u * 13], [q[0] + v * 9 + u * 18, q[1] - u * 9 + v * 18], [q[0] - v * 9 + u * 18, q[1] + u * 9 + v * 18]], { color: C.yellow, fill: alpha(C.yellow, 0.3), close: true });
    B.grip('detector', q[0] + u * 9, q[1] + v * 9, (t, x, y) => { t.angle = turn(x, y) < 0 ? 10 : turn(x, y); }, 34);
    const arc = Array.from({ length: 21 }, (_, i) => at((s.angle * i) / 20, reach * 0.42));
    B.path(arc, { color: C.gold, width: 1.5 });
    B.say(`${fmt(s.angle)}°`, ...at(s.angle / 2, reach * 0.42 + 20), { color: C.gold, bold: true });
    if (B.blind) return;
    const P = B.chart(b, { lo: 10, hi: 120, label: 'Angle, degrees', ticks: [20, 40, 60, 80, 100, 120] }, { lo: 1e-9, hi: 1, log: true, label: 'Electrons counted' });
    P.curve(Array.from({ length: 221 }, (_, i) => [10 + i / 2, Math.max(1e-12, c.rateAt(10 + i / 2))]), { color: C.teal, width: 2 });
    if (c.dark && c.dark < 120) { P.up(c.dark, C.gold); P.note(`dark at ${fmt(c.dark)}°`, c.dark, 1, { dy: 10, dx: c.dark < 70 ? 50 : -50, color: C.gold, over: true }); }
    P.bead('angle', s.angle, clamp(c.rate, 1e-9, 1), (t, x) => { t.angle = x; });
  },
  law: () => [String.raw`q = \frac{2E}{\hbar c}\sin\frac{\theta}{2}`, String.raw`qR = 4.49 \ \text{at the first dark ring}`, String.raw`R \approx (1.2\ \text{fm})\,A^{1/3}`],
  liveRows: (s, c) => kv('Electron wavelength', `${fmt(c.wave)} fm`) + kv('q at the detector', `${fmt(c.q)} fm⁻¹`) + kv('qR', fmt(c.q * c.R)) + kv('Nuclear radius', `${fmt(c.R)} fm`) + kv('Density', `${fmt(c.density)} per fm³`),
  readout: (s, c) => cells([['Wavelength', `${fmt(c.wave)} fm`], ['First dark ring', c.dark ? `${fmt(c.dark)}°` : 'none'], ['Radius', `${fmt(c.R)} fm`]]),
  coach(s, c) {
    if (!c.dark) return { title: 'The wave is too long', body: 'At this energy the wavelength is larger than the nucleus. Nothing cancels at any angle, so nothing tells you the size. Turn the energy up.' };
    if (Math.abs(s.angle - c.dark) < 1.5) return { title: 'On the dark ring', body: `Waves from the near and far parts of the nucleus cancel here. So qR = 4.49, and R = 4.49 × ${fmt(HBARC, 4)} ÷ (2 × ${s.E} × sin ${fmt(c.dark / 2)}°) = ${fmt(c.R)} fm.` };
    return { title: 'A shadow with rings', body: 'Light round a small disc makes rings. So do electrons round a nucleus. The first dark ring tells you the size.' };
  },
});

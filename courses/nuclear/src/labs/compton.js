/** Bounce a photon. A photon hits an electron at rest. The learner swings the outgoing photon round. */
import { ME_KEV, compton } from '@flux/subjects/physics/nuclear-matter.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, clamp, fmt, makeLab } from './make.js';

const rad = Math.PI / 180;
const keV = (x) => `${fmt(x, 4)} keV`;

export default makeLab({
  id: 'compton',
  exam: 'u3',
  title: 'Bounce a photon',
  hint: 'Drag the outgoing photon round the electron.',
  scenarios: [
    { id: 'cesium', name: 'Cesium gamma, 662 keV', set: { logE: Math.log10(662), angle: 60 } },
    { id: 'pet', name: 'PET photon, 511 keV', set: { logE: Math.log10(511), angle: 90 } },
    { id: 'xray', name: 'X-ray, 30 keV', set: { logE: Math.log10(30), angle: 90 } },
    { id: 'cobalt', name: 'Cobalt gamma, straight back', set: { logE: Math.log10(1333), angle: 180 } },
  ],
  sliders: [
    { key: 'logE', label: 'Photon energy (keV)', min: 1, max: 3.5, step: 0.0005, log: true },
    { key: 'angle', label: 'Angle it turns through (degrees)', min: 0, max: 180, step: 0.5 },
  ],
  note: 'The electron is taken as free and at rest. The shaded lobe shows how often photons go each way.',
  compute: (s) => compton({ E: 10 ** s.logE, angle: s.angle }),
  predictions: [
    { id: 'compton-back', scenario: 'cesium', ask: 'Send the photon straight back, at 180°, and not off at 60°. What happens to its energy, and to the electron’s?', apply(s) { s.angle = 180; }, watch: [{ id: 'out', label: 'Photon going out', get: (c) => c.Eout }, { id: 'T', label: 'Electron', get: (c) => c.T }], expect: { out: 'smaller', T: 'bigger' }, why: 'Turning a photon round takes the largest kick, and the electron must take that kick. The energy for it comes out of the photon.' },
    { id: 'compton-soft', scenario: 'pet', ask: 'Use a 30 keV X-ray in place of the 511 keV photon, still turned by 90°. What share of its energy does the electron take now?', apply(s) { s.logE = Math.log10(30); }, watch: [{ id: 'share', label: 'Share taken by the electron', get: (c) => c.share }], expect: { share: 'smaller' }, why: 'Next to a 30 keV photon, an electron of 511 keV is heavy. The photon bounces like a ball off a wall and keeps nearly everything.' },
  ],
  draw(B, s, c) {
    const [a, b] = B.halves(B.small ? 0.46 : 0.5);
    const [w, h] = [a.x1 - a.x0, a.y1 - a.y0];
    const mid = [a.x0 + w * 0.5, a.y0 + h * 0.52];
    const reach = Math.min(w * 0.46, h * 0.44, 190);
    const at = (deg, r) => [mid[0] + r * Math.cos(deg * rad), mid[1] - r * Math.sin(deg * rad)];
    if (!B.blind) {
      const most = c.rate(0);
      const lobe = Array.from({ length: 73 }, (_, i) => i * 5).map((d) => at(d, (reach * 0.85 * c.rate(d > 180 ? 360 - d : d)) / most));
      B.path(lobe, { color: alpha(C.gold, 0.35), width: 1, fill: alpha(C.gold, 0.1), close: true });
    }
    // Longer waves are drawn longer.
    const step = (wave) => clamp(8 + 7 * Math.log10(wave / 1.2), 6, 24);
    B.wave(a.x0 + 4, mid[1], mid[0] - 9, mid[1], C.yellow, { step: step(c.wave), amp: 5 });
    B.line(mid[0], mid[1], ...at(0, reach), C.dim, 1, [4, 4]);
    const shown = B.blind ? 50 : s.angle;
    const tip = at(shown, reach);
    B.wave(...at(shown, 9), ...at(shown, reach - 8), C.teal, { step: B.blind ? 12 : step(c.waveOut), amp: 5 });
    if (!B.blind && c.T > 0.01) {
      const long = 18 + (reach - 24) * Math.sqrt(clamp(c.T / 2500, 0, 1)) ** 0.6;
      const e = at(-c.electron, long);
      B.arrow(...mid, ...e, C.pink, 3);
      B.say('electron', Math.min(e[0], a.x1 - 42), e[1] + 13, { color: C.pink });
    } else if (B.blind) B.arrow(...mid, ...at(-40, reach * 0.6), C.pink, 3);
    B.dot(...mid, 6, C.pink);
    B.say('photon in', a.x0 + 4, mid[1] - 17, { align: 'left', color: C.yellow });
    if (B.blind) { B.say('photon out', tip[0], tip[1] - 12, { color: C.teal }); return; }
    const arc = Array.from({ length: 25 }, (_, i) => at((s.angle * i) / 24, 24));
    B.path(arc, { color: C.teal, width: 1.5 });
    B.bead('out', ...tip, (t, x, y) => { t.angle = clamp(Math.abs(Math.atan2(mid[1] - y, x - mid[0]) / rad), 0, 180); });
    B.say(`${fmt(s.angle)}°`, a.x1 - 6, a.y0 + 12, { align: 'right', color: C.teal, bold: true });
    const P = B.chart(b, { lo: 0, hi: 180, label: 'Angle, degrees', ticks: [0, 45, 90, 135, 180] }, { lo: 0, hi: c.E * 1.06, label: 'Energy, keV' });
    const line = (f) => Array.from({ length: 91 }, (_, i) => [2 * i, f(compton({ E: c.E, angle: 2 * i }))]);
    P.curve(line((q) => q.Eout), { color: C.teal, width: 2.5 });
    P.curve(line((q) => q.T), { color: C.pink, width: 2 });
    P.dot(s.angle, c.T, 4, C.pink);
    P.bead('angle', s.angle, c.Eout, (t, x) => { t.angle = x; });
  },
  law: () => [String.raw`\frac{1}{E'} - \frac{1}{E} = \frac{1-\cos\theta}{511\ \text{keV}}`, String.raw`T = E - E'`],
  liveRows: (s, c) => kv('Photon in', keV(c.E)) + kv('Photon out', keV(c.Eout)) + kv('Electron', keV(c.T)) + kv('Electron’s direction', c.T > 0.01 ? `${fmt(c.electron)}° below the line` : 'it stays put') + kv('Wavelength, in and out', `${fmt(c.wave)}, ${fmt(c.waveOut)} pm`),
  readout: (s, c) => cells([['Photon in', keV(c.E)], ['Photon out', keV(c.Eout)], ['Electron', keV(c.T)]]),
  coach(s, c) {
    if (s.angle < 5) return { title: 'Hardly touched', body: 'A photon that goes straight on loses nothing. The electron is not pushed.' };
    if (s.angle > 170 && c.E > ME_KEV) return { title: 'The most it can lose', body: 'Sent straight back, even a photon of many MeV comes away with no more than 256 keV, half an electron’s rest energy. In a detector, this sets a sharp edge in the spectrum.' };
    if (c.E < 60) return { title: 'A soft bounce', body: 'At low energy the photon keeps almost everything and goes forward and backward alike. These are the X-rays that fog a medical picture.' };
    return { title: 'A photon is a particle here', body: 'Energy and momentum are shared as between two balls. A wave alone could not do this. Arthur Compton measured it in 1923.' };
  },
});

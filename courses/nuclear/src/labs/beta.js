/** The missing energy. Each beta decay gives the same total. The learner drags the electron's share, and the neutrino takes the rest. */
import { BETAS, betaDecay } from '@flux/subjects/physics/nuclear-decay.js';
import { nuclide } from '@flux/subjects/physics/nuclear-masses.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, clamp, fmt, makeLab } from './make.js';

const LEFT = { 'H-3': 'He-3', 'C-14': 'N-14', 'Sr-90': 'Y-90', 'P-32': 'S-32', 'Y-90': 'Zr-90' };
const keV = (x) => (x < 1 ? `${fmt(x * 1000)} keV` : `${fmt(x)} MeV`);

export default makeLab({
  id: 'beta',
  exam: 'u2',
  title: 'The missing energy',
  hint: 'Drag the split between electron and neutrino, or drag the bead along the spectrum.',
  scenarios: [
    { id: 'phosphorus', name: 'Phosphorus-32', set: { id: 'P-32', part: 0.4 } },
    { id: 'carbon', name: 'Carbon-14', set: { id: 'C-14', part: 0.3 } },
    { id: 'tritium', name: 'Hydrogen-3, near the top end', set: { id: 'H-3', part: 0.95 } },
    { id: 'yttrium', name: 'Yttrium-90', set: { id: 'Y-90', part: 0.41 } },
  ],
  menus: [{ key: 'id', label: 'Nucleus', options: Object.keys(BETAS).map((k) => [k, `${nuclide(k).name}-${nuclide(k).A}`]) }],
  sliders: [{ key: 'part', label: 'Electron’s share of the energy', min: 0.01, max: 0.99, step: 0.005 }],
  note: 'The shape counts ways to share the energy. It leaves out the pull of the nucleus on the electron, so measured means are a few percent lower.',
  compute(s) { const Q = BETAS[s.id]; return { ...betaDecay({ Q, T: Q * s.part }), left: LEFT[s.id] }; },
  predictions: [
    { id: 'beta-half', scenario: 'phosphorus', ask: 'Make the electron’s share larger, from 0.4 to 0.8. What happens to the neutrino’s energy, and to the two together?', apply(s) { s.part = 0.8; }, watch: [{ id: 'nu', label: 'Neutrino’s energy', get: (c) => c.rest }, { id: 'Q', label: 'The two together', get: (c) => c.T + c.rest }], expect: { nu: 'smaller', Q: 'same' }, why: 'Every decay of one nuclide releases the same energy. What one particle gains, the other gives up.' },
    { id: 'beta-mean', scenario: 'phosphorus', ask: 'Swap phosphorus-32 (1.71 MeV) for yttrium-90 (2.28 MeV). What happens to the electron’s mean energy?', apply(s) { s.id = 'Y-90'; }, watch: [{ id: 'mean', label: 'Mean energy', get: (c) => c.mean }], expect: { mean: 'bigger' }, why: 'The mean is a little over a third of the total for any of these. A larger total gives a larger mean.' },
  ],
  draw(B, s, c) {
    const [a, b] = B.halves(B.small ? 0.44 : 0.46);
    const [w, h] = [a.x1 - a.x0, a.y1 - a.y0];
    const cx = a.x0 + w / 2;
    const cy = a.y0 + h * 0.4;
    const reach = Math.min(w * 0.5, h * 0.5) - 12;
    const part = B.blind ? 0.5 : s.part;
    const len = (f) => 30 + (reach - 34) * f;
    const [ux, uy] = [0.87, -0.5];
    B.arrow(cx, cy, cx + ux * len(part), cy + uy * len(part), C.teal, 3);
    B.ctx.save(); B.ctx.setLineDash([4, 4]); B.line(cx, cy, cx - ux * len(1 - part), cy + uy * len(1 - part), C.purple, 2.5, [5, 5]); B.ctx.restore();
    B.dot(cx - ux * len(1 - part), cy + uy * len(1 - part), 3.5, C.purple);
    const n = nuclide(c.left);
    B.nucleus(cx, cy, B.small ? 13 : 20, Math.min(n.Z, 8), Math.min(n.N, 9));
    B.say('electron', cx + reach * 0.62, a.y0 + 12, { color: C.teal, bold: true });
    B.say('neutrino', cx - reach * 0.62, a.y0 + 12, { color: C.purple, bold: true });
    B.say(`${nuclide(s.id).name}-${nuclide(s.id).A}`, cx, cy + (B.small ? 28 : 38), { color: C.text });
    // The bar: one energy, split in two.
    const [x0, x1, y] = [a.x0 + 14, a.x1 - 14, a.y0 + h * 0.78];
    const cut = x0 + (x1 - x0) * part;
    B.rect(x0, y - 11, cut, y + 11, alpha(C.teal, 0.6));
    B.rect(cut, y - 11, x1, y + 11, alpha(C.purple, 0.6));
    B.say(`total ${keV(c.Q)}`, cx, y + 26, { color: C.text });
    if (B.blind) return;
    B.bead('cut', cut, y, (t, x) => { t.part = clamp((x - x0) / (x1 - x0), 0.01, 0.99); });
    const P = B.chart(b, { lo: 0, hi: c.Q * 1000, label: 'Electron’s energy, keV' }, { lo: 0, hi: 2.4, label: 'How often', ticks: [0, 1, 2], text: () => '' }, { left: 26 });
    const pts = Array.from({ length: 161 }, (_, i) => [(c.Q * 1000 * i) / 160, c.density((c.Q * i) / 160) * c.Q]);
    P.area(pts.filter(([x]) => x <= c.T * 1000 + 1e-9), alpha(C.teal, 0.18));
    P.curve(pts, { color: C.teal, width: 2.5 });
    P.up(c.mean * 1000, C.gold);
    P.note(`mean ${keV(c.mean)}`, c.mean * 1000, 2.4, { dy: 10, dx: 52, color: C.gold, over: true });
    P.bead('T', c.T * 1000, c.density(c.T) * c.Q, (t, x) => { t.part = clamp(x / 1000 / BETAS[t.id], 0.01, 0.99); });
  },
  law: () => [String.raw`n \to p + e^- + \bar\nu`, String.raw`T_e + E_\nu = Q`],
  liveRows: (s, c) => kv('Energy released', keV(c.Q)) + kv('Electron', keV(c.T)) + kv('Neutrino', keV(c.rest)) + kv('Electron’s speed', `${fmt(c.speed)} c`) + kv('Decays with less than this', `${fmt(100 * c.below)}%`),
  readout: (s, c) => cells([['Electron', keV(c.T)], ['Neutrino', keV(c.rest)], ['Mean for electrons', keV(c.mean)]]),
  coach(s, c) {
    if (s.part > 0.9) return { title: 'The top end', body: 'Here the electron takes nearly everything. Few decays do this. The exact shape of this last bit shows how much a neutrino weighs. So far the answer is less than an electronvolt.' };
    if (s.part < 0.08) return { title: 'The neutrino took it', body: 'The electron crawls out, and the neutrino leaves with almost all the energy. It goes through the detector, the building and the Earth. In the 1920s this looked like energy lost.' };
    return { title: 'A spread, not a line', body: 'If only an electron came out, it would have the same energy every time. It does not. So something unseen must share the energy. Pauli proposed it in 1930, and it was caught in 1956.' };
  },
});

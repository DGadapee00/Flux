/** A photocell. Change the color, the brightness and the collector's voltage, and count what arrives. */
import { HC, photoelectric } from '@flux/subjects/physics/modern-light.js';
import { lab } from './kit.js';
import { C, alpha, amount, ball, bead, clamp, graph, halves, hue, lightName, mark, max, path, ring, small, snap, wave, words } from './paint.js';

/** Work functions in eV, from the table on Wikipedia's page. A range there is given here by a value inside it. */
export const METALS = { cesium: 1.95, potassium: 2.29, sodium: 2.75, calcium: 2.87, lead: 4.25, tungsten: 4.5 };
const at = (metal, nm, mW, V) => ({ metal, nm, mW, V });
export default lab({
  id: 'photoelectric', exam: 'u2', title: 'Photoelectric effect',
  hint: 'Drag the bead on the color bar. Drag the collector’s voltage up and down. Or drag the bead on the graph.',
  note: 'We let one photon in a thousand free an electron that gets away. The electrons leave with all energies up to the largest.',
  controls: [
    { key: 'metal', label: 'Metal plate', options: Object.entries(METALS).map(([k, v]) => [k, `${k}, ${v} eV`]) },
    { key: 'nm', label: 'Wavelength of the light (nm)', min: 200, max: 700, step: 1 },
    { key: 'mW', label: 'Power of the light (mW)', min: 0, max: 5, step: 0.1 },
    { key: 'V', label: 'Collector voltage (V)', min: -4, max: 2, step: 0.01 },
  ],
  scenarios: [
    { id: 'base', name: 'Violet light on potassium', v: at('potassium', 400, 1, 0) },
    { id: 'red', name: 'Strong red light on potassium', v: at('potassium', 650, 5, 1) },
    { id: 'stop', name: 'Ultraviolet on sodium, held back', v: at('sodium', 300, 1, -1) },
    { id: 'lead', name: 'Ultraviolet on lead', v: at('lead', 254, 2, 0) },
  ],
  motion: 8,
  compute: (s) => photoelectric({ phi: METALS[s.metal], nm: s.nm, mW: s.mW, V: s.V }),
  gap: 1e-9,
  predictions: [
    { id: 'photoelectric-0', scenario: 'base', ask: 'Double the power of the violet light. What happens to the largest energy of the electrons, and to the current?', apply(s) { s.mW = 2; }, watch: [{ id: 'K', label: 'Largest electron energy', get: (c) => c.K }, { id: 'I', label: 'Current', get: (c) => c.uA }], expect: { K: 'same', I: 'bigger' }, why: 'Twice the power is twice as many photons, each with the same energy. So more electrons come out, and none is faster.' },
    { id: 'photoelectric-1', scenario: 'red', ask: 'The red light is strong, and nothing comes out. Raise the collector’s voltage to 2 V, to pull harder. Is there a current now?', apply(s) { s.V = 2; }, watch: [{ id: 'on', label: 'A current flows', get: (c) => c.uA > 0 }], mode: 'bool', expect: { on: false }, why: 'No electron leaves the metal. One red photon has 1.91 eV, and potassium asks 2.29 eV. There is nothing outside for the collector to pull.' },
  ],
  draw({ B, ctx, free, s, c, blind, hold, t }) {
    const phone = small(free);
    const [left, right] = halves(free, phone ? 0.56 : 0.54);
    const phi = METALS[s.metal];
    // The color bar.
    const bar = { x0: left.x0 + 10, x1: left.x1 - 12, y: left.y1 - 24 };
    const X = (nm) => bar.x0 + ((nm - 200) / 500) * (bar.x1 - bar.x0);
    for (let x = bar.x0; x < bar.x1; x += 2) { const nm = 200 + (500 * (x - bar.x0)) / (bar.x1 - bar.x0); ctx.fillStyle = nm < 380 ? alpha('#8f7fd0', 0.35) : hue(nm); ctx.fillRect(x, bar.y - 5, 2.5, 10); }
    bead(ctx, X(s.nm), bar.y);
    words(ctx, `${amount(s.nm)} nm, ${lightName(s.nm)}`, clamp(X(s.nm), bar.x0 + 62, bar.x1 - 62), bar.y - 22, { color: C.text, edge: true });
    hold('color', X(s.nm), bar.y, (st, x) => { st.nm = snap(clamp(200 + (500 * (x - bar.x0)) / (bar.x1 - bar.x0), 200, 700), 1); });
    // The tube.
    const box = { x0: left.x0 + 14, x1: left.x1 - 58, y0: left.y0 + 20, y1: left.y1 - 54 };
    const [w, h] = [box.x1 - box.x0, box.y1 - box.y0];
    path(ctx, [[box.x0, box.y0], [box.x1, box.y0], [box.x1, box.y1], [box.x0, box.y1]], { color: alpha(C.muted, 0.4), width: 1.5, close: true });
    const plate = box.x0 + 14;
    const coll = box.x1 - 14;
    const [ya, yb] = [box.y0 + 0.2 * h, box.y1 - 0.12 * h];
    path(ctx, [[plate, ya], [plate, yb]], { color: '#b98a5c', width: 7 });
    path(ctx, [[coll, ya], [coll, yb]], { color: C.blue, width: 5 });
    words(ctx, s.metal, plate - 6, box.y0 + 0.2 * h - 13, { align: 'left', color: C.text });
    const color = s.nm < 380 ? '#a795e6' : hue(s.nm);
    const rays = s.mW > 0 ? Math.min(6, Math.ceil(s.mW * 1.2)) : 0;
    for (let i = 0; i < rays; i++) { const y = ya + ((i + 0.5) / rays) * (yb - ya); wave(ctx, plate + 0.55 * w, Math.max(box.y0 + 3, y - 0.3 * h), plate + 7, y, alpha(color, 0.9), { wl: 5 + s.nm / 45, amp: 3.5, phase: -t * 9 }); }
    if (!blind && c.on) {
      const d = coll - plate - 8;
      const n = Math.max(4, Math.min(24, Math.round(6 * s.mW)));
      for (let i = 0; i < n && s.mW > 0; i++) {
        const K = c.K * ((i * 0.618 + 0.2) % 1);
        // Uniform field: the energy left at a share x of the way is K + V x.
        const reach = s.V >= 0 || K > -s.V ? 1 : K / -s.V;
        const q = ((t * (0.35 + 0.25 * Math.sqrt(K)) + i * 0.37) % 1) * (reach < 1 ? 2 : 1);
        const x = reach < 1 ? reach * (1 - (1 - q) ** 2) : q;
        const y = ya + ((i * 0.382 + 0.1) % 1) * (yb - ya);
        ball(ctx, plate + 6 + clamp(x, 0, 1) * d, y, 3.2, reach < 1 ? C.red : C.green);
      }
    }
    // The collector's voltage, on its own scale beside the tube.
    const vx = left.x1 - 26;
    const Y = (v) => box.y1 - ((v + 4) / 6) * h;
    path(ctx, [[vx, box.y0], [vx, box.y1]], { color: alpha(C.muted, 0.6), width: 2 });
    path(ctx, [[vx - 6, Y(0)], [vx + 6, Y(0)]], { color: C.muted, width: 1.5 });
    words(ctx, '0', vx + 14, Y(0), {});
    bead(ctx, vx, Y(s.V), 6);
    words(ctx, `${amount(s.V)} V`, vx - 2, s.V > 1 ? Y(s.V) + 20 : Y(s.V) - 18, { color: C.yellow, edge: true });
    hold('voltage', vx, Y(s.V), (st, x, y) => { st.V = snap(clamp(((box.y1 - y) / h) * 6 - 4, -4, 2), 0.01); });
    // Einstein's line.
    const P = graph(B, right, [0, 1.6], [-5, 4], { xl: 'frequency, 10¹⁵ Hz', yl: 'largest energy, eV' });
    const f = 299.792458 / s.nm;
    path(ctx, [[P.box.x0, P.Y(0)], [P.box.x1, P.Y(0)]], { color: alpha(C.muted, 0.7), width: 1 });
    for (let x = P.X(0.4); x < P.X(0.789); x += 1) { ctx.fillStyle = alpha(hue(299.792458 / P.X.invert(x)), 0.22); ctx.fillRect(x, P.box.y0, 1.5, P.box.y1 - P.box.y0); }
    if (blind) { path(ctx, [[P.X(f), P.box.y0], [P.X(f), P.box.y1]], { color: C.yellow, dash: [4, 4], width: 1.5 }); return; }
    const K = (q) => (HC / 299.792458) * q - phi;
    path(ctx, [[P.X(0), P.Y(-phi)], [P.X(c.f0 / 1e15), P.Y(0)]], { color: alpha(C.pink, 0.6), dash: [5, 5], width: 2 });
    path(ctx, [[P.X(c.f0 / 1e15), P.Y(0)], [P.X(Math.min(1.6, (4 + phi) * 299.792458 / HC)), P.Y(Math.min(4, K(1.6)))]], { color: C.pink, width: 2.5 });
    words(ctx, `−${phi}`, P.X(0) + 8, P.Y(-phi) + 14, { color: C.pink, align: 'left', edge: true });
    ring(ctx, P.X(c.f0 / 1e15), P.Y(0), 5, C.pink);
    if (s.V < 0) path(ctx, [[P.box.x0, P.Y(-s.V)], [P.box.x1, P.Y(-s.V)]], { color: C.blue, dash: [3, 4], width: 1.5 });
    mark(P, f, max(0, c.K));
    hold('graph', P.X(f), P.Y(max(0, c.K)), (st, x) => { st.nm = snap(clamp(299.792458 / max(0.1, P.X.invert(x)), 200, 700), 1); });
  },
  law: () => [String.raw`E=hf=\frac{1240\ \text{eV nm}}{\lambda}`, String.raw`K_{\text{max}}=hf-\phi=eV_{\text{stop}}`],
  rows: (s, c) => [['One photon', `${amount(c.E)} eV`], ['Work function', `${METALS[s.metal]} eV`], ['Largest energy', c.on ? `${amount(c.K)} eV` : 'none come out'], ['Longest wave that works', `${amount(c.edge)} nm`], ['Photons each second', amount(c.rate)], ['Current', `${amount(c.uA)} µA`]],
  cells: (s, c) => [['Photon', `${amount(c.E)} eV`], ['Largest energy', `${amount(c.K)} eV`], ['Stopping', `${amount(c.stop)} V`], ['Current', `${amount(c.uA)} µA`]],
  coach(s, c) {
    if (!c.on) return { title: 'No single photon is enough', body: `Each brings ${amount(c.E)} eV, and ${s.metal} asks ${METALS[s.metal]} eV. More light brings more of the same. It does not add up on one electron.` };
    if (c.uA === 0 && s.mW > 0) return { title: 'All turned back', body: `The fastest electron has ${amount(c.K)} eV. The collector asks for ${amount(-s.V)} eV to reach it. So none arrives.` };
    return { title: 'One photon, one electron', body: 'Color sets the energy of each electron. Brightness sets how many come. The slope of the line is Planck’s constant, and it is the same for every metal.' };
  },
});

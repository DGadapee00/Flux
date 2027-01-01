/** One electron and its levels. Choose where a jump starts and ends, and read the line in the spectrum. */
import { jump } from '@flux/subjects/physics/modern-atoms.js';
import { lab } from './kit.js';
import { C, alpha, amount, ball, bead, clamp, hue, lightName, path, ring, shaft, small, wave, words } from './paint.js';

const at = (a, b, Z = 1) => ({ a, b, Z });
const NAMES = { 1: 'hydrogen', 2: 'helium with one electron', 3: 'lithium with one electron' };
const [LO, HI] = [5, 20000];
export default lab({
  id: 'hydrogen', exam: 'u4', title: 'Hydrogen’s lines',
  hint: 'Drag the two beads on the ladder of levels: the yellow one is the start, the ringed one the end.',
  note: 'On the ladder the heights go as 1/n, to leave room at the top. The orbits are drawn at even steps. Their true radii go as n².',
  controls: [
    { key: 'a', label: 'Level it starts from', min: 1, max: 7, step: 1 },
    { key: 'b', label: 'Level it ends in', min: 1, max: 7, step: 1 },
    { key: 'Z', label: 'Nucleus', options: [[1, 'hydrogen, Z = 1'], [2, 'helium, Z = 2'], [3, 'lithium, Z = 3']] },
  ],
  scenarios: [
    { id: 'base', name: 'The red line: 3 to 2', v: at(3, 2) },
    { id: 'lyman', name: 'To the ground: 2 to 1', v: at(2, 1) },
    { id: 'up', name: 'Light is taken in: 1 to 3', v: at(1, 3) },
    { id: 'he', name: 'Helium with one electron: 4 to 3', v: at(4, 3, 2) },
  ],
  motion: 4,
  compute: (s) => jump({ Z: Number(s.Z), a: s.a, b: s.b }),
  gap: 1e-5,
  predictions: [
    { id: 'hydrogen-0', scenario: 'base', ask: 'The electron falls from 3 to 2 and gives red light. Let it fall from 4 to 2. What happens to the wavelength?', apply(s) { s.a = 4; }, watch: [{ id: 'l', label: 'Wavelength', get: (c) => c.nm }], expect: { l: 'smaller' }, why: 'A longer fall gives a photon with more energy, and so a shorter wave. This one is blue-green.' },
    { id: 'hydrogen-1', scenario: 'lyman', ask: 'Do the same jump, 2 to 1, in helium that has lost one electron. Its nucleus has twice the charge. By what factor does the photon’s energy change?', apply(s) { s.Z = 2; }, watch: [{ id: 'E', label: 'Photon energy', get: (c) => c.E }], mode: 'factor', factors: [8, 4, 2, 1], tol: 0.01, expect: { E: 4 }, why: 'Twice the charge pulls twice as hard, and it also holds the electron at half the distance. So every level is four times as deep.' },
  ],
  draw({ ctx, free, s, c, blind, hold, t }) {
    const phone = small(free);
    const barY = free.y1 - 34;
    const top = free.y0 + 4;
    const low = barY - 40;
    const split = free.x0 + (free.x1 - free.x0) * (phone ? 0.46 : 0.52);
    // The atom, with evenly spaced rings.
    const cx = (free.x0 + split) / 2;
    const cy = (top + low) / 2;
    const R = Math.min(split - free.x0, low - top) / 2 - 8;
    const rad = (n) => (R * n) / 7;
    for (let n = 1; n <= 7; n++) ring(ctx, cx, cy, rad(n), n === s.a || n === s.b ? alpha(C.text, 0.75) : alpha(C.muted, 0.22), [], n === s.a || n === s.b ? 1.8 : 1);
    ball(ctx, cx, cy, 5 + Number(s.Z), C.red, { glow: 8 });
    const visible = c.nm > 380 && c.nm < 750;
    const color = c.same ? C.muted : visible ? hue(c.nm) : '#a795e6';
    const q = clamp((t - 1.4) / 0.5, 0, 1);
    const n = blind || t === 0 ? s.a : s.a + (s.b - s.a) * q;
    const w = 1.2 * t;
    ball(ctx, cx + rad(n) * Math.cos(w), cy - rad(n) * Math.sin(w), 5, C.green, { glow: 6 });
    if (!blind && !c.same && c.out && q > 0) { const d = (t - 1.6) * R * 0.6; const a0 = 0.9; const r0 = rad(s.b) + Math.max(0, d); if (r0 + 34 < 1.5 * R) wave(ctx, cx + r0 * Math.cos(a0), cy - r0 * Math.sin(a0), cx + (r0 + 34) * Math.cos(a0), cy - (r0 + 34) * Math.sin(a0), color, { wl: 9, amp: 4 }); }
    // The ladder.
    const x0 = split + 26;
    const x1 = free.x1 - (phone ? 62 : 84);
    const Y = (m) => top + 14 + ((low - top - 26) * (1 / m - 1 / 7.6)) / (1 - 1 / 7.6);
    for (let m = 1; m <= 7; m++) {
      path(ctx, [[x0, Y(m)], [x1, Y(m)]], { color: m === s.a || m === s.b ? C.text : alpha(C.muted, 0.55), width: m === s.a || m === s.b ? 2.4 : 1.4 });
      if (m < 5 || !phone || m === 7) words(ctx, `${m}`, x0 - 11, Y(m), { color: C.text });
      const E = (-13.598 * Number(s.Z) ** 2) / (m * m);
      if (m < 4 || (!phone && m < 6)) words(ctx, `${amount(E)} eV`, x1 + 6, Y(m), { align: 'left', size: 11 });
    }
    const xa = x0 + (x1 - x0) * 0.3;
    const xb = x0 + (x1 - x0) * 0.72;
    if (s.a !== s.b) { shaft(ctx, xa, Y(s.a), xb - 5 * Math.sign(xb - xa), Y(s.b), blind ? C.muted : color, 3); }
    const near = (y) => [1, 2, 3, 4, 5, 6, 7].reduce((m, i) => (Math.abs(Y(i) - y) < Math.abs(Y(m) - y) ? i : m), 1);
    bead(ctx, xa, Y(s.a));
    ball(ctx, xb, Y(s.b), 6, '#0e0f12', { edge: C.yellow }); ring(ctx, xb, Y(s.b), 10, alpha(C.yellow, 0.5));
    hold('start', xa, Y(s.a), (st, x, y) => { st.a = near(y); }, 26);
    hold('end', xb, Y(s.b), (st, x, y) => { st.b = near(y); }, 26);
    // The spectrum, in steps of equal ratio.
    const [sx0, sx1] = [free.x0 + 10, free.x1 - 10];
    const X = (v) => sx0 + ((sx1 - sx0) * Math.log(v / LO)) / Math.log(HI / LO);
    for (let x = sx0; x < sx1; x += 1.5) { const v = LO * (HI / LO) ** ((x - sx0) / (sx1 - sx0)); ctx.fillStyle = v > 380 && v < 750 ? alpha(hue(v), 0.55) : '#1d1e23'; ctx.fillRect(x, barY - 9, 2, 18); }
    for (const [v, l] of [[10, '10 nm'], [100, '100'], [1000, '1000'], [10000, '10,000']]) { path(ctx, [[X(v), barY + 9], [X(v), barY + 13]], { color: C.muted, width: 1 }); words(ctx, l, X(v), barY + 22, { size: 11 }); }
    if (!blind) {
      for (let m = s.b + 1; m <= 7; m++) { const e = jump({ Z: Number(s.Z), a: m, b: s.b }); path(ctx, [[X(e.nm), barY - 9], [X(e.nm), barY + 9]], { color: alpha(C.text, 0.35), width: 1 }); }
      if (!c.same) { const x = clamp(X(c.nm), sx0, sx1); path(ctx, [[x, barY - 13], [x, barY + 12]], { color: C.yellow, width: 3 }); words(ctx, `${amount(c.nm, 4)} nm`, clamp(x, sx0 + 34, sx1 - 34), barY - 22, { color: C.yellow, bold: true, edge: true }); }
    }
  },
  law: () => [String.raw`E_n=-13.6\ \text{eV}\,\frac{Z^2}{n^2}`, String.raw`hf=E_{\text{start}}-E_{\text{end}}`],
  rows: (s, c) => [['Atom', NAMES[s.Z]], ['Photon', c.same ? 'none' : `${amount(c.E)} eV, ${c.out ? 'given out' : 'taken in'}`], ['Wavelength', c.same ? 'none' : `${amount(c.nm, 4)} nm, ${lightName(c.nm)}`], ['Orbit at the start', `${amount(c.ra)} nm`], ['Orbit at the end', `${amount(c.rb)} nm`]],
  cells: (s, c) => [['Jump', `${s.a} to ${s.b}`], ['Photon', c.same ? 'none' : `${amount(c.E)} eV`], ['Wavelength', c.same ? 'none' : `${amount(c.nm, 4)} nm`], ['Light', c.same ? 'none' : c.out ? 'goes out' : 'comes in']],
  coach(s, c) {
    if (c.same) return { title: 'No jump, no light', body: 'An electron that stays in its level gives off nothing. Bohr had to assume this. Move one of the beads.' };
    if (!c.out) return { title: 'Only the right color will do', body: `Going up takes ${amount(c.E)} eV from one photon. Light of other colors goes through the gas. This makes dark lines in the light of stars.` };
    if (s.b === 2 && Number(s.Z) === 1) return { title: 'The Balmer lines', body: 'Jumps that end in level 2 give the lines you can see. They crowd together toward 365 nm.' };
    return { title: 'A fall gives a photon', body: 'The photon has the whole difference between the two levels. Few levels, few colors.' };
  },
});

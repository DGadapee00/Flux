/** The air of another world. Change the color you look in, and see the planet swell where its gas blocks the light. */
import { sniff } from '@flux/subjects/physics/planets/others.js';
import { cells, kv } from '../ui/shared.js';
import { C, line } from './diagram.js';
import { flatLab } from './flat.js';
import { amount, bead, chart, clamp, halves, trace, words, within } from './paint.js';

const { PI, log10, max, min } = Math;
const SEE = [0.4, 5];
const ppm = (v) => (v >= 1e-3 ? `${amount(100 * v)}%` : `${amount(v * 1e6)} ppm`);
const look = (s, more = {}) => sniff({ Rs: s.Rs, Rp: s.Rp, T: s.T, M: 10 ** s.logM, g: s.g, lam: s.lam, gases: s.gases, cloud: s.cloud, ...more });
const color = (l) => (l < 0.45 ? '#5b6cf0' : l < 0.5 ? '#4aa8e8' : l < 0.57 ? '#62cf6a' : l < 0.6 ? '#f0d54a' : l < 0.64 ? '#f0963a' : l < 0.75 ? '#e2503a' : '#a8433a');
const where = (s) => { const near = [[0.589, 0.03, 'sodium', 'sodium'], [1.4, 0.2, 'water', 'water'], [1.9, 0.2, 'water', 'water'], [1.15, 0.1, 'water', 'water'], [2.7, 0.3, 'water', 'water'], [4.3, 0.3, 'carbon', 'carbon dioxide']].find(([c, w, g]) => s.gases.includes(g) && Math.abs(s.lam - c) < w); return near ? near[3] : null; };

export default flatLab({
  id: 'sniff',
  exam: 'u8',
  title: 'Air of another world',
  hint: 'Drag the pointer along the strip of colors.',
  gapLimit: 1e-4,
  sliders: [
    { key: 'lam', label: 'Wavelength you look in (µm)', min: SEE[0], max: SEE[1], step: 0.005 },
    { key: 'T', label: 'Temperature of the air (K)', min: 150, max: 2000, step: 5 },
    { key: 'logM', label: 'Weight of its molecules (hydrogen atom = 1)', min: log10(2), max: log10(44), step: 0.001, log: true },
  ],
  scenarios: [
    { id: 'wasp', name: 'WASP-39 b, a puffy giant', lam: 4.3, T: 1170, logM: log10(2.3), Rs: 0.94, Rp: 14.24, g: 4.3, gases: ['water', 'carbon', 'sodium'], cloud: 0 },
    { id: 'cloudy', name: 'The same giant under high clouds', lam: 4.3, T: 1170, logM: log10(2.3), Rs: 0.94, Rp: 14.24, g: 4.3, gases: ['water', 'carbon', 'sodium'], cloud: 7.2 },
    { id: 'rocky', name: 'A rocky world with air like ours', lam: 4.3, T: 255, logM: log10(29), Rs: 0.1191, Rp: 1, g: 9.81, gases: ['water', 'carbon'], cloud: 0 },
  ],
  tiny: 'The layer of air is drawn several times too thick. How strongly each gas blocks light is a rough sketch and not a measured spectrum.',
  compute: (s) => look(s),
  predictions: [
    { id: 'sniff-heavy', scenario: 'wasp', ask: 'Swap the light gas for one twelve times as heavy, such as nitrogen. By what factor does the extra dip change?', apply(s) { s.logM = log10(2.3 * 12); }, watch: [{ id: 'x', label: 'Extra dip from one scale height', get: (c) => c.one }], mode: 'factor', factors: [0.0833, 0.5, 1, 12], expect: { x: 0.0833 }, why: 'The scale height is RT/(Mg). Heavy gas lies close to the ground, so there is far less of it to shine through.' },
    { id: 'sniff-color', scenario: 'wasp', ask: 'Look at 3.5 µm and not 4.3 µm, where carbon dioxide blocks light. What happens to the depth of the dip?', apply(s) { s.lam = 3.5; }, watch: [{ id: 'd', label: 'Depth of the dip', get: (c) => c.depth }], expect: { d: 'smaller' }, why: 'At 3.5 µm this air is clearer. Starlight comes through lower down, so the planet looks a little smaller.' },
  ],
  draw(B, s, c, { blind, hold }) {
    const { ctx } = B;
    const [left, right, slim] = halves(B.free, 0.54, 0.52);
    const W = left.x1 - left.x0;
    const strip = slim ? 12 : 16;
    const yS = left.y1 - 22 - strip - (slim ? 12 : 14);
    const box = { x0: left.x0, x1: left.x1, y0: left.y0 + 2, y1: yS - (slim ? 14 : 16) };
    const cx = left.x0 + W / 2; const cy = (box.y0 + box.y1) / 2;
    const tall = (box.y1 - box.y0) / 2;
    const undo = within(ctx, box);
    ctx.fillStyle = blind ? '#d8c27a' : color(s.lam); ctx.globalAlpha = 0.9; ctx.fillRect(box.x0, box.y0, W, box.y1 - box.y0); ctx.globalAlpha = 1;
    const R = min(tall * 0.66, W * 0.3);
    if (!blind) {
      // Air drawn some times too thick, but in the right proportion between colors.
      const grow = 3.2 * (s.g > 8 ? 4 : 1);
      const z = min(tall - R - 2, (R * grow * c.z) / (s.Rp * 6371));
      const g = ctx.createRadialGradient(cx, cy, R, cx, cy, R + max(3, z * 1.25)); g.addColorStop(0, 'rgba(18, 22, 34, 0.96)'); g.addColorStop(0.7, 'rgba(18, 22, 34, 0.8)'); g.addColorStop(1, 'rgba(18, 22, 34, 0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R + max(3, z * 1.25), 0, 2 * PI); ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy, R + z, 0, 2 * PI); ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.2; ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.fillStyle = '#0c0d12'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * PI); ctx.fill();
    undo();
    if (blind) { words(ctx, slim ? 'does it have air?' : 'a planet in front of its star. Does it have air?', left.x0 + W / 2, left.y1 - 9, { color: C.muted }); return; }
    words(ctx, slim ? `air: ${amount(c.z, 2)} km` : `looks ${amount(c.z, 2)} km larger`, cx, cy, { bold: true });
    const X = (l) => left.x0 + 6 + ((l - SEE[0]) / (SEE[1] - SEE[0])) * (W - 12);
    const gr = ctx.createLinearGradient(X(0.4), 0, X(5), 0); [[0, '#5b6cf0'], [0.025, '#4aa8e8'], [0.035, '#62cf6a'], [0.043, '#f0d54a'], [0.055, '#e2503a'], [0.09, '#8a3a34'], [1, '#33201f']].forEach(([u, q]) => gr.addColorStop(u, q));
    ctx.fillStyle = gr; ctx.fillRect(X(0.4), yS, X(5) - X(0.4), strip);
    trace(ctx, [[X(s.lam), yS - 5], [X(s.lam), yS + strip + 5]], C.yellow, 2.5);
    bead(ctx, X(s.lam), yS + strip / 2, slim ? 6 : 7);
    hold(X(s.lam), yS + strip / 2, (st, x) => { st.lam = clamp(SEE[0] + ((x - X(0.4)) / (X(5) - X(0.4))) * (SEE[1] - SEE[0]), ...SEE); }, 44);
    const gas = look(s, { cloud: 0 }).z > look(s, { gases: [] }).z + 0.3 * c.H ? where(s) : null;
    const veiled = s.cloud > 0 && c.z < look(s, { gases: [] }).z + 0.05 * c.H;
    words(ctx, `${amount(s.lam)} µm${veiled ? (slim ? ': clouds' : ': clouds block the light') : gas ? (slim ? `: ${gas === 'carbon dioxide' ? 'CO₂' : gas}` : `: ${gas} blocks the light`) : slim ? ': clear' : ': the air is clearer here'}`, left.x0 + W / 2, left.y1 - 9, { bold: true });
    const all = Array.from({ length: 231 }, (_, i) => SEE[0] + (i * (SEE[1] - SEE[0])) / 230).concat([0.589]).sort((a, b) => a - b).map((l) => [l, look(s, { lam: l }).depth * 100]);
    const lo = c.base * 100; const hi = max(...all.map((q) => q[1]), (c.base + 6 * c.one) * 100);
    const pad = (hi - lo) * 0.14;
    const places = max(0, Math.ceil(-log10(hi - lo)) + 1);
    const P = chart(B, right, { lo: SEE[0], hi: SEE[1], ticks: [1, 2, 3, 4, 5], label: slim ? 'µm' : 'Wavelength, µm' }, { lo, hi: hi + pad, ticks: [lo + (hi - lo) * 0.1, lo + (hi - lo) * 0.9].map((v) => [v, v.toFixed(places)]), label: slim ? 'Dip, %' : 'Depth of the dip, %' });
    line(P, all, { color: C.teal, width: 2 });
    if (!s.cloud) { const mark = (l, t, color2, align = 'center') => Math.abs(l - s.lam) > 0.45 && words(ctx, t, P.X(l), P.Y(look(s, { lam: l }).depth * 100) - 17, { color: color2, align }); mark(1.9, slim ? 'H₂O' : 'water', C.blue); mark(4.3, slim ? 'CO₂' : 'carbon dioxide', C.gold); }
    bead(ctx, P.X(s.lam), P.Y(c.depth * 100));
    hold(P.X(s.lam), P.Y(c.depth * 100), (st, x) => { st.lam = clamp(P.X.invert(x), ...SEE); });
  },
  law: () => [String.raw`H=\frac{RT}{Mg}`, String.raw`\Delta=\frac{2R_pH}{R_\star^2}\ \text{for each } H`],
  liveRows: (s, c) => kv('Dip from the planet alone', ppm(c.base)) + kv('Scale height of its air', `${amount(c.H)} km`) + kv('Looks larger by', `${amount(c.z)} km`) + kv('That is', `${amount(c.steps, 2)} scale heights`) + kv('Extra dip for each one', ppm(c.one)) + kv('Extra dip here', ppm(c.extra)),
  readout: (s, c) => cells([['Scale height', `${amount(c.H)} km`], ['Dip', `${amount(100 * c.depth, 4)}%`], ['Extra, here', ppm(c.extra)], ['For each H', ppm(c.one)]]),
  coach(s, c) {
    if (s.cloud > 0) return { title: 'Nearly a flat line', body: 'High clouds block all colors alike. Only the strongest bands stand out above them, and with higher clouds the line would be flat. A flat line can also mean heavy air, or none. It does not say which.' };
    if (c.one < 5e-5) return { title: 'A whisper', body: 'Each scale height adds less than 50 parts in a million to the dip. It needs a small star, a large telescope, and many dips added together.' };
    return { title: 'A planet with two sizes', body: 'Where a gas blocks the light, the planet looks larger, and the dip is deeper. So the list of depths, color by color, tells which gases are there.' };
  },
});

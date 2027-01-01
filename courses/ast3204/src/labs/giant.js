/** The Sun's future. The learner drags it along its road on the H–R diagram and sees which planets it reaches. */
import { PLANETS, ROAD, giant, onRoad } from '@flux/subjects/physics/giants.js';
import { starColor } from '@flux/subjects/physics/starlight.js';
import { C, alpha, amount, bead, begin, cells, curve, disc, halves, kelvin, kv, makeLab, near, ring, suns, trace, words } from './kit.js';
import { plotIn } from './diagram.js';
import { hrAxes } from './hr.js';

const SLIDERS = [
  { key: 'at', label: 'Along the road (0 is now, 2 and 4 are the giants)', min: 0, max: 4, step: 0.01 },
  { key: 'lost', label: 'Share of its mass it has lost', min: 0, max: 0.45, step: 0.01 },
];
const STAGE = (at) => (at < 0.02 ? 'now' : at < 1 ? 'leaving the main sequence' : at < 1.98 ? 'swelling up' : at < 2.02 ? 'a giant' : at < 2.95 ? 'helium lights, and it shrinks' : at < 3.05 ? 'burning helium' : at < 3.98 ? 'swelling again' : 'a giant again');
const NAMES = { mercury: 'Mercury', venus: 'Venus', earth: 'Earth' };
const TONES = { mercury: '#b9a894', venus: '#e6c27a', earth: '#6fb6e8' };
const road = curve((at) => at, 0, 4, 80).map(([at]) => { const r = onRoad(at); return [r.T, r.L]; });
let P = null;

export default makeLab({
  id: 'giant', exam: 'u9', title: 'How the Sun swells',
  hint: 'Drag the yellow bead along the Sun’s road.',
  gapLimit: 1e-4,
  sliders: SLIDERS,
  scenarios: [
    { id: 'now', name: 'The Sun today', at: 0, lost: 0 },
    { id: 'tip', name: 'The Sun as a giant', at: 2, lost: 0 },
    { id: 'helium', name: 'The Sun burning helium', at: 3, lost: 0.2 },
    { id: 'last', name: 'A giant for the second time', at: 4, lost: 0.3 },
  ],
  tip: 'The star and the orbits share one scale. Between the stages the road is a straight line of our own.',
  compute: giant,
  hand: {
    near: (s, x, y) => { if (!P) return false; const r = onRoad(s.at); return near(x, y, P.X(r.T), P.Y(r.L)); },
    move(s, x, y) {
      // The road doubles back, so look only near where the bead is now.
      let best = [Infinity, s.at];
      for (let a = Math.max(0, s.at - 0.35); a <= Math.min(4, s.at + 0.35); a += 0.01) { const r = onRoad(a); const d = Math.hypot(P.X(r.T) - x, P.Y(r.L) - y); if (d < best[0]) best = [d, a]; }
      s.at = Math.round(best[1] * 100) / 100;
    },
  },
  predictions: [
    { id: 'giant-size', scenario: 'now', ask: 'Turn today’s Sun into a giant. Its surface cools to 3,100 K. What happens to its radius?', apply(s) { s.at = 2; }, watch: [{ id: 'R', label: 'the radius', get: (c) => c.R }], expect: { R: 'bigger' }, why: 'Each square metre of cool gas gives less light, yet the star gives 2300 times as much. So it needs over 27,000 times the surface.' },
    { id: 'giant-earth', scenario: 'last', ask: 'This Sun has lost 30% of its mass, and Earth’s orbit has grown. Give the Sun all its mass back. Does it now reach Earth?', apply(s) { s.lost = 0; }, watch: [{ id: 'e', label: 'Does it reach Earth?', mode: 'bool', get: (c) => c.inside.includes('earth') }], expect: { e: true }, why: 'A lighter Sun holds its planets less tightly, so their orbits grow. Without that loss Earth stays at 215 solar radii, and this giant is 250.' },
  ],
  draw(canvas, s, c, { blind = false } = {}) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = halves(free, 0.48);
    const [w, h] = [left.x1 - left.x0, left.y1 - left.y0];
    // In a narrow box the Sun sits at the left edge, so that the orbits have room.
    const wide = w > 1.3 * h;
    const k = wide ? (h / 2 - 22) / 300 : Math.min((w - 40) / 345, (h - 40) / 363);
    const cx = wide ? left.x0 + w / 2 : left.x0 + 14; const cy = (left.y0 + left.y1) / 2;
    ctx.save(); ctx.beginPath(); ctx.rect(left.x0, left.y0 + 20, w, h - 42); ctx.clip();
    if (!blind) disc(ctx, cx, cy, Math.max(2.5, c.R * k), starColor(c.T));
    else disc(ctx, cx, cy, 2.5, [255, 235, 200]);
    for (const n of Object.keys(PLANETS)) { const r = (blind ? PLANETS[n] : c.orbits[n]) * k; ring(ctx, cx, cy, r, alpha(TONES[n], 0.75), [], 1.2); }
    ctx.restore();
    const spot = { mercury: 0.42, venus: 0, earth: -0.42 };
    for (const n of Object.keys(PLANETS)) {
      const r = (blind ? PLANETS[n] : c.orbits[n]) * k; const a = spot[n];
      const [x, y] = [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      ctx.fillStyle = TONES[n]; ctx.beginPath(); ctx.arc(x, y, 5, 0, 2 * Math.PI); ctx.fill(); ctx.strokeStyle = C.ground || '#0e0f12'; ctx.lineWidth = 1.5; ctx.stroke();
      words(ctx, NAMES[n], x, y + (n === 'earth' ? -14 : 15), { color: C.text, edge: 'rgba(14, 15, 18, 0.9)' });
    }
    words(ctx, blind ? 'orbits today' : STAGE(s.at), left.x0 + w / 2, left.y0 + 10, { color: blind ? C.muted : C.yellow, bold: !blind });
    words(ctx, blind ? 'the Sun is the dot' : `radius ${suns(c.R, amount)}`, left.x0 + w / 2, left.y1 - 8, { color: C.muted });
    if (blind) { P = null; return; }
    P = plotIn(B, right, { lo: 7000, hi: 2500, log: true }, { lo: 0.3, hi: 30000, log: true }, { left: 46, right: 14, top: 38, bottom: 42 });
    hrAxes(P, { temps: [6000, 4000, 3000], powers: [0, 2, 4] });
    trace(P, road, { color: alpha(C.text, 0.55), width: 2 });
    ROAD.forEach(([T, L]) => { ctx.fillStyle = C.muted; ctx.beginPath(); ctx.arc(P.X(T), P.Y(L), 3, 0, 2 * Math.PI); ctx.fill(); });
    bead(P, c.T, c.L);
  },
  law: () => [String.raw`\frac{R}{R_\odot}=\sqrt{\frac{L}{L_\odot}}\left(\frac{5772\text{ K}}{T}\right)^2`],
  liveRows: (s, c) => kv('Surface', kelvin(c.T)) + kv('Total light', suns(c.L, amount)) + kv('Radius', suns(c.R, amount)) + kv('Earth’s orbit', `${amount(c.orbits.earth)} solar radii`) + kv('Earth with no air', kelvin(c.earth)),
  readout: (s, c) => cells([['Surface', kelvin(c.T)], ['Light', suns(c.L, amount)], ['Radius', suns(c.R, amount)], ['Bare Earth', c.inside.includes('earth') ? 'swallowed' : kelvin(c.earth)]]),
  coach(s, c) {
    if (c.inside.includes('earth')) return { title: 'Earth is inside the Sun', body: 'The Sun’s edge has passed Earth’s orbit. If it has lost enough mass by then, the orbit has moved out of reach.' };
    if (c.inside.length) return { title: `It has reached ${c.inside.map((n) => NAMES[n]).join(' and ')}`, body: 'The surface is cool and red, and there is a great deal of it. Earth is outside, and far too hot for water.' };
    if (s.at > 2.02) return { title: 'Smaller and hotter', body: 'The core now fuses helium. The star is a tenth or less of the giant it was.' };
    if (s.at > 0.05) return { title: 'On the way up', body: 'The core has run out of hydrogen. A shell around it now fuses faster and faster, and the outer gas swells and cools.' };
    return { title: 'The Sun today', body: 'The Sun has spent nearly half of its time here. Everything that follows is quick beside it.' };
  },
});

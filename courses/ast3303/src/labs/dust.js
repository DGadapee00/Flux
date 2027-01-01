/** A cloud in the way. The learner drags a dust cloud across the line to a star and sees the star fade and redden. */
import { behind, dustLaw, seenColor, through } from '@flux/subjects/physics/galaxy-gas.js';
import { starColor } from '@flux/subjects/physics/starlight.js';
import { cells, kv } from '../ui/shared.js';
import { C, alpha, begin, dot, fillUnder, line } from './diagram.js';
import { makeLab } from './make.js';
import { amount, bead, clamp, css, disc, graph, halves, path, percent, ring, seeded, slim, words } from './sky.js';

const u = seeded(3);
const PUFFS = Array.from({ length: 60 }, () => { const a = u() * 6.283; const r = Math.sqrt(u()); return [r * Math.cos(a) * 0.82, r * Math.sin(a) * 0.82, 0.16 + 0.2 * u()]; });
const mags = (x) => `${amount(x)} magnitudes`;

export default makeLab({
  id: 'dust', exam: 'u2', title: 'A cloud in the way',
  hint: 'Drag the cloud up or down, across the line from the star to your eye.',
  sliders: [
    { key: 'off', label: 'Cloud off the line (in radii)', min: -1.4, max: 1.4, step: 0.02 },
    { key: 'thick', label: 'Dust through its middle (magnitudes)', min: 0, max: 12, step: 0.1 },
    { key: 'lam', label: 'Wavelength you look at (nm)', min: 400, max: 2200, step: 10 },
  ],
  scenarios: [
    { id: 'blue', name: 'A hot blue star', T: 15000, off: 0.6, thick: 2, lam: 550 },
    { id: 'sunlike', name: 'A star like the Sun', T: 5800, off: 0, thick: 3.1, lam: 550 },
    { id: 'dark', name: 'A dark cloud', T: 9000, off: 0, thick: 10, lam: 550 },
    { id: 'infrared', name: 'The same dark cloud in infrared', T: 9000, off: 0, thick: 10, lam: 2200 },
  ],
  tiny: 'The dust takes 3.1 magnitudes at 550 nm for each magnitude of reddening. It fades faster past 700 nm.',
  compute: through,
  predictions: [
    { id: 'dust-double', scenario: 'sunlike', ask: 'The cloud gets twice as thick. By what factor does the reddening change?', apply(s) { s.thick *= 2; }, watch: [{ id: 'e', label: 'reddening, in magnitudes', get: (c) => c.E }], mode: 'factor', factors: [1, 2, 4, 10], expect: { e: 2 }, why: 'Each layer of dust takes the same number of magnitudes. Two clouds take twice as many of blue and of yellow, so the gap between them doubles too.' },
    { id: 'dust-infrared', scenario: 'dark', ask: 'You stop looking at 550 nm and look at 2200 nm, in the infrared. Does more than a tenth of the light get through now?', apply(s) { s.lam = 2200; }, watch: [{ id: 'l', label: 'more than a tenth gets through', get: (c) => c.left > 0.1 }], mode: 'bool', expect: { l: true }, why: 'In visible light one part in 10,000 comes through. At 2200 nm the same dust takes only 1.2 magnitudes, and a third comes through.' },
  ],
  draw(canvas, s, c, blind) {
    const B = begin(canvas);
    const { ctx, free } = B;
    const [left, right] = blind ? [free, free] : halves(free, 0.54, 0.5);
    const y = left.y0 + 0.5 * (left.y1 - left.y0);
    const [ex, sx] = [left.x0 + 24, left.x1 - 30];
    const R = Math.min(0.28 * (left.y1 - left.y0) / 1.1, 0.24 * (sx - ex));
    const cx = (ex + sx) / 2;
    const cy = blind ? Math.max(left.y0 + 1.1 * R, y - 1.35 * R) : y - s.off * R;
    const star = starColor(s.T);
    const seen = blind ? star : seenColor(s.T, c.A);
    const dim = blind ? 1 : clamp(c.leftV ** 0.4, 0.06, 1);
    path(ctx, [[cx, y], [sx, y]], css(star, 0.85), 3);
    path(ctx, [[ex + 12, y], [cx, y]], css(seen, 0.85 * dim), 3);
    disc(ctx, sx, y, 13, star);
    const deep = blind ? 0.5 : clamp(0.12 + s.thick / 11, 0.12, 0.95);
    for (const [a, b, r] of PUFFS) { ctx.fillStyle = `rgba(74, 58, 52, ${deep * 0.42})`; ctx.beginPath(); ctx.arc(cx + a * R, cy - b * R, r * R, 0, 7); ctx.fill(); }
    ring(ctx, cx, cy, R, 'rgba(190, 150, 120, 0.55)', [3, 4], 1.2);
    // An eye.
    ctx.strokeStyle = C.text; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(ex, y, 13, 8, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = C.text; ctx.beginPath(); ctx.arc(ex, y, 3.5, 0, 7); ctx.fill();
    words(ctx, 'you', ex, y + 22, { color: C.muted, within: left });
    words(ctx, 'star', sx, y + 28, { color: C.muted, within: left });
    if (blind) { words(ctx, 'dust cloud', cx, cy, { edge: '#121316' }); return []; }
    bead(ctx, cx, cy, 7);
    disc(ctx, ex + 14, left.y1 - 26, 10, seen.map((v) => v * dim));
    words(ctx, slim(left) ? `${percent(c.leftV)} at 550 nm` : `what you see: ${percent(c.leftV)} of its light at 550 nm`, ex + 34, left.y1 - 26, { align: 'left', within: left });
    const nm = Array.from({ length: 120 }, (_, i) => 300 + i * 16);
    const top = Math.max(...nm.map((w) => behind(w, s.T, 0)));
    const P = graph(B, right, { lo: 300, hi: 2200 }, { lo: 0, hi: 1.05 }, { xLabel: slim(right) ? 'nm' : 'wavelength, nm', yLabel: 'light', yFmt: (v) => (v === 0 || v === 1 ? String(v) : ''), xFmt: (v) => (v % 1000 ? '' : String(v)), pad: slim(right) ? { left: 28 } : {} });
    const clear = nm.map((w) => [w, behind(w, s.T, 0) / top]);
    const after = nm.map((w) => [w, behind(w, s.T, c.A) / top]);
    line(P, clear, { color: css(star, 0.8), width: 1.5, dash: [5, 4] });
    fillUnder(P, after, css(seen, 0.25));
    line(P, after, { color: css(seen), width: 2.5 });
    line(P, [[s.lam, 0], [s.lam, 1.05]], { color: alpha(C.yellow, 0.5), width: 1.5 });
    dot(P, s.lam, behind(s.lam, s.T, c.A) / top, { color: C.yellow, r: 6, ring: alpha(C.yellow, 0.5) });
    if (!slim(right)) { words(ctx, 'with no cloud (dashed)', P.box.x1 - 4, P.box.y0 + 12, { align: 'right', color: C.muted }); words(ctx, `at ${s.lam} nm, ${percent(c.left)} comes through`, P.box.x1 - 4, P.box.y0 + 30, { align: 'right', color: C.yellow }); }
    return [
      { id: 'lam', x: P.X(s.lam), y: P.Y(0.5), r: 24, far: (x, yy) => (yy > P.box.y0 && yy < P.box.y1 ? Math.abs(x - P.X(s.lam)) : 99), move(st, x) { st.lam = clamp(Math.round((300 + ((x - P.box.x0) / (P.box.x1 - P.box.x0)) * 1900) / 10) * 10, 400, 2200); } },
      { id: 'cloud', x: cx, y: cy, r: Math.max(34, R), move(st, _, yy) { st.off = clamp((y - yy) / R, -1.4, 1.4); } },
    ];
  },
  law: () => [String.raw`A_V = 3.1\,E(B-V)`, String.raw`\frac{F}{F_0} = 10^{-0.4A}`],
  liveRows: (s, c) => kv('Dust at 550 nm', mags(c.A)) + kv('Reddening, blue less yellow', mags(c.E)) + (s.lam === 550 ? '' : kv(`Dust at ${s.lam} nm`, mags(c.here))) + kv('The star’s temperature', `${amount(s.T)} K`) + kv('Its color now fits', `${amount(c.looks)} K`) + kv('It seems farther by', `${amount(c.far)} times`),
  readout: (s, c) => cells([['Dust at 550 nm', `${amount(c.A)} mag`], ['Reddening', `${amount(c.E)} mag`], ['Color fits', `${amount(c.looks)} K`], ['Gets through', percent(c.left)]]),
  coach(s, c) {
    if (c.A < 0.05) return { title: 'A clear line', body: 'The cloud is out of the way. You see the star’s own color.' };
    if (s.lam > 1500) return { title: 'Infrared slips past', body: `At ${s.lam} nm the dust takes only ${percent(dustLaw(s.lam))} of the magnitudes it takes at 550 nm. Infrared telescopes look into clouds and through the disc.` };
    return { title: 'Fainter and redder', body: `Blue light loses more than red. This star is at ${amount(s.T)} K and its color now fits one at ${amount(c.looks)} K. If you forget the dust you get its color and its distance wrong.` };
  },
});

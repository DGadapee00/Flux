import { doubleWell, finiteWell, trial } from '@flux/subjects/physics/qm-wells.js';
import { INK, area, arrow, curve, path, rect, svg, text } from './svg.mjs';

const { PI, sin } = Math;
const clip = (pts, lo, hi) => { const out = []; for (const p of pts) { if (p[1] < lo || p[1] > hi) { out.push([p[0], Math.max(lo, Math.min(hi, p[1]))]); break; } out.push(p); } return out; };
export default {
  modes: () => svg(360, 210, 'A box with three levels at heights one, four and nine. The waves on them have one, two and three half waves.',
    rect(60, 10, 20, 180, INK.wall), rect(280, 10, 20, 180, INK.wall), path([[80, 10], [80, 190], [280, 190], [280, 10]], INK.wall),
    [1, 2, 3].map((n) => { const y = 190 - 17 * n * n; return [path([[80, y], [280, y]], INK.muted, { width: 1, dash: '4 4' }), path(curve((x) => sin(n * PI * x), 0, 1, 80, 280, y, 13), INK.wave, { width: 2.4 }), text(`n = ${n}`, 330, y + 5, INK.text), text(['E₁', '4E₁', '9E₁'][n - 1], 50, y + 5, INK.text, 'end')]; })),
  hunt: () => { const s = { V0: 10, L: 0.6 }; const E = finiteWell(s).levels[0].E; return svg(360, 190, 'Three curves through the same well. One climbs away on the right, one falls away, and the middle one dies to zero.',
    rect(20, 12, 100, 140, INK.wall), rect(220, 12, 120, 140, INK.wall), path([[20, 110], [340, 110]], INK.muted, { width: 1 }),
    [[E * 0.8, INK.red, '5 4'], [E * 1.2, INK.red, '5 4'], [E, INK.chance, '']].map(([e, c, dash]) => { const t = trial({ ...s, E: e }); return path(clip(curve(t.psi, -0.6, 0.66, 20, 340, 110, 18, 240), 14, 150), c, { width: 2.4, dash }); }),
    text('too low: up and away', 338, 176, INK.red, 'end'), text('allowed: dies away', 22, 176, INK.chance, 'start')); },
  kink: () => svg(360, 170, 'A peak with a sharp corner at the middle, falling off on both sides.',
    path([[20, 110], [340, 110]], INK.muted, { width: 1 }), path([[180, 110], [180, 160]], INK.wall, { width: 4 }), area(curve((x) => Math.exp(-Math.abs(x)), -4, 4, 20, 340, 110, 85), 110, INK.wave, 0.15), path(curve((x) => Math.exp(-Math.abs(x)), -4, 4, 20, 340, 110, 85), INK.wave, { width: 2.4 }), text('the slope jumps here', 206, 30, INK.text, 'start'), text('the spike −α δ(x)', 196, 150, INK.wall, 'start')),
  ladder: () => svg(360, 220, 'A parabola with five evenly spaced levels. Arrows go up and down by one level.',
    path(curve((x) => x * x, -3.3, 3.3, 30, 250, 205, 18), INK.wall, { width: 2.4 }),
    [0, 1, 2, 3, 4].map((n) => { const y = 205 - 18 * (2 * n + 1); const w = Math.sqrt(2 * n + 1) * (220 / 6.6); return [path([[140 - w, y], [140 + w, y]], INK.muted, { width: 1.6 }), text(`${['½', '1½', '2½', '3½', '4½'][n]} ħω`, 300, y + 5, INK.text)]; }),
    arrow(125, 151, 125, 119, INK.hand), text('a†', 108, 141, INK.hand), arrow(155, 115, 155, 147, INK.two), text('a', 170, 141, INK.two)),
  beat: () => { const f = (q) => (x) => (sin(PI * x) + q * sin(2 * PI * x)) ** 2; const one = (q, x0, name) => [rect(x0 - 8, 20, 8, 110, INK.wall), rect(x0 + 140, 20, 8, 110, INK.wall), path([[x0, 130], [x0 + 140, 130]], INK.wall), area(curve(f(q), 0, 1, x0, x0 + 140, 130, 31), 130, INK.chance, 0.35), path(curve(f(q), 0, 1, x0, x0 + 140, 130, 31), INK.chance, { width: 2.2 }), text(name, x0 + 70, 156, INK.text)]; return svg(360, 168, 'Two pictures of the density in a box: piled up on the left, and half a period later piled up on the right.', one(1, 20, 'at the start'), one(-1, 200, 'half a period later')); },
  pair: () => { const d = doubleWell({ a: 0.8, w: 0.2, Vb: 3 }); const X = (x) => 30 + (300 * x) / d.full; const one = (q, y, c, name) => [path([[30, y], [330, y]], INK.muted, { width: 1 }), path(curve(q.psi, 0, d.full, 30, 330, y, 24), c, { width: 2.4 }), text(name, 36, y - 42, c, 'start')]; return svg(360, 226, 'The even state has a hump in each well, both up. The odd state has one up and one down.', rect(20, 10, 10, 206, INK.wall), rect(330, 10, 10, 206, INK.wall), rect(X(0.8), 10, X(1) - X(0.8), 206, INK.wall), one(d.hi, 74, INK.two, 'odd, higher'), one(d.lo, 184, INK.wave, 'even, lower')); },
};

/** The drawings in the notes. Each is computed from the same physics as the labs and drawn in the page's own colors. */
import { dwarfCurve } from '@flux/subjects/physics/remnants.js';
import { burnCNO, burnPP } from '@flux/subjects/physics/starcore.js';
import { lightOf, trueMagnitude } from '@flux/subjects/physics/giants.js';
import { balancePoint, edge, seen } from '@flux/subjects/physics/binaries.js';
import { dimming, jeans, passes, road } from '@flux/subjects/physics/starbirth.js';
import { MAIN, leak } from '@flux/subjects/physics/stellar.js';
import { equivalentWidth, voigt, walk } from '@flux/subjects/physics/stargas.js';

const f1 = (x) => String(Number(x.toFixed(1)));
export const text = (x, y, s, { c = 'var(--text-muted)', at = 'middle', size = 12 } = {}) => `<text x="${f1(x)}" y="${f1(y)}" fill="${c}" text-anchor="${at}" font-size="${size}">${s}</text>`;
export const path = (pts, { c = 'var(--text)', w = 2, dash = '', fill = 'none' } = {}) => `<polyline points="${pts.map(([x, y]) => `${f1(x)},${f1(y)}`).join(' ')}" fill="${fill}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
export const circle = (x, y, r, { fill = 'none', c = 'none', w = 1.5, dash = '' } = {}) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${fill}" stroke="${c}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
export const arrow = (x0, y0, x1, y1, c = 'var(--text)', w = 2) => { const L = Math.hypot(x1 - x0, y1 - y0); const [u, v] = [(x1 - x0) / L, (y1 - y0) / L]; const [bx, by] = [x1 - 8 * u, y1 - 8 * v]; return path([[x0, y0], [bx, by]], { c, w }) + `<polygon points="${f1(x1)},${f1(y1)} ${f1(bx - 4 * v)},${f1(by + 4 * u)} ${f1(bx + 4 * v)},${f1(by - 4 * u)}" fill="${c}"/>`; };
export const svg = (w, h, label, inner) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${inner}</svg>`;
/** Axes for a small graph. `x` and `y` map data to pixels; ticks are [value, text]. */
export function frame({ x0 = 46, x1 = 346, y0 = 24, y1 = 176, X, Y, xt = [], yt = [], xl = '', yl = '' }) {
  return path([[x0, y0], [x0, y1], [x1, y1]], { c: 'var(--text-muted)', w: 1.2 })
    + xt.map(([v, t]) => path([[X(v), y1], [X(v), y1 + 4]], { c: 'var(--text-muted)', w: 1 }) + text(X(v), y1 + 16, t)).join('')
    + yt.map(([v, t]) => path([[x0 - 4, Y(v)], [x0, Y(v)]], { c: 'var(--text-muted)', w: 1 }) + text(x0 - 7, Y(v) + 4, t, { at: 'end' })).join('')
    + text(x1, y1 + 32, xl, { at: 'end' }) + text(6, y0 - 10, yl, { at: 'start' });
}
export const lin = (a, b, p, q) => (v) => p + ((v - a) / (b - a)) * (q - p);
export const log = (a, b, p, q) => (v) => p + (Math.log(v / a) / Math.log(b / a)) * (q - p);
export const along = (g, a, b, n = 80) => Array.from({ length: n + 1 }, (_, i) => g(a + ((b - a) * i) / n));

export const FIGURES = {
  /** Two lines of sight into the same gas, both ending one optical depth down. */
  seeing() {
    const s = ['rgba(240,172,95,.10)', 'rgba(240,172,95,.22)', 'rgba(240,172,95,.40)', 'rgba(240,172,95,.62)'].map((c, i) => `<rect x="10" y="${40 + 34 * i}" width="340" height="34" fill="${c}"/>`).join('');
    return svg(360, 200, 'Light from deep in the gas is stopped. Light from one optical depth down gets out', s
      + path([[10, 108], [350, 108]], { c: 'var(--green)', w: 1.5, dash: '5 4' }) + text(346, 102, 'one optical depth down', { c: 'var(--green)', at: 'end' })
      + arrow(90, 106, 90, 12, 'var(--text)') + text(98, 24, 'gets out', { at: 'start' })
      + path([[50, 168], [62, 150], [44, 140], [66, 128]], { c: 'var(--red)' }) + circle(66, 128, 4, { fill: 'var(--red)' }) + text(76, 150, 'stopped on the way', { c: 'var(--text)', at: 'start' })
      + text(14, 192, 'deeper, hotter, thicker', { at: 'start' }) + text(346, 56, 'high, cool, thin', { at: 'end' }));
  },
  walk() {
    const p = walk(9, 12);
    const k = 78 / 9;
    return svg(360, 190, 'A random walk of many short steps from the middle of a ball to its edge', circle(180, 95, 78, { c: 'var(--gold)', fill: 'rgba(240,172,95,.12)' })
      + path(p.map(([x, y]) => [180 + k * x, 95 - k * y]), { c: 'var(--text)', w: 1.2 }) + circle(180, 95, 3.5, { fill: 'var(--text)' })
      + circle(180 + k * p.at(-1)[0], 95 - k * p.at(-1)[1], 4.5, { fill: 'var(--red)' }) + text(270, 40, `${p.length - 1} steps`, { c: 'var(--red)', at: 'start' }) + text(270, 56, 'to go 9', { c: 'var(--red)', at: 'start' }));
  },
  growth() {
    const X = log(0.03, 1e5, 46, 346);
    const Y = log(0.04, 120, 176, 24);
    const c = along((e) => [X(10 ** e), Y(equivalentWidth(10 ** e, 0.01, voigt, 200))], -1.5, 5, 60);
    return svg(360, 214, 'The width of a line against the number of atoms: steep, then flat, then a slope of one half', frame({ X, Y, xt: [[0.1, '0.1'], [10, '10'], [1000, '1000']], yt: [[0.1, '0.1'], [1, '1'], [10, '10'], [100, '100']], xl: 'atoms in the way', yl: 'width of the line' })
      + path(c, { c: 'var(--blue)', w: 2.5 }) + text(118, 140, 'weak: W ∝ N', { at: 'start', c: 'var(--text)' }) + text(190, 66, 'full: hardly grows', { c: 'var(--text)' }) + text(346, 92, 'wings: W ∝ √N', { at: 'end', c: 'var(--text)' }));
  },
  /** One patch of light at 1, 2 and 3 times the distance. */
  spread() {
    const at = [90, 180, 270].map((x, i) => { const h = 22 * (i + 1); const sh = h * 0.45; const cell = (r, c) => { const [a, b] = [-h + (2 * h * c) / (i + 1), -h + (2 * h * (c + 1)) / (i + 1)]; const [u, v] = [-sh + (2 * sh * r) / (i + 1), -sh + (2 * sh * (r + 1)) / (i + 1)]; return `<polygon points="${[[u, a], [v, a], [v, b], [u, b]].map(([p, q]) => `${f1(x + p)},${f1(95 + q + p * 0.35)}`).join(' ')}" fill="var(--gold)" fill-opacity="${f1(0.9 / (i + 1) ** 1.2)}" stroke="var(--text-muted)" stroke-width="1"/>`; }; return Array.from({ length: (i + 1) ** 2 }, (_, k) => cell(Math.floor(k / (i + 1)), k % (i + 1))).join(''); });
    return svg(360, 200, 'The same light covers one square, then four, then nine', path([[20, 95], [300, 24]], { c: 'var(--text-muted)', w: 1 }) + path([[20, 95], [300, 166]], { c: 'var(--text-muted)', w: 1 }) + at.join('') + circle(20, 95, 8, { fill: 'var(--gold)' }) + text(90, 190, 'd: 1 square') + text(180, 190, '2d: 4') + text(270, 190, '3d: 9'));
  },
  levels() {
    const Y = (E) => 30 + (-E / 13.6) * 140;
    const E = (n) => -13.6 / n ** 2;
    return svg(360, 200, 'The energy levels of hydrogen, with jumps from the second level in the visible and from the first in the ultraviolet', [1, 2, 3, 4, 5].map((n) => path([[60, Y(E(n))], [n > 3 ? 250 : 290, Y(E(n))]], { c: 'var(--text)', w: 1.6 })).join('')
      + text(54, Y(E(1)) + 4, 'n = 1', { at: 'end' }) + text(54, Y(E(2)) + 4, '2', { at: 'end' }) + text(54, Y(E(3)) + 6, '3', { at: 'end' })
      + arrow(110, Y(E(1)), 110, Y(E(2)), 'var(--blue)') + arrow(135, Y(E(1)), 135, Y(E(3)), 'var(--blue)') + text(150, 130, 'from 1: ultraviolet', { at: 'start', c: 'var(--blue)' })
      + arrow(200, Y(E(2)), 200, Y(E(3)), 'var(--red)') + arrow(225, Y(E(2)), 225, Y(E(4)), 'var(--red)') + text(240, 58, 'from 2: visible', { at: 'start', c: 'var(--red)' })
      + text(296, Y(0) - 4, 'free', { at: 'start' }) + path([[60, Y(0)], [290, Y(0)]], { c: 'var(--text-muted)', w: 1, dash: '4 4' }));
  },
  lives() {
    const rows = [[0.5, 'var(--red)'], [1, 'var(--gold)'], [2, 'var(--text)'], [5, 'var(--blue)'], [10, 'var(--blue)'], [20, 'var(--blue)']];
    const X = log(0.004, 100, 70, 300);
    const t = (M) => 10.5 * M ** -2.5;
    const say = (v) => (v >= 1 ? `${Number(v.toPrecision(3))} billion` : `${Math.round(v * 1000)} million`);
    return svg(360, 190, 'How long stars of six masses last, on a logarithmic scale', rows.map(([M, c], i) => `<rect x="70" y="${18 + i * 27}" width="${f1(X(t(M)) - 70)}" height="15" rx="3" fill="${c}" fill-opacity=".75"/>` + text(62, 30 + i * 27, `${M} ${M === 1 ? 'Sun' : 'Suns'}`, { at: 'end' }) + (X(t(M)) > 260 ? text(X(t(M)) - 6, 30 + i * 27, say(t(M)), { at: 'end', c: 'var(--surface-0, #111)' }) : text(X(t(M)) + 6, 30 + i * 27, say(t(M)), { at: 'start' }))).join('') + text(350, 186, 'years on the main sequence, each step to the right is a factor', { at: 'end', size: 10 }));
  },
  dwarfs() {
    const X = lin(0.2, 1.5, 46, 346);
    const Y = lin(0, 16000, 176, 24);
    const pts = dwarfCurve().filter((d) => d.M > 0.25 && d.km < 16000);
    return svg(360, 214, 'The radius of a white dwarf against its mass: it falls to nothing at 1.44 Suns', frame({ X, Y, xt: [[0.4, '0.4'], [0.8, '0.8'], [1.2, '1.2']], yt: [[0, '0'], [6371, 'Earth'], [14000, '14,000']], xl: 'mass, Suns', yl: 'radius, km' })
      + path([[46, Y(6371)], [346, Y(6371)]], { c: 'var(--green)', w: 1, dash: '4 4' }) + path(pts.map((d) => [X(d.M), Y(d.km)]), { c: 'var(--blue)', w: 2.5 }) + path([[X(1.44), 176], [X(1.44), 30]], { c: 'var(--red)', w: 1.5, dash: '5 4' }) + text(X(1.44) - 6, 40, 'the limit', { at: 'end', c: 'var(--red)' }));
  },
  chains() {
    const X = log(8, 40, 46, 346); const Y = log(1e-5, 1e3, 176, 24);
    const c = (f) => along((T) => [T, f(T)], 8, 40, 60).filter(([, v]) => v > 1e-5 && v < 1e3).map(([a, b]) => [X(a), Y(b)]);
    return svg(360, 214, 'Fusion power against core temperature for protons alone and with carbon', frame({ X, Y, xt: [[10, '10'], [20, '20'], [40, '40']], yt: [[1e-3, '10⁻³'], [1, '1'], [1e3, '10³']], xl: 'core, million K', yl: 'watts from a kilogram' })
      + path(c((T) => burnPP(T, 1e5, 0.7)), { c: 'var(--gold)', w: 2.5 }) + path(c((T) => burnCNO(T, 1e5, 0.7, 0.009)), { c: 'var(--blue)', w: 2.5 })
      + path([[X(15.7), 176], [X(15.7), 40]], { c: 'var(--text-muted)', w: 1, dash: '4 4' }) + text(X(15.7) - 5, 50, 'the Sun', { at: 'end' }) + text(60, 118, 'protons alone', { at: 'start', c: 'var(--gold)' }) + text(344, 100, 'with carbon', { at: 'end', c: 'var(--blue)' }));
  },
  boil() {
    const X = lin(0, 1, 60, 340); const Y = lin(0.3, 1.02, 150, 20);
    const c = (g) => along((h) => [X(h), Y(Math.exp(-g * h))], 0, 1, 30);
    return svg(360, 190, 'Temperature against height for a lifted blob, and for a steep and a gentle surrounding gas', frame({ x0: 60, x1: 340, y0: 20, y1: 150, X, Y, xt: [[0, 'start'], [1, 'higher']], xl: 'height', yl: 'temp.' })
      + path(c(1), { c: 'var(--red)', w: 2.5 }) + path(c(0.15), { c: 'var(--green)', w: 2.5 }) + path(c(0.4), { c: 'var(--blue)', w: 2.5, dash: '6 4' })
      + text(336, Y(Math.exp(-0.15)) - 8, 'calm', { at: 'end', c: 'var(--green)' }) + text(X(0.45), Y(Math.exp(-0.18)) + 17, 'the blob', { at: 'start', c: 'var(--blue)' }) + text(336, Y(Math.exp(-1)) - 14, 'boils', { at: 'end', c: 'var(--red)' }));
  },
  giants() {
    const k = 0.27; const a = (x, r, c) => path(along((t) => [x + r * k * Math.cos(t), 100 - r * k * Math.sin(t)], -1.15, 1.15, 40), { c, w: 1.2, dash: '4 4' });
    const one = (x, R, c, t, far) => circle(x, 100, Math.max(1.6, R * k), { fill: c }) + a(x, far, 'var(--blue)') + text(x, 192, t) + text(x, 208, `${R}`, { c: 'var(--text)' });
    return svg(400, 216, 'The Sun today, as a giant, burning helium and as a giant again, to one scale', one(14, 1, 'var(--text)', 'now', 215) + one(132, 166, '#ffb46b', 'giant', 215) + one(212, 10, '#ffdcb0', 'helium', 269) + one(312, 250, '#ffb46b', 'giant again', 307));
  },
  beatlight() {
    const X = log(3, 60, 46, 346); const Y = log(800, 25000, 176, 24);
    const L = (P) => lightOf(trueMagnitude(P));
    const q = L(5.37);
    return svg(360, 214, 'True light against the length of the beat, both on stretched scales', frame({ X, Y, xt: [[3, '3'], [10, '10'], [30, '30']], yt: [[1000, '10³'], [10000, '10⁴']], xl: 'one beat, days', yl: 'true light, Suns' })
      + path([[X(5.37), 176], [X(5.37), Y(q)], [46, Y(q)]], { c: 'var(--text-muted)', w: 1, dash: '4 4' }) + path([[X(3), Y(L(3))], [X(60), Y(L(60))]], { c: 'var(--blue)', w: 2.5 })
      + circle(X(5.37), Y(q), 5, { fill: 'var(--gold)' }) + text(X(5.37) + 12, Y(q) + 14, 'Delta Cephei', { at: 'start', c: 'var(--text)' }));
  },
  dips() {
    const X = lin(-0.25, 0.75, 46, 346); const Y = lin(0.45, 1.02, 150, 24);
    const c = along((t) => [X(t), Y(seen({ R1: 1, R2: 0.8, T1: 9000, T2: 6800, a: 5, tilt: 88, phase: t }).light)], -0.25, 0.75, 240);
    const pair = (t, front) => { const [x, y] = [X(t), 176]; const hot = circle(x - 3, y, 11, { fill: 'var(--blue)' }); const cool = circle(x + 3, y, 9, { fill: 'var(--red)' }); return front ? hot + cool : cool + hot; };
    return svg(360, 214, 'Light of a pair of stars through one turn, with a deep dip and a shallow dip', path([[46, 24], [46, 150], [346, 150]], { c: 'var(--text-muted)', w: 1.2 }) + text(6, 14, 'light', { at: 'start' })
      + path(c, { c: 'var(--gold)', w: 2.5 }) + pair(0, true) + pair(0.5, false) + text(X(0), 204, 'cool star in front') + text(X(0.5), 204, 'hot star in front'));
  },
  lobes() {
    const one = (m, x, dir, k) => { const up = along((t) => { const r = edge(m, Math.cos(t), Math.sin(t)); return [x + dir * k * r * Math.cos(t), 95 - k * r * Math.sin(t)]; }, 0, Math.PI, 60); return [...up, ...[...up].reverse().map(([a, b]) => [a, 190 - b])]; };
    const k = 165; const x = 125; const m = 0.75; const b = x + k * balancePoint(m);
    return svg(360, 200, 'The own ground of each star in a pair, meeting at a crossing point', path(one(m, x, 1, k), { c: 'var(--text)', w: 2, fill: 'rgba(240,172,95,.12)' }) + path(one(1 - m, x + k, -1, k), { c: 'var(--text)', w: 2, fill: 'rgba(90,190,215,.12)' })
      + circle(x, 95, 7, { fill: 'var(--gold)' }) + circle(x + k, 95, 5, { fill: 'var(--blue)' }) + text(x, 122, '3 Suns', { c: 'var(--text)' }) + text(x + k, 120, '1 Sun', { c: 'var(--text)' })
      + path([[b, 90], [b, 30]], { c: 'var(--red)', w: 1, dash: '4 3' }) + circle(b, 95, 4, { fill: 'var(--red)' }) + text(b, 22, 'either way', { c: 'var(--red)' }));
  },
  jeans() {
    const X = log(10, 1e6, 46, 340); const Y = log(0.3, 1e4, 176, 24);
    const c = (T) => along((u) => [10 ** u, jeans(10 ** u, T)], 1, 6, 30).filter(([, m]) => m > 0.3 && m < 1e4).map(([a, b]) => [X(a), Y(b)]);
    return svg(360, 214, 'The least mass that falls in against the density of the gas, for two temperatures', frame({ X, Y, xt: [[10, '10'], [1e3, '10³'], [1e5, '10⁵']], yt: [[1, '1'], [100, '100'], [1e4, '10⁴']], xl: 'particles in a cm³', yl: 'mass, Suns' })
      + path(c(10), { c: 'var(--blue)', w: 2.5 }) + path(c(80), { c: 'var(--red)', w: 2.5 }) + text(76, 128, '10 K', { c: 'var(--blue)' }) + text(118, 40, '80 K', { c: 'var(--red)' })
      + circle(X(11500), Y(10), 5, { fill: 'var(--gold)' }) + text(X(11500) + 9, Y(10) + 5, 'Bok globule', { at: 'start', c: 'var(--text)' }));
  },
  dustcurve() {
    const X = lin(400, 2400, 46, 340); const Y = log(1e-10, 1, 176, 24);
    const c = along((l) => [l, passes(dimming(l, 20))], 400, 2400, 120).filter(([, v]) => v > 1e-10).map(([a, b]) => [X(a), Y(b)]);
    return svg(360, 214, 'Share of light that gets through the dust against wavelength', `<rect x="46" y="24" width="${X(750) - 46}" height="152" fill="rgba(128,128,128,.14)"/>` + frame({ X, Y, xt: [[550, '550'], [1200, '1200'], [2200, '2200']], yt: [[1, '1'], [0.01, '10⁻²'], [1e-4, '10⁻⁴'], [1e-6, '10⁻⁶'], [1e-8, '10⁻⁸']], xl: 'wavelength, nm', yl: 'share that gets through' })
      + path(c, { c: 'var(--gold)', w: 2.5 }) + text((46 + X(750)) / 2, 40, 'seen') + text(230, 110, 'infrared', { c: 'var(--text)' }));
  },
  tracks() {
    const X = log(14000, 3000, 46, 340); const Y = log(0.03, 200, 176, 24);
    const one = (M, name, dx, dy) => { const w = road(M); const top = Math.min(200, leak(M) * 12); return path([[X(w.T), Y(top)], [X(w.T), Y(w.end.L)], [X(w.end.T), Y(w.end.L)]], { c: 'var(--red)', w: 2.2 }) + circle(X(w.end.T), Y(w.end.L), 4, { fill: 'var(--blue)' }) + text(X(w.end.T) + dx, Y(w.end.L) + dy, name, { at: 'end', c: 'var(--text)' }); };
    return svg(360, 214, 'Three young stars move down and then left to the main sequence', frame({ X, Y, xt: [[10000, '10,000'], [6000, '6,000'], [4000, '4,000']], yt: [[0.1, '0.1'], [1, '1'], [10, '10'], [100, '100']], xl: 'surface, K (hotter to the left)', yl: 'light, Suns' })
      + path(MAIN.filter(([M, T]) => T < 14000 && leak(M) < 200).map(([M, T]) => [X(T), Y(leak(M))]), { c: 'var(--blue)', w: 1.5, dash: '5 4' }) + one(3, '3 Suns', -8, 14) + one(1, '1 Sun', -9, 14) + one(0.5, '½ Sun', -12, 12));
  },
};

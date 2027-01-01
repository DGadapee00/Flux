/** The drawings in the notes. Each is computed from the same physics as the labs and drawn in the page's own colors. */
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
};

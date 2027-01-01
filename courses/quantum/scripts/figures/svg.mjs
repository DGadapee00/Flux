/** A few shapes for the figures, in the notes' own theme colors. */
export const INK = { text: 'var(--text)', muted: 'var(--text-muted)', wave: 'var(--blue)', chance: 'var(--green)', wall: 'var(--gold)', two: 'var(--pink, #d147bd)', hand: 'var(--yellow)', red: 'var(--red)' };
const r = (x) => Number(x.toFixed(1));
export const svg = (w, h, label, ...kids) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${kids.flat(9).join('')}</svg>`;
export const path = (pts, color, { width = 2, dash = '', fill = 'none', close = false, op = 1 } = {}) => `<path d="M${pts.map(([x, y]) => `${r(x)},${r(y)}`).join('L')}${close ? 'Z' : ''}" stroke="${color ?? 'none'}" stroke-width="${width}" fill="${fill}"${dash ? ` stroke-dasharray="${dash}"` : ''}${op < 1 ? ` opacity="${op}"` : ''} stroke-linejoin="round"/>`;
export const area = (pts, y0, color, op = 0.3) => `<path d="M${r(pts[0][0])},${r(y0)}L${pts.map(([x, y]) => `${r(x)},${r(y)}`).join('L')}L${r(pts.at(-1)[0])},${r(y0)}Z" fill="${color}" opacity="${op}"/>`;
export const text = (s, x, y, color = INK.muted, anchor = 'middle', o = '') => `<text x="${r(x)}" y="${r(y)}" fill="${color}" text-anchor="${anchor}"${o ? ` ${o}` : ''}>${s}</text>`;
export const rect = (x, y, w, h, color, op = 0.2) => `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" fill="${color}" opacity="${op}"/>`;
export const circle = (x, y, rad, color, { fill = 'none', width = 1.5, dash = '' } = {}) => `<circle cx="${r(x)}" cy="${r(y)}" r="${r(rad)}" stroke="${color}" stroke-width="${width}" fill="${fill}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
export const dot = (x, y, rad, color) => `<circle cx="${r(x)}" cy="${r(y)}" r="${r(rad)}" fill="${color}"/>`;
export function arrow(x0, y0, x1, y1, color, width = 2) {
  const L = Math.hypot(x1 - x0, y1 - y0);
  const [u, v] = [(x1 - x0) / L, (y1 - y0) / L];
  const h = Math.min(9, L * 0.5);
  return path([[x0, y0], [x1 - u * h * 0.8, y1 - v * h * 0.8]], color, { width }) + `<polygon points="${[[x1, y1], [x1 - u * h - v * h * 0.45, y1 - v * h + u * h * 0.45], [x1 - u * h + v * h * 0.45, y1 - v * h - u * h * 0.45]].map(([x, y]) => `${r(x)},${r(y)}`).join(' ')}" fill="${color}"/>`;
}
/** Points of f from a to b, mapped to a box: x in [a, b] to [x0, x1], and value v to y0 − v·k. */
export const curve = (f, a, b, x0, x1, y0, k, n = 120) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [x0 + t * (x1 - x0), y0 - k * f(a + t * (b - a))]; });

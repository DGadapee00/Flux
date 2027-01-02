/**
 * Helpers for clean, theme-safe inline SVG figures in EML 3015 notes.
 * Every color uses CSS custom properties so light and dark themes render cleanly.
 */
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const n = (v) => Number(v.toFixed(1));

export const COL = {
  text: 'var(--text, #e8eaf0)',
  muted: 'var(--text-muted, #9aa3b2)',
  bg: 'var(--bg, #0e0f12)',
  field: 'var(--field, #56a8f5)',
  teal: 'var(--teal, #39b9a6)',
  gold: 'var(--gold, #e5b84b)',
  copper: 'var(--copper, #d97b4c)',
  blue: 'var(--blue, #5b9cf6)',
  red: 'var(--red, #e0635d)',
  ok: 'var(--ok, #4dc47e)',
};

export const svg = (w, h, label, body, caption = '') =>
  `<figure class="fig"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">${body}</svg>${caption ? `<figcaption>${caption}</figcaption>` : ''}</figure>`;

export const line = (x1, y1, x2, y2, { stroke = COL.text, width = 1.5, dash = '' } = {}) =>
  `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${stroke}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;

export const rect = (x, y, w, h, { fill = 'none', stroke = COL.text, width = 1.2, opacity = 1, rx = 0 } = {}) =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}" fill-opacity="${opacity}" stroke="${stroke}" stroke-width="${width}"${rx ? ` rx="${rx}"` : ''}/>`;

export const circle = (cx, cy, r, { fill = 'none', stroke = COL.text, width = 1.4, dash = '' } = {}) =>
  `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;

export const poly = (pts, { fill = 'none', stroke = COL.text, width = 1.6, dash = '', opacity = 1 } = {}) =>
  `<polyline points="${pts.map(([x, y]) => `${n(x)},${n(y)}`).join(' ')}" fill="${fill}" fill-opacity="${opacity}" stroke="${stroke}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;

export const polygon = (pts, { fill = 'none', stroke = COL.text, width = 1.2, opacity = 1 } = {}) =>
  `<polygon points="${pts.map(([x, y]) => `${n(x)},${n(y)}`).join(' ')}" fill="${fill}" fill-opacity="${opacity}" stroke="${stroke}" stroke-width="${width}"/>`;

export const text = (x, y, t, { fill = COL.text, anchor = 'middle', size = 11, weight = 500 } = {}) =>
  `<text x="${n(x)}" y="${n(y)}" fill="${fill}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}">${esc(t)}</text>`;

export function arrow(x1, y1, x2, y2, { stroke = COL.teal, width = 1.6, head = 6 } = {}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const ax = x2 - ux * head;
  const ay = y2 - uy * head;
  return (
    line(x1, y1, x2, y2, { stroke, width }) +
    polygon(
      [
        [x2, y2],
        [ax + px * head * 0.45, ay + py * head * 0.45],
        [ax - px * head * 0.45, ay - py * head * 0.45],
      ],
      { fill: stroke, stroke: 'none' },
    )
  );
}

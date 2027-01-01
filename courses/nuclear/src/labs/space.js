/** The part of the canvas no panel covers. On a phone, the band between the header and the sheet. */
function visible(sel) {
  const el = document.querySelector(sel);
  if (!el || el.hidden) return null;
  const s = getComputedStyle(el);
  if (s.display === 'none' || s.visibility === 'hidden') return null;
  const r = el.getBoundingClientRect();
  return r.width > 1 && r.height > 1 ? r : null;
}
export function freeRect(w, h) {
  if (typeof document === 'undefined') return { x0: 0, y0: 0, x1: w, y1: h };
  const gap = 10;
  let x0 = gap;
  let x1 = w - gap;
  let y0 = gap;
  let y1 = h - gap;
  if (w <= 720) {
    const head = visible('.brand');
    if (head) y0 = head.bottom + gap;
    const feet = ['#toggles', '#btn-sheet', '#controls', '#eq-panel', '#readout', '#problems'].map(visible).filter(Boolean);
    for (const r of feet) if (r.top > y0 + 40) y1 = Math.min(y1, r.top - gap);
  } else {
    for (const sel of ['.brand', '#eq-panel', '#problems']) {
      const r = visible(sel);
      if (r && r.left < w / 2) x0 = Math.max(x0, r.right + gap);
    }
    const right = visible('#controls');
    if (right) x1 = Math.min(x1, right.left - gap);
    const tog = visible('#toggles');
    if (tog && tog.left < x1 && tog.right > x0) y0 = Math.max(y0, tog.bottom + gap);
    const bar = visible('#readout');
    if (bar && bar.left < x1 && bar.right > x0) y1 = Math.min(y1, bar.top - gap);
    const hint = visible('#hint-bar');
    if (hint) y1 = Math.min(y1, hint.top - gap);
  }
  if (x1 - x0 < 160) {
    x0 = gap;
    x1 = w - gap;
  }
  if (y1 - y0 < 140) {
    y0 = h * 0.25;
    y1 = h * 0.62;
  }
  return { x0, y0, x1, y1 };
}

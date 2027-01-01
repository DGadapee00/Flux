/** Pieces the flat labs draw with, and the way they write numbers. All positions are pixels. */
import { C, alpha, axisMap } from './diagram.js';

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const SUPER = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
/** A power of ten as people write it. */
export const power = (e) => (e === 0 ? '1' : e === 1 ? '10' : `10${[...String(e)].map((d) => SUPER[d]).join('')}`);

/** Three figures, in words above a million, and as a power of ten past the ends. */
export function amount(x, figures = 3) {
  const a = Math.abs(x);
  if (a === 0) return '0';
  if (a < 1e-3 || a >= 1e15) {
    const e = Math.floor(Math.log10(a) + 1e-12);
    const m = Number((x / 10 ** e).toPrecision(2));
    return `${m} × ${power(e)}`.replace('-', '−');
  }
  if (a >= 999.5e9) return `${Number((x / 1e12).toPrecision(figures))} trillion`;
  if (a >= 999.5e6) return `${Number((x / 1e9).toPrecision(figures))} billion`;
  if (a >= 999.5e3) return `${Number((x / 1e6).toPrecision(figures))} million`;
  if (a >= 1000) return Number(x.toPrecision(figures)).toLocaleString('en-US').replace('-', '−');
  return String(Number(x.toPrecision(figures))).replace('-', '−');
}

export function words(ctx, text, x, y, { color = C.text, align = 'center', bold = false, edge = null, small = false } = {}) {
  ctx.save();
  ctx.font = `${bold ? '600 13px' : small ? '11px' : '12px'} Inter, system-ui, -apple-system, 'Segoe UI', sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = 3;
    ctx.strokeText(text, x, y);
  }
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** Words kept between two edges, centred on x when they fit there. */
export function wordsWithin(ctx, text, x, y, lo, hi, o = {}) {
  ctx.save();
  ctx.font = `${o.bold ? '600 13px' : '12px'} Inter, system-ui, -apple-system, 'Segoe UI', sans-serif`;
  const w = ctx.measureText(text).width / 2 + 2;
  ctx.restore();
  words(ctx, text, clamp(x, lo + w, Math.max(lo + w, hi - w)), y, { ...o, align: 'center' });
}

export const rgba = ([r, g, b], a = 1) => `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${a})`;
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * clamp(t, 0, 1));

/** A glowing star. */
export function sun(ctx, x, y, r, rgb = [255, 226, 150]) {
  ctx.save();
  const g = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 2);
  g.addColorStop(0, rgba(rgb, 0.45));
  g.addColorStop(1, rgba(rgb, 0));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r * 2, 0, 2 * Math.PI); ctx.fill();
  ctx.fillStyle = rgba(rgb);
  ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
  ctx.restore();
}

/** A world lit from the direction `light` (radians, canvas sense: 0 is right, π/2 is down). Without it, lit from the front. */
export function world(ctx, x, y, r, rgb, light = null) {
  ctx.save();
  const [lx, ly] = light === null ? [-0.3, -0.35] : [0.6 * Math.cos(light), 0.6 * Math.sin(light)];
  const g = ctx.createRadialGradient(x + lx * r, y + ly * r, r * 0.05, x + lx * r * 0.5, y + ly * r * 0.5, r * 1.45);
  g.addColorStop(0, rgba(mix(rgb, [255, 255, 255], 0.25)));
  g.addColorStop(0.45, rgba(rgb));
  g.addColorStop(1, rgba(mix(rgb, [8, 9, 12], light === null ? 0.7 : 0.9)));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
  ctx.restore();
}
export const ROCK = { earth: [88, 140, 200], mars: [205, 105, 62], venus: [226, 196, 140], moon: [165, 162, 156], jupiter: [214, 176, 140], saturn: [222, 196, 148], ice: [190, 212, 226], io: [222, 200, 92], grey: [128, 126, 128], titan: [214, 160, 84], neptune: [84, 122, 214] };

/** A straight arrow. */
export function shaft(ctx, x0, y0, x1, y1, color, width = 2.5) {
  const L = Math.hypot(x1 - x0, y1 - y0);
  if (L < 3) return;
  const [ux, uy] = [(x1 - x0) / L, (y1 - y0) / L];
  const h = Math.min(9, L * 0.6);
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - ux * h * 0.8, y1 - uy * h * 0.8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - ux * h - uy * h * 0.5, y1 - uy * h + ux * h * 0.5); ctx.lineTo(x1 - ux * h + uy * h * 0.5, y1 - uy * h - ux * h * 0.5); ctx.fill();
  ctx.restore();
}

export function ring(ctx, x, y, r, color, dash = [4, 4], width = 1.5) {
  ctx.save();
  ctx.setLineDash(dash);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, 2 * Math.PI); ctx.stroke();
  ctx.restore();
}

/** A line through pixel points. */
export function trace(ctx, pts, color, width = 2, dash = [], fill = null) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
  if (color) { ctx.setLineDash(dash); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); }
  ctx.restore();
}

/** The yellow bead: the thing to drag. */
export function bead(ctx, x, y, r = 7) {
  ctx.save();
  ctx.fillStyle = C.yellow;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
  ctx.restore();
  ring(ctx, x, y, r + 4, alpha(C.yellow, 0.45), [], 2);
}

/** Keeps what is drawn next inside a rectangle. Call the result to stop. */
export function within(ctx, { x0, y0, x1, y1 }) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
  return () => ctx.restore();
}

/** Two boxes: one above the other when the space is tall and roomy, side by side otherwise. */
export function halves(free, share, narrow = share) {
  const [w, h] = [free.x1 - free.x0, free.y1 - free.y0];
  if (h > 1.05 * w && h > 440) { const y = free.y0 + share * h; return [{ ...free, y1: y }, { ...free, y0: y }, false]; }
  const x = free.x0 + (w < 420 ? narrow : share) * w;
  return [{ ...free, x1: x }, { ...free, x0: x }, w < 420];
}
export const middle = (r) => [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2];

/**
 * A chart in `rect`. `x` and `y` are { lo, hi, log, ticks, label, fmt }. A tick is a number, or [number, text].
 * Returns the maps X and Y and the box. The y label sits above the chart and the x label below it.
 */
export function chart(B, rect, x, y) {
  const { ctx } = B;
  const said = (axis) => axis.ticks.map((t) => (Array.isArray(t) ? t : [t, axis.fmt ? axis.fmt(t) : amount(t)]));
  const [xt, yt] = [said(x), said(y)];
  const wide = Math.max(0, ...yt.map(([, t]) => t.length)) * 6.6 + 12;
  const box = { x0: rect.x0 + wide, x1: rect.x1 - 14, y0: rect.y0 + 34, y1: rect.y1 - 40 };
  const X = axisMap(x.lo, x.hi, box.x0, box.x1, !!x.log);
  const Y = axisMap(y.lo, y.hi, box.y1, box.y0, !!y.log);
  let last = -Infinity;
  for (const [v, t] of xt) {
    ctx.fillStyle = C.grid; ctx.fillRect(X(v), box.y0, 1, box.y1 - box.y0);
    // Skip a number that would touch the one before it.
    const w = t.length * 3.4 + 3;
    if (X(v) - w < last) continue;
    last = X(v) + w;
    wordsWithin(ctx, t, X(v), box.y1 + 12, 0, rect.x1, { color: C.dim });
  }
  last = Infinity;
  for (const [v, t] of yt) {
    ctx.fillStyle = C.grid; ctx.fillRect(box.x0, Y(v), box.x1 - box.x0, 1);
    if (Y(v) + 7 > last) continue;
    last = Y(v) - 7;
    words(ctx, t, box.x0 - 6, Y(v), { color: C.dim, align: 'right' });
  }
  ctx.fillStyle = C.axis;
  ctx.fillRect(box.x0, box.y0, 1, box.y1 - box.y0);
  ctx.fillRect(box.x0, box.y1, box.x1 - box.x0, 1);
  words(ctx, y.label, rect.x0 + 4, rect.y0 + 16, { color: C.muted, align: 'left' });
  words(ctx, x.label, box.x1, box.y1 + 29, { color: C.muted, align: 'right' });
  return { ctx, box, X, Y, free: rect };
}

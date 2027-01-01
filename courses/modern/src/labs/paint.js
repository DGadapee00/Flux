/** Small drawing helpers in pixels, shared by every lab of this course. */
import { C, alpha, axes, dot, fmtTick, line, plotIn } from './diagram.js';

export const { PI, abs, max, min, sin, cos, sqrt, hypot, log10 } = Math;
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const snap = (v, step) => Number((Math.round(v / step) * step).toPrecision(10));
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const SUB = '₀₁₂₃₄₅₆₇₈₉';
export const sup = (n) => `${n < 0 ? '⁻' : ''}${[...String(Math.abs(n))].map((d) => SUP[d]).join('')}`;
export const sub = (n) => [...String(n)].map((d) => SUB[d]).join('');

/** Three figures (four after a leading 1), with a power of ten outside 0.001 to 100,000. */
export function amount(x, figs = 3) {
  if (!Number.isFinite(x)) return '–';
  if (x === 0) return '0';
  const a = Math.abs(x);
  const e = Math.floor(Math.log10(a) + 1e-12);
  const n = figs + (Math.floor(a / 10 ** e + 1e-9) === 1 ? 1 : 0);
  if (a >= 1e5 || a < 1e-3) return `${Number((x / 10 ** e).toPrecision(n))} × 10${sup(e)}`.replace('-', '−');
  return (a >= 1e4 ? Number(x.toPrecision(n)).toLocaleString('en-US') : String(Number(x.toPrecision(n)))).replace('-', '−');
}
export const power = (v) => { const e = Math.round(Math.log10(v)); return e === 0 ? '1' : e === 1 ? '10' : `10${sup(e)}`; };

export function words(ctx, text, x, y, { color = C.muted, align = 'center', bold = false, edge = null, size = 12 } = {}) {
  ctx.save();
  ctx.font = `${bold ? `600 ${size + 1}px` : `${size}px`} Inter, system-ui, -apple-system, 'Segoe UI', sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (edge) { ctx.strokeStyle = edge === true ? 'rgba(14, 15, 18, 0.92)' : edge; ctx.lineWidth = 4; ctx.strokeText(text, x, y); }
  ctx.fillText(text, x, y);
  ctx.restore();
}
/** Words kept inside a box, whatever their width. */
export function wordsIn(ctx, box, text, x, y, o = {}) {
  ctx.save();
  ctx.font = `${o.bold ? `600 ${(o.size ?? 12) + 1}px` : `${o.size ?? 12}px`} Inter, system-ui, sans-serif`;
  const w = ctx.measureText(text).width;
  ctx.restore();
  const left = o.align === 'left' ? 0 : o.align === 'right' ? w : w / 2;
  words(ctx, text, clamp(x, box.x0 + left + 2, Math.max(box.x0 + left + 2, box.x1 - (w - left) - 2)), clamp(y, box.y0 + 7, box.y1 - 7), o);
}
export function shaft(ctx, x0, y0, x1, y1, color, width = 2.5) {
  const L = Math.hypot(x1 - x0, y1 - y0);
  if (L < 4) return;
  const [ux, uy] = [(x1 - x0) / L, (y1 - y0) / L];
  const h = Math.min(4 + 2.2 * width, L * 0.6);
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - ux * h * 0.8, y1 - uy * h * 0.8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - ux * h - uy * h * 0.5, y1 - uy * h + ux * h * 0.5); ctx.lineTo(x1 - ux * h + uy * h * 0.5, y1 - uy * h - ux * h * 0.5); ctx.fill();
  ctx.restore();
}
export function path(ctx, pts, { color = C.text, width = 2, dash = [], fill = null, close = false } = {}) {
  ctx.save();
  ctx.setLineDash(dash);
  ctx.lineWidth = width;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  if (close) ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (color) { ctx.strokeStyle = color; ctx.stroke(); }
  ctx.restore();
}
export function ball(ctx, x, y, r, color, { edge = null, glow = 0 } = {}) {
  ctx.save();
  if (glow) { const g = ctx.createRadialGradient(x, y, r * 0.5, x, y, r + glow); g.addColorStop(0, alpha(color, 0.5)); g.addColorStop(1, alpha(color, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r + glow, 0, 2 * Math.PI); ctx.fill(); }
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, 2 * Math.PI); ctx.fill();
  if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 1.5; ctx.stroke(); }
  ctx.restore();
}
/** The thing to take hold of: always yellow, with a ring. */
export const bead = (ctx, x, y, r = 7) => { ball(ctx, x, y, r, C.yellow); ring(ctx, x, y, r + 4, alpha(C.yellow, 0.5)); };
export function ring(ctx, x, y, r, color, dash = [], width = 1.5) {
  ctx.save(); ctx.setLineDash(dash); ctx.strokeStyle = color; ctx.lineWidth = width;
  ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, 2 * Math.PI); ctx.stroke(); ctx.restore();
}
/** A wavy arrow: a photon. `phase` slides the wave. */
export function wave(ctx, x0, y0, x1, y1, color, { wl = 12, amp = 5, width = 2, head = true, phase = 0 } = {}) {
  const L = Math.hypot(x1 - x0, y1 - y0);
  if (L < 8) return;
  const [ux, uy] = [(x1 - x0) / L, (y1 - y0) / L];
  const end = head ? L - 9 : L;
  const pts = [];
  for (let d = 0; d <= end; d += 1) { const a = amp * Math.sin((2 * Math.PI * d) / wl + phase) * Math.min(1, d / 8, (end - d) / 5 + 0.05); pts.push([x0 + ux * d - uy * a, y0 + uy * d + ux * a]); }
  path(ctx, pts, { color, width });
  if (head) path(ctx, [[x1, y1], [x1 - ux * 10 - uy * 5, y1 - uy * 10 + ux * 5], [x1 - ux * 10 + uy * 5, y1 - uy * 10 - ux * 5]], { color: null, fill: color, close: true });
}
const wide = (f) => f.x1 - f.x0;
const tall = (f) => f.y1 - f.y0;
/** Picture and graph: one above the other when the space is tall, side by side when it is not. */
export function halves(free, share = 0.5) {
  if (tall(free) > 1.05 * wide(free) && tall(free) > 440) return rows(free, share);
  const x = free.x0 + share * wide(free);
  return [{ ...free, x1: x }, { ...free, x0: x }];
}
export function rows(free, share = 0.5) { const y = free.y0 + share * tall(free); return [{ ...free, y1: y }, { ...free, y0: y }]; }
export const small = (free) => wide(free) < 480;
/** A chart with its axes. `x` and `y` are [low, high, log?]. */
export function graph(B, rect, x, y, { xl = '', yl = '', xf, yf, pad } = {}) {
  const P = plotIn(B, rect, { lo: x[0], hi: x[1], log: x[2] }, { lo: y[0], hi: y[1], log: y[2] }, pad ?? { left: 46, right: 14, top: 30, bottom: 40 });
  axes(P, { xLabel: xl, yLabel: yl, xFmt: xf ?? (x[2] ? short : fmtTick), yFmt: yf ?? (y[2] ? short : fmtTick) });
  return P;
}
const short = (v) => { const e = Math.log10(v); return Math.abs(e - Math.round(e)) < 1e-9 && (e >= 4 || e <= -3) ? power(v) : fmtTick(v); };
export const curve = (P, f, { lo = P.X.lo, hi = P.X.hi, n = 160, ...o } = {}) => line(P, Array.from({ length: n + 1 }, (_, i) => { const x = P.X.log ? lo * (hi / lo) ** (i / n) : lo + ((hi - lo) * i) / n; return [x, f(x)]; }), o);
export const mark = (P, x, y, o = {}) => dot(P, x, y, { color: C.yellow, r: 7, ring: alpha(C.yellow, 0.45), ...o });
/** The screen color of visible light, in nm. Outside the visible range it is grey-violet or dark red. */
export function hue(nm) {
  const ramp = (a, b) => clamp((nm - a) / (b - a), 0, 1);
  let r = 0; let g = 0; let b = 0;
  if (nm < 380) return '#b9a7e8';
  if (nm < 440) { r = 1 - ramp(380, 440); b = 1; } else if (nm < 490) { g = ramp(440, 490); b = 1; } else if (nm < 510) { g = 1; b = 1 - ramp(490, 510); } else if (nm < 580) { r = ramp(510, 580); g = 1; } else if (nm < 645) { r = 1; g = 1 - ramp(580, 645); } else r = 1;
  const k = nm > 700 ? 0.3 + 0.55 * (1 - ramp(700, 780)) : nm < 420 ? 0.55 + 0.45 * ramp(380, 420) : 1;
  return `#${[r, g, b].map((v) => Math.round(255 * clamp(v * k, 0, 1) ** 0.8).toString(16).padStart(2, '0')).join('')}`;
}
export const lightName = (nm) => (nm < 0.01 ? 'gamma ray' : nm < 10 ? 'X-ray' : nm < 380 ? 'ultraviolet' : nm < 450 ? 'violet' : nm < 495 ? 'blue' : nm < 570 ? 'green' : nm < 590 ? 'yellow' : nm < 620 ? 'orange' : nm < 750 ? 'red' : nm < 1e6 ? 'infrared' : 'microwave');
/** Seeded numbers, so a picture made of chance is the same each time. */
export function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export { C, alpha, dot, line };

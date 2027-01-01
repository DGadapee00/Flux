/** Small drawing and number helpers the labs share. */
import { C, alpha, dot } from './diagram.js';

const SUPER = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
/** A power of ten as people write it. */
export const power = (e) => (e === 0 ? '1' : `10${e < 0 ? '⁻' : ''}${String(Math.abs(e)).split('').map((d) => SUPER[d]).join('')}`);
/** Tick text on a logarithmic axis. */
export const decade = (v) => power(Math.round(Math.log10(v)));
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const kelvin = (T) => `${Math.round(T).toLocaleString('en-US')} K`;
/** A phone leaves a short, narrow space. There the picture and the graph share it another way. */
export const roomy = ({ x0, x1, y0, y1 }) => x1 - x0 > 560 || y1 - y0 > 440;
export const css = ([r, g, b], a = 1) => `rgba(${r}, ${g}, ${b}, ${a})`;

/** Three figures, in words above a million and as a power of ten far outside the usual range. */
export function amount(x) {
  const a = Math.abs(x);
  if (!Number.isFinite(x)) return 'endless';
  if (a === 0) return '0';
  const s = x < 0 ? '−' : '';
  if (a >= 1e12 || a < 1e-3) { const e = Math.floor(Math.log10(a) + 1e-9); return `${s}${(a / 10 ** e).toFixed(2)} × ${power(e)}`; }
  if (a >= 1e9) return `${s}${Number((a / 1e9).toPrecision(3))} billion`;
  if (a >= 1e6) return `${s}${Number((a / 1e6).toPrecision(3))} million`;
  if (a >= 1000) return s + Number(a.toPrecision(3)).toLocaleString('en-US');
  return s + String(Number(a.toPrecision(3)));
}
/** A time given in billions of years, in the unit a person would pick. */
export const ago = (gyr) => (gyr >= 1 ? `${amount(gyr)} billion years` : gyr >= 1e-3 ? `${amount(gyr * 1e3)} million years` : gyr >= 1e-8 ? `${amount(gyr * 1e9)} years` : gyr * 3.15576e16 >= 120 ? `${amount((gyr * 3.15576e16) / 60)} minutes` : `${amount(gyr * 3.15576e16)} s`);
/** The yellow bead: the thing to drag. */
export const bead = (P, x, y) => dot(P, x, y, { color: C.yellow, r: 7, ring: alpha(C.yellow, 0.45) });
export const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A glowing disc, in pixels. */
export function disc(ctx, x, y, r, rgb) {
  ctx.save();
  if (r > 3) {
    const glow = ctx.createRadialGradient(x, y, r * 0.9, x, y, r * 1.35);
    glow.addColorStop(0, css(rgb, 0.4));
    glow.addColorStop(1, css(rgb, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.35, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.fillStyle = css(rgb);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();
}

export function words(ctx, text, x, y, { color, align = 'center', bold = false, edge = null } = {}) {
  ctx.save();
  ctx.font = `${bold ? '600 13px' : '12px'} Inter, system-ui, -apple-system, 'Segoe UI', sans-serif`;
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

/** A straight arrow in pixels. */
export function shaft(ctx, x0, y0, x1, y1, color, width = 2.5) {
  const L = Math.hypot(x1 - x0, y1 - y0);
  if (L < 4) return;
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
  ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.stroke();
  ctx.restore();
}

/** Two boxes: side by side, whatever the shape, or one above the other when the space is tall and roomy. */
export function halves(free, share) {
  const [w, h] = [free.x1 - free.x0, free.y1 - free.y0];
  if (h > 1.05 * w && h > 440) { const y = free.y0 + share * h; return [{ ...free, y1: y }, { ...free, y0: y }]; }
  const x = free.x0 + share * w;
  return [{ ...free, x1: x }, { ...free, x0: x }];
}

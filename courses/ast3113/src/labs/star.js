import { T_SUN, eye, screenColor } from '@flux/subjects/physics/starlight.js';

export const T_RANGE = [2400, 25000];
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const kelvin = (T) => `${Math.round(T).toLocaleString('en-US')} K`;
/** A phone leaves a short, narrow space. There the star and the graph share it another way. */
export const roomy = ({ x0, x1, y0, y1 }) => x1 - x0 > 560 || y1 - y0 > 440;
export const css = ([r, g, b], a = 1) => `rgba(${r}, ${g}, ${b}, ${a})`;
export const SUN = Math.round(T_SUN);

/** Three figures, in words above a million. */
export function amount(x) {
  if (x >= 1e6) return `${Number((x / 1e6).toPrecision(3))} million`;
  if (x >= 1000) return Number(x.toPrecision(3)).toLocaleString('en-US');
  return String(Number(x.toPrecision(x < 0.01 ? 2 : 3)));
}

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

/** The screen color of one wavelength. Past 660 nm every wavelength looks the same red, and the fit in `eye` is poor. */
export const hue = (nm) => screenColor(eye(Math.min(nm, 660)));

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

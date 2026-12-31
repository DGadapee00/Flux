import { T_SUN } from '@flux/subjects/physics/starlight.js';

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

import { C } from './diagram.js';
import { words } from './star.js';

const SUPER = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
/** A power of ten as people write it. */
export const power = (e) => (e === 0 ? '1' : `10${e < 0 ? '⁻' : ''}${SUPER[Math.abs(e)]}`);

/** The H–R axes: hot on the left, as astronomers draw it. */
export function hrAxes({ ctx, box, X, Y }, { temps = [25000, 10000, 5000, 2500], powers = [-4, -2, 0, 2, 4, 6] } = {}) {
  ctx.save();
  ctx.lineWidth = 1;
  for (const T of temps) {
    ctx.strokeStyle = C.grid;
    ctx.beginPath(); ctx.moveTo(X(T), box.y0); ctx.lineTo(X(T), box.y1); ctx.stroke();
    words(ctx, T.toLocaleString('en-US'), X(T), box.y1 + 12, { color: C.dim });
  }
  for (const e of powers) {
    ctx.strokeStyle = C.grid;
    ctx.beginPath(); ctx.moveTo(box.x0, Y(10 ** e)); ctx.lineTo(box.x1, Y(10 ** e)); ctx.stroke();
    words(ctx, power(e), box.x0 - 6, Y(10 ** e), { color: C.dim, align: 'right' });
  }
  ctx.strokeStyle = C.axis;
  ctx.beginPath(); ctx.moveTo(box.x0, box.y0); ctx.lineTo(box.x0, box.y1); ctx.lineTo(box.x1, box.y1); ctx.stroke();
  ctx.restore();
  words(ctx, '← hotter   Temperature, K', box.x1, box.y1 + 30, { color: C.muted, align: 'right' });
  words(ctx, 'Total light (Sun = 1)', box.x0 - 34, box.y0 - 14, { color: C.muted, align: 'left' });
}

/** Drawing shared by the labs: words, arrows, discs, galaxies, and things you can pick up. Pixels throughout. */
import { C, alpha, axes, plotIn } from './diagram.js';

const { PI, cos, sin, log, sqrt, min, max, hypot } = Math;
export const clamp = (v, lo, hi) => min(hi, max(lo, v));
export const css = ([r, g, b], a = 1) => `rgba(${r}, ${g}, ${b}, ${a})`;
/** True when the device asks for less motion, or there is no page. */
export const calm = () => typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches;

const SUPER = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export const raise = (e) => [...String(e)].map((c) => SUPER[c]).join('');
/** A power of ten as people write it. */
export const power = (e) => (e === 0 ? '1' : e === 1 ? '10' : `10${raise(e)}`);
/** Three figures, in words above a million. */
export function amount(x) {
  const a = Math.abs(x);
  const three = (v) => Number(v.toPrecision(3)).toLocaleString('en-US');
  if (a === 0) return '0';
  if (a >= 9.995e14) { const e = Math.floor(Math.log10(a)); return `${Number((x / 10 ** e).toPrecision(3))} × ${power(e)}`; }
  for (const [v, name] of [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']]) if (a >= v * 0.9995) return `${three(x / v)} ${name}`;
  if (a >= 1000) return three(x);
  if (a < 1e-3) { const e = Math.floor(Math.log10(a)); return `${Number((x / 10 ** e).toPrecision(2))} × ${power(e)}`; }
  return String(Number(x.toPrecision(3)));
}
export const suns = (m) => `${amount(m)} ${amount(m) === '1' ? 'Sun' : 'Suns'}`;
/** Years, from millions of years. */
export const years = (myr) => `${amount(myr * 1e6)} years`;
export const percent = (x) => `${x >= 0.995 || x < 0.0995 ? Number((100 * x).toPrecision(2)) : Math.round(100 * x)}%`;

/** Words in pixels. They stay inside `within`, a box, when it is given. */
export function words(ctx, text, x, y, { color = C.text, align = 'center', bold = false, edge = null, within = null, turn = 0 } = {}) {
  ctx.save();
  ctx.font = `${bold ? '600 13px' : '12px'} Inter, system-ui, -apple-system, 'Segoe UI', sans-serif`;
  if (within) {
    const w = ctx.measureText(text).width;
    const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    x += clamp(left, within.x0 + 2, max(within.x0 + 2, within.x1 - w - 2)) - left;
    y = clamp(y, within.y0 + 8, within.y1 - 8);
  }
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  if (turn) { ctx.translate(x, y); ctx.rotate(turn); x = y = 0; }
  if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 4; ctx.strokeText(text, x, y); }
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function disc(ctx, x, y, r, rgb, glow = true) {
  ctx.save();
  if (glow && r > 2) {
    const g = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 1.6);
    g.addColorStop(0, css(rgb, 0.4)); g.addColorStop(1, css(rgb, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r * 1.6, 0, 2 * PI); ctx.fill();
  }
  ctx.fillStyle = css(rgb);
  ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * PI); ctx.fill();
  ctx.restore();
}

/** A straight arrow. */
export function shaft(ctx, x0, y0, x1, y1, color, width = 2.5) {
  const L = hypot(x1 - x0, y1 - y0);
  if (L < 4) return;
  const [ux, uy] = [(x1 - x0) / L, (y1 - y0) / L];
  const h = min(10, L * 0.6);
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - ux * h * 0.8, y1 - uy * h * 0.8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - ux * h - uy * h * 0.5, y1 - uy * h + ux * h * 0.5); ctx.lineTo(x1 - ux * h + uy * h * 0.5, y1 - uy * h - ux * h * 0.5); ctx.fill();
  ctx.restore();
}

export function ring(ctx, x, y, r, color, dash = [4, 4], width = 1.5) {
  if (!(r > 0)) return;
  ctx.save();
  ctx.setLineDash(dash);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * PI); ctx.stroke();
  ctx.restore();
}
/** A line through pixel points. */
export function path(ctx, pts, color, width = 2, dash = []) {
  ctx.save();
  ctx.setLineDash(dash);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  ctx.restore();
}
/** The yellow bead that says "drag me". */
export function bead(ctx, x, y, r = 8) {
  disc(ctx, x, y, r, [244, 211, 69], false);
  ring(ctx, x, y, r + 4, alpha(C.yellow, 0.5), [], 2);
}
/** Keep the drawing inside a box. */
export function inside(ctx, { x0, x1, y0, y1 }, draw) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
  draw();
  ctx.restore();
}

/** A box too narrow for long labels: half a phone. */
export const slim = ({ x0, x1 }) => x1 - x0 < 260;
/** Two boxes: one above the other when the space is tall, side by side when it is wide. */
export function halves(free, share = 0.5, tall = share) {
  const [w, h] = [free.x1 - free.x0, free.y1 - free.y0];
  if (h > 1.05 * w && h > 440) { const y = free.y0 + tall * h; return [{ ...free, y1: y - 4 }, { ...free, y0: y + 4 }]; }
  const x = free.x0 + share * w;
  return [{ ...free, x1: x - 5 }, { ...free, x0: x + 5 }];
}
export const middle = ({ x0, x1, y0, y1 }) => [(x0 + x1) / 2, (y0 + y1) / 2];
/** The largest radius that fits, less `gap`. */
export const fits = ({ x0, x1, y0, y1 }, gap = 10) => min(x1 - x0, y1 - y0) / 2 - gap;
/** A graph with its axes, in one call. */
export function graph(B, rect, x, y, { xLabel, yLabel, xFmt, yFmt, pad = {} } = {}) {
  const P = plotIn(B, rect, x, y, { left: 46, right: 14, top: 28, bottom: 38, ...pad });
  axes(P, { xLabel, yLabel, ...(xFmt ? { xFmt } : {}), ...(yFmt ? { yFmt } : {}) });
  return P;
}
/** Labels for a log axis: whole powers of ten only. */
export const tenths = (v) => { const e = Math.log10(v); return Math.abs(e - Math.round(e)) < 0.02 ? power(Math.round(e)) : ''; };

/**
 * Things to pick up. `draw` lists them as { id, x, y, r, move(s, x, y) } each time it paints. The one in hand is
 * looked up again on every move, so its scale is always the one on screen.
 */
export function handles() {
  let list = [];
  let held = null;
  return {
    set(items) { list = items; },
    hand: {
      near(s, x, y) {
        let best = null;
        for (const h of list) {
          const far = h.far ? h.far(x, y) : hypot(x - h.x, y - h.y);
          if (far < (h.r || 30) && (!best || far < best.far)) best = { far, id: h.id };
        }
        held = best?.id ?? null;
        return held != null;
      },
      move(s, x, y) { list.find((h) => h.id === held)?.move(s, x, y); },
    },
  };
}

/** A generator with a fixed seed, so a picture is the same each time. */
export function seeded(seed) {
  let a = seed;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const STARS = (() => {
  const u = seeded(7);
  const out = [];
  for (let i = 0; i < 900; i++) {
    const r = min(1, -0.27 * log(1 - 0.97 * u()));
    const arm = Math.floor(u() * 2);
    const stray = (u() + u() + u() - 1.5) * 1.1;
    out.push({ r, a: arm * PI + log(max(r, 0.06) / 0.06) * 2.1 + stray, size: 0.9 + u() * 1.1, hot: Math.abs(stray) < 0.3 && r > 0.2 && u() < 0.5 });
  }
  for (let i = 0; i < 260; i++) out.push({ r: 0.13 * sqrt(-log(1 - 0.95 * u())), a: u() * 2 * PI, size: 0.9 + u() * 0.9, old: true });
  return out;
})();
/** A spiral galaxy of radius R seen from above, or tilted when `flat` is under 1. */
export function spiral(ctx, x, y, R, { turn = 0, flat = 1, fade = 1, way = 1 } = {}) {
  ctx.save();
  const g = ctx.createRadialGradient(x, y, 0, x, y, R);
  g.addColorStop(0, `rgba(255, 226, 178, ${0.5 * fade})`); g.addColorStop(0.2, `rgba(190, 170, 170, ${0.24 * fade})`); g.addColorStop(1, 'rgba(120, 140, 190, 0)');
  ctx.translate(x, y); ctx.scale(1, flat); ctx.translate(-x, -y);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, R, 0, 2 * PI); ctx.fill();
  ctx.restore();
  for (const s of STARS) {
    const a = way * s.a + turn;
    const px = x + R * s.r * cos(a);
    const py = y - R * s.r * sin(a) * (s.old ? max(flat, 0.6) : flat);
    ctx.fillStyle = s.old ? `rgba(255, 218, 168, ${0.8 * fade})` : s.hot ? `rgba(150, 196, 255, ${0.95 * fade})` : `rgba(228, 226, 236, ${0.75 * fade})`;
    ctx.fillRect(px - s.size / 2, py - s.size / 2, s.size, s.size);
  }
}

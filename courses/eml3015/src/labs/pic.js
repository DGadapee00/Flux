/**
 * The drawing kit for the labs. It opens the free part of the screen, draws objects and graphs, and
 * places labels last, each where it covers no other label or bead. Sizes are in CSS pixels.
 */
import { C, alpha, setup } from '@flux/core/plot2d/plot.js';
import { fmtTick, freeRect, tickValues } from './diagram.js';

export { C, alpha };
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const FACE = "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif";
const EDGE = 'rgba(14, 15, 18, 0.92)';
/** Water, metal and earth, the same in every lab. */
export const INK = { water: alpha(C.blue, 0.3), deep: alpha(C.blue, 0.5), wall: '#8d8a86', metal: '#4b4d54', earth: '#2a2826', jet: alpha(C.blue, 0.75), ghost: alpha(C.text, 0.35) };

const SIDES = { r: [1, 0], l: [-1, 0], t: [0, -1], b: [0, 1], tr: [1, -1], tl: [-1, -1], br: [1, 1], bl: [-1, 1], c: [0, 0] };

export function open(canvas, { blind = false, t = 0 } = {}) {
  const { ctx, w, h } = setup(canvas);
  const free = freeRect(w, h);
  ctx.fillStyle = alpha(C.bg, 0.6);
  ctx.fillRect(free.x0, free.y0, free.x1 - free.x0, free.y1 - free.y0);
  if (canvas.dataset) canvas.dataset.box = [free.x0, free.y0, free.x1, free.y1].map(Math.round).join(',');
  const small = free.x1 - free.x0 < 480 || free.y1 - free.y0 < 330;
  const size = small ? 11 : 13;
  const words = [];
  const placed = [];
  const B = {
    canvas, ctx, w, h, free, small, blind, t, size, beads: [], lost: [], placed,
    /** Keep labels off this box. */
    block: (x0, y0, x1, y1) => placed.push([x0, y0, x1, y1]),
    /** A label beside the point (x, y). `side` is tried first. With `opt` it is left out when there is no room. */
    text(str, x, y, { color = C.text, side = 'r', d = 8, opt = false, bold = false, within = free, first = false } = {}) {
      if (Number.isFinite(x) && Number.isFinite(y)) words.push({ str, x, y, color, side, d, opt, bold, within, rank: first ? 0 : opt ? 2 : 1 });
    },
    say: (P, str, at, o) => B.text(str, P.X(at[0]), P.Y(at[1]), { within: P.rect, ...o }),
    /** Two boxes: one above the other in a tall space, or side by side. */
    split(share = 0.55, tall = share) {
      const [W, H] = [free.x1 - free.x0, free.y1 - free.y0];
      if (H > 1.02 * W && H > 400) return [{ ...free, y1: free.y0 + tall * H }, { ...free, y0: free.y0 + tall * H }];
      return [{ ...free, x1: free.x0 + share * W }, { ...free, x0: free.x0 + share * W }];
    },
    /** A yellow bead the learner drags. `move(x, y, state)` takes pixels. None are shown while blind. */
    bead(x, y, move, r = small ? 6 : 7) {
      if (blind) return;
      x = clamp(x, free.x0 + r, free.x1 - r);
      y = clamp(y, free.y0 + r, free.y1 - r);
      B.beads.push({ x, y, move, r });
      placed.push([x - r - 2, y - r - 2, x + r + 2, y + r + 2]);
    },
    end() {
      for (const b of B.beads) {
        ctx.fillStyle = alpha(C.yellow, 0.25);
        circle(ctx, b.x, b.y, b.r + 5);
        ctx.fillStyle = C.yellow;
        circle(ctx, b.x, b.y, b.r);
      }
      words.sort((a, b) => a.rank - b.rank);
      for (const q of words) put(q);
    },
  };
  function put({ str, x, y, color, side, d, opt, bold, within, rank }) {
    ctx.font = `${bold ? '600 ' : ''}${size}px ${FACE}`;
    const wide = ctx.measureText(str).width;
    const tall = size + 2;
    const order = [side, ...Object.keys(SIDES).filter((k) => k !== side && k !== 'c')];
    const box = ([sx, sy], gap) => {
      const cx = x + sx * (gap * (sy ? 0.7 : 1) + wide / 2);
      const cy = y + sy * (gap + tall / 2);
      return [cx - wide / 2, cy - tall / 2, cx + wide / 2, cy + tall / 2];
    };
    const fits = (b) => b[0] >= within.x0 + 1 && b[2] <= within.x1 - 1 && b[1] >= within.y0 + 1 && b[3] <= within.y1 - 1;
    const clear = (b) => placed.every((p) => b[2] + 2 < p[0] || b[0] - 2 > p[2] || b[3] < p[1] || b[1] > p[3]);
    // Slide a label that leaves the box back inside it before giving up on that side.
    const tuck = (b) => {
      const dx = Math.max(0, within.x0 + 2 - b[0]) - Math.max(0, b[2] - within.x1 + 2);
      const dy = Math.max(0, within.y0 + 2 - b[1]) - Math.max(0, b[3] - within.y1 + 2);
      return [b[0] + dx, b[1] + dy, b[2] + dx, b[3] + dy];
    };
    let at = null;
    for (const gap of [d, d + 8, d + 18, d + 32, d + 50]) {
      at = order.map((k) => box(SIDES[k], gap)).find((b) => fits(b) && clear(b)) || order.map((k) => tuck(box(SIDES[k], gap))).find((b) => fits(b) && clear(b));
      if (at) break;
    }
    if (!at) {
      if (!opt) B.lost.push(str);
      if (opt || rank === 2) return;
      at = tuck(box(SIDES[side], d));
    }
    placed.push(at);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = EDGE;
    ctx.lineWidth = 3;
    ctx.strokeText(str, at[0], (at[1] + at[3]) / 2);
    ctx.fillStyle = color;
    ctx.fillText(str, at[0], (at[1] + at[3]) / 2);
  }
  return B;
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, 2 * Math.PI);
  ctx.fill();
}

/** A to-scale drawing. `b` is { x0, x1, y0, y1 } in model units with y up. `stretch` lets x and y have their own scales. */
export function scene(B, rect, b, { pad = B.small ? 6 : 14, stretch = false, align = 0.5 } = {}) {
  const r = { x0: rect.x0 + pad, x1: rect.x1 - pad, y0: rect.y0 + pad, y1: rect.y1 - pad };
  let kx = (r.x1 - r.x0) / (b.x1 - b.x0);
  let ky = (r.y1 - r.y0) / (b.y1 - b.y0);
  if (!stretch) kx = ky = Math.min(kx, ky);
  const ox = r.x0 + (r.x1 - r.x0 - kx * (b.x1 - b.x0)) * 0.5;
  const oy = r.y0 + (r.y1 - r.y0 - ky * (b.y1 - b.y0)) * align;
  const X = (v) => ox + (v - b.x0) * kx;
  const Y = (v) => oy + (b.y1 - v) * ky;
  return { ctx: B.ctx, B, rect, X, Y, k: kx, ky, x: (px) => b.x0 + (px - ox) / kx, y: (py) => b.y1 - (py - oy) / ky };
}

/**
 * A graph. `x` and `y` are { lo, hi, log, label, ticks, fmt }. The y label sits over the axis and the x
 * label under it. Ticks that would touch are left out.
 */
export function chart(B, rect, x, y) {
  const { ctx, small, size } = B;
  const f = small ? 10 : 12;
  ctx.font = `${f}px ${FACE}`;
  const map = (a, p0, p1) => {
    const g = a.log ? Math.log10 : (v) => v;
    const [lo, hi] = [g(a.lo), g(a.hi)];
    const m = (v) => p0 + ((g(v) - lo) / (hi - lo)) * (p1 - p0);
    m.invert = (p) => {
      const t = lo + ((p - p0) / (p1 - p0)) * (hi - lo);
      return a.log ? 10 ** t : t;
    };
    return Object.assign(m, { lo: a.lo, hi: a.hi, log: !!a.log });
  };
  const fmt = (a) => a.fmt || fmtTick;
  const top = rect.y0 + (small ? 20 : 30);
  const bottom = rect.y1 - (small ? 30 : 42);
  const Y = map(y, bottom, top);
  const thin = (vals, pos, need) => {
    const keep = [];
    for (const v of vals) if (!keep.length || Math.abs(pos(v) - pos(keep[keep.length - 1])) >= need(v)) keep.push(v);
    return keep;
  };
  const steps = (a, m, n) => a.ticks || tickValues(m, n).filter((v) => a.fmt !== power || Math.abs(Math.log10(v) - Math.round(Math.log10(v))) < 1e-6);
  const ys = thin(steps(y, Y, small ? 4 : 5), Y, () => f + 5);
  const left = rect.x0 + Math.max(...ys.map((v) => ctx.measureText(fmt(y)(v)).width), 8) + (small ? 9 : 16);
  const X = map(x, left, rect.x1 - (small ? 8 : 16));
  const xs = thin(steps(x, X, Math.max(2, Math.floor((rect.x1 - left) / (small ? 42 : 70)))), X, (v) => ctx.measureText(fmt(x)(v)).width + 10);
  const box = { x0: left, x1: rect.x1 - (small ? 8 : 16), y0: top, y1: bottom };
  ctx.fillStyle = C.grid;
  for (const v of ys) ctx.fillRect(box.x0, Y(v), box.x1 - box.x0, 1);
  for (const v of xs) ctx.fillRect(X(v), box.y0, 1, box.y1 - box.y0);
  ctx.fillStyle = C.axis;
  ctx.fillRect(box.x0, box.y0, 1, box.y1 - box.y0);
  ctx.fillRect(box.x0, box.y1, box.x1 - box.x0, 1);
  ctx.fillStyle = C.dim;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  for (const v of ys) ctx.fillText(fmt(y)(v), box.x0 - 5, Y(v));
  ctx.textAlign = 'center';
  for (const v of xs) {
    const half = ctx.measureText(fmt(x)(v)).width / 2;
    ctx.fillText(fmt(x)(v), clamp(X(v), rect.x0 + half, rect.x1 - half), box.y1 + f);
  }
  ctx.fillStyle = C.muted;
  ctx.font = `${f}px ${FACE}`;
  const [wx, wy] = [ctx.measureText(x.label || '').width, ctx.measureText(y.label || '').width];
  if (wx > rect.x1 - rect.x0 - 4) B.lost.push(`axis: ${x.label}`);
  if (wy > rect.x1 - rect.x0 - 4) B.lost.push(`axis: ${y.label}`);
  ctx.textAlign = 'left';
  ctx.fillText(x.label || '', Math.max(rect.x0 + 2, box.x1 - wx), box.y1 + 2 * f + 1);
  ctx.fillText(y.label || '', Math.min(rect.x0 + 2, rect.x1 - wy), rect.y0 + f * 0.7);
  return { ctx, B, rect: box, X, Y, k: 1, box, x: X.invert, y: Y.invert };
}

/** Lines between model points. A null breaks the line. */
export function line(P, pts, { color = C.teal, width = 2, dash = [], close = false, fill = null, clip = !!P.box } = {}) {
  const { ctx, X, Y, box } = P;
  ctx.save();
  if (clip && box) {
    ctx.beginPath();
    ctx.rect(box.x0, box.y0 - 2, box.x1 - box.x0 + 2, box.y1 - box.y0 + 4);
    ctx.clip();
  }
  ctx.beginPath();
  let on = false;
  for (const p of pts) {
    if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) {
      on = false;
      continue;
    }
    const [px, py] = [X(p[0]), clamp(Y(p[1]), -4000, 4000)];
    if (on) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
    on = true;
  }
  if (close) ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.stroke();
  }
  ctx.restore();
}
export const shape = (P, pts, fill, color = null, width = 1.5) => line(P, pts, { fill, color, width, close: true });
export const rect = (P, x0, y0, x1, y1, fill, color = null, width = 1.5) => shape(P, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], fill, color, width);

export function dot(P, at, { color = C.pink, r = P.B.small ? 4 : 5, ring = null } = {}) {
  const { ctx, X, Y, B } = P;
  const [x, y] = [X(at[0]), Y(at[1])];
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  ctx.fillStyle = color;
  circle(ctx, x, y, r);
  if (ring) {
    ctx.strokeStyle = ring;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, r + 3, 0, 2 * Math.PI);
    ctx.stroke();
  }
  B.block(x - r, y - r, x + r, y + r);
}

/** An arrow in pixels. */
export function shaft(ctx, x0, y0, x1, y1, color = C.red, width = 2.5) {
  const L = Math.hypot(x1 - x0, y1 - y0);
  if (!(L > 3)) return;
  const [ux, uy] = [(x1 - x0) / L, (y1 - y0) / L];
  const h = Math.min(5 + 1.8 * width, L * 0.65);
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1 - ux * h * 0.8, y1 - uy * h * 0.8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - ux * h - uy * h * 0.5, y1 - uy * h + ux * h * 0.5);
  ctx.lineTo(x1 - ux * h + uy * h * 0.5, y1 - uy * h - ux * h * 0.5);
  ctx.fill();
  ctx.restore();
}
/** An arrow from a model point, `len` pixels along the angle `a` (radians, y up). With `into` its head is at the point. */
export function arrow(P, at, a, len, color = C.red, { width = 2.5, into = false } = {}) {
  const [x, y] = [P.X(at[0]), P.Y(at[1])];
  const [dx, dy] = [Math.cos(a) * len, -Math.sin(a) * len];
  const [x0, y0] = into ? [x - dx, y - dy] : [x, y];
  shaft(P.ctx, x0, y0, x0 + dx, y0 + dy, color, width);
  return [x0 + dx, y0 + dy, x0, y0];
}
/** A dimension line between two model points, with its name. */
export function measure(P, a, b, name, { color = C.muted, side = 'r', opt = false } = {}) {
  const [x0, y0, x1, y1] = [P.X(a[0]), P.Y(a[1]), P.X(b[0]), P.Y(b[1])];
  const { ctx, B } = P;
  const L = Math.hypot(x1 - x0, y1 - y0) || 1;
  const [nx, ny] = [(-(y1 - y0) / L) * 4, ((x1 - x0) / L) * 4];
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.moveTo(x0 - nx, y0 - ny);
  ctx.lineTo(x0 + nx, y0 + ny);
  ctx.moveTo(x1 - nx, y1 - ny);
  ctx.lineTo(x1 + nx, y1 + ny);
  ctx.stroke();
  if (name) B.text(name, (x0 + x1) / 2, (y0 + y1) / 2, { color, side, opt, within: P.rect });
}
/** A free surface: a bright line and the small triangle engineers put on it. */
export function surface(P, x0, x1, y, { mark = (x0 + x1) / 2, color = C.blue } = {}) {
  line(P, [[x0, y], [x1, y]], { color, width: 1.5, clip: false });
  const { ctx, X, Y } = P;
  const [px, py] = [X(mark), Y(y)];
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(px, py - 1);
  ctx.lineTo(px - 5, py - 9);
  ctx.lineTo(px + 5, py - 9);
  ctx.fill();
}
/** Dots that ride along a path. `pts` are model points and `speeds` their speeds in paths a second. */
export function ride(P, pts, speeds, { color = alpha(C.text, 0.85), every = 0.12, r = P.B.small ? 1.6 : 2.2 } = {}) {
  const { ctx, X, Y, B } = P;
  const t = [0];
  for (let i = 1; i < pts.length; i++) {
    const ds = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    t.push(t[i - 1] + (2 * ds) / Math.max(speeds[i] + speeds[i - 1], 1e-9));
  }
  ctx.fillStyle = color;
  const end = t[t.length - 1];
  let i = 1;
  for (let s = (B.t % every); s < end; s += every) {
    while (i < t.length - 1 && t[i] < s) i++;
    const q = clamp((s - t[i - 1]) / (t[i] - t[i - 1] || 1), 0, 1);
    circle(ctx, X(pts[i - 1][0] + q * (pts[i][0] - pts[i - 1][0])), Y(pts[i - 1][1] + q * (pts[i][1] - pts[i - 1][1])), r);
  }
}
export const range = (lo, hi, n) => Array.from({ length: n + 1 }, (_, i) => lo + ((hi - lo) * i) / n);
/** A powers-of-ten tick, written 10³. */
export const power = (v) => `10${String(Math.round(Math.log10(v))).replace(/./g, (c) => ({ '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' })[c])}`;

/**
 * The bench every lab in this course stands on. `makeLab` turns a short spec into a 2D lab: sliders, menus and
 * scenarios from lists, things to drag from `B.grip`, and a painter `B` that keeps every word inside the open part
 * of the screen. The painter records where each word went (`canvas.says`), so a script can find two that touch.
 */
import { C, alpha, setup } from '@flux/core/plot2d/plot.js';
import { defineLab } from './define2d.js';
import { freeRect } from './space.js';

export { C, alpha };
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export const sup = (n) => String(n).replace(/./g, (c) => SUP[c] ?? c);
/** A number to read: three figures, with a power of ten past 100,000 or under 0.001. */
export function fmt(x, n = 3) {
  if (!Number.isFinite(x)) return 'none';
  if (x === 0) return '0';
  const a = Math.abs(x);
  if (a >= 1e5 || a < 1e-3) {
    const [m, e] = x.toExponential(n - 1).split('e');
    return `${Number(m)} × 10${sup(Number(e))}`.replace('-', '−');
  }
  return Number(x.toPrecision(n)).toLocaleString('en-US', { maximumFractionDigits: 6 }).replace('-', '−');
}
const SPANS = [[3.15576e7, 'year'], [86400, 'day'], [3600, 'hour'], [60, 'minute'], [1, 's'], [1e-3, 'ms'], [1e-6, 'µs']];
/** Seconds in the unit a person would use. */
export function span(s, n = 3) {
  if (!(s > 0)) return '0 s';
  const [k, u] = SPANS.find(([v]) => s >= v * 0.9995) || [1, 's'];
  const v = s / k;
  const text = fmt(v, n);
  return `${text} ${u}${u.length > 2 && text !== '1' ? 's' : ''}`;
}

const font = (size, bold, italic) => `${italic ? 'italic ' : ''}${bold ? '600 ' : ''}${size}px Inter, system-ui, -apple-system, 'Segoe UI', sans-serif`;
const id = (key) => `nuc-${key}`;
const sliderHTML = (o) => `<label class="field"><span>${o.label}</span><div class="slider-row"><input type="range" id="${id(o.key)}" min="${o.min}" max="${o.max}" step="${o.step}" value="${o.value}"${o.log ? ' data-log="1"' : ''} /></div></label>`;
const menuHTML = (o) => `<label class="field"><span>${o.label}</span><select id="${id(o.key)}">${o.options.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`;

/** Evenly spaced round values, or decades on a log axis. */
function tickList(lo, hi, log, count) {
  if (log) {
    const [a, b] = [Math.ceil(Math.log10(lo) - 1e-9), Math.floor(Math.log10(hi) + 1e-9)];
    if (b - a < 2) return [1, 2, 5].flatMap((m) => [a - 1, a, b, b + 1].map((e) => m * 10 ** e)).filter((v, i, all) => v >= lo * 0.999 && v <= hi * 1.001 && all.indexOf(v) === i).sort((x, y) => x - y);
    const every = Math.max(1, Math.ceil((b - a + 1) / count));
    return Array.from({ length: Math.floor((b - a) / every) + 1 }, (_, i) => 10 ** (a + i * every));
  }
  const raw = (hi - lo) / count;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].find((m) => m * p >= raw * 0.999) * p;
  const out = [];
  for (let k = Math.ceil(lo / step - 1e-9); k * step <= hi + step * 1e-9; k++) out.push(Number((k * step).toPrecision(10)));
  return out;
}
const tickText = (v) => (v !== 0 && (Math.abs(v) >= 1e5 || Math.abs(v) < 0.01) ? (Math.abs(Math.log10(Math.abs(v)) % 1) < 1e-9 ? `10${sup(Math.round(Math.log10(Math.abs(v))))}` : fmt(v, 2)) : fmt(v, 4));

function painter(canvas, grips, blind) {
  const { ctx, w, h } = setup(canvas);
  const free = freeRect(w, h);
  ctx.fillStyle = alpha(C.bg, 0.55);
  ctx.fillRect(free.x0, free.y0, free.x1 - free.x0, free.y1 - free.y0);
  if (canvas.dataset) canvas.dataset.box = [free.x0, free.y0, free.x1, free.y1].map(Math.round).join(',');
  canvas.says = [];
  grips.clear();
  const B = {
    ctx, w, h, free, blind, W: free.x1 - free.x0, H: free.y1 - free.y0, small: free.x1 - free.x0 < 480,
    /** Words at a pixel, moved sideways if they would leave the picture. */
    say(text, x, y, { color = C.muted, align = 'center', size = 12, bold = false, italic = false, over = false } = {}) {
      ctx.save();
      ctx.font = font(size, bold, italic);
      const wide = ctx.measureText(text).width;
      let left = align === 'center' ? x - wide / 2 : align === 'right' ? x - wide : x;
      left = clamp(left, free.x0 + 3, Math.max(free.x0 + 3, free.x1 - wide - 3));
      const top = clamp(y, free.y0 + size / 2 + 2, free.y1 - size / 2 - 2);
      if (over) { ctx.fillStyle = alpha(C.bg, 0.78); ctx.fillRect(left - 3, top - size / 2 - 2, wide + 6, size + 4); }
      ctx.fillStyle = color;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, left, top);
      ctx.restore();
      canvas.says.push({ text, x0: left, x1: left + wide, y0: top - size / 2, y1: top + size / 2 });
      return wide;
    },
    width(text, size = 12, bold = false) { ctx.save(); ctx.font = font(size, bold); const v = ctx.measureText(text).width; ctx.restore(); return v; },
    line(x0, y0, x1, y1, color = C.axis, width = 1.5, dash = []) {
      ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.restore();
    },
    path(pts, { color = C.text, width = 2, fill = null, close = false, dash = [] } = {}) {
      ctx.save(); ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      if (close) ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (color) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash); ctx.stroke(); }
      ctx.restore();
    },
    rect(x0, y0, x1, y1, fill, stroke = null) {
      if (fill) { ctx.fillStyle = fill; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.strokeRect(x0, y0, x1 - x0, y1 - y0); }
    },
    dot(x, y, r, color, edge = null) {
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, 2 * Math.PI); ctx.fill();
      if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 1.5; ctx.stroke(); }
    },
    ring(x, y, r, color, { width = 1.5, dash = [] } = {}) {
      ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash);
      ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, 2 * Math.PI); ctx.stroke(); ctx.restore();
    },
    arrow(x0, y0, x1, y1, color = C.text, width = 2.5) {
      const L = Math.hypot(x1 - x0, y1 - y0);
      if (L < 3) return;
      const [u, v, k] = [(x1 - x0) / L, (y1 - y0) / L, Math.min(10, L * 0.6)];
      B.line(x0, y0, x1 - u * k * 0.8, y1 - v * k * 0.8, color, width);
      B.path([[x1, y1], [x1 - u * k - v * k * 0.5, y1 - v * k + u * k * 0.5], [x1 - u * k + v * k * 0.5, y1 - v * k - u * k * 0.5]], { color: null, fill: color, close: true });
    },
    /** A wavy line, for a photon. */
    wave(x0, y0, x1, y1, color = C.yellow, { amp = 4, step = 9, width = 2, head = true } = {}) {
      const L = Math.hypot(x1 - x0, y1 - y0);
      if (L < 6) return;
      const [u, v] = [(x1 - x0) / L, (y1 - y0) / L];
      const stop = head ? L - 9 : L;
      const pts = [];
      for (let d = 0; d <= stop; d += 1.5) { const a = amp * Math.sin((2 * Math.PI * d) / step) * Math.min(1, (stop - d) / 6); pts.push([x0 + u * d - v * a, y0 + v * d + u * a]); }
      B.path(pts, { color, width });
      if (head) B.arrow(x1 - u * 11, y1 - v * 11, x1, y1, color, width);
    },
    /** A ball of Z protons and N neutrons. */
    nucleus(x, y, R, Z, N, { fade = 1 } = {}) {
      const A = Z + N;
      const r = A < 3 ? R * 0.55 : Math.min(R * 0.5, (R * 1.02) / Math.sqrt(A) + 0.4);
      for (let i = A - 1; i >= 0; i--) {
        const d = A === 1 ? 0 : (R - r * 0.8) * Math.sqrt((i + 0.5) / A);
        const t = i * 2.399963;
        // Spread the protons evenly through the list.
        const proton = Math.floor(((i + 1) * Z) / A) > Math.floor((i * Z) / A);
        B.dot(x + d * Math.cos(t), y + d * Math.sin(t), r, alpha(proton ? C.red : C.blue, fade), r > 3 ? alpha(C.bg, 0.55 * fade) : null);
      }
      return r;
    },
    /** Something to hold. `move(s, x, y)` gets pixels. The finger may be `r` pixels off. */
    grip(key, x, y, move, r = 30) { if (!blind) grips.set(key, { near: (px, py) => Math.hypot(px - x, py - y) - r, move }); },
    /** A whole edge to hold, from one point to another. */
    edge(key, x0, y0, x1, y1, move, r = 26) {
      if (blind) return;
      grips.set(key, { move, near(px, py) {
        const L2 = (x1 - x0) ** 2 + (y1 - y0) ** 2 || 1;
        const t = clamp(((px - x0) * (x1 - x0) + (py - y0) * (y1 - y0)) / L2, 0, 1);
        return Math.hypot(px - x0 - t * (x1 - x0), py - y0 - t * (y1 - y0)) - r;
      } });
    },
    /** The yellow bead that marks a thing you can drag. */
    bead(key, x, y, move, r = 7) { B.dot(x, y, r, C.yellow); B.ring(x, y, r + 4, alpha(C.yellow, 0.45), { width: 2 }); B.grip(key, x, y, move); },
    /** Two boxes: one above the other in a tall space, side by side in a short one. */
    halves(share = 0.5, { stack = B.H > 1.02 * B.W || (B.small && B.H > 400), gap = 0 } = {}) {
      const f = free;
      if (stack) { const y = f.y0 + share * B.H; return [{ ...f, y1: y - gap }, { ...f, y0: y + gap }]; }
      const x = f.x0 + share * B.W;
      return [{ ...f, x1: x - gap }, { ...f, x0: x + gap }];
    },
    /** A graph in a box. Axes are `{ lo, hi, log, label, text, ticks }`. */
    chart(rect, xa, ya, { left, top = 26, right = 12, bottom = 38 } = {}) {
      const tall = rect.y1 - rect.y0;
      const yt = ya.ticks ?? tickList(ya.lo, ya.hi, ya.log, tall < 190 ? 4 : 6);
      const yText = ya.text ?? tickText;
      const pad = left ?? Math.max(18, ...yt.map((v) => B.width(yText(v), 11))) + 10;
      const box = { x0: rect.x0 + pad, x1: rect.x1 - right, y0: rect.y0 + top, y1: rect.y1 - bottom };
      const axis = ({ lo, hi, log }, p0, p1) => {
        const f = log ? Math.log10 : (v) => v;
        const m = (v) => p0 + ((f(v) - f(lo)) / (f(hi) - f(lo))) * (p1 - p0);
        m.invert = (p) => { const t = f(lo) + ((p - p0) / (p1 - p0)) * (f(hi) - f(lo)); return clamp(log ? 10 ** t : t, lo, hi); };
        return m;
      };
      const X = axis(xa, box.x0, box.x1);
      const Y = axis(ya, box.y1, box.y0);
      const wideX = box.x1 - box.x0;
      const xText = xa.text ?? tickText;
      const xt = xa.ticks ?? tickList(xa.lo, xa.hi, xa.log, Math.max(2, Math.floor(wideX / 52)));
      ctx.lineWidth = 1;
      for (const v of yt) { B.line(box.x0, Y(v), box.x1, Y(v), C.grid, 1); if (yText(v)) B.say(yText(v), box.x0 - 6, Y(v), { color: C.dim, align: 'right', size: 11 }); }
      let edge = -1e9;
      for (const v of xt) {
        B.line(X(v), box.y0, X(v), box.y1, C.grid, 1);
        const wide = B.width(xText(v), 11);
        const at = clamp(X(v) - wide / 2, free.x0 + 3, free.x1 - wide - 3);
        if (at > edge + 6) { B.say(xText(v), at, box.y1 + 11, { color: C.dim, align: 'left', size: 11 }); edge = at + wide; }
      }
      B.path([[box.x0, box.y0], [box.x0, box.y1], [box.x1, box.y1]], { color: C.axis, width: 1 });
      if (ya.label) B.say(ya.label, rect.x0 + 4, box.y0 - 13, { align: 'left', color: C.muted });
      if (xa.label) B.say(xa.label, box.x1, box.y1 + 28, { align: 'right', color: C.muted });
      const inside = (fn) => { ctx.save(); ctx.beginPath(); ctx.rect(box.x0, box.y0 - 1, box.x1 - box.x0 + 1, box.y1 - box.y0 + 2); ctx.clip(); fn(); ctx.restore(); };
      const px = (pts) => pts.filter((p) => Number.isFinite(p[1]) && Number.isFinite(p[0])).map(([x, y]) => [X(x), ya.log && !(y > 0) ? 1e5 : clamp(Y(y), -1e5, 1e5)]);
      return {
        X, Y, box, rect,
        curve: (pts, o) => inside(() => B.path(px(pts), o)),
        area: (pts, fill) => inside(() => { const q = px(pts); if (q.length > 1) B.path([[q[0][0], box.y1], ...q, [q[q.length - 1][0], box.y1]], { color: null, fill, close: true }); }),
        up: (x, color = C.muted, dash = [4, 4], width = 1.5) => B.line(X(x), box.y0, X(x), box.y1, color, width, dash),
        across: (y, color = C.muted, dash = [4, 4], width = 1.5) => B.line(box.x0, Y(y), box.x1, Y(y), color, width, dash),
        dot: (x, y, r, color, ring) => B.dot(X(x), Y(y), r, color, ring),
        note: (text, x, y, { dx = 0, dy = 0, ...o } = {}) => B.say(text, X(x) + dx, Y(y) + dy, o),
        /** A bead at a value. `move(s, xValue, yValue)`. */
        bead: (key, x, y, move) => B.bead(key, clamp(X(x), box.x0, box.x1), clamp(Y(y), box.y0, box.y1), (s, a, b) => move(s, X.invert(a), Y.invert(b))),
      };
    },
  };
  return B;
}

/**
 * @param spec.sliders `[{ key, label, min, max, step, log }]`. With `log` the state holds the power of ten.
 * @param spec.menus `[{ key, label, options: [[value, text]] }]`
 * @param spec.scenarios `[{ id, name, set }]`. The first one's values are the lab's defaults.
 * @param spec.buttons `[{ key, label, act(s, c) }]`
 */
export function makeLab(spec) {
  const { sliders = [], menus = [], buttons = [], scenarios, base = {}, draw, note = '', settle = () => {} } = spec;
  const grips = new Map();
  let held = null;
  const start = { ...base, ...scenarios[0].set };
  const fit = (s) => { for (const o of sliders) s[o.key] = Number(clamp(o.min + Math.round((clamp(s[o.key], o.min, o.max) - o.min) / o.step) * o.step, o.min, o.max).toPrecision(10)); settle(s); };
  return defineLab({
    app: false,
    gapLimit: 1e-3,
    ...spec,
    ranges: Object.fromEntries(sliders.map((o) => [o.key, [o.min, o.max]])),
    choices: Object.fromEntries(menus.map((o) => [o.key, o.options.map(([v]) => v)])),
    defaultState: () => ({ ...structuredClone(start), anim: false, scenarioId: scenarios[0].id }),
    scenarios: scenarios.map(({ id: key, name }) => ({ id: key, name })),
    applyScenario(key, s) { Object.assign(s, structuredClone(start), structuredClone(scenarios.find((x) => x.id === key).set), { anim: false, scenarioId: key }); settle(s); },
    controls: () => menus.map(menuHTML).join('') + sliders.map((o) => sliderHTML({ ...o, value: start[o.key] })).join('') + (buttons.length ? `<div class="nuc-buttons">${buttons.map((b) => `<button type="button" class="btn" id="${id(b.key)}">${b.label}</button>`).join('')}</div>` : '') + (note ? `<p class="tiny">${note}</p>` : ''),
    bind(api) {
      for (const o of sliders) document.getElementById(id(o.key))?.addEventListener('input', (e) => { const s = api.slice(); s.anim = false; s[o.key] = clamp(Number(e.target.value), o.min, o.max); settle(s); api.bump(); });
      for (const o of menus) document.getElementById(id(o.key))?.addEventListener('change', (e) => { const s = api.slice(); s.anim = false; s[o.key] = e.target.value; settle(s, o.key); api.bump(); });
      for (const b of buttons) document.getElementById(id(b.key))?.addEventListener('click', () => { const s = api.slice(); b.act(s, calm()); api.bump(); });
    },
    syncControls(s) {
      for (const o of [...sliders, ...menus]) { const el = document.getElementById(id(o.key)); if (el && String(el.value) !== String(s[o.key])) el.value = s[o.key]; }
    },
    hand: {
      near(s, x, y) {
        held = null;
        let best = 0;
        for (const [key, g] of grips) { const d = g.near(x, y); if (d < best) { best = d; held = key; } }
        return held !== null;
      },
      move(s, x, y) { const g = grips.get(held); if (!g) return; s.anim = false; g.move(s, x, y); fit(s); },
    },
    draw(canvas, s, c, { blind = false } = {}) { draw(painter(canvas, grips, blind), s, c); },
  });
}

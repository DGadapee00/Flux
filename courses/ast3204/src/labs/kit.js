/**
 * What the newer labs share: a lab made from a list of sliders and scenarios, a chart with its ticks given
 * in words, and motion that waits when the device asks for less of it.
 */
import { defineLab } from './define2d.js';
import { C, alpha, dot, line, plotIn } from './diagram.js';
import { words } from './star.js';
import { bindSliders, sliders as rows, syncSliders } from './widgets.js';

export { C, alpha, begin, dot, line } from './diagram.js';
export { amount, clamp, css, disc, halves, hue, kelvin, ring, shaft, words } from './star.js';
export { power } from './hr.js';
export { cells, kv } from '../ui/shared.js';

export const EDGE = 'rgba(14, 15, 18, 0.9)';
export const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** No page, no motion: the tests and the predictions read a still lab. */
const still = () => typeof document === 'undefined' || calm();

/**
 * `scenarios` hold the slider values themselves. `moves(dt, s)` advances a lab that runs by itself. It gets a
 * Pause button, and a hand on the picture pauses it too.
 */
export function makeLab({ sliders, scenarios, tip = '', extra = {}, moves = null, slow = false, buttons = '', wire = null, hand = null, ...spec }) {
  const state = (sc) => { const { id, name, ...rest } = sc; return { ...extra, ...rest, scenarioId: id, anim: !!moves && !still() }; };
  const label = (s) => (s.anim ? 'Pause' : 'Play');
  return defineLab({
    app: false,
    sliders,
    defaultState: () => state(scenarios[0]),
    scenarios: scenarios.map(({ id, name }) => ({ id, name })),
    applyScenario(id, s) { Object.assign(s, state(scenarios.find((x) => x.id === id))); },
    controls: () => `${rows(sliders, state(scenarios[0]))}${moves ? '<button type="button" class="btn" id="star-play">Pause</button> ' : ''}${slow ? '<button type="button" class="btn" id="star-slow" aria-pressed="false">Quarter speed</button>' : ''}${buttons}${tip ? `<p class="tiny">${tip}</p>` : ''}`,
    bind(api) {
      bindSliders(sliders, api);
      document.getElementById('star-play')?.addEventListener('click', () => { const s = api.slice(); s.anim = !s.anim; api.bump(); });
      document.getElementById('star-slow')?.addEventListener('click', (e) => { const s = api.slice(); s.slow = !s.slow; e.currentTarget.setAttribute('aria-pressed', String(!!s.slow)); });
      wire?.(api);
    },
    syncControls(s) {
      syncSliders(sliders, s);
      const b = typeof document === 'undefined' ? null : document.getElementById('star-play');
      if (b && b.textContent !== label(s)) b.textContent = label(s);
    },
    tick: moves ? (dt, s) => { moves(s.slow ? dt / 4 : dt, s); return true; } : null,
    hand: hand && { near: hand.near, move(s, x, y) { if (moves) s.anim = false; hand.move(s, x, y); } },
    ...spec,
  });
}

/** A chart. Each axis is `{ lo, hi, log, ticks: [[value, 'text']], label }`. */
export function chart(B, rect, x, y, pad = { left: 46, right: 14, top: 36, bottom: 42 }) {
  const P = plotIn(B, rect, x, y, pad);
  const { ctx, box, X, Y } = P;
  for (const [v, t] of x.ticks || []) { ctx.fillStyle = C.grid; ctx.fillRect(X(v), box.y0, 1, box.y1 - box.y0); words(ctx, t, X(v), box.y1 + 12, { color: C.dim }); }
  for (const [v, t] of y.ticks || []) { ctx.fillStyle = C.grid; ctx.fillRect(box.x0, Y(v), box.x1 - box.x0, 1); words(ctx, t, box.x0 - 6, Y(v), { color: C.dim, align: 'right' }); }
  ctx.fillStyle = C.axis;
  ctx.fillRect(box.x0, box.y0, 1, box.y1 - box.y0);
  ctx.fillRect(box.x0, box.y1, box.x1 - box.x0, 1);
  if (y.label) words(ctx, y.label, Math.max(rect.x0 + 4, box.x0 - 40), box.y0 - 16, { color: C.muted, align: 'left' });
  if (x.label) words(ctx, x.label, box.x1, box.y1 + 30, { color: C.muted, align: 'right' });
  return P;
}
export const ticks = (...v) => v.map((x) => (Array.isArray(x) ? x : [x, x.toLocaleString('en-US')]));
export const bead = (P, x, y, color = C.yellow) => dot(P, x, y, { color, r: 7, ring: alpha(color, 0.45) });
export const near = (x, y, px, py, far = 28) => Math.hypot(x - px, y - py) < far;
export const suns = (x, f) => `${f(x)} ${f(x) === '1' ? 'Sun' : 'Suns'}`;
export const curve = (f, lo, hi, n = 90, log = false) => Array.from({ length: n + 1 }, (_, i) => { const x = log ? lo * (hi / lo) ** (i / n) : lo + ((hi - lo) * i) / n; return [x, f(x)]; });
/** A number from 0 to 1 that looks random and is the same every time. */
export const hash = (i) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
export const trace = line;
const UP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** Three figures, or a power of ten when the number is far from everyday size. */
export const sci = (x) => {
  if (!x) return '0';
  const a = Math.abs(x);
  if (a < 1e6 && a >= 1e-3) return a >= 1000 ? Number(x.toPrecision(3)).toLocaleString('en-US') : String(Number(x.toPrecision(3)));
  const [m, e] = x.toExponential(2).split('e');
  return `${Number(m)} × 10${e < 0 ? '⁻' : ''}${[...String(Math.abs(e))].map((d) => UP[d]).join('')}`;
};
/** A button that sets something on the lab's state. */
export const press = (id, text) => `<button type="button" class="btn" id="${id}">${text}</button> `;
export const onPress = (api, id, act) => document.getElementById(id)?.addEventListener('click', () => { act(api.slice()); api.bump(); });
export const quiet = still;
/** A name beside a line, kept inside a box. */
export function tag(ctx, box, t, x, y, color, align = 'left') {
  ctx.save(); ctx.font = "12px Inter, system-ui, -apple-system, 'Segoe UI', sans-serif"; const w = ctx.measureText(t).width; ctx.restore();
  const left = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
  const at = Math.min(Math.max(left, box.x0 + 3), box.x1 - w - 3);
  words(ctx, t, at, Math.min(Math.max(y, box.y0 + 8), box.y1 - 8), { color, align: 'left', edge: EDGE });
}
/**
 * The names of the lines, as a small list in the emptiest corner of the chart. `lines` are the curves drawn, as
 * lists of points, and `keep` are beads to stay clear of.
 */
export function legend(P, names, lines = [], keep = []) {
  const { ctx, box } = P;
  ctx.save(); ctx.font = "12px Inter, system-ui, -apple-system, 'Segoe UI', sans-serif"; const w = Math.max(...names.map(([t]) => ctx.measureText(t).width)) + 8; ctx.restore();
  const h = names.length * 15 + 4;
  const px = lines.flatMap((l) => l.flatMap(([x, y], i) => { const a = [P.X(x), P.Y(y)]; if (!i) return [a]; const b = [P.X(l[i - 1][0]), P.Y(l[i - 1][1])]; return [0, 0.25, 0.5, 0.75].map((f) => [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])]); }));
  const beads = keep.map(([x, y]) => [P.X(x), P.Y(y)]);
  const spread = (lo, hi, order) => order.map((f) => lo + f * (hi - lo));
  const xs = spread(box.x0 + 5, box.x1 - w - 3, [1, 0, 0.75, 0.25, 0.5]);
  const ys = spread(box.y0 + 3, box.y1 - h - 3, [0, 1, 0.15, 0.3, 0.45, 0.6, 0.75]);
  let best = null;
  for (const x of xs) for (const y of ys) {
    const inside = (m) => ([a, b]) => a > x - m && a < x + w + m && b > y - m && b < y + h + m;
    const cost = px.filter(inside(2)).length + 40 * beads.filter(inside(11)).length;
    if (!best || cost < best.cost - 0.5) best = { x, y, cost };
  }
  names.forEach(([t, color], i) => words(ctx, t, best.x + 4, best.y + 9 + 15 * i, { color, align: 'left', edge: EDGE }));
}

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

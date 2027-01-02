/**
 * One flat draggable lab from a declarative spec. A scenario is `{ id, name, ...state }`.
 * `draw(B, s, c, { blind, hold })` calls `hold(x, y, move)` (or `hold.area(rect, move)`) for each
 * handle the learner can drag on the canvas. `move(s, px, py)` updates `s` in CSS pixels.
 * When `blind` is true, zero grips are exposed.
 */
import { defineLab } from './define2d.js';
import { C, alpha, begin } from './diagram.js';
import { bindSliders, sliders as slidersHtml, syncSliders } from './widgets.js';

const stripMeta = ({ id, name, ...rest }) => structuredClone(rest);

/** Draw a clear tactile drag ring at pixel coordinates (px, py). */
export function drawHandle(ctx, x, y, color = C.gold, r = 7) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r + 5, 0, Math.PI * 2);
  ctx.fillStyle = alpha(color, 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = C.bg;
  ctx.stroke();
  ctx.restore();
}

export function flatLab({
  sliders = [],
  selects = [],
  scenarios,
  tiny = '',
  draw,
  reach = 34,
  controlsExtra,
  bindExtra,
  syncExtra,
  ...spec
}) {
  let grips = [];
  let held = null;
  const first = { ...stripMeta(scenarios[0]), scenarioId: scenarios[0].id };
  return defineLab({
    gapLimit: 1e-3,
    defaultState: () => structuredClone(first),
    scenarios: scenarios.map(({ id, name }) => ({ id, name })),
    applyScenario(id, s) {
      const sc = scenarios.find((x) => x.id === id) || scenarios[0];
      Object.assign(s, stripMeta(sc), { scenarioId: sc.id });
    },
    controls() {
      const selHtml = selects
        .map(
          ({ key, label, options }) =>
            `<label class="field" id="lab-${key}-field"><span>${label}</span><select id="lab-${key}">${options
              .map(([v, text]) => `<option value="${v}">${text}</option>`)
              .join('')}</select></label>`,
        )
        .join('');
      const extra = controlsExtra ? controlsExtra() : '';
      return selHtml + slidersHtml(sliders, first) + extra + (tiny ? `<p class="tiny">${tiny}</p>` : '');
    },
    bind(api) {
      for (const { key } of selects) {
        document.getElementById(`lab-${key}`)?.addEventListener('change', (e) => {
          api.slice()[key] = e.target.value;
          api.bump();
        });
      }
      bindSliders(sliders, api);
      if (bindExtra) bindExtra(api);
    },
    syncControls(s) {
      for (const { key } of selects) {
        const el = document.getElementById(`lab-${key}`);
        if (el && el.value !== String(s[key])) el.value = String(s[key]);
      }
      syncSliders(sliders, s);
      if (syncExtra) syncExtra(s);
    },
    sliders,
    selects,
    hand: {
      near(s, x, y) {
        held = null;
        let best = Infinity;
        for (const g of grips) {
          const d = g.area
            ? x >= g.area.x0 && x <= g.area.x1 && y >= g.area.y0 && y <= g.area.y1
              ? g.reach - 0.001
              : Infinity
            : Math.hypot(x - g.x, y - g.y);
          if (d < g.reach && d < best) {
            best = d;
            held = g;
          }
        }
        return !!held;
      },
      move(s, x, y) {
        held?.move(s, x, y);
      },
      /** Exposed for automated drag tests. */
      get grips() {
        return grips;
      },
    },
    draw(canvas, s, c, { blind = false } = {}) {
      const B = begin(canvas);
      const next = [];
      const hold = (x, y, move, r = reach) => {
        if (!blind) next.push({ x, y, move, reach: r });
      };
      hold.area = (area, move) => {
        if (!blind) next.push({ area, move, reach, x: (area.x0 + area.x1) / 2, y: (area.y0 + area.y1) / 2 });
      };
      draw(B, s, c, { blind, hold });
      grips = blind ? [] : next;
    },
    ...spec,
  });
}

/**
 * One flat lab from a short description. A scenario is `{ id, name, ...state }`. `draw` is given the canvas kit
 * `B`, the state, the numbers, `blind`, and `hold`: call `hold(x, y, move)` for each thing the learner can drag.
 * `move(s, px, py)` writes the state. A press takes the nearest thing within `reach` pixels.
 */
import { defineLab } from './define2d.js';
import { begin } from './diagram.js';
import { bindSliders, sliders as slidersHtml, syncSliders } from './widgets.js';

const state = ({ id, name, ...rest }) => structuredClone(rest);

export function flatLab({ sliders, scenarios, tiny = '', draw, reach = 34, ...spec }) {
  let grips = [];
  let held = null;
  const first = { ...state(scenarios[0]), scenarioId: scenarios[0].id };
  return defineLab({
    gapLimit: 1e-3,
    defaultState: () => structuredClone(first),
    scenarios: scenarios.map(({ id, name }) => ({ id, name })),
    applyScenario(id, s) { Object.assign(s, state(scenarios.find((x) => x.id === id)), { scenarioId: id }); },
    controls: () => slidersHtml(sliders, first) + (tiny ? `<p class="tiny">${tiny}</p>` : ''),
    bind: (api) => bindSliders(sliders, api),
    syncControls: (s) => syncSliders(sliders, s),
    sliders,
    hand: {
      near(s, x, y) {
        held = null;
        let best = Infinity;
        for (const g of grips) {
          const d = g.area ? (x >= g.area.x0 && x <= g.area.x1 && y >= g.area.y0 && y <= g.area.y1 ? g.reach - 0.001 : Infinity) : Math.hypot(x - g.x, y - g.y);
          if (d < g.reach && d < best) { best = d; held = g; }
        }
        return !!held;
      },
      move(s, x, y) { held?.move(s, x, y); },
      /** For the tests: where the things to drag are. */
      get grips() { return grips; },
    },
    draw(canvas, s, c, { blind = false } = {}) {
      const B = begin(canvas);
      const next = [];
      const hold = (x, y, move, r = reach) => next.push({ x, y, move, reach: r });
      hold.area = (area, move) => next.push({ area, move, reach, x: (area.x0 + area.x1) / 2, y: (area.y0 + area.y1) / 2 });
      draw(B, s, c, { blind, hold });
      grips = blind ? [] : next;
    },
    ...spec,
  });
}

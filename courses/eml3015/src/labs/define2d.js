import { defineLab as checkLab } from '@flux/core';
import { open } from './pic.js';
import { bindKnobs, knobs, syncKnobs } from './widgets.js';

/**
 * A flat lab. `compute(state)` is pure and returns every number the panels show. `paint(B, state,
 * result)` draws with the kit in pic.js. A bead drawn with `B.bead(x, y, move)` can be dragged.
 * `knobs` makes the sliders and menus. Each scenario lists the values it sets.
 * `flow: true` runs the clock `B.t`, so the water moves.
 */
export function defineLab(spec) {
  const { knobs: list = [], scenarios = [], paint, note = '' } = spec;
  let beads = [];
  let held = -1;
  const set = (s, id) => {
    const { name, id: scenarioId, ...rest } = scenarios.find((x) => x.id === id) || scenarios[0];
    Object.assign(s, rest, { scenarioId });
  };
  return checkLab({
    live: false,
    orbit: false,
    keys: {},
    legend: null,
    defaultState: () => {
      const s = {};
      set(s, scenarios[0].id);
      if (spec.flow) s.show = { still: false };
      return s;
    },
    applyScenario: (id, s) => set(s, id),
    controls: (s) => knobs(list, s) + (note ? `<p class="tiny">${note}</p>` : ''),
    bind: (api) => bindKnobs(list, api),
    syncControls: (s) => syncKnobs(list, s),
    init: () => ({}),
    enter() {},
    exit() {},
    syncViews() {},
    recompute(state, computed) {
      Object.assign(computed, this.compute(state));
    },
    tick: null,
    plot: () => null,
    pointer: null,
    app: false,
    ...spec,
    toggles: spec.flow ? [{ key: 'still', label: 'Pause' }] : [],
    scenarios: scenarios.map(({ id, name }) => ({ id, name })),
    draw(canvas, s, c, view = {}) {
      const B = open(canvas, view);
      paint(B, s, c);
      B.end();
      beads = B.beads;
      return B;
    },
    hand: {
      near(s, x, y) {
        let best = 32;
        held = -1;
        beads.forEach((b, i) => {
          const d = Math.hypot(b.x - x, b.y - y);
          if (d < best) [best, held] = [d, i];
        });
        return held >= 0;
      },
      move(s, x, y) {
        beads[held]?.move(x, y, s);
        // A bead keeps to its slider's range and step.
        for (const k of list) {
          if (!('min' in k) || typeof s[k.key] !== 'number') continue;
          const v = Math.round((Math.min(k.max, Math.max(k.min, s[k.key])) - k.min) / k.step) * k.step + k.min;
          s[k.key] = Number(Math.min(k.max, v).toFixed(6));
        }
      },
    },
    kind: 'plot2d',
  });
}

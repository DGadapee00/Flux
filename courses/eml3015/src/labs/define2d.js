import { defineLab as checkLab } from '@flux/core';

/**
 * A 2D lab: drawings and charts on the shell's plot stage, not three.js scenes.
 * `compute(state)` is pure and returns every number the panels show; `draw(canvas, state, result, opts)`
 * paints. Labs built with `flatLab` also expose `hand` for direct pointer dragging and honor `opts.blind`.
 */
export function defineLab(spec) {
  return checkLab({
    live: false,
    orbit: false,
    hint: '',
    keys: {},
    toggles: [],
    legend: null,
    defaultState: () => ({}),
    scenarios: [],
    controls: () => '',
    bind() {},
    syncControls() {},
    init: () => ({}),
    enter() {},
    exit() {},
    syncViews() {},
    compute: () => ({}),
    draw() {},
    recompute(state, computed) {
      Object.assign(computed, this.compute(state));
    },
    tick: null,
    law: () => [],
    liveRows: () => '',
    readout: () => '',
    coach: () => ({ title: '', body: '' }),
    plot: () => null,
    pointer: null,
    hand: null,
    app: true,
    ...spec,
    kind: 'plot2d',
  });
}

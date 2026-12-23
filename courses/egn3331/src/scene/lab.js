import { defineLab as checkLab } from '@flux/core';
import { createDefineScene, term, total } from '@flux/shells/scene/lab.js';
import { advance } from '@flux/shells/scene/run.js';

/** A scene lab: `compute(state)` is pure, and `verify(state, c)` is its second method, for labs-check. */
const scene3d = (spec) =>
  checkLab({
    keys: {},
    toggles: [],
    legend: null,
    law: () => [],
    liveRows: () => '',
    coach: () => ({ title: '', body: '' }),
    pointer: null,
    ...spec,
    kind: 'scene3d',
  });

export { term, total };
export const defineScene = createDefineScene(scene3d);

/**
 * Play moves one quantity of the lab, such as the angle of a cut or the size of a pull, from `from` to
 * `to`. Each is a number or a function of the state. The quantity is an ordinary part of the state, so a problem, a slider or a hand can set it.
 * Where the device asks for less motion, the lab opens at the value its scenario gives.
 */
export function mover(key, { from = 0, to, watch = 8 }) {
  const end = typeof to === 'function' ? to : () => to;
  const start = typeof from === 'function' ? from : () => from;
  return {
    moves: true,
    pace(s) {
      s.t0 = start(s);
      s.t = s[key];
      s.run.speed = Math.max(1e-12, end(s) - start(s)) / watch;
    },
    begin(s) {
      s.t = s[key] = start(s);
    },
    /** A worked example runs up to its own value and stops there. */
    seek(s) {
      if (s.run.stopAt != null) s[key] = s.t;
    },
    replay(s) {
      if (s[key] >= end(s) - 1e-9 * Math.abs(end(s))) s[key] = start(s);
    },
    tick(dt, s) {
      if (!s.run.playing) return false;
      s.t = s[key];
      advance(s, dt);
      if (s.t >= end(s)) {
        s.t = Math.max(start(s), end(s));
        s.run.playing = false;
      }
      s[key] = s.t;
      return true;
    },
  };
}

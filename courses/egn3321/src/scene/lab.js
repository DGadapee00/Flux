import { defineLab as checkLab } from '@flux/core';
import { createDefineScene, term, total } from '@flux/shells/scene/lab.js';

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

/** Seconds of watching for a run of T seconds: real time where it can be, never too quick or too long. */
export const watchSpeed = (T, least = 4, most = 9) => (T > most ? T / most : T < least ? T / least : 1);

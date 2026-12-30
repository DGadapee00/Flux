import { createPredict as createPhysicsPredict } from '@flux/shells/physics/predict.js';
import { choices, cloneState, matchesExpect, outcomes, run } from '../labs/predict.js';
import { courseStore } from '../storage.js';

/** Predict first over the prompts the open lab carries, and this course's storage. */
export function createPredict(api) {
  const card = createPhysicsPredict(api, {
    // A lab holds its own prompts; the card asks only about the lab on screen.
    predictionsFor: (labId) => {
      const lab = api.lab();
      return lab && lab.id === labId ? lab.predictions || [] : [];
    },
    store: {
      getItem: (key) => courseStore().getItem(key),
      setItem: (key, value) => courseStore().setItem(key, value),
    },
    run,
    outcomes,
    choices,
    matchesExpect,
    // A scene's clock stops while the change slides in, and then the scene runs again from the start.
    cloneState: (s) => {
      const next = cloneState(s);
      if (!next.run) return next;
      // A setup still on its way to its own moment is there already, as far as the numbers go.
      if (next.run.goal != null) next[next.run.key] = next.run.goal;
      Object.assign(next.run, { playing: false, held: false, stopAt: null, goal: null });
      return next;
    },
  });
  let phase = 'idle';
  return {
    ...card,
    sync() {
      card.sync();
      const now = card.current().phase;
      if (phase === 'changing' && now !== 'changing') api.replay?.();
      phase = now;
    },
  };
}

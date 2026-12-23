import { createStage } from './stage.js';
import { SCENES } from './scenes.js';

/** Fills every figure that asks for a 3D picture. */
export function start() {
  const stage = createStage();
  for (const figure of document.querySelectorAll('[data-scene]')) stage.mount(figure, SCENES[figure.dataset.scene]);
}

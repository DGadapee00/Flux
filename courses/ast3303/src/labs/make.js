/** The part every lab shares: sliders, scenarios that set them, and things to hold. */
import { defineLab } from './define2d.js';
import { handles } from './sky.js';
import { bindPlay, bindSliders, playButton, sliders, syncPlay, syncSliders } from './widgets.js';

/**
 * `sliders` and `scenarios` are lists. A scenario holds the state it sets, next to its id and name. `play` names a
 * button that runs `tick`. `draw` gets the drawing's helpers and a `hold` function for the things to drag.
 */
export function makeLab({ sliders: list, scenarios, tiny, play = null, draw, ...spec }) {
  const set = ({ id, name, ...state }) => ({ ...state, scenarioId: id });
  const H = handles();
  return defineLab({
    gapLimit: 1e-3,
    defaultState: () => ({ ...(play ? { anim: false } : {}), ...set(scenarios[0]) }),
    scenarios: scenarios.map(({ id, name }) => ({ id, name })),
    applyScenario(id, s) { if (play) s.anim = false; delete s.win; Object.assign(s, set(scenarios.find((x) => x.id === id))); },
    controls: () => `${sliders(list, scenarios[0])}${play ? playButton(play) : ''}<p class="tiny">${tiny}</p>`,
    bind(api) { bindSliders(list, api); if (play) bindPlay(api); },
    syncControls(s) { syncSliders(list, s); if (play) syncPlay(s, play); },
    hand: H.hand,
    ...spec,
    draw(canvas, s, c, { blind = false } = {}) { const items = draw(canvas, s, c, blind); H.set(blind ? [] : items || []); },
  });
}

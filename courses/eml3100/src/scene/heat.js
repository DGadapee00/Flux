/** Temperature as a colour: blue when cool, white between, red when hot. One scale for a gas, a liquid and a solid. */
import { M, THREE } from '@flux/shells/scene/stage.js';

const COOL = new THREE.Color(M.blue);
const MID = new THREE.Color(0xcbbfb4);
const HOT = new THREE.Color(M.red);
const out = new THREE.Color();

/** `f` runs from 0, the coolest in the picture, to 1, the hottest. */
export function warmth(f) {
  const g = Math.min(1, Math.max(0, f));
  return g < 0.5 ? out.copy(COOL).lerp(MID, 2 * g) : out.copy(MID).lerp(HOT, 2 * g - 1);
}

import { setupQuery } from '@flux/core';
import { flangeLabs } from '@flux/subjects/design/flange.js';

/** Where each lab lives: course, unit, and its name there. */
export const LABS = {
  verify: ['design', 'u3', 'Verification'],
  valve: ['design', 'u6', 'Valve'],
  orifice: ['design', 'u5', 'Orifice meter'],
  decision: ['design', 'u3', 'Decision'],
  bolted: ['design', 'u4', 'Bolted joint'],
  lands: ['dome', 'u1', 'Weld land sizing'],
  position: ['design', 'u2', 'Position'],
  stackup: ['design', 'u1', 'Stack-up'],
  allocate: ['design', 'u2', 'Tolerance cost'],
  capability: ['design', 'u2', 'Capability'],
  inspection: ['dome', 'u2', 'Inspection capability'],
  repairs: ['dome', 'u3', 'Repair strength'],
  proof: ['dome', 'u4', 'Proof test'],
  random: ['satellite', 'u4', 'Random vibration'],
  shake: ['satellite', 'u4', 'Shake'],
  bridge: ['design', 'u5', 'Strain bridge'],
  sampling: ['design', 'u5', 'Sampling'],
};

const SETUPS = flangeLabs();

/** A link that opens the lab with this part's own numbers. */
export function labHref(id) {
  const [course, unit] = LABS[id];
  return `../${course}/#/${course}/${unit}/${id}${setupQuery(SETUPS[id])}`;
}

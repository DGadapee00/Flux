import { createLabLoader } from '@flux/core';
import { PREDICTIONS } from './predictions.js';

/** One entry per lab. Add each new lab here and in src/data/catalog.js (LAB_META). */
const loaders = {
  viscosity: () => import('./viscosity.js'),
  viscometer: () => import('./viscometer.js'),
  manometer: () => import('./manometer.js'),
  gate: () => import('./gate.js'),
  'rigid-tank': () => import('./rigid-tank.js'),
  nozzle: () => import('./nozzle.js'),
  bend: () => import('./bend.js'),
  bernoulli: () => import('./bernoulli.js'),
  flowmeter: () => import('./flowmeter.js'),
  continuity: () => import('./continuity.js'),
  transport: () => import('./transport.js'),
  vane: () => import('./vane.js'),
  pipe: () => import('./pipe.js'),
  headloss: () => import('./headloss.js'),
  network: () => import('./network.js'),
  pump: () => import('./pump.js'),
  'pi-groups': () => import('./pi-groups.js'),
  model: () => import('./model.js'),
  layer: () => import('./layer.js'),
  capillary: () => import('./capillary.js'),
  float: () => import('./float.js'),
  drag: () => import('./drag.js'),
  airfoil: () => import('./airfoil.js'),
  channel: () => import('./channel.js'),
  choked: () => import('./choked.js'),
};

const labs = createLabLoader(loaders);

export const hasLab = labs.hasLab;

export async function loadLab(id) {
  const lab = await labs.loadLab(id);
  if (lab && !lab.predictions) lab.predictions = PREDICTIONS[id] || [];
  return lab;
}
export const loadExamLabs = labs.loadExamLabs;
export const registerLabLoader = labs.registerLabLoader;

import { createLabLoader } from '@flux/core';
import { PREDICTIONS } from './predictions.js';

const loaders = {
  stirling: () => import('./stirling.js'),
  phase: () => import('./phase.js'),
  manometer: () => import('./manometer.js'),
  'real-gas': () => import('./real-gas.js'),
  piston: () => import('./piston.js'),
  balance: () => import('./balance.js'),
  quench: () => import('./quench.js'),
  nozzle: () => import('./nozzle.js'),
  devices: () => import('./devices.js'),
  heater: () => import('./heater.js'),
  fill: () => import('./fill.js'),
  carnot: () => import('./carnot.js'),
  claims: () => import('./claims.js'),
  ac: () => import('./ac.js'),
  brayton: () => import('./brayton.js'),
  ts: () => import('./ts.js'),
  efficiency: () => import('./efficiency.js'),
  wall: () => import('./wall.js'),
  equilibrium: () => import('./equilibrium.js'),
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

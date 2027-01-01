import { createLabLoader } from '@flux/core';

const loader = createLabLoader({
  relativity: () => import('./relativity.js'),
  spacetime: () => import('./spacetime.js'),
  twins: () => import('./twins.js'),
  'add-speeds': () => import('./add-speeds.js'),
  doppler: () => import('./doppler.js'),
  push: () => import('./push.js'),
  collide: () => import('./collide.js'),
  blackbody: () => import('./blackbody.js'),
  photoelectric: () => import('./photoelectric.js'),
  compton: () => import('./compton.js'),
  'matter-wave': () => import('./matter-wave.js'),
  'one-by-one': () => import('./one-by-one.js'),
  spread: () => import('./spread.js'),
  rutherford: () => import('./rutherford.js'),
  hydrogen: () => import('./hydrogen.js'),
  'franck-hertz': () => import('./franck-hertz.js'),
  box: () => import('./box.js'),
  allowed: () => import('./allowed.js'),
  stm: () => import('./stm.js'),
  shells: () => import('./shells.js'),
  'gas-speeds': () => import('./gas-speeds.js'),
  occupancy: () => import('./occupancy.js'),
  laser: () => import('./laser.js'),
  bands: () => import('./bands.js'),
  binding: () => import('./binding.js'),
  'decay-clock': () => import('./decay-clock.js'),
  quarks: () => import('./quarks.js'),
});
export const hasLab = loader.hasLab;
export const loadLab = loader.loadLab;
export const loadExamLabs = loader.loadExamLabs;
export const registerLabLoader = loader.registerLabLoader;

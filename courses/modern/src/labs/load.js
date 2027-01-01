import { createLabLoader } from '@flux/core';

const loader = createLabLoader({
  relativity: () => import('./relativity.js'),
  spacetime: () => import('./spacetime.js'),
  twins: () => import('./twins.js'),
  'add-speeds': () => import('./add-speeds.js'),
  doppler: () => import('./doppler.js'),
  push: () => import('./push.js'),
  collide: () => import('./collide.js'),
});
export const hasLab = loader.hasLab;
export const loadLab = loader.loadLab;
export const loadExamLabs = loader.loadExamLabs;
export const registerLabLoader = loader.registerLabLoader;

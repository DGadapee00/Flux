import { createLabLoader } from '@flux/core';

const loader = createLabLoader({
  mars: () => import('./mars.js'),
  ellipse: () => import('./ellipse.js'),
  trip: () => import('./trip.js'),
});
export const hasLab = loader.hasLab;
export const loadLab = loader.loadLab;
export const loadExamLabs = loader.loadExamLabs;
export const registerLabLoader = loader.registerLabLoader;

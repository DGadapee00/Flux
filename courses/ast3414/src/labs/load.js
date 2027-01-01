import { createLabLoader } from '@flux/core';

const loader = createLabLoader({
  galaxies: () => import('./galaxies.js'),
  night: () => import('./night.js'),
  stretch: () => import('./stretch.js'),
  triangle: () => import('./triangle.js'),
});
export const hasLab = loader.hasLab;
export const loadLab = loader.loadLab;
export const loadExamLabs = loader.loadExamLabs;
export const registerLabLoader = loader.registerLabLoader;

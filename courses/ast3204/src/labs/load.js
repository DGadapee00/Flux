import { createLabLoader } from '@flux/core';

const loader = createLabLoader({
  color: () => import('./color.js'),
  size: () => import('./size.js'),
});
export const hasLab = loader.hasLab;
export const loadLab = loader.loadLab;
export const loadExamLabs = loader.loadExamLabs;
export const registerLabLoader = loader.registerLabLoader;

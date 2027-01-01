import { createLabLoader } from '@flux/core';

const loader = createLabLoader({
  reach: () => import('./reach.js'),
  center: () => import('./center.js'),
  motion: () => import('./motion.js'),
});
export const hasLab = loader.hasLab;
export const loadLab = loader.loadLab;
export const loadExamLabs = loader.loadExamLabs;
export const registerLabLoader = loader.registerLabLoader;

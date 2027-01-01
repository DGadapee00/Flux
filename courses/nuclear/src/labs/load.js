import { createLabLoader } from '@flux/core';

const loader = createLabLoader({
  binding: () => import('./binding.js'),
  probe: () => import('./probe.js'),
  pull: () => import('./pull.js'),
});
export const hasLab = loader.hasLab;
export const loadLab = loader.loadLab;
export const loadExamLabs = loader.loadExamLabs;
export const registerLabLoader = loader.registerLabLoader;

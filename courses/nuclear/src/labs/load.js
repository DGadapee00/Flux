import { createLabLoader } from '@flux/core';

const loader = createLabLoader({
  binding: () => import('./binding.js'),
  probe: () => import('./probe.js'),
  pull: () => import('./pull.js'),
  decay: () => import('./decay.js'),
  chain: () => import('./chain.js'),
  alpha: () => import('./alpha.js'),
  beta: () => import('./beta.js'),
  range: () => import('./range.js'),
  compton: () => import('./compton.js'),
  attenuation: () => import('./attenuation.js'),
  counting: () => import('./counting.js'),
  deadtime: () => import('./deadtime.js'),
  dose: () => import('./dose.js'),
});
export const hasLab = loader.hasLab;
export const loadLab = loader.loadLab;
export const loadExamLabs = loader.loadExamLabs;
export const registerLabLoader = loader.registerLabLoader;

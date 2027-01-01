import { createLabLoader } from '@flux/core';

const loader = createLabLoader({
  galaxies: () => import('./galaxies.js'),
  night: () => import('./night.js'),
  stretch: () => import('./stretch.js'),
  triangle: () => import('./triangle.js'),
  throw: () => import('./throw.js'),
  mix: () => import('./mix.js'),
  fate: () => import('./fate.js'),
  candle: () => import('./candle.js'),
  ruler: () => import('./ruler.js'),
  glow: () => import('./glow.js'),
  fog: () => import('./fog.js'),
  patches: () => import('./patches.js'),
  neutrons: () => import('./neutrons.js'),
  helium: () => import('./helium.js'),
  lens: () => import('./lens.js'),
  growth: () => import('./growth.js'),
  horizon: () => import('./horizon.js'),
  flat: () => import('./flat.js'),
});
export const hasLab = loader.hasLab;
export const loadLab = loader.loadLab;
export const loadExamLabs = loader.loadExamLabs;
export const registerLabLoader = loader.registerLabLoader;

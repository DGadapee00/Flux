import { createLabLoader } from '@flux/core';

const loader = createLabLoader({
  color: () => import('./color.js'),
  size: () => import('./size.js'),
  lines: () => import('./lines.js'),
  orbit: () => import('./orbit.js'),
  fog: () => import('./fog.js'),
  walk: () => import('./walk.js'),
  growth: () => import('./growth.js'),
  balance: () => import('./balance.js'),
  cluster: () => import('./cluster.js'),
  layers: () => import('./layers.js'),
  jeans: () => import('./jeans.js'),
  dust: () => import('./dust.js'),
  track: () => import('./track.js'),
  eclipse: () => import('./eclipse.js'),
  roche: () => import('./roche.js'),
  chirp: () => import('./chirp.js'),
  giant: () => import('./giant.js'),
  cepheid: () => import('./cepheid.js'),
  shell: () => import('./shell.js'),
  chains: () => import('./chains.js'),
  boil: () => import('./boil.js'),
  dwarf: () => import('./dwarf.js'),
  squeeze: () => import('./squeeze.js'),
});
export const hasLab = loader.hasLab;
export const loadLab = loader.loadLab;
export const loadExamLabs = loader.loadExamLabs;
export const registerLabLoader = loader.registerLabLoader;

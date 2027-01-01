import { createLabLoader } from '@flux/core';

const loader = createLabLoader({
  mars: () => import('./mars.js'),
  ellipse: () => import('./ellipse.js'),
  trip: () => import('./trip.js'),
  tide: () => import('./tide.js'),
  leash: () => import('./leash.js'),
  meet: () => import('./meet.js'),
  craters: () => import('./craters.js'),
  isochron: () => import('./isochron.js'),
  mountain: () => import('./mountain.js'),
  core: () => import('./core.js'),
  warm: () => import('./warm.js'),
  blanket: () => import('./blanket.js'),
  keep: () => import('./keep.js'),
  column: () => import('./column.js'),
  icemoon: () => import('./icemoon.js'),
  comet: () => import('./comet.js'),
  impact: () => import('./impact.js'),
  disc: () => import('./disc.js'),
  gather: () => import('./gather.js'),
  transit: () => import('./transit.js'),
  wobble: () => import('./wobble.js'),
  sniff: () => import('./sniff.js'),
});
export const hasLab = loader.hasLab;
export const loadLab = loader.loadLab;
export const loadExamLabs = loader.loadExamLabs;
export const registerLabLoader = loader.registerLabLoader;

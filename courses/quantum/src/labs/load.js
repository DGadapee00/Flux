import { createLabLoader } from '@flux/core';

const loader = createLabLoader({
  chance: () => import('./chance.js'),
  packet: () => import('./packet.js'),
  spread: () => import('./spread.js'),
  well: () => import('./well.js'),
  finite: () => import('./finite.js'),
  oscillator: () => import('./oscillator.js'),
  double: () => import('./double.js'),
  tunnel: () => import('./tunnel.js'),
  hit: () => import('./hit.js'),
  stm: () => import('./stm.js'),
  spin: () => import('./spin.js'),
  bloch: () => import('./bloch.js'),
  rabi: () => import('./rabi.js'),
  box3: () => import('./box3.js'),
  angular: () => import('./angular.js'),
  orbital: () => import('./orbital.js'),
  exchange: () => import('./exchange.js'),
  filling: () => import('./filling.js'),
  bell: () => import('./bell.js'),
  helium: () => import('./helium.js'),
  nudge: () => import('./nudge.js'),
  alpha: () => import('./alpha.js'),
});
export const hasLab = loader.hasLab;
export const loadLab = loader.loadLab;
export const loadExamLabs = loader.loadExamLabs;
export const registerLabLoader = loader.registerLabLoader;

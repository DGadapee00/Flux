import { createLabLoader } from '@flux/core';

const loader = createLabLoader({
  reach: () => import('./reach.js'),
  center: () => import('./center.js'),
  motion: () => import('./motion.js'),
  dust: () => import('./dust.js'),
  bubble: () => import('./bubble.js'),
  collapse: () => import('./collapse.js'),
  spin: () => import('./spin.js'),
  sightline: () => import('./sightline.js'),
  arms: () => import('./arms.js'),
  s2: () => import('./s2.js'),
  shadow: () => import('./shadow.js'),
  torn: () => import('./torn.js'),
  light: () => import('./light.js'),
  width: () => import('./width.js'),
  cepheid: () => import('./cepheid.js'),
  lens: () => import('./lens.js'),
  strip: () => import('./strip.js'),
  sink: () => import('./sink.js'),
  feed: () => import('./feed.js'),
  jet: () => import('./jet.js'),
  echo: () => import('./echo.js'),
});
export const hasLab = loader.hasLab;
export const loadLab = loader.loadLab;
export const loadExamLabs = loader.loadExamLabs;
export const registerLabLoader = loader.registerLabLoader;

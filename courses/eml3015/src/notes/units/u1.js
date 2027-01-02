/** Unit 1 notes: fluid properties, viscosity, rotating viscometers, and surface tension. */
export default {
  exam: 'u1',
  title: 'Fluid properties, viscosity, and surface tension',
  chapters: '1.1–1.4',
  file: 'u1-viscosity.html',
  load: () => import('../content/u1-viscosity.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Viscosity: stress from a velocity gradient', lab: 'viscosity', ch: ['1.1'], topics: ['viscosity'], home: true },
    { id: 's2', n: 2, title: 'Momentum spreads in from the wall', lab: 'viscosity', ch: ['1.2'], topics: ['diffusion'] },
    { id: 's3', n: 3, title: 'Rotating viscometers and rheology', lab: 'viscometer', ch: ['1.3'], topics: ['rheology', 'viscometer'], home: true },
    { id: 's4', n: 4, title: 'Surface tension and capillary rise', lab: 'capillary', ch: ['1.4'], topics: ['capillarity'], home: true },
    { id: 's5', n: 5, title: 'Formula sheet', lab: null, ch: [] },
  ],
};

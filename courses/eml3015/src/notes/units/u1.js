/** Unit 1 notes: the file, and its sections with their labs and topics. See ../index.js. */
export default {
  exam: 'u1',
  title: 'Viscosity and surfaces',
  chapters: '1',
  file: 'u1-viscosity.html',
  load: () => import('../content/u1-viscosity.html?raw').then((m) => m.default),
  sections: [
    { id: 's5', n: 1, title: 'Density, weight and the label on the drum', lab: null, ch: ['1'], topics: ['properties'], home: true },
    { id: 's1', n: 2, title: 'Viscosity: stress from a velocity gradient', lab: 'viscosity', ch: ['1'], topics: ['viscosity'], home: true },
    { id: 's6', n: 3, title: 'Shafts, bearings and the viscometer', lab: 'viscometer', ch: ['1'], topics: ['rotating'], home: true },
    { id: 's7', n: 4, title: 'Liquids that thin or thicken when worked', lab: 'viscometer', ch: ['1'], topics: ['rheology'] },
    { id: 's2', n: 5, title: 'Momentum spreads in from the wall', lab: 'viscosity', ch: ['1'], topics: ['diffusion'] },
    { id: 's4', n: 6, title: 'Surface tension and capillary rise', lab: 'capillary', ch: ['1'], topics: ['capillarity'], home: true },
    { id: 's8', n: 7, title: 'Boiling cold, and squeezing a liquid', lab: null, ch: ['1'], topics: ['vapor', 'bulk'] },
    { id: 's9', n: 8, title: 'What this unit leaves out', lab: null, ch: ['1'] },
    { id: 's3', n: 9, title: 'Formula sheet', lab: null, ch: [] },
  ],
};

export default {
  exam: 'u2',
  title: 'Reading the spectrum',
  chapters: '2.1–2.4',
  file: 'u2-spectrum.html',
  load: () => import('../content/u2-spectrum.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'What the dark lines say', lab: 'lines', ch: ['2.1'], topics: ['lines'], home: true },
    { id: 's2', n: 2, title: 'Lines that move', lab: 'orbit', ch: ['2.2'], topics: ['doppler'] },
    { id: 's3', n: 3, title: 'How to weigh a star', lab: 'orbit', ch: ['2.3'], topics: ['kepler'], home: true },
    { id: 's4', n: 4, title: 'How far away?', lab: null, ch: ['2.4'], topics: ['distance', 'magnitude'] },
    { id: 's5', n: 5, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

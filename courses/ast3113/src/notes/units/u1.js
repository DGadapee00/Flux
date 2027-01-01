export default {
  exam: 'u1',
  title: 'Where the planets go',
  chapters: '1.1–1.3',
  file: 'u1.html',
  load: () => import('../content/u1.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Finding an orbit', lab: 'mars', ch: ['1.1'], topics: ['sightline', 'synodic'], home: true },
    { id: 's2', n: 2, title: 'Speed on an ellipse', lab: 'ellipse', ch: ['1.2'], topics: ['kepler2', 'kepler3', 'visviva'], home: true },
    { id: 's3', n: 3, title: 'Trips', lab: 'trip', ch: ['1.3'], topics: ['transfer', 'escape'], home: true },
    { id: 's4', n: 4, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

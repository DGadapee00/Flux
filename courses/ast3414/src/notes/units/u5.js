export default {
  exam: 'u5',
  title: 'The oldest light',
  chapters: '5.1–5.4',
  file: 'u5-light.html',
  load: () => import('../content/u5-light.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'A glow with no source', lab: 'glow', ch: ['5.1'], topics: ['glow'], home: true },
    { id: 's2', n: 2, title: 'The fog clears', lab: 'fog', ch: ['5.2'], topics: ['fog'], home: true },
    { id: 's3', n: 3, title: 'We are moving', lab: 'glow', ch: ['5.3'], topics: ['dipole'], home: true },
    { id: 's4', n: 4, title: 'Spots, sound and the shape of space', lab: 'patches', ch: ['5.4'], topics: ['spots'], home: true },
    { id: 's5', n: 5, title: 'What the model leaves out', lab: null, ch: [], topics: [] },
  ],
};

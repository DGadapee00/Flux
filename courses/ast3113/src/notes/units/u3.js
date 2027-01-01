export default {
  exam: 'u3',
  title: 'Reading a surface',
  chapters: '3.1–3.4',
  file: 'u3.html',
  load: () => import('../content/u3.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Craters as a clock', lab: 'craters', ch: ['3.1'], topics: ['craters'], home: true },
    { id: 's2', n: 2, title: 'Dating a rock', lab: 'isochron', ch: ['3.2'], topics: ['decay', 'isochron'], home: true },
    { id: 's3', n: 3, title: 'How high can a mountain be?', lab: 'mountain', ch: ['3.3'], topics: ['strength'], home: true },
    { id: 's4', n: 4, title: 'Young faces', lab: 'craters', ch: ['3.4'], topics: ['renewal'] },
    { id: 's5', n: 5, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

export default {
  exam: 'u10',
  title: 'Stars in pairs',
  chapters: '9.1–9.4',
  file: 'u10-pairs.html',
  load: () => import('../content/u10-pairs.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'When one star hides the other', lab: 'eclipse', ch: ['9.1'], topics: ['eclipses'], home: true },
    { id: 's2', n: 2, title: 'Gas that crosses over', lab: 'roche', ch: ['9.2'], topics: ['spill'], home: true },
    { id: 's3', n: 3, title: 'Stars that explode again', lab: 'roche', ch: ['9.3'], topics: ['again'] },
    { id: 's4', n: 4, title: 'The last turns', lab: 'chirp', ch: ['9.4'], topics: ['waves'], home: true },
    { id: 's5', n: 5, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

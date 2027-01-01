export default {
  exam: 'u1',
  title: 'The expanding universe',
  chapters: '1.1–1.4',
  file: 'u1-expansion.html',
  load: () => import('../content/u1-expansion.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Lines in the wrong place', lab: 'galaxies', ch: ['1.1'], topics: ['redshift'], home: true },
    { id: 's2', n: 2, title: 'Hubble\'s law', lab: 'galaxies', ch: ['1.2'], topics: ['hubble'], home: true },
    { id: 's3', n: 3, title: 'No center, and an age', lab: 'galaxies', ch: ['1.3'], topics: ['center', 'age'] },
    { id: 's4', n: 4, title: 'Why the night is dark', lab: 'night', ch: ['1.4'], topics: ['olbers'], home: true },
    { id: 's5', n: 5, title: 'What the model leaves out', lab: null, ch: [], topics: [] },
  ],
};

export default {
  exam: 'u5',
  title: 'Three dimensions',
  chapters: '5.1–5.5',
  file: 'u5-three.html',
  load: () => import('../content/u5-three.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'A box with three sides', lab: 'box3', ch: ['5.1'], topics: ['separate'], home: true },
    { id: 's2', n: 2, title: 'Angular momentum', lab: 'angular', ch: ['5.2'], topics: ['turning'], home: true },
    { id: 's3', n: 3, title: 'Spherical harmonics', lab: 'angular', ch: ['5.3'], topics: ['harmonic'] },
    { id: 's4', n: 4, title: 'The energies of hydrogen', lab: 'orbital', ch: ['5.4'], topics: ['hydrogen'] },
    { id: 's5', n: 5, title: 'Where the electron is', lab: 'orbital', ch: ['5.5'], topics: ['shells'], home: true },
    { id: 's6', n: 6, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

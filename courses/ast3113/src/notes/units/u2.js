export default {
  exam: 'u2',
  title: 'Gravity pulls things apart',
  chapters: '2.1–2.4',
  file: 'u2.html',
  load: () => import('../content/u2.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Tides', lab: 'tide', ch: ['2.1'], topics: ['tide'] },
    { id: 's2', n: 2, title: 'How tides move moons', lab: null, ch: ['2.1'], topics: ['locking'] },
    { id: 's3', n: 3, title: 'The Roche limit', lab: 'tide', ch: ['2.2'], topics: ['roche', 'tide'], home: true },
    { id: 's4', n: 4, title: 'Keeping a moon', lab: 'leash', ch: ['2.3'], topics: ['hill'], home: true },
    { id: 's5', n: 5, title: 'Resonance', lab: 'meet', ch: ['2.4'], topics: ['resonance'], home: true },
    { id: 's6', n: 6, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

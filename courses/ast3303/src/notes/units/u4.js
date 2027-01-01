export default {
  exam: 'u4',
  title: 'The center',
  chapters: '4.1–4.5',
  file: 'u4-center.html',
  load: () => import('../content/u4-center.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'A crowded place', lab: 's2', ch: ['4.1'], topics: ['crowd'] },
    { id: 's2', n: 2, title: 'Weighing the center', lab: 's2', ch: ['4.2'], topics: ['kepler'], home: true },
    { id: 's3', n: 3, title: 'Why it is a black hole', lab: 's2', ch: ['4.3'], topics: ['horizon'] },
    { id: 's4', n: 4, title: 'The shadow', lab: 'shadow', ch: ['4.4'], topics: ['shadow'], home: true },
    { id: 's5', n: 5, title: 'Stars that come too close', lab: 'torn', ch: ['4.5'], topics: ['tide'], home: true },
    { id: 's6', n: 6, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

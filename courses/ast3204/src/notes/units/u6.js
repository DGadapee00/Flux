export default {
  exam: 'u6',
  title: 'Inside a star',
  chapters: '5.1–5.4',
  file: 'u6-inside.html',
  load: () => import('../content/u6-inside.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Holding up the weight', lab: 'layers', ch: ['5.1'], topics: ['weight'], home: true },
    { id: 's2', n: 2, title: 'How hot is it down there?', lab: 'layers', ch: ['5.2'], topics: ['mixture'] },
    { id: 's3', n: 3, title: 'Two ways to make helium', lab: 'chains', ch: ['5.3'], topics: ['chains'], home: true },
    { id: 's4', n: 4, title: 'How the heat gets out', lab: 'boil', ch: ['5.4'], topics: ['boiling'], home: true },
    { id: 's5', n: 5, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

export default {
  exam: 'u7',
  title: 'Dark matter and structure',
  chapters: '7.1–7.4',
  file: 'u7-structure.html',
  load: () => import('../content/u7-structure.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'More matter than light', lab: 'lens', ch: ['7.1'], topics: ['weight'], home: true },
    { id: 's2', n: 2, title: 'Bent light', lab: 'lens', ch: ['7.2'], topics: ['bend'], home: true },
    { id: 's3', n: 3, title: 'Ripples that grow', lab: 'growth', ch: ['7.3'], topics: ['ripples'], home: true },
    { id: 's4', n: 4, title: 'Gas that falls', lab: 'growth', ch: ['7.4'], topics: ['falls'], home: true },
    { id: 's5', n: 5, title: 'What the model leaves out', lab: null, ch: [], topics: [] },
  ],
};

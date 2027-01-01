export default {
  exam: 'u6',
  title: 'Galaxies together',
  chapters: '6.1–6.5',
  file: 'u6-together.html',
  load: () => import('../content/u6-together.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Groups and clusters', lab: 'sink', ch: ['6.1'], topics: ['crossing'] },
    { id: 's2', n: 2, title: 'Weighing a cluster', lab: 'lens', ch: ['6.2'], topics: ['virial'] },
    { id: 's3', n: 3, title: 'Bent light', lab: 'lens', ch: ['6.3'], topics: ['lens'], home: true },
    { id: 's4', n: 4, title: 'Torn by tides', lab: 'strip', ch: ['6.4'], topics: ['tide'], home: true },
    { id: 's5', n: 5, title: 'Falling together', lab: 'sink', ch: ['6.5'], topics: ['friction'], home: true },
    { id: 's6', n: 6, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

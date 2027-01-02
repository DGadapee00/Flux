export default {
  exam: 'u6',
  title: 'Many particles',
  chapters: '6.1–6.5',
  file: 'u6-many.html',
  load: () => import('../content/u6-many.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Two that are alike', lab: 'exchange', ch: ['6.1'], topics: ['alike'], home: true },
    { id: 's2', n: 2, title: 'Kept apart, drawn together', lab: 'exchange', ch: ['6.2'], topics: ['diagonal'] },
    { id: 's3', n: 3, title: 'Filling the levels', lab: 'filling', ch: ['6.3'], topics: ['pauli'], home: true },
    { id: 's4', n: 4, title: 'Two spins and helium', lab: 'exchange', ch: ['6.4'], topics: ['pairspin'] },
    { id: 's5', n: 5, title: 'Entangled pairs', lab: 'bell', ch: ['6.5'], topics: ['entangled'], home: true },
    { id: 's6', n: 6, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

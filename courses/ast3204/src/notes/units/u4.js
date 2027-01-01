export default {
  exam: 'u4',
  title: 'How stars end',
  chapters: '9.1–9.3',
  file: 'u4-ends.html',
  load: () => import('../content/u4-ends.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'White dwarfs', lab: 'dwarf', ch: ['9.1'], topics: ['degenerate'], home: true },
    { id: 's2', n: 2, title: 'The limit', lab: 'dwarf', ch: ['9.1'], topics: ['degenerate'] },
    { id: 's3', n: 3, title: 'Collapse', lab: 'squeeze', ch: ['9.2'], topics: ['spin', 'fuel'] },
    { id: 's4', n: 4, title: 'Black holes', lab: 'squeeze', ch: ['9.3'], topics: ['escape'], home: true },
    { id: 's5', n: 5, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

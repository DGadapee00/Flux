export default {
  exam: 'u5',
  title: 'Air',
  chapters: '5.1–5.4',
  file: 'u5.html',
  load: () => import('../content/u5.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Sunlight in, heat out', lab: 'blanket', ch: ['5.1'], topics: ['balance'], home: true },
    { id: 's2', n: 2, title: 'Who keeps their air?', lab: 'keep', ch: ['5.2'], topics: ['leak'], home: true },
    { id: 's3', n: 3, title: 'Up through the air', lab: 'column', ch: ['5.3'], topics: ['column', 'lapse'], home: true },
    { id: 's4', n: 4, title: 'Winds on a turning world', lab: null, ch: ['5.4'], topics: ['turning'] },
    { id: 's5', n: 5, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

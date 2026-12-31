export default {
  exam: 'u1',
  title: 'Starlight',
  chapters: '1.1–1.3',
  file: 'u1-starlight.html',
  load: () => import('../content/u1-starlight.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Color is a temperature', lab: 'color', ch: ['1.1'], topics: ['wien'], home: true },
    { id: 's2', n: 2, title: 'Light from one square metre', lab: 'color', ch: ['1.2'], topics: ['stefan'] },
    { id: 's3', n: 3, title: 'Size from light', lab: 'size', ch: ['1.3'], topics: ['radius'], home: true },
    { id: 's4', n: 4, title: 'The H–R diagram', lab: 'size', ch: ['1.3'], topics: ['hr'] },
    { id: 's5', n: 5, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

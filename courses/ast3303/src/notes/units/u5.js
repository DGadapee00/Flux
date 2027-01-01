export default {
  exam: 'u5',
  title: 'Kinds of galaxies',
  chapters: '5.1–5.5',
  file: 'u5-kinds.html',
  load: () => import('../content/u5-kinds.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Sorting galaxies', lab: 'light', ch: ['5.1'], topics: ['sort'] },
    { id: 's2', n: 2, title: 'How the light is spread', lab: 'light', ch: ['5.2'], topics: ['profile'], home: true },
    { id: 's3', n: 3, title: 'Power from speed', lab: 'width', ch: ['5.3'], topics: ['tully'], home: true },
    { id: 's4', n: 4, title: 'Cepheids', lab: 'cepheid', ch: ['5.4'], topics: ['cepheid'], home: true },
    { id: 's5', n: 5, title: 'The distance ladder', lab: 'cepheid', ch: ['5.5'], topics: ['ladder'] },
    { id: 's6', n: 6, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

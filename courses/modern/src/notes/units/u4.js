export default {
  exam: 'u4',
  title: "The atom",
  chapters: '5.1–5.4',
  file: 'u4-the-atom.html',
  load: () => import('../content/u4-the-atom.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: "The nucleus", lab: 'rutherford', ch: ["5.1"], topics: [], home: true },
    { id: 's2', n: 2, title: "Bohr’s atom", lab: 'hydrogen', ch: ["5.2"], topics: [], home: true },
    { id: 's3', n: 3, title: "Reading spectra", lab: 'hydrogen', ch: ["5.3"], topics: [] },
    { id: 's4', n: 4, title: "Levels without light", lab: 'franck-hertz', ch: ["5.4"], topics: [], home: true },
    { id: 's5', n: 5, title: "What the model leaves out", lab: null, ch: [], topics: [] },
  ],
};

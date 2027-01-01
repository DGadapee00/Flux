export default {
  exam: 'u1',
  title: "Space and time",
  chapters: '1.1–1.4',
  file: 'u1-space-and-time.html',
  load: () => import('../content/u1-space-and-time.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: "Moving clocks", lab: 'relativity', ch: ["1.1"], topics: [], home: true },
    { id: 's2', n: 2, title: "Moving lengths", lab: 'relativity', ch: ["1.2"], topics: [] },
    { id: 's3', n: 3, title: "Whose now?", lab: 'spacetime', ch: ["1.3"], topics: [], home: true },
    { id: 's4', n: 4, title: "The interval and the twins", lab: 'twins', ch: ["1.4"], topics: [], home: true },
    { id: 's5', n: 5, title: "What the model leaves out", lab: null, ch: [], topics: [] },
  ],
};

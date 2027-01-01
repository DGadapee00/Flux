export default {
  exam: 'u6',
  title: "The Schrödinger equation",
  chapters: '6.1–6.5',
  file: 'u6-schrodinger.html',
  load: () => import('../content/u6-schrodinger.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: "A wave in a box", lab: 'box', ch: ["6.1"], topics: [], home: true },
    { id: 's2', n: 2, title: "Soft walls", lab: 'allowed', ch: ["6.2"], topics: [], home: true },
    { id: 's3', n: 3, title: "Through the wall", lab: 'stm', ch: ["6.3"], topics: [], home: true },
    { id: 's4', n: 4, title: "Hydrogen, for real", lab: null, ch: ["6.4"], topics: [] },
    { id: 's5', n: 5, title: "Shells and the table", lab: 'shells', ch: ["6.5"], topics: [], home: true },
    { id: 's6', n: 6, title: "What the model leaves out", lab: null, ch: [], topics: [] },
  ],
};

export default {
  exam: 'u3',
  title: "Matter as waves",
  chapters: '4.1–4.4',
  file: 'u3-matter-as-waves.html',
  load: () => import('../content/u3-matter-as-waves.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: "A wave for everything", lab: 'matter-wave', ch: ["4.1"], topics: [], home: true },
    { id: 's2', n: 2, title: "Crystals give it away", lab: 'matter-wave', ch: ["4.2"], topics: [] },
    { id: 's3', n: 3, title: "One at a time", lab: 'one-by-one', ch: ["4.3"], topics: [], home: true },
    { id: 's4', n: 4, title: "Uncertainty", lab: 'spread', ch: ["4.4"], topics: [], home: true },
    { id: 's5', n: 5, title: "What the model leaves out", lab: null, ch: [], topics: [] },
  ],
};

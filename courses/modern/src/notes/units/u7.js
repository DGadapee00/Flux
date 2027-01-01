export default {
  exam: 'u7',
  title: "Many particles",
  chapters: '7.1–7.4',
  file: 'u7-many-particles.html',
  load: () => import('../content/u7-many-particles.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: "The spread of speeds", lab: 'gas-speeds', ch: ["7.1"], topics: [], home: true },
    { id: 's2', n: 2, title: "Who may share?", lab: 'occupancy', ch: ["7.2"], topics: [], home: true },
    { id: 's3', n: 3, title: "Lasers", lab: 'laser', ch: ["7.3"], topics: [], home: true },
    { id: 's4', n: 4, title: "Bands and semiconductors", lab: 'bands', ch: ["7.4"], topics: [], home: true },
    { id: 's5', n: 5, title: "What the model leaves out", lab: null, ch: [], topics: [] },
  ],
};

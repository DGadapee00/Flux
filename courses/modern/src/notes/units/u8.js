export default {
  exam: 'u8',
  title: "Nuclei and particles",
  chapters: '8.1–8.4',
  file: 'u8-nuclei-and-particles.html',
  load: () => import('../content/u8-nuclei-and-particles.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: "What holds a nucleus", lab: 'binding', ch: ["8.1"], topics: [], home: true },
    { id: 's2', n: 2, title: "The decay clock", lab: 'decay-clock', ch: ["8.2"], topics: [], home: true },
    { id: 's3', n: 3, title: "Splitting and joining", lab: 'binding', ch: ["8.3"], topics: [] },
    { id: 's4', n: 4, title: "Quarks and the rest", lab: 'quarks', ch: ["8.4"], topics: [], home: true },
    { id: 's5', n: 5, title: "What the model leaves out", lab: null, ch: [], topics: [] },
  ],
};

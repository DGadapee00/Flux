export default {
  exam: 'u2',
  title: "Light as particles",
  chapters: '3.1–3.4',
  file: 'u2-light-as-particles.html',
  load: () => import('../content/u2-light-as-particles.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: "A glow that should not be", lab: 'blackbody', ch: ["3.1"], topics: [], home: true },
    { id: 's2', n: 2, title: "Light that frees electrons", lab: 'photoelectric', ch: ["3.2"], topics: [], home: true },
    { id: 's3', n: 3, title: "Light that bounces", lab: 'compton', ch: ["3.3"], topics: [], home: true },
    { id: 's4', n: 4, title: "X-rays, and matter out of light", lab: 'compton', ch: ["3.4"], topics: [] },
    { id: 's5', n: 5, title: "What the model leaves out", lab: null, ch: [], topics: [] },
  ],
};

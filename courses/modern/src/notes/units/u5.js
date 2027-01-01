export default {
  exam: 'u5',
  title: "Motion and energy near light speed",
  chapters: '2.1–2.4',
  file: 'u5-momentum-and-energy.html',
  load: () => import('../content/u5-momentum-and-energy.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: "Adding speeds", lab: 'add-speeds', ch: ["2.1"], topics: [], home: true },
    { id: 's2', n: 2, title: "The Doppler shift of light", lab: 'doppler', ch: ["2.2"], topics: [], home: true },
    { id: 's3', n: 3, title: "Momentum and energy", lab: 'push', ch: ["2.3"], topics: [], home: true },
    { id: 's4', n: 4, title: "Mass and energy", lab: 'collide', ch: ["2.4"], topics: [], home: true },
    { id: 's5', n: 5, title: "What the model leaves out", lab: null, ch: [], topics: [] },
  ],
};

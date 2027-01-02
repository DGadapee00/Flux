export default {
  exam: 'u3',
  title: 'Barriers and scattering',
  chapters: '3.1–3.5',
  file: 'u3-barriers.html',
  load: () => import('../content/u3-barriers.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Current and steps', lab: 'tunnel', ch: ['3.1'], topics: ['edge'] },
    { id: 's2', n: 2, title: 'The barrier', lab: 'tunnel', ch: ['3.2'], topics: ['through'], home: true },
    { id: 's3', n: 3, title: 'Echoes and resonance', lab: 'tunnel', ch: ['3.3'], topics: ['echo'] },
    { id: 's4', n: 4, title: 'Thick barriers', lab: 'stm', ch: ['3.4'], topics: ['thick'], home: true },
    { id: 's5', n: 5, title: 'Packets that collide', lab: 'hit', ch: ['3.5'], topics: ['share'], home: true },
    { id: 's6', n: 6, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

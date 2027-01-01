export default {
  exam: 'u1',
  title: 'The Milky Way from inside',
  chapters: '1.1–1.5',
  file: 'u1-inside.html',
  load: () => import('../content/u1-inside.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Count the stars', lab: 'reach', ch: ['1.1'], topics: ['modulus'], home: true },
    { id: 's2', n: 2, title: 'Dust gets in the way', lab: 'reach', ch: ['1.2'], topics: ['modulus'] },
    { id: 's3', n: 3, title: 'Where is the middle?', lab: 'center', ch: ['1.3'], topics: ['census'], home: true },
    { id: 's4', n: 4, title: 'Stars on the move', lab: 'motion', ch: ['1.4'], topics: ['proper'], home: true },
    { id: 's5', n: 5, title: 'The parts of the Galaxy', lab: 'center', ch: ['1.5'], topics: ['populations'] },
    { id: 's6', n: 6, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

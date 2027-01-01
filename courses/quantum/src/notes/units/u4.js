export default {
  exam: 'u4',
  title: 'Spin and the rules',
  chapters: '4.1–4.6',
  file: 'u4-spin.html',
  load: () => import('../content/u4-spin.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Two outcomes', lab: 'spin', ch: ['4.1'], topics: ['half'], home: true },
    { id: 's2', n: 2, title: 'States and bases', lab: 'spin', ch: ['4.2'], topics: ['ket'] },
    { id: 's3', n: 3, title: 'Operators', lab: 'spin', ch: ['4.3'], topics: ['operator'] },
    { id: 's4', n: 4, title: 'Measurement', lab: 'spin', ch: ['4.4'], topics: ['collapse'] },
    { id: 's5', n: 5, title: 'A spin in a field', lab: 'bloch', ch: ['4.5'], topics: ['precess'], home: true },
    { id: 's6', n: 6, title: 'Driven flips', lab: 'rabi', ch: ['4.6'], topics: ['drive'], home: true },
    { id: 's7', n: 7, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

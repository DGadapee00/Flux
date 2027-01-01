export default {
  exam: 'u3',
  title: 'Why a star shines',
  chapters: '4.1–4.3',
  file: 'u3-shine.html',
  load: () => import('../content/u3-shine.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Heat against gravity', lab: 'balance', ch: ['4.1'], topics: ['thermostat'], home: true },
    { id: 's2', n: 2, title: 'Mass into light', lab: null, ch: ['4.2'], topics: ['fuel'] },
    { id: 's3', n: 3, title: 'Big stars die first', lab: 'cluster', ch: ['4.3'], topics: ['lifetime'], home: true },
    { id: 's4', n: 4, title: 'After the hydrogen', lab: 'cluster', ch: ['4.3'], topics: ['lifetime'] },
    { id: 's5', n: 5, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

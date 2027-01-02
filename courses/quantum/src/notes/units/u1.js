export default {
  exam: 'u1',
  title: 'The wave function',
  chapters: '1.1–1.5',
  file: 'u1-wave-function.html',
  load: () => import('../content/u1-wave-function.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Where is the electron?', lab: 'chance', ch: ['1.1'], topics: ['born'], home: true },
    { id: 's2', n: 2, title: 'Averages and spreads', lab: 'chance', ch: ['1.2'], topics: ['average'] },
    { id: 's3', n: 3, title: 'Momentum is a slope', lab: 'packet', ch: ['1.3'], topics: ['momentum'] },
    { id: 's4', n: 4, title: 'The uncertainty principle', lab: 'packet', ch: ['1.4'], topics: ['uncertainty'], home: true },
    { id: 's5', n: 5, title: 'How a packet moves and spreads', lab: 'spread', ch: ['1.5'], topics: ['packet'], home: true },
    { id: 's6', n: 6, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

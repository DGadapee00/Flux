export default {
  exam: 'u2',
  title: 'Bound states',
  chapters: '2.1–2.6',
  file: 'u2-bound-states.html',
  load: () => import('../content/u2-bound-states.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'The infinite well', lab: 'well', ch: ['2.1'], topics: ['box'], home: true },
    { id: 's2', n: 2, title: 'The finite well', lab: 'finite', ch: ['2.2'], topics: ['wall'], home: true },
    { id: 's3', n: 3, title: 'The delta well', lab: 'finite', ch: ['2.3'], topics: ['kink'] },
    { id: 's4', n: 4, title: 'The harmonic oscillator', lab: 'oscillator', ch: ['2.4'], topics: ['ladder'], home: true },
    { id: 's5', n: 5, title: 'Two states at once', lab: 'double', ch: ['2.5'], topics: ['beat'] },
    { id: 's6', n: 6, title: 'The double well', lab: 'double', ch: ['2.6'], topics: ['split'], home: true },
    { id: 's7', n: 7, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

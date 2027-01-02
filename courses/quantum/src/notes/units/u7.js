export default {
  exam: 'u7',
  title: 'Approximation',
  chapters: '7.1–7.5',
  file: 'u7-approximation.html',
  load: () => import('../content/u7-approximation.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'The best guess', lab: 'helium', ch: ['7.1'], topics: ['guess'], home: true },
    { id: 's2', n: 2, title: 'A small change', lab: 'nudge', ch: ['7.2'], topics: ['nudged'], home: true },
    { id: 's3', n: 3, title: 'Levels that share', lab: 'nudge', ch: ['7.3'], topics: ['linked'] },
    { id: 's4', n: 4, title: 'Thin slices', lab: 'alpha', ch: ['7.4'], topics: ['slices'], home: true },
    { id: 's5', n: 5, title: 'Fine structure', lab: null, ch: ['7.5'], topics: ['fine'] },
    { id: 's6', n: 6, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

export default {
  exam: 'u7',
  title: 'Active galaxies',
  chapters: '7.1–7.5',
  file: 'u7-active.html',
  load: () => import('../content/u7-active.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Bright points far away', lab: 'feed', ch: ['7.1'], topics: ['size'] },
    { id: 's2', n: 2, title: 'Gas that falls', lab: 'feed', ch: ['7.2'], topics: ['feed'], home: true },
    { id: 's3', n: 3, title: 'The limit', lab: 'feed', ch: ['7.3'], topics: ['limit'], home: true },
    { id: 's4', n: 4, title: 'Jets', lab: 'jet', ch: ['7.4'], topics: ['jet'], home: true },
    { id: 's5', n: 5, title: 'Weighing and waking', lab: 'echo', ch: ['7.5'], topics: ['echo'], home: true },
    { id: 's6', n: 6, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

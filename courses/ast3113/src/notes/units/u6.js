export default {
  exam: 'u6',
  title: 'Ice, giants and comets',
  chapters: '6.1–6.4',
  file: 'u6.html',
  load: () => import('../content/u6.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Seas far from the Sun', lab: 'icemoon', ch: ['6.1'], topics: ['kneading', 'shell'], home: true },
    { id: 's2', n: 2, title: 'Giants that glow', lab: null, ch: ['6.2'], topics: ['glow'] },
    { id: 's3', n: 3, title: 'A comet wakes up', lab: 'comet', ch: ['6.3'], topics: ['sublime'], home: true },
    { id: 's4', n: 4, title: 'Rocks that fall', lab: 'impact', ch: ['6.4'], topics: ['strike', 'nudge'], home: true },
    { id: 's5', n: 5, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

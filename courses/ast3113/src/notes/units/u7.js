export default {
  exam: 'u7',
  title: 'Making planets',
  chapters: '7.1–7.4',
  file: 'u7.html',
  load: () => import('../content/u7.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'A disc with a snow line', lab: 'disc', ch: ['7.1'], topics: ['disc', 'ring'], home: true },
    { id: 's2', n: 2, title: 'From dust to small worlds', lab: null, ch: ['7.2'], topics: ['drag', 'melt'] },
    { id: 's3', n: 3, title: 'Growing by gravity', lab: 'gather', ch: ['7.3'], topics: ['ring', 'gather'], home: true },
    { id: 's4', n: 4, title: 'Giants, and planets that move', lab: 'disc', ch: ['7.4'], topics: ['giant'] },
    { id: 's5', n: 5, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

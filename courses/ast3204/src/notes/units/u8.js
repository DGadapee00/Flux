export default {
  exam: 'u8',
  title: 'Star birth',
  chapters: '6.1–6.4',
  file: 'u8-birth.html',
  load: () => import('../content/u8-birth.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'When a cloud falls in', lab: 'jeans', ch: ['6.1'], topics: ['infall'], home: true },
    { id: 's2', n: 2, title: 'Seeing through the dust', lab: 'dust', ch: ['6.2'], topics: ['dusty'], home: true },
    { id: 's3', n: 3, title: 'Shrinking to a star', lab: 'track', ch: ['6.3'], topics: ['shrink'], home: true },
    { id: 's4', n: 4, title: 'Many small, few large', lab: 'track', ch: ['6.4'], topics: ['census'] },
    { id: 's5', n: 5, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

export default {
  exam: 'u8',
  title: 'Inflation and open questions',
  chapters: '8.1–8.4',
  file: 'u8-inflation.html',
  load: () => import('../content/u8-inflation.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Too even', lab: 'horizon', ch: ['8.1'], topics: ['even'], home: true },
    { id: 's2', n: 2, title: 'Too flat', lab: 'flat', ch: ['8.2'], topics: ['flat'], home: true },
    { id: 's3', n: 3, title: 'A burst of growth', lab: 'flat', ch: ['8.3'], topics: ['burst'], home: true },
    { id: 's4', n: 4, title: 'What nobody knows', lab: 'flat', ch: ['8.4'], topics: ['open'], home: true },
    { id: 's5', n: 5, title: 'What the model leaves out', lab: null, ch: [], topics: [] },
  ],
};

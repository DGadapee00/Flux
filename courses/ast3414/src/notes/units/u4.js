export default {
  exam: 'u4',
  title: 'Measuring it',
  chapters: '4.1–4.4',
  file: 'u4-measure.html',
  load: () => import('../content/u4-measure.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'A lamp of known power', lab: 'candle', ch: ['4.1'], topics: ['brightness'], home: true },
    { id: 's2', n: 2, title: 'The surprise of 1998', lab: 'candle', ch: ['4.2'], topics: ['supernova'], home: true },
    { id: 's3', n: 3, title: 'A ruler of known length', lab: 'ruler', ch: ['4.3'], topics: ['rulers'], home: true },
    { id: 's4', n: 4, title: 'Two answers for one number', lab: 'candle', ch: ['4.4'], topics: ['tension'], home: true },
    { id: 's5', n: 5, title: 'What the model leaves out', lab: null, ch: [], topics: [] },
  ],
};

export default {
  exam: 'u3',
  title: 'What drives the expansion',
  chapters: '3.1–3.4',
  file: 'u3-drive.html',
  load: () => import('../content/u3-drive.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'How hard was it thrown?', lab: 'throw', ch: ['3.1'], topics: ['critical'], home: true },
    { id: 's2', n: 2, title: 'What thins out, and how fast', lab: 'mix', ch: ['3.2'], topics: ['dilution'], home: true },
    { id: 's3', n: 3, title: 'The equation that runs it', lab: 'fate', ch: ['3.3'], topics: ['friedmann'], home: true },
    { id: 's4', n: 4, title: 'The push', lab: 'fate', ch: ['3.4'], topics: ['push'], home: true },
    { id: 's5', n: 5, title: 'What the model leaves out', lab: null, ch: [], topics: [] },
  ],
};

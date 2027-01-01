export default {
  exam: 'u4',
  title: 'What is inside',
  chapters: '4.1–4.4',
  file: 'u4.html',
  load: () => import('../content/u4.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Weigh it and spin it', lab: 'core', ch: ['4.1'], topics: ['spin'], home: true },
    { id: 's2', n: 2, title: 'Listening to quakes', lab: null, ch: ['4.2'], topics: ['waves'] },
    { id: 's3', n: 3, title: 'Where the heat comes from', lab: 'warm', ch: ['4.3'], topics: ['heating'] },
    { id: 's4', n: 4, title: 'Why small worlds go cold', lab: 'warm', ch: ['4.3'], topics: ['cooling'], home: true },
    { id: 's5', n: 5, title: 'Magnetic fields', lab: null, ch: ['4.4'], topics: ['dynamo'] },
    { id: 's6', n: 6, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

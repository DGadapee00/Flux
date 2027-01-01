export default {
  exam: 'u5',
  title: 'Light through a star’s gas',
  chapters: '3.1–3.4',
  file: 'u5-gas.html',
  load: () => import('../content/u5-gas.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'How far can you see?', lab: 'fog', ch: ['3.1'], topics: ['depth'], home: true },
    { id: 's2', n: 2, title: 'What does the blocking?', lab: 'fog', ch: ['3.2'], topics: ['opacity'] },
    { id: 's3', n: 3, title: 'The long walk out', lab: 'walk', ch: ['3.3'], topics: ['walk'], home: true },
    { id: 's4', n: 4, title: 'How many atoms made this line?', lab: 'growth', ch: ['3.4'], topics: ['growth'], home: true },
    { id: 's5', n: 5, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

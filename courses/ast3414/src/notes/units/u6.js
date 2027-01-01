export default {
  exam: 'u6',
  title: 'The first minutes',
  chapters: '6.1–6.4',
  file: 'u6-minutes.html',
  load: () => import('../content/u6-minutes.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'A hot bath of particles', lab: 'neutrons', ch: ['6.1'], topics: ['bath'], home: true },
    { id: 's2', n: 2, title: 'Neutrons left over', lab: 'neutrons', ch: ['6.2'], topics: ['neutrons'], home: true },
    { id: 's3', n: 3, title: 'The first elements', lab: 'helium', ch: ['6.3'], topics: ['elements'], home: true },
    { id: 's4', n: 4, title: 'Weighing all the atoms', lab: 'helium', ch: ['6.4'], topics: ['weigh'], home: true },
    { id: 's5', n: 5, title: 'What the model leaves out', lab: null, ch: [], topics: [] },
  ],
};

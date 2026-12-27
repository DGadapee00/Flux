/** Unit 5 notes (id u4): the file, and its sections with their labs and topics. See ../index.js. */
export default {
  exam: 'u4',
  title: 'Failure',
  chapters: '5.1–5.6',
  file: 'u4-failure.html',
  load: () => import('../content/u4-failure.html?raw').then((m) => m.default),
  sections: [
    { id: 's5', n: 1, title: 'The energy of a crack', lab: 'griffith', ch: ['5.1'], topics: ['crack-energy'] },
    { id: 's2', n: 2, title: 'Toughness', lab: 'griffith', ch: ['5.2'], topics: ['toughness'], home: true },
    { id: 's6', n: 3, title: 'Fatigue life', lab: 'paris', ch: ['5.3'], topics: ['fatigue-life'] },
    { id: 's3', n: 4, title: 'Crack growth and inspection', lab: 'paris', ch: ['5.4'], topics: ['crack-growth'], home: true },
    { id: 's4', n: 5, title: 'Creep', lab: 'creep', ch: ['5.5'], topics: ['creep'], home: true },
    { id: 's7', n: 6, title: 'Creep life', lab: 'creep', ch: ['5.6'], topics: ['creep-life'] },
    { id: 's1', n: 7, title: 'Formula sheet', lab: null, ch: [] },
  ],
};

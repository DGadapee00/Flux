/** Unit 3 notes (id u6): the file, and its sections with their labs and topics. See ../index.js. */
export default {
  exam: 'u6',
  title: 'Strength',
  chapters: '3.1–3.5',
  file: 'u6-strength.html',
  load: () => import('../content/u6-strength.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Slip', lab: 'slip', ch: ['3.1'], topics: ['slip'], home: true },
    { id: 's2', n: 2, title: 'Dislocations', lab: 'slip', ch: ['3.2'], topics: ['dislocations'] },
    { id: 's3', n: 3, title: 'Cold work', lab: 'coldwork', ch: ['3.3'], topics: ['cold-work'], home: true },
    { id: 's4', n: 4, title: 'Annealing', lab: 'coldwork', ch: ['3.4'], topics: ['annealing'] },
    { id: 's5', n: 5, title: 'Grain size', lab: 'grain', ch: ['3.5'], topics: ['hall-petch'], home: true },
    { id: 's6', n: 6, title: 'Formula sheet', lab: null, ch: [] },
  ],
};

/** Unit 3 notes: the file, and its sections with their labs and topics. See ../index.js. */
export default {
  exam: 'u3',
  title: 'Phases and heat treatment',
  chapters: '3.1–3.5',
  file: 'u3-phase-diagrams.html',
  load: () => import('../content/u3-phase-diagrams.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Reading a binary diagram', lab: 'lever', ch: ['3.1'], topics: ['tie-line'], home: true },
    { id: 's2', n: 2, title: 'The lever rule', lab: 'lever', ch: ['3.1'], topics: ['lever'] },
    { id: 's5', n: 3, title: 'Eutectics', lab: 'eutectic', ch: ['3.2'], topics: ['eutectic'], home: true },
    { id: 's6', n: 4, title: 'Iron and carbon', lab: null, ch: ['3.3'], topics: ['iron-carbon'] },
    { id: 's7', n: 5, title: 'Time and temperature', lab: 'steel', ch: ['3.4'], topics: ['time-temperature'], home: true },
    { id: 's4', n: 6, title: 'Quenching a whole part', lab: 'jominy', ch: ['3.5'], topics: ['hardenability'], home: true },
    { id: 's3', n: 7, title: 'Formula sheet', lab: null, ch: [] },
  ],
};

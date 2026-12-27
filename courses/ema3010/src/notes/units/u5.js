/** Unit 6 notes (id u5): the file, and its sections with their labs and topics. See ../index.js. */
export default {
  exam: 'u5',
  title: 'Polymers, composites and corrosion',
  chapters: '6.1–6.6',
  file: 'u5-polymers-composites-corrosion.html',
  load: () => import('../content/u5-polymers-composites-corrosion.html?raw').then((m) => m.default),
  sections: [
    { id: 's2', n: 1, title: 'Chains and their lengths', lab: 'chains', ch: ['6.1'], topics: ['polymers'], home: true },
    { id: 's5', n: 2, title: 'Softening', lab: 'chains', ch: ['6.2'], topics: ['glass-transition'] },
    { id: 's3', n: 3, title: 'Glass', lab: 'chains', ch: ['6.3'], topics: ['glass'] },
    { id: 's6', n: 4, title: 'Composites', lab: 'composite', ch: ['6.4'], topics: ['composites'], home: true },
    { id: 's4', n: 5, title: 'Corrosion', lab: 'couple', ch: ['6.5'], topics: ['corrosion'], home: true },
    { id: 's7', n: 6, title: 'Choosing a material', lab: null, ch: ['6.6'], topics: ['selection'] },
    { id: 's1', n: 7, title: 'Formula sheet', lab: null, ch: [] },
  ],
};

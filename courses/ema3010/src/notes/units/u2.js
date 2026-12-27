/** Unit 2 notes: the file, and its sections with their labs and topics. See ../index.js. */
export default {
  exam: 'u2',
  title: 'Defects and diffusion',
  chapters: '2.1–2.4',
  file: 'u2-defects.html',
  load: () => import('../content/u2-defects.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Empty sites', lab: 'vacancy', ch: ['2.1'], topics: ['vacancy'], home: true },
    { id: 's6', n: 2, title: 'Flux: atoms flow down the slope', lab: 'diffusion', ch: ['2.2'], topics: ['flux'] },
    { id: 's2', n: 3, title: 'Soaking in', lab: 'diffusion', ch: ['2.3'], topics: ['diffusion'], home: true },
    { id: 's7', n: 4, title: 'Time and temperature', lab: 'diffusion', ch: ['2.4'], topics: ['diffusion-temperature'] },
    { id: 's4', n: 5, title: 'Formula sheet', lab: null, ch: [] },
  ],
};

export default {
  exam: 'u9',
  title: 'After the main sequence',
  chapters: '7.1–7.4',
  file: 'u9-giants.html',
  load: () => import('../content/u9-giants.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Why a dying star swells', lab: 'giant', ch: ['7.1'], topics: ['swell'], home: true },
    { id: 's2', n: 2, title: 'Helium lights', lab: 'giant', ch: ['7.2'], topics: ['helium'] },
    { id: 's3', n: 3, title: 'Stars that beat', lab: 'cepheid', ch: ['7.3'], topics: ['beats'], home: true },
    { id: 's4', n: 4, title: 'A shell of glowing gas', lab: 'shell', ch: ['7.4'], topics: ['bubble'], home: true },
    { id: 's5', n: 5, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

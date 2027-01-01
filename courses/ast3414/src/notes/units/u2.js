export default {
  exam: 'u2',
  title: 'Growing and curved space',
  chapters: '2.1–2.4',
  file: 'u2-space.html',
  load: () => import('../content/u2-space.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'One number for the size of everything', lab: 'stretch', ch: ['2.1'], topics: ['scale'], home: true },
    { id: 's2', n: 2, title: 'How far is it, really?', lab: 'stretch', ch: ['2.2'], topics: ['light-path'], home: true },
    { id: 's3', n: 3, title: 'What curved space means', lab: 'triangle', ch: ['2.3'], topics: ['curvature'], home: true },
    { id: 's4', n: 4, title: 'One rule for every distance', lab: 'triangle', ch: ['2.4'], topics: ['metric'], home: true },
    { id: 's5', n: 5, title: 'What the model leaves out', lab: null, ch: [], topics: [] },
  ],
};

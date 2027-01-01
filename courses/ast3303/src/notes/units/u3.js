export default {
  exam: 'u3',
  title: 'The turning disc',
  chapters: '3.1–3.5',
  file: 'u3-disc.html',
  load: () => import('../content/u3-disc.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Going round', lab: 'spin', ch: ['3.1'], topics: ['circle'], home: true },
    { id: 's2', n: 2, title: 'The curve that would not fall', lab: 'spin', ch: ['3.2'], topics: ['dark'], home: true },
    { id: 's3', n: 3, title: 'Reading the disc from inside', lab: 'sightline', ch: ['3.3'], topics: ['radial'], home: true },
    { id: 's4', n: 4, title: 'Why there are arms', lab: 'arms', ch: ['3.4'], topics: ['winding'], home: true },
    { id: 's5', n: 5, title: 'What is the dark matter?', lab: 'spin', ch: ['3.5'], topics: ['dark'] },
    { id: 's6', n: 6, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

export default {
  exam: 'u8',
  title: 'Worlds of other stars',
  chapters: '8.1–8.4',
  file: 'u8.html',
  load: () => import('../content/u8.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'A star dims', lab: 'transit', ch: ['8.1'], topics: ['dip'], home: true },
    { id: 's2', n: 2, title: 'A star wobbles', lab: 'wobble', ch: ['8.2'], topics: ['wobble', 'bulk'], home: true },
    { id: 's3', n: 3, title: 'The air of another world', lab: 'sniff', ch: ['8.3'], topics: ['sniff'], home: true },
    { id: 's4', n: 4, title: 'Warm worlds, and pictures', lab: null, ch: ['8.4'], topics: ['warm', 'see'] },
    { id: 's5', n: 5, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

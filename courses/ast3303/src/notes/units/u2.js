export default {
  exam: 'u2',
  title: 'Gas and dust',
  chapters: '2.1–2.5',
  file: 'u2-gas.html',
  load: () => import('../content/u2-gas.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Shadows and sunsets', lab: 'dust', ch: ['2.1'], topics: ['reddening'], home: true },
    { id: 's2', n: 2, title: 'The glow round a hot star', lab: 'bubble', ch: ['2.2'], topics: ['stromgren'], home: true },
    { id: 's3', n: 3, title: 'The whisper of cold hydrogen', lab: 'dust', ch: ['2.3'], topics: ['line21'] },
    { id: 's4', n: 4, title: 'Cold, warm and hot', lab: 'bubble', ch: ['2.4'], topics: ['pressure'] },
    { id: 's5', n: 5, title: 'Clouds that fall', lab: 'collapse', ch: ['2.5'], topics: ['jeans'], home: true },
    { id: 's6', n: 6, title: 'What the model leaves out', lab: null, ch: [] },
  ],
};

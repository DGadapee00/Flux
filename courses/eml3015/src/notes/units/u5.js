/** Unit 5 notes: Buckingham Pi theorem, dimensional collapse, and dynamic similitude. */
export default {
  exam: 'u5',
  title: 'Dimensional analysis and similitude',
  chapters: '5.1–5.2',
  file: 'u5-similitude.html',
  load: () => import('../content/u5-similitude.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Buckingham Pi and dimensional collapse', lab: 'pi-groups', ch: ['5.1'], topics: ['pi-groups'], home: true },
    { id: 's2', n: 2, title: 'Dynamic similitude and model scaling', lab: 'model', ch: ['5.2'], topics: ['similitude'], home: true },
    { id: 's3', n: 3, title: 'Formula sheet', lab: null, ch: [] },
  ],
};

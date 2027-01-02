/** Unit 7 notes: boundary layers, bluff-body drag, drag crisis, and airfoil lift. */
export default {
  exam: 'u7',
  title: 'Boundary layers, drag, and lift',
  chapters: '7.1–7.3',
  file: 'u7-external.html',
  load: () => import('../content/u7-external.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Flat-plate boundary layers', lab: 'layer', ch: ['7.1'], topics: ['boundary-layer'], home: true },
    { id: 's2', n: 2, title: 'Bluff-body drag and the drag crisis', lab: 'drag', ch: ['7.2'], topics: ['drag'], home: true },
    { id: 's3', n: 3, title: 'Airfoil lift, induced drag, and stall', lab: 'airfoil', ch: ['7.3'], topics: ['airfoil'], home: true },
    { id: 's4', n: 4, title: 'Formula sheet', lab: null, ch: [] },
  ],
};

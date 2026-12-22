/** Unit 2 notes: the file, and its sections with their labs and topics. See ../index.js. */
export default {
  exam: 'u2',
  title: 'Force and acceleration',
  chapters: '13',
  file: 'u2-force-acceleration.html',
  load: () => import('../content/u2-force-acceleration.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Equations of motion', lab: 'pulleys', ch: ['13'], topics: ['newton'], problems: ['u2.13.elevator', 'u2.13.tension'], home: true },
    { id: 's2', n: 2, title: 'Friction on an incline', lab: 'fma', ch: ['13'], topics: ['friction', 'incline'], problems: ['u2.13.shove', 'u2.13.truck', 'u2.13.hold-ask'], home: true },
    { id: 's3', n: 3, title: 'Connected bodies', lab: 'fma', ch: ['13'], topics: ['tension', 'pulley'], problems: ['u2.13.floor'] },
    { id: 's4', n: 4, title: 'Pulley constraints', lab: 'pulleys', ch: ['13'], topics: ['constraint', 'pulley'], problems: ['u2.13.constraint', 'u2.13.tackle', 'u2.13.hoist'], home: true },
    { id: 's5', n: 5, title: 'Drag', lab: 'drag', ch: ['13'], topics: ['drag'], problems: ['u2.13.terminal', 'u2.13.throw', 'u2.13.chute', 'u2.13.drag-ask', 'u2.13.stack-ask'], home: true },
    { id: 's6', n: 6, title: 'Banked curve', lab: 'curve', ch: ['13'], topics: ['bank'], problems: ['u2.13.bank', 'u2.13.wet-bank', 'u2.13.highway', 'u2.13.bank-ask'], home: true },
    { id: 's7', n: 7, title: 'Vertical loop', lab: 'loop', ch: ['13'], topics: ['loop'], problems: ['u2.13.loop', 'u2.13.leaves', 'u2.13.hill', 'u2.13.crest', 'u2.13.loop-ask'], home: true },
    { id: 's8', n: 8, title: 'Polar equations of motion', lab: null, ch: ['13'], topics: ['polar'], problems: ['u2.13.polar-eom'] },
    { id: 's9', n: 9, title: 'Spring on a collar', lab: null, ch: ['13'], topics: ['spring'] },
    { id: 's10', n: 10, title: 'Formula sheet', lab: null, ch: [] },
  ],
};

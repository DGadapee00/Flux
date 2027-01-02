/** Unit 3 notes: flow kinematics, continuity, Reynolds transport theorem, and CV linear momentum. */
export default {
  exam: 'u3',
  title: 'Flow kinematics and control volumes',
  chapters: '3.1–3.4',
  file: 'u3-flow.html',
  load: () => import('../content/u3-flow.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Acceleration following a particle', lab: 'nozzle', ch: ['3.1'], topics: ['material-derivative'], home: true },
    { id: 's2', n: 2, title: 'Mass conservation on a control volume', lab: 'continuity', ch: ['3.2'], topics: ['continuity'], home: true },
    { id: 's3', n: 3, title: 'The Reynolds transport theorem', lab: 'transport', ch: ['3.3'], topics: ['transport'], home: true },
    { id: 's4', n: 4, title: 'Linear momentum and moving vanes', lab: 'vane', ch: ['3.4'], topics: ['momentum-cv'], home: true },
    { id: 's5', n: 5, title: 'Formula sheet', lab: null, ch: [] },
  ],
};

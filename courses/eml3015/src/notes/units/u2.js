/** Unit 2 notes: hydrostatics, manometers, submerged gates, buoyancy, and rigid-body tanks. */
export default {
  exam: 'u2',
  title: 'Hydrostatics, gates, and buoyancy',
  chapters: '2.1–2.4',
  file: 'u2-pressure.html',
  load: () => import('../content/u2-pressure.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Hydrostatic pressure and manometers', lab: 'manometer', ch: ['2.1'], topics: ['manometer'], home: true },
    { id: 's2', n: 2, title: 'The force on a flat gate', lab: 'gate', ch: ['2.2'], topics: ['hydrostatic-force'], home: true },
    { id: 's3', n: 3, title: 'Where the force acts', lab: 'gate', ch: ['2.2'], topics: ['center-of-pressure'] },
    { id: 's4', n: 4, title: 'Buoyancy and floating stability', lab: 'float', ch: ['2.3'], topics: ['stability'], home: true },
    { id: 's5', n: 5, title: 'A tank that accelerates', lab: 'rigid-tank', ch: ['2.4'], topics: ['rigid-body'], home: true },
    { id: 's6', n: 6, title: 'A tank that spins', lab: 'rigid-tank', ch: ['2.4'], topics: ['rigid-body-spin'] },
    { id: 's7', n: 7, title: 'Formula sheet', lab: null, ch: [] },
  ],
};

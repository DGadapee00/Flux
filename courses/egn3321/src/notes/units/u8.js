/** Unit 8 notes: the file, and its sections with their labs and topics. See ../index.js. */
export default {
  exam: 'u8',
  title: 'Rigid-body impulse and momentum',
  chapters: '19',
  file: 'u8-rigid-momentum.html',
  load: () => import('../content/u8-rigid-momentum.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Angular momentum of a rigid body', lab: 'strike', ch: ['19'], topics: ['rigid-momentum'], problems: ['u8.19.momentum', 'u8.19.slide-roll', 'u8.19.point-ask'] },
    { id: 's2', n: 2, title: 'Angular impulse', lab: null, ch: ['19'], topics: ['rigid-momentum'], problems: ['u8.19.angular-impulse', 'u8.19.build-up', 'u8.19.brake-time', 'u8.19.cue', 'u8.19.same-push'] },
    { id: 's3', n: 3, title: 'Conservation of angular momentum', lab: 'spin', ch: ['19'], topics: ['spin'], problems: ['u8.19.spin', 'u8.19.spin-ask', 'u8.19.ballistic-bar', 'u8.19.embed-sym', 'u8.19.despin', 'u8.19.pull-scale', 'u8.19.jump-on', 'u8.19.clutch', 'u8.19.stool', 'u8.19.table-ask'], home: true },
    { id: 's4', n: 4, title: 'Eccentric impact', lab: 'strike', ch: ['19'], topics: ['impact'], problems: ['u8.19.strike', 'u8.19.percussion', 'u8.19.free-bar', 'u8.19.impact-ask', 'u8.19.pin-ask', 'u8.19.swing-to', 'u8.19.ice-ask', 'u8.19.hook', 'u8.19.kerb-wheel', 'u8.19.kerb-crate'], home: true },
    { id: 's5', n: 5, title: 'Application: a baseball bat', lab: 'strike', ch: ['19'], topics: ['bat'], problems: ['u8.19.bat', 'u8.19.sweet-ask'], home: true },
    { id: 's6', n: 6, title: 'Formula sheet', lab: null, ch: [] },
  ],
};

/** Units in teaching order. The ids are older than the order, and saved progress uses them, so they stay. */
const unit = (id, n, title, chapters, labs) => ({ id, n, title, chapters, date: `Unit ${n}`, labs, coming: [] });
export const EXAMS = [
  unit('u1', 1, 'Space and time', '1.1–1.4', ['relativity', 'spacetime', 'twins']),
  unit('u5', 2, 'Motion and energy near light speed', '2.1–2.4', ['add-speeds', 'doppler', 'push', 'collide']),
];
const TITLES = {
  relativity: 'Light clock', spacetime: 'Spacetime diagram', twins: 'Two paths, two ages',
  'add-speeds': 'Chase the light', doppler: 'Color of a moving lamp', push: 'Push toward c', collide: 'Making mass',
};
export const LAB_META = Object.fromEntries(EXAMS.flatMap((e) => e.labs.map((id) => [id, { id, exam: e.id, title: TITLES[id] }])));
export const CHAPTER_TITLES = {
  1.1: 'Moving clocks', 1.2: 'Moving lengths', 1.3: 'Whose now?', 1.4: 'The interval and the twins',
  2.1: 'Adding speeds', 2.2: 'The Doppler shift of light', 2.3: 'Momentum and energy', 2.4: 'Mass and energy',
};
export const examById = (id) => EXAMS.find((e) => e.id === id) || EXAMS[0];
export const examForLab = (id) => examById(LAB_META[id]?.exam);
export const examIndex = (id) => Math.max(0, EXAMS.findIndex((e) => e.id === id));
export const examLabel = (e) => (e ? `Unit ${e.n}` : 'Unit');

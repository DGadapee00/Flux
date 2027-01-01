/** Units in teaching order. The ids are older than the order, and saved progress uses them, so they stay. */
const unit = (id, n, title, chapters, labs) => ({ id, n, title, chapters, date: `Unit ${n}`, labs, coming: [] });
export const EXAMS = [
  unit('u1', 1, 'Space and time', '1.1–1.4', ['relativity', 'spacetime', 'twins']),
];
const TITLES = {
  relativity: 'Light clock', spacetime: 'Spacetime diagram', twins: 'Two paths, two ages',
};
export const LAB_META = Object.fromEntries(EXAMS.flatMap((e) => e.labs.map((id) => [id, { id, exam: e.id, title: TITLES[id] }])));
export const CHAPTER_TITLES = {
  1.1: 'Moving clocks', 1.2: 'Moving lengths', 1.3: 'Whose now?', 1.4: 'The interval and the twins',
};
export const examById = (id) => EXAMS.find((e) => e.id === id) || EXAMS[0];
export const examForLab = (id) => examById(LAB_META[id]?.exam);
export const examIndex = (id) => Math.max(0, EXAMS.findIndex((e) => e.id === id));
export const examLabel = (e) => (e ? `Unit ${e.n}` : 'Unit');

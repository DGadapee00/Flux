const unit = (n, title, chapters, labs) => ({ id: `u${n}`, n, title, chapters, date: `Unit ${n}`, labs, coming: [] });
export const EXAMS = [
  unit(1, 'The expanding universe', '1.1–1.4', ['galaxies', 'night']),
];
const TITLES = {
  galaxies: 'No center',
  night: 'Why the night is dark',
};
export const LAB_META = Object.fromEntries(EXAMS.flatMap((e) => e.labs.map((id) => [id, { id, exam: e.id, title: TITLES[id] }])));
export const CHAPTER_TITLES = {
  1.1: 'Redshift', 1.2: 'Hubble’s law', 1.3: 'No center, and an age', 1.4: 'The dark night',
};
export const examById = (id) => EXAMS.find((e) => e.id === id) || EXAMS[0];
export const examForLab = (id) => examById(LAB_META[id]?.exam);
export const examIndex = (id) => Math.max(0, EXAMS.findIndex((e) => e.id === id));
export const examLabel = (e) => (e ? `Unit ${e.n}` : 'Unit');

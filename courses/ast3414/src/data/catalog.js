const unit = (n, title, chapters, labs) => ({ id: `u${n}`, n, title, chapters, date: `Unit ${n}`, labs, coming: [] });
export const EXAMS = [
  unit(1, 'The expanding universe', '1.1–1.4', ['galaxies', 'night']),
  unit(2, 'Growing and curved space', '2.1–2.4', ['stretch', 'triangle']),
];
const TITLES = {
  galaxies: 'No center',
  night: 'Why the night is dark',
  stretch: 'Light on growing space',
  triangle: 'Triangles in curved space',
};
export const LAB_META = Object.fromEntries(EXAMS.flatMap((e) => e.labs.map((id) => [id, { id, exam: e.id, title: TITLES[id] }])));
export const CHAPTER_TITLES = {
  1.1: 'Redshift', 1.2: 'Hubble’s law', 1.3: 'No center, and an age', 1.4: 'The dark night',
  2.1: 'The scale factor', 2.2: 'Light on its way', 2.3: 'Curved space', 2.4: 'The rule for distance',
};
export const examById = (id) => EXAMS.find((e) => e.id === id) || EXAMS[0];
export const examForLab = (id) => examById(LAB_META[id]?.exam);
export const examIndex = (id) => Math.max(0, EXAMS.findIndex((e) => e.id === id));
export const examLabel = (e) => (e ? `Unit ${e.n}` : 'Unit');

const unit = (n, title, chapters, labs) => ({ id: `u${n}`, n, title, chapters, date: `Unit ${n}`, labs, coming: [] });
export const EXAMS = [
  unit(1, 'Where the planets go', '1.1–1.3', ['mars', 'ellipse', 'trip']),
];
const meta = (exam, labs) => Object.entries(labs).map(([id, title]) => [id, { id, exam, title }]);
export const LAB_META = Object.fromEntries([
  ...meta('u1', { mars: 'Finding Mars', ellipse: 'Round an ellipse', trip: 'Trip to a planet' }),
]);
export const CHAPTER_TITLES = {
  1.1: 'Finding an orbit', 1.2: 'Speed on an ellipse', 1.3: 'Trips',
};
export const examById = (id) => EXAMS.find((e) => e.id === id) || EXAMS[0];
export const examForLab = (id) => examById(LAB_META[id]?.exam);
export const examIndex = (id) => Math.max(0, EXAMS.findIndex((e) => e.id === id));
export const examLabel = (e) => (e ? `Unit ${e.n}` : 'Unit');

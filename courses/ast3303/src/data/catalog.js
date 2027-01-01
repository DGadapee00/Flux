const unit = (n, title, chapters, labs) => ({ id: `u${n}`, n, title, chapters, date: `Unit ${n}`, labs, coming: [] });
export const EXAMS = [
  unit(1, 'The Milky Way from inside', '1.1–1.5', ['reach', 'center', 'motion']),
];
const lab = (id, exam, title) => ({ id, exam, title });
export const LAB_META = {
  reach: lab('reach', 'u1', 'How far can you see?'),
  center: lab('center', 'u1', 'Find the middle'),
  motion: lab('motion', 'u1', 'A star on the move'),
};
export const CHAPTER_TITLES = {
  1.1: 'Counting stars', 1.2: 'Dust', 1.3: 'The middle', 1.4: 'Motion on the sky', 1.5: 'Parts of the Galaxy',
};
export const examById = (id) => EXAMS.find((e) => e.id === id) || EXAMS[0];
export const examForLab = (id) => examById(LAB_META[id]?.exam);
export const examIndex = (id) => Math.max(0, EXAMS.findIndex((e) => e.id === id));
export const examLabel = (e) => (e ? `Unit ${e.n}` : 'Unit');

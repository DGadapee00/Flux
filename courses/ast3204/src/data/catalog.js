export const EXAMS = [{ id: 'u1', n: 1, title: 'Starlight', chapters: '1.1–1.3', date: 'Unit 1', labs: ['color', 'size'], coming: [] }];
export const LAB_META = {
  color: { id: 'color', exam: 'u1', title: 'A star’s color' },
  size: { id: 'size', exam: 'u1', title: 'Size from light' },
};
export const CHAPTER_TITLES = { 1.1: 'Color and temperature', 1.2: 'Light per square metre', 1.3: 'Size from light' };
export const examById = (id) => EXAMS.find((e) => e.id === id) || EXAMS[0];
export const examForLab = (id) => examById(LAB_META[id]?.exam);
export const examIndex = (id) => Math.max(0, EXAMS.findIndex((e) => e.id === id));
export const examLabel = (e) => (e ? `Unit ${e.n}` : 'Unit');

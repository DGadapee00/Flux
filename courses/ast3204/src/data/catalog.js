const unit = (n, title, chapters, labs) => ({ id: `u${n}`, n, title, chapters, date: `Unit ${n}`, labs, coming: [] });
export const EXAMS = [
  unit(1, 'Starlight', '1.1–1.3', ['color', 'size']),
  unit(2, 'Reading the spectrum', '2.1–2.4', ['lines', 'orbit']),
  unit(3, 'Why a star shines', '3.1–3.3', ['balance', 'cluster']),
  unit(4, 'How stars end', '4.1–4.3', ['dwarf', 'squeeze']),
];
export const LAB_META = {
  color: { id: 'color', exam: 'u1', title: 'A star’s color' },
  size: { id: 'size', exam: 'u1', title: 'Size from light' },
  lines: { id: 'lines', exam: 'u2', title: 'Lines and heat' },
  orbit: { id: 'orbit', exam: 'u2', title: 'Weigh a star' },
  balance: { id: 'balance', exam: 'u3', title: 'Heat against gravity' },
  cluster: { id: 'cluster', exam: 'u3', title: 'Age of a cluster' },
  dwarf: { id: 'dwarf', exam: 'u4', title: 'Earth-sized star' },
  squeeze: { id: 'squeeze', exam: 'u4', title: 'Down to a black hole' },
};
export const CHAPTER_TITLES = {
  1.1: 'Color and temperature', 1.2: 'Light per square metre', 1.3: 'Size from light',
  2.1: 'Dark lines', 2.2: 'Motion', 2.3: 'Mass', 2.4: 'Distance',
  3.1: 'Balance', 3.2: 'Fuel', 3.3: 'Lifetimes and ages',
  4.1: 'White dwarfs', 4.2: 'Collapse', 4.3: 'Black holes',
};
export const examById = (id) => EXAMS.find((e) => e.id === id) || EXAMS[0];
export const examForLab = (id) => examById(LAB_META[id]?.exam);
export const examIndex = (id) => Math.max(0, EXAMS.findIndex((e) => e.id === id));
export const examLabel = (e) => (e ? `Unit ${e.n}` : 'Unit');

/**
 * Course map, in teaching order. Ids are older than the order, and saved progress uses them: u5 is Unit 3.
 * A chapter's first number is its unit's place, not its id.
 */
const unit = (id, n, title, chapters, labs) => ({ id, n, title, chapters, date: `Unit ${n}`, labs, coming: [] });
export const EXAMS = [
  unit('u1', 1, 'Starlight', '1.1–1.3', ['color', 'size']),
  unit('u2', 2, 'Reading the spectrum', '2.1–2.4', ['lines', 'orbit']),
  unit('u5', 3, 'Light through a star’s gas', '3.1–3.4', ['fog', 'walk', 'growth']),
  unit('u3', 4, 'Why a star shines', '4.1–4.3', ['balance', 'cluster']),
  unit('u6', 5, 'Inside a star', '5.1–5.4', ['layers', 'chains', 'boil']),
  unit('u4', 9, 'How stars end', '9.1–9.3', ['dwarf', 'squeeze']),
];
export const LAB_META = {
  color: { id: 'color', exam: 'u1', title: 'A star’s color' },
  size: { id: 'size', exam: 'u1', title: 'Size from light' },
  lines: { id: 'lines', exam: 'u2', title: 'Lines and heat' },
  orbit: { id: 'orbit', exam: 'u2', title: 'Weigh a star' },
  fog: { id: 'fog', exam: 'u5', title: 'How far light gets' },
  walk: { id: 'walk', exam: 'u5', title: 'A photon’s way out' },
  growth: { id: 'growth', exam: 'u5', title: 'A line fills up' },
  balance: { id: 'balance', exam: 'u3', title: 'Heat against gravity' },
  cluster: { id: 'cluster', exam: 'u3', title: 'Age of a cluster' },
  layers: { id: 'layers', exam: 'u6', title: 'Down into a star' },
  chains: { id: 'chains', exam: 'u6', title: 'Two ways to make helium' },
  boil: { id: 'boil', exam: 'u6', title: 'When a layer boils' },
  dwarf: { id: 'dwarf', exam: 'u4', title: 'Earth-sized star' },
  squeeze: { id: 'squeeze', exam: 'u4', title: 'Down to a black hole' },
};
export const CHAPTER_TITLES = {
  1.1: 'Color and temperature', 1.2: 'Light per square metre', 1.3: 'Size from light',
  2.1: 'Dark lines', 2.2: 'Motion', 2.3: 'Mass', 2.4: 'Distance',
  3.1: 'Optical depth', 3.2: 'Opacity', 3.3: 'The walk out', 3.4: 'How many atoms',
  4.1: 'Balance', 4.2: 'Fuel', 4.3: 'Lifetimes and ages',
  5.1: 'Holding up the weight', 5.2: 'Heat in the middle', 5.3: 'Two ways to fuse', 5.4: 'How the heat gets out',
  9.1: 'White dwarfs', 9.2: 'Collapse', 9.3: 'Black holes',
};
export const examById = (id) => EXAMS.find((e) => e.id === id) || EXAMS[0];
export const examForLab = (id) => examById(LAB_META[id]?.exam);
export const examIndex = (id) => Math.max(0, EXAMS.findIndex((e) => e.id === id));
export const examLabel = (e) => (e ? `Unit ${e.n}` : 'Unit');

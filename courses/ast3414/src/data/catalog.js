const unit = (n, title, chapters, labs) => ({ id: `u${n}`, n, title, chapters, date: `Unit ${n}`, labs, coming: [] });
export const EXAMS = [
  unit(1, 'The expanding universe', '1.1–1.4', ['galaxies', 'night']),
  unit(2, 'Growing and curved space', '2.1–2.4', ['stretch', 'triangle']),
  unit(3, 'What drives it', '3.1–3.4', ['throw', 'mix', 'fate']),
  unit(4, 'Measuring it', '4.1–4.4', ['candle', 'ruler']),
  unit(5, 'The oldest light', '5.1–5.4', ['glow', 'fog', 'patches']),
  unit(6, 'The first minutes', '6.1–6.4', ['neutrons', 'helium']),
  unit(7, 'Dark matter and structure', '7.1–7.4', ['lens', 'growth']),
  unit(8, 'Inflation and open questions', '8.1–8.4', ['horizon', 'flat']),
];
const TITLES = {
  galaxies: 'No center',
  night: 'Why the night is dark',
  stretch: 'Light on growing space',
  triangle: 'Triangles in curved space',
  throw: 'Ball of galaxies',
  mix: 'What fills it',
  fate: 'Choose a universe',
  candle: 'One lamp, far away',
  ruler: 'Rulers in the sky',
  glow: 'Glow in all of space',
  fog: 'Clearing the fog',
  patches: 'Spots on the sky',
  neutrons: 'Count the neutrons',
  helium: 'Helium in the oven',
  lens: 'Gravity as a lens',
  growth: 'From ripples to galaxies',
  horizon: 'Strangers in the sky',
  flat: 'Ironing space flat',
};
export const LAB_META = Object.fromEntries(EXAMS.flatMap((e) => e.labs.map((id) => [id, { id, exam: e.id, title: TITLES[id] }])));
export const CHAPTER_TITLES = {
  1.1: 'Redshift', 1.2: 'Hubble’s law', 1.3: 'No center, and an age', 1.4: 'The dark night',
  2.1: 'The scale factor', 2.2: 'Light on its way', 2.3: 'Curved space', 2.4: 'The rule for distance',
  3.1: 'Newton’s ball', 3.2: 'What fills it', 3.3: 'The history and the age', 3.4: 'Dark energy and the end',
  4.1: 'Distance by brightness', 4.2: 'Far supernovae', 4.3: 'Rulers', 4.4: 'Two answers for the rate',
  5.1: 'Light that fills space', 5.2: 'The fog clears', 5.3: 'Our own motion', 5.4: 'Spots and shape',
  6.1: 'A hot bath of particles', 6.2: 'Neutrons left over', 6.3: 'The first elements', 6.4: 'Weighing the atoms',
  7.1: 'More matter than light', 7.2: 'Bent light', 7.3: 'Ripples that grow', 7.4: 'Gas that falls',
  8.1: 'Too even', 8.2: 'Too flat', 8.3: 'A burst of growth', 8.4: 'What nobody knows',
};
export const examById = (id) => EXAMS.find((e) => e.id === id) || EXAMS[0];
export const examForLab = (id) => examById(LAB_META[id]?.exam);
export const examIndex = (id) => Math.max(0, EXAMS.findIndex((e) => e.id === id));
export const examLabel = (e) => (e ? `Unit ${e.n}` : 'Unit');

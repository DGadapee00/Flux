const unit = (n, title, chapters, labs) => ({ id: `u${n}`, n, title, chapters, date: `Unit ${n}`, labs, coming: [] });
export const EXAMS = [
  unit(1, 'The Milky Way from inside', '1.1–1.5', ['reach', 'center', 'motion']),
  unit(2, 'Gas and dust', '2.1–2.5', ['dust', 'bubble', 'collapse']),
  unit(3, 'The turning disc', '3.1–3.5', ['spin', 'sightline', 'arms']),
];
const lab = (id, exam, title) => ({ id, exam, title });
export const LAB_META = {
  reach: lab('reach', 'u1', 'How far can you see?'),
  center: lab('center', 'u1', 'Find the middle'),
  motion: lab('motion', 'u1', 'A star on the move'),
  dust: lab('dust', 'u2', 'A cloud in the way'),
  bubble: lab('bubble', 'u2', 'The glow round a hot star'),
  collapse: lab('collapse', 'u2', 'Will it fall?'),
  spin: lab('spin', 'u3', 'What holds the stars?'),
  sightline: lab('sightline', 'u3', 'Listening along the disc'),
  arms: lab('arms', 'u3', 'Why are there arms?'),
};
export const CHAPTER_TITLES = {
  1.1: 'Counting stars', 1.2: 'Dust', 1.3: 'The middle', 1.4: 'Motion on the sky', 1.5: 'Parts of the Galaxy',
  2.1: 'Dust and reddening', 2.2: 'Glowing gas', 2.3: 'The 21 cm line', 2.4: 'Cold, warm and hot gas', 2.5: 'Clouds that fall',
  3.1: 'Going round', 3.2: 'Dark matter', 3.3: 'The disc on the radio', 3.4: 'Spiral arms', 3.5: 'What is the dark matter?',
};
export const examById = (id) => EXAMS.find((e) => e.id === id) || EXAMS[0];
export const examForLab = (id) => examById(LAB_META[id]?.exam);
export const examIndex = (id) => Math.max(0, EXAMS.findIndex((e) => e.id === id));
export const examLabel = (e) => (e ? `Unit ${e.n}` : 'Unit');

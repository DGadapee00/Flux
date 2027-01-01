const unit = (n, title, chapters, labs) => ({ id: `u${n}`, n, title, chapters, date: `Unit ${n}`, labs, coming: [] });
export const EXAMS = [
  unit(1, 'The Milky Way from inside', '1.1–1.5', ['reach', 'center', 'motion']),
  unit(2, 'Gas and dust', '2.1–2.5', ['dust', 'bubble', 'collapse']),
  unit(3, 'The turning disc', '3.1–3.5', ['spin', 'sightline', 'arms']),
  unit(4, 'The center', '4.1–4.5', ['s2', 'shadow', 'torn']),
  unit(5, 'Kinds of galaxies', '5.1–5.5', ['light', 'width', 'cepheid']),
  unit(6, 'Galaxies together', '6.1–6.5', ['lens', 'strip', 'sink']),
  unit(7, 'Active galaxies', '7.1–7.5', ['feed', 'jet', 'echo']),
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
  s2: lab('s2', 'u4', 'Weigh the dark'),
  shadow: lab('shadow', 'u4', 'The shadow of a black hole'),
  torn: lab('torn', 'u4', 'A star torn apart'),
  light: lab('light', 'u5', 'Where is the light?'),
  width: lab('width', 'u5', 'Power from a line’s width'),
  cepheid: lab('cepheid', 'u5', 'The star that tells its distance'),
  lens: lab('lens', 'u6', 'Light bent by a cluster'),
  strip: lab('strip', 'u6', 'Torn by the tide'),
  sink: lab('sink', 'u6', 'Falling together'),
  feed: lab('feed', 'u7', 'Feed the black hole'),
  jet: lab('jet', 'u7', 'Faster than light?'),
  echo: lab('echo', 'u7', 'Weigh it by its echo'),
};
export const CHAPTER_TITLES = {
  1.1: 'Counting stars', 1.2: 'Dust', 1.3: 'The middle', 1.4: 'Motion on the sky', 1.5: 'Parts of the Galaxy',
  2.1: 'Dust and reddening', 2.2: 'Glowing gas', 2.3: 'The 21 cm line', 2.4: 'Cold, warm and hot gas', 2.5: 'Clouds that fall',
  3.1: 'Going round', 3.2: 'Dark matter', 3.3: 'The disc on the radio', 3.4: 'Spiral arms', 3.5: 'What is the dark matter?',
  4.1: 'A crowded place', 4.2: 'Weighing the center', 4.3: 'Why it is a black hole', 4.4: 'The shadow', 4.5: 'Stars that come too close',
  5.1: 'Sorting galaxies', 5.2: 'How the light is spread', 5.3: 'Power from speed', 5.4: 'Cepheids', 5.5: 'The distance ladder',
  6.1: 'Groups and clusters', 6.2: 'Weighing a cluster', 6.3: 'Bent light', 6.4: 'Torn by tides', 6.5: 'Falling together',
  7.1: 'Bright points far away', 7.2: 'Gas that falls', 7.3: 'The limit', 7.4: 'Jets', 7.5: 'Weighing and waking',
};
export const examById = (id) => EXAMS.find((e) => e.id === id) || EXAMS[0];
export const examForLab = (id) => examById(LAB_META[id]?.exam);
export const examIndex = (id) => Math.max(0, EXAMS.findIndex((e) => e.id === id));
export const examLabel = (e) => (e ? `Unit ${e.n}` : 'Unit');

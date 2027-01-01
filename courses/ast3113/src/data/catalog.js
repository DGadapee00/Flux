const unit = (n, title, chapters, labs) => ({ id: `u${n}`, n, title, chapters, date: `Unit ${n}`, labs, coming: [] });
export const EXAMS = [
  unit(1, 'Where the planets go', '1.1–1.3', ['mars', 'ellipse', 'trip']),
  unit(2, 'Gravity pulls things apart', '2.1–2.4', ['tide', 'leash', 'meet']),
  unit(3, 'Reading a surface', '3.1–3.4', ['craters', 'isochron', 'mountain']),
  unit(4, 'What is inside', '4.1–4.4', ['core', 'warm']),
  unit(5, 'Air', '5.1–5.4', ['blanket', 'keep', 'column']),
  unit(6, 'Ice, giants and comets', '6.1–6.4', ['icemoon', 'comet', 'impact']),
  unit(7, 'Making planets', '7.1–7.4', ['disc', 'gather']),
  unit(8, 'Worlds of other stars', '8.1–8.4', ['transit', 'wobble', 'sniff']),
];
const meta = (exam, labs) => Object.entries(labs).map(([id, title]) => [id, { id, exam, title }]);
export const LAB_META = Object.fromEntries([
  ...meta('u1', { mars: 'Finding Mars', ellipse: 'Round an ellipse', trip: 'Trip to a planet' }),
  ...meta('u2', { tide: 'Pulled apart', leash: 'Whose moon is it?', meet: 'Meetings with Jupiter' }),
  ...meta('u3', { craters: 'Craters as a clock', isochron: 'The age of a rock', mountain: 'How high can it stand?' }),
  ...meta('u4', { core: 'Find the core', warm: 'Big rocks stay hot' }),
  ...meta('u5', { blanket: 'A blanket of air', keep: 'Who keeps their air?', column: 'Up through the air' }),
  ...meta('u6', { icemoon: 'Kneaded by tides', comet: 'A comet wakes up', impact: 'A rock falls' }),
  ...meta('u7', { disc: 'A planet from a disc', gather: 'Pulling in the rocks' }),
  ...meta('u8', { transit: 'A star dims', wobble: 'A star wobbles', sniff: 'The air of another world' }),
]);
export const CHAPTER_TITLES = {
  1.1: 'Finding an orbit', 1.2: 'Speed on an ellipse', 1.3: 'Trips',
  2.1: 'Tides', 2.2: 'The Roche limit', 2.3: 'Keeping a moon', 2.4: 'Resonance',
  3.1: 'Craters', 3.2: 'Dating rocks', 3.3: 'Mountains', 3.4: 'New faces',
  4.1: 'Weight and spin', 4.2: 'Listening to quakes', 4.3: 'Warmth', 4.4: 'Magnetic fields',
  5.1: 'Sunlight and blankets', 5.2: 'Keeping air', 5.3: 'Air and height', 5.4: 'Winds',
  6.1: 'Moons kneaded by tides', 6.2: 'Giants that glow', 6.3: 'Comets', 6.4: 'Rocks that fall',
  7.1: 'The disc and its snow line', 7.2: 'From dust to small worlds', 7.3: 'Growing by gravity', 7.4: 'Giants and moves',
  8.1: 'Planets that cross their stars', 8.2: 'The wobble', 8.3: 'Air of other worlds', 8.4: 'Warm worlds and pictures',
};
export const examById = (id) => EXAMS.find((e) => e.id === id) || EXAMS[0];
export const examForLab = (id) => examById(LAB_META[id]?.exam);
export const examIndex = (id) => Math.max(0, EXAMS.findIndex((e) => e.id === id));
export const examLabel = (e) => (e ? `Unit ${e.n}` : 'Unit');

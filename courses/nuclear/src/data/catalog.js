/** Units, in the order they are learned. Unit and lab ids are stored with saved progress, so they never change. */
const UNITS = [
  { title: 'The nucleus', labs: [['probe', 'Measure its size'], ['binding', 'Mass defect'], ['pull', 'Pull one out']],
    chapters: ['Size and shape', 'What is in it', 'Mass and binding energy', 'Taking one out'] },
  { title: 'Radioactive decay', labs: [['decay', 'Decay and activity'], ['chain', 'Parent and daughter'], ['alpha', 'Through the wall'], ['beta', 'The missing energy']],
    chapters: ['The law of decay', 'Chains', 'Alpha decay', 'Beta decay', 'Gamma rays', 'Clocks'] },
  { title: 'Radiation in matter', labs: [['range', 'Stop a proton'], ['compton', 'Bounce a photon'], ['attenuation', 'Through a wall']],
    chapters: ['Particles that stop', 'Three ways to catch a photon', 'A photon bounces', 'Layer by layer', 'Choosing a shield'] },
  { title: 'Counting and dose', labs: [['counting', 'Signal and background'], ['deadtime', 'Blind for a moment'], ['dose', 'Step back']],
    chapters: ['Counts scatter', 'What a detector misses', 'Dose', 'Time, distance, lead', 'What a dose does'] },
];
export const EXAMS = UNITS.map((u, i) => ({ id: `u${i + 1}`, n: i + 1, title: u.title, chapters: `${i + 1}.1–${i + 1}.${u.chapters.length}`, date: `Unit ${i + 1}`, labs: u.labs.map(([id]) => id), coming: [] }));
export const LAB_META = Object.fromEntries(UNITS.flatMap((u, i) => u.labs.map(([id, title]) => [id, { id, exam: `u${i + 1}`, title }])));
export const CHAPTER_TITLES = Object.fromEntries(UNITS.flatMap((u, i) => u.chapters.map((t, k) => [`${i + 1}.${k + 1}`, t])));
export const examById = (id) => EXAMS.find((e) => e.id === id) || EXAMS[0];
export const examForLab = (id) => examById(LAB_META[id]?.exam);
export const examIndex = (id) => Math.max(0, EXAMS.findIndex((e) => e.id === id));
export const examLabel = (e) => (e ? `Unit ${e.n}` : 'Unit');

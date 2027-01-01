/** Units, chapters and labs. Unit, lab and problem ids never change: saved progress uses them. */
const unit = (n, title, labs, chapters) => ({ id: `u${n}`, n, title, labs, titles: chapters.map((t, i) => [`${n}.${i + 1}`, t]) });
const UNITS = [
  unit(1, 'The wave function', { chance: 'Catch the electron', packet: 'A wave packet', spread: 'A packet that spreads' },
    ['Probability', 'Averages and spreads', 'Momentum as an operator', 'The uncertainty principle', 'Packets that move and spread']),
  unit(2, 'Bound states', { well: 'Electron in a box', finite: 'Hunt the energy', oscillator: 'A quantum spring', double: 'Two wells, one electron' },
    ['The infinite well', 'The finite well', 'The delta well', 'The harmonic oscillator', 'Two states at once', 'The double well']),
  unit(3, 'Barriers and scattering', { tunnel: 'Through a wall', hit: 'One electron hits', stm: 'Feel a row of atoms' },
    ['Current and steps', 'The barrier', 'Echoes and resonance', 'Thick barriers', 'Packets that collide']),
  unit(4, 'Spin and the rules', { spin: 'Magnets in a row', bloch: 'A spin that circles', rabi: 'Flip a spin' },
    ['Two outcomes', 'States and bases', 'Operators', 'Measurement', 'A spin in a field', 'Driven flips']),
  unit(5, 'Three dimensions', { box3: 'A box with three sides', angular: 'How an electron turns', orbital: 'Inside hydrogen' },
    ['A box with three sides', 'Angular momentum', 'Spherical harmonics', 'The energies of hydrogen', 'Where the electron is']),
  unit(6, 'Many particles', { exchange: 'Two in one box', filling: 'Two to a level', bell: 'Spins that agree too well' },
    ['Two that are alike', 'Kept apart, drawn together', 'Filling the levels', 'Two spins and helium', 'Entangled pairs']),
  unit(7, 'Approximation', { helium: 'Guess an atom', nudge: 'A bump in the box', alpha: 'Out of the nucleus' },
    ['The best guess', 'A small change', 'Levels that share', 'Thin slices', 'Fine structure']),
];

export const EXAMS = UNITS.map(({ id, n, title, labs, titles }) => ({ id, n, title, chapters: `${titles[0][0]}–${titles.at(-1)[0]}`, date: `Unit ${n}`, labs: Object.keys(labs), coming: [] }));
export const LAB_META = Object.fromEntries(UNITS.flatMap((u) => Object.entries(u.labs).map(([id, title]) => [id, { id, exam: u.id, title }])));
export const CHAPTER_TITLES = Object.fromEntries(UNITS.flatMap((u) => u.titles));
export const CHAPTER_ORDER = UNITS.flatMap((u) => u.titles.map(([ch]) => ch));
export const examById = (id) => EXAMS.find((e) => e.id === id) || EXAMS[0];
export const examForLab = (id) => examById(LAB_META[id]?.exam);
export const examIndex = (id) => Math.max(0, EXAMS.findIndex((e) => e.id === id));
export const examLabel = (e) => (e ? `Unit ${e.n}` : 'Unit');

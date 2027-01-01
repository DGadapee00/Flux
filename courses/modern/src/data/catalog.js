/** Units in teaching order. The ids are older than the order, and saved progress uses them, so they stay. */
const unit = (id, n, title, chapters, labs) => ({ id, n, title, chapters, date: `Unit ${n}`, labs, coming: [] });
export const EXAMS = [
  unit('u1', 1, 'Space and time', '1.1–1.4', ['relativity', 'spacetime', 'twins']),
  unit('u5', 2, 'Momentum and energy', '2.1–2.4', ['add-speeds', 'doppler', 'push', 'collide']),
  unit('u2', 3, 'Light as particles', '3.1–3.4', ['blackbody', 'photoelectric', 'compton']),
  unit('u3', 4, 'Matter as waves', '4.1–4.4', ['matter-wave', 'one-by-one', 'spread']),
  unit('u4', 5, 'The atom', '5.1–5.4', ['rutherford', 'hydrogen', 'franck-hertz']),
  unit('u6', 6, 'The Schrödinger equation', '6.1–6.5', ['box', 'allowed', 'stm', 'shells']),
  unit('u7', 7, 'Many particles', '7.1–7.4', ['gas-speeds', 'occupancy', 'laser', 'bands']),
  unit('u8', 8, 'Nuclei and particles', '8.1–8.4', ['binding', 'decay-clock', 'quarks']),
];
const TITLES = {
  relativity: 'Light clock', spacetime: 'Spacetime diagram', twins: 'Two paths, two ages',
  'add-speeds': 'Chase the light', doppler: 'Color of a moving lamp', push: 'Push toward c', collide: 'Making mass',
  blackbody: 'Glow of a hot body', photoelectric: 'Photoelectric effect', compton: 'A photon bounces',
  'matter-wave': 'Electrons make rings', 'one-by-one': 'One at a time', spread: 'Squeeze a wave',
  rutherford: 'Shoot at the atom', hydrogen: 'Hydrogen’s lines', 'franck-hertz': 'Franck and Hertz',
  box: 'A wave in a box', allowed: 'Which energies fit?', stm: 'A needle that feels atoms', shells: 'Build the elements',
  'gas-speeds': 'The spread of speeds', occupancy: 'How full is a level?', laser: 'Light that breeds light', bands: 'The gap',
  binding: 'What holds a nucleus', 'decay-clock': 'The decay clock', quarks: 'Three kinds of quark',
};
export const LAB_META = Object.fromEntries(EXAMS.flatMap((e) => e.labs.map((id) => [id, { id, exam: e.id, title: TITLES[id] }])));
export const CHAPTER_TITLES = {
  1.1: 'Moving clocks', 1.2: 'Moving lengths', 1.3: 'Whose now?', 1.4: 'The interval and the twins',
  2.1: 'Adding speeds', 2.2: 'The Doppler shift of light', 2.3: 'Momentum and energy', 2.4: 'Mass and energy',
  3.1: 'Black bodies', 3.2: 'The photoelectric effect', 3.3: 'The Compton effect', 3.4: 'X-rays and pairs',
  4.1: 'De Broglie’s wave', 4.2: 'Electrons and crystals', 4.3: 'One particle, two slits', 4.4: 'Uncertainty',
  5.1: 'The nucleus', 5.2: 'Bohr’s atom', 5.3: 'Spectra', 5.4: 'Energy levels without light',
  6.1: 'A box', 6.2: 'Soft walls', 6.3: 'Tunnelling', 6.4: 'Hydrogen and spin', 6.5: 'Shells and the table',
  7.1: 'Gases', 7.2: 'Fermions and bosons', 7.3: 'Lasers', 7.4: 'Bands and semiconductors',
  8.1: 'The nucleus', 8.2: 'Radioactive decay', 8.3: 'Fission and fusion', 8.4: 'Quarks and particles',
};
export const examById = (id) => EXAMS.find((e) => e.id === id) || EXAMS[0];
export const examForLab = (id) => examById(LAB_META[id]?.exam);
export const examIndex = (id) => Math.max(0, EXAMS.findIndex((e) => e.id === id));
export const examLabel = (e) => (e ? `Unit ${e.n}` : 'Unit');

/**
 * Course map. `labs` are built. `coming` is the rest of that unit, still to be written.
 * Chapter numbers are Yan's (src/data/textbook.js), so "Ch 2" in the practice list is the chapter
 * a student reads. The course pack sets which topics are covered and in what order (DECISIONS.md, D11).
 */

export const EXAMS = [
  {
    id: 'u1',
    n: 1,
    title: 'Pure substances and ideal gases',
    chapters: '2, 3',
    date: 'Yan Ch 2–3',
    labs: ['phase', 'manometer', 'real-gas'],
    coming: [],
  },
  {
    id: 'u2',
    n: 2,
    title: 'First law for closed systems',
    chapters: '4',
    date: 'Yan Ch 4',
    labs: ['piston', 'balance', 'quench'],
    coming: [],
  },
  {
    id: 'u3',
    n: 3,
    title: 'Control volumes: mass and energy',
    chapters: '5',
    date: 'Yan Ch 5',
    labs: ['nozzle', 'devices', 'heater'],
    coming: [],
  },
  {
    id: 'u4',
    n: 4,
    title: 'Cycles and the second law',
    chapters: '6',
    date: 'Yan Ch 6',
    labs: ['carnot', 'claims', 'ac', 'brayton'],
    coming: [],
  },
  {
    id: 'u5',
    n: 5,
    title: 'Entropy',
    chapters: '6',
    date: 'Yan Ch 6',
    labs: ['equilibrium', 'ts', 'efficiency', 'wall'],
    coming: [],
  },
];

export const LAB_META = {
  phase: { id: 'phase', exam: 'u1', title: 'Heating a substance' },
  manometer: { id: 'manometer', exam: 'u1', title: 'Manometer' },
  'real-gas': { id: 'real-gas', exam: 'u1', title: 'How ideal is it?' },
  piston: { id: 'piston', exam: 'u2', title: 'Piston' },
  balance: { id: 'balance', exam: 'u2', title: 'Hot-water tank' },
  quench: { id: 'quench', exam: 'u2', title: 'Quench' },
  nozzle: { id: 'nozzle', exam: 'u3', title: 'Nozzle' },
  devices: { id: 'devices', exam: 'u3', title: 'Turbine, pump and valve' },
  heater: { id: 'heater', exam: 'u3', title: 'Heat exchanger' },
  carnot: { id: 'carnot', exam: 'u4', title: 'Carnot engine' },
  claims: { id: 'claims', exam: 'u4', title: 'Possible or not' },
  ac: { id: 'ac', exam: 'u4', title: 'Heat pump' },
  brayton: { id: 'brayton', exam: 'u4', title: 'Gas turbine' },
  equilibrium: { id: 'equilibrium', exam: 'u5', title: 'Coming to rest' },
  ts: { id: 'ts', exam: 'u5', title: 'Heat as an area' },
  efficiency: { id: 'efficiency', exam: 'u5', title: 'Real machines' },
  wall: { id: 'wall', exam: 'u5', title: 'Heat through a wall' },
};

/** Labs that were folded into another. A saved link opens the lab that took over. */
export const RETIRED = { canner: 'phase', kettle: 'balance' };

export const CHAPTER_TITLES = {
  2: 'Properties of a pure substance',
  3: 'Ideal and real gases',
  4: 'The first law for closed systems',
  5: 'Control volumes: mass and energy',
  6: 'Entropy and the second law',
};

export function examById(id) {
  return EXAMS.find((e) => e.id === id) || EXAMS[0];
}

export function examForLab(labId) {
  const meta = LAB_META[labId];
  return meta ? examById(meta.exam) : EXAMS[0];
}

export function examIndex(id) {
  const i = EXAMS.findIndex((e) => e.id === id);
  return i < 0 ? 0 : i;
}

export function examLabel(exam) {
  return exam ? `Unit ${exam.n}` : 'Unit';
}

// The class's own unit names and order: Spring 2027 syllabus, pp. 2–4. Keep existing route IDs and practice keys.
// The dated schedule is from fall 2026, so follow its session numbers only.
export const EXAMS = [
  ['intro', 'Introduction', '1–2', ['manometer']],
  ['energy', 'Energy', '3–5', ['balance']],
  ['u1', 'Properties', '6–8', ['phase', 'real-gas']],
  ['u2', 'Closed systems', '12–14', ['piston', 'quench']],
  ['u3', 'Control volumes', '15–17', ['nozzle', 'devices', 'heater', 'fill']],
  ['u4', 'Second law', '20–22', ['carnot', 'claims', 'ac', 'stirling', 'brayton']],
  ['u5', 'Entropy', '23–25', ['equilibrium', 'ts', 'efficiency', 'wall']],
].map(([id, title, sessions, labs], i) => ({
  id, title, labs, n: i + 1, chapters: String(i + 1),
  date: `Sessions ${sessions}`, coming: [],
}));

/**
 * The class's exams, with the units taught before each. The syllabus prints no exam scope: this is
 * read from where each exam falls in its schedule. The sizes and times are Flux's.
 */
const upTo = (from, to) => EXAMS.slice(from - 1, to).map((unit) => unit.id);
export const BLOCK_EXAMS = [
  { id: 'exam1', title: 'Exam I', units: upTo(1, 3), size: 9, minutes: 75 },
  { id: 'exam2', title: 'Exam II', units: upTo(4, 5), size: 8, minutes: 75 },
  { id: 'exam3', title: 'Exam III', units: upTo(6, 7), size: 8, minutes: 75 },
  { id: 'final', title: 'Final', units: upTo(1, 7), size: 14, minutes: 110 },
  // Session 26 is FE practice. Its questions are short and have four choices, so they are a set of their own.
  { id: 'fe', title: 'FE-style', units: upTo(1, 7), size: 10, minutes: 30, own: true },
];

export const LAB_META = {
  stirling: { id: 'stirling', exam: 'u4', title: 'Stirling engine' },
  phase: { id: 'phase', exam: 'u1', title: 'Heating a substance' },
  manometer: { id: 'manometer', exam: 'intro', title: 'Manometer' },
  'real-gas': { id: 'real-gas', exam: 'u1', title: 'How ideal is it?' },
  piston: { id: 'piston', exam: 'u2', title: 'Piston' },
  balance: { id: 'balance', exam: 'energy', title: 'Hot-water tank' },
  quench: { id: 'quench', exam: 'u2', title: 'Quench' },
  nozzle: { id: 'nozzle', exam: 'u3', title: 'Nozzle' },
  devices: { id: 'devices', exam: 'u3', title: 'Turbine, pump and valve' },
  heater: { id: 'heater', exam: 'u3', title: 'Heat exchanger' },
  fill: { id: 'fill', exam: 'u3', title: 'Filling a tank' },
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

export const CHAPTER_TITLES = Object.fromEntries(EXAMS.map(e => [e.chapters, e.title]));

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

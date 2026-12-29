import { EXAMS, LAB_META } from '../data/catalog.js';
import intro from './bank/intro.js';
import energy from './bank/energy.js';
import ch2 from './bank/ch2.js';
import ch3 from './bank/ch3.js';
import u1concepts from './bank/u1concepts.js';
import u1situations from './bank/u1situations.js';
import ch4 from './bank/ch4.js';
import u2situations from './bank/u2situations.js';
import ch5 from './bank/ch5.js';
import u3situations from './bank/u3situations.js';
import ch6 from './bank/ch6.js';
import u4situations from './bank/u4situations.js';
import ch6entropy from './bank/ch6entropy.js';
import u5situations from './bank/u5situations.js';
import english from './bank/english.js';
import instruments from './bank/instruments.js';
import stirling from './bank/stirling.js';
import unsteady from './bank/unsteady.js';
import entropyBalance from './bank/entropy-balance.js';
import fe from './bank/fe.js';

/** A problem belongs to its lab's unit. These two balance energy, on the Unit 3 lab's picture. */
const OWN_UNIT = { 'u2.4.tank-heat': 'u2', 'u2.4.can-heat': 'u2' };

export const PROBLEMS = [...intro, ...energy, ...ch2, ...ch3, ...u1concepts, ...u1situations, ...ch4, ...u2situations, ...ch5, ...u3situations, ...ch6, ...u4situations, ...ch6entropy, ...u5situations, ...english, ...instruments, ...stirling, ...unsteady, ...entropyBalance, ...fe].map(problem => {
  const exam = OWN_UNIT[problem.id] ?? LAB_META[problem.lab]?.exam ?? problem.exam;
  // The gas turbine's chapter belongs to Thermodynamics II. It stays for practice, and out of the exams.
  return { ...problem, ...(problem.topics[0] === 'brayton' ? { beyond: true } : {}), exam, ch: EXAMS.find(unit => unit.id === exam).chapters };
});

const byIdMap = new Map(PROBLEMS.map((p) => [p.id, p]));

export const problemById = (id) => byIdMap.get(id) || null;
export const problemsForExam = (examId) => PROBLEMS.filter((p) => p.exam === examId);
export const problemsForLab = (labId) => PROBLEMS.filter((p) => p.lab === labId);

export const CHAPTER_ORDER = EXAMS.map(unit => unit.chapters);

export { CHAPTER_TITLES } from '../data/catalog.js';

import u1 from './bank/u1.js';
import u1b from './bank/u1b.js';
import u2 from './bank/u2.js';
import u3 from './bank/u3.js';
import { foldCoaching } from '@flux/shells/practice/coaching.js';
import { applyPrincipleTags } from '@flux/shells/practice/principles.js';
import { EXAMS, LAB_META } from '../data/catalog.js';
import { CASES } from './cases.js';
import coaching from './coaching/index.js';
import { PRINCIPLE_TAGS } from './principles.js';

/*
 * Traps, wrong-option explanations and extra hints live beside the bank (src/problems/coaching/),
 * one file per unit, and are folded in here so the app and the checker see the same thing.
 */
const bank = [...u1, ...u1b, ...u2, ...u3].map((p) => {
  // A problem lives in the unit of its lab. The first 40 kept their ids when the units were split.
  const exam = LAB_META[p.lab]?.exam ?? p.exam;
  const [v, want] = CASES[p.id] || [];
  return { ...p, exam, ch: exam.slice(1), cases: p.cases.length || !v ? p.cases : [{ src: 'Worked once by the second method and kept', v, want }] };
});
export const PROBLEMS = foldCoaching(applyPrincipleTags(bank, PRINCIPLE_TAGS), coaching);

const byIdMap = new Map(PROBLEMS.map((p) => [p.id, p]));

export const problemById = (id) => byIdMap.get(id) || null;
export const problemsForExam = (examId) => PROBLEMS.filter((p) => p.exam === examId);
export const problemsForLab = (labId) => PROBLEMS.filter((p) => p.lab === labId);

/** A problem's chapter is its unit. */
export const CHAPTER_ORDER = EXAMS.map((e) => String(e.n));
export const CHAPTER_TITLES = Object.fromEntries(EXAMS.map((e) => [e.n, e.title]));

/** The banks, one for each unit. All of the problems are our own. */
import { CHAPTER_TITLES } from '../data/catalog.js';
import { U1 } from './u1.js';

export { CHAPTER_TITLES };
export const CHAPTER_ORDER = Object.keys(CHAPTER_TITLES);
/** Listed in the order the chapters are learned. */
export const PROBLEMS = [...U1].sort((a, b) => CHAPTER_ORDER.indexOf(a.ch) - CHAPTER_ORDER.indexOf(b.ch));

export const problemById = (id) => PROBLEMS.find((p) => p.id === id) || null;
export const problemsForExam = (id) => PROBLEMS.filter((p) => p.exam === id);
export const problemsForLab = (id) => PROBLEMS.filter((p) => p.lab === id);

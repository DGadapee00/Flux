/** The banks, one file per unit. Original problems. */
import { CHAPTER_ORDER, CHAPTER_TITLES } from '../data/catalog.js';
import u1 from './bank/u1.js';
import u2 from './bank/u2.js';
import u3 from './bank/u3.js';
import u4 from './bank/u4.js';
import u5 from './bank/u5.js';
import u6 from './bank/u6.js';
import u7 from './bank/u7.js';

export { CHAPTER_ORDER, CHAPTER_TITLES };
export const PROBLEMS = [...u1, ...u2, ...u3, ...u4, ...u5, ...u6, ...u7];
export const problemById = (id) => PROBLEMS.find((p) => p.id === id) || null;
export const problemsForExam = (id) => PROBLEMS.filter((p) => p.exam === id);
export const problemsForLab = (id) => PROBLEMS.filter((p) => p.lab === id);

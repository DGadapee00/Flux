/** The banks, in teaching order. Original problems. Each carries one case worked apart from the code, from `cases.js`. */
import { CHAPTER_TITLES } from '../data/catalog.js';
import { CASES } from './cases.js';
import { kase, mixed } from './kit.js';
import { U1 } from './u1.js';
import { U2 } from './u2.js';
import { U3 } from './u3.js';
import { U4 } from './u4.js';
import { U5 } from './u5.js';
import { U6 } from './u6.js';
import { U8 } from './u8.js';
import { U9 } from './u9.js';
import { U10 } from './u10.js';

export { CHAPTER_TITLES };
export const CHAPTER_ORDER = Object.keys(CHAPTER_TITLES).sort((a, b) => Number(a) - Number(b));
const worked = (p) => (CASES[p.id] ? { ...p, cases: [kase(...CASES[p.id])] } : p);
export const PROBLEMS = [...U1, ...U2, ...U5, ...U3, ...U6, ...U8, ...U9, ...U4, ...U10].map(worked).map(mixed);

export const problemById = (id) => PROBLEMS.find((p) => p.id === id) || null;
export const problemsForExam = (id) => PROBLEMS.filter((p) => p.exam === id);
export const problemsForLab = (id) => PROBLEMS.filter((p) => p.lab === id);

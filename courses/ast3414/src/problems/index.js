/** One bank for each unit. Original problems. */
import { CHAPTER_TITLES } from '../data/catalog.js';
import { U1 } from './u1.js';
import { U2 } from './u2.js';
import { U3 } from './u3.js';
import { U4 } from './u4.js';
import { U5 } from './u5.js';
import { U6 } from './u6.js';
import { U7 } from './u7.js';
import { U8 } from './u8.js';
import { mixed } from './kit.js';

export { CHAPTER_TITLES };
export const CHAPTER_ORDER = Object.keys(CHAPTER_TITLES).sort();
export const PROBLEMS = [...U1, ...U2, ...U3, ...U4, ...U5, ...U6, ...U7, ...U8].map(mixed);

export const problemById = (id) => PROBLEMS.find((p) => p.id === id) || null;
export const problemsForExam = (id) => PROBLEMS.filter((p) => p.exam === id);
export const problemsForLab = (id) => PROBLEMS.filter((p) => p.lab === id);

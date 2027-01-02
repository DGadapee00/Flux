/** The banks, one for each unit. All of the problems are our own. */
import { CHAPTER_TITLES } from '../data/catalog.js';
import { U1 } from './u1.js';
import { U2 } from './u2.js';
import { U3 } from './u3.js';
import { U4 } from './u4.js';

export { CHAPTER_TITLES };
export const CHAPTER_ORDER = Object.keys(CHAPTER_TITLES);
/**
 * The banks often write the right answer first, so each choice of three or more is put in an order set by a hash of
 * its words. It is the same order every time, and it says nothing about which one is right.
 */
const spot = (s) => [...s].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261) % 9973;
const mixed = (p) => ({ ...p, parts: p.parts.map((x) => (x.kind !== 'choice' || x.options.length < 3 ? x : { ...x, options: [...x.options].sort((a, b) => spot(p.id + a.label) - spot(p.id + b.label)) })) });

/** Listed in the order the chapters are learned. */
export const PROBLEMS = [...U1, ...U2, ...U3, ...U4].map(mixed).sort((a, b) => CHAPTER_ORDER.indexOf(a.ch) - CHAPTER_ORDER.indexOf(b.ch));

export const problemById = (id) => PROBLEMS.find((p) => p.id === id) || null;
export const problemsForExam = (id) => PROBLEMS.filter((p) => p.exam === id);
export const problemsForLab = (id) => PROBLEMS.filter((p) => p.lab === id);

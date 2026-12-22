import u1 from './bank/u1.js';
import u2 from './bank/u2.js';
import u3 from './bank/u3.js';
import u4 from './bank/u4.js';
import u1m from './bank/u1-methods.js';
import u1s from './bank/u1-situations.js';
import u2m from './bank/u2-methods.js';
import u2s from './bank/u2-situations.js';
import u3m from './bank/u3-methods.js';
import u3s from './bank/u3-situations.js';
import u4s from './bank/u4-situations.js';
import u1d from './bank/u1-derivations.js';
import u2d from './bank/u2-derivations.js';
import u3d from './bank/u3-derivations.js';
import u4d from './bank/u4-derivations.js';
import { applyPrincipleTags } from '@flux/shells/practice/principles.js';
import { PRINCIPLE_TAGS } from './principles.js';
import { chapterOf } from './sequence.js';
// The *-derivations banks ask for formulas in order. The *-methods banks are the UNF supplement (exact equations through transform rules).
export const PROBLEMS = [...u1,...u1m,...u1s,...u1d,...u2,...u2m,...u2s,...u2d,...u3,...u3m,...u3s,...u3d,...u4,...u4s,...u4d];
// The study path says which chapter a problem is in, and principles.js which idea decides it.
for (const t of PROBLEMS) t.ch = chapterOf(t.id);
applyPrincipleTags(PROBLEMS, PRINCIPLE_TAGS);
// A worked example would print the formula such a problem asks for, so these come without one.
for (const t of PROBLEMS) if (t.parts.some((p) => p.kind === 'symbolic')) t.guided = false;
export const problemById = id=>PROBLEMS.find(p=>p.id===id)||null;
export const problemsForExam = id=>PROBLEMS.filter(p=>p.exam===id);
export const problemsForLab = id=>PROBLEMS.filter(p=>p.lab===id);
export { CHAPTER_ORDER, CHAPTER_TITLES } from './sequence.js';

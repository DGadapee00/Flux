import u1 from './bank/u1.js';
import u2 from './bank/u2.js';
import u3 from './bank/u3.js';
import u4 from './bank/u4.js';
import u1m from './bank/u1-methods.js';
import u2m from './bank/u2-methods.js';
import u3m from './bank/u3-methods.js';
import { applyPrincipleTags } from '@flux/shells/practice/principles.js';
import { PRINCIPLE_TAGS } from './principles.js';
import { chapterOf } from './sequence.js';
// The *-methods banks are the UNF supplement (exact equations through transform rules).
export const PROBLEMS = [...u1,...u1m,...u2,...u2m,...u3,...u3m,...u4];
// The study path says which chapter a problem is in, and principles.js which idea decides it.
for (const t of PROBLEMS) t.ch = chapterOf(t.id);
applyPrincipleTags(PROBLEMS, PRINCIPLE_TAGS);
export const problemById = id=>PROBLEMS.find(p=>p.id===id)||null;
export const problemsForExam = id=>PROBLEMS.filter(p=>p.exam===id);
export const problemsForLab = id=>PROBLEMS.filter(p=>p.lab===id);
export { CHAPTER_ORDER, CHAPTER_TITLES } from './sequence.js';

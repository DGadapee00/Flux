/**
 * Notes registry for EML 3015 Fluids.
 * Math in notes HTML is \( \) and \[ \]. A dollar sign is not a delimiter in notes files.
 */
import u1 from './units/u1.js';
import u2 from './units/u2.js';
import u3 from './units/u3.js';
import u4 from './units/u4.js';
import u5 from './units/u5.js';
import u6 from './units/u6.js';
import u7 from './units/u7.js';
import u8 from './units/u8.js';

export const NOTES = { u1, u2, u3, u4, u5, u6, u7, u8 };

export const notesForExam = (examId) => NOTES[examId] || null;

export const allNotes = () => Object.values(NOTES);

/**
 * The section a practice problem opens. Scoped strictly to NOTES[tpl.exam] so moved or new
 * problems never link back to another unit's notes.
 */
export function sectionForProblem(tpl) {
  const set = NOTES[tpl.exam];
  if (!set) return null;
  const named = set.sections.find((s) => s.problems?.includes(tpl.id));
  if (named) return { set, section: named };
  const inCh = set.sections.filter((s) => s.ch.includes(tpl.ch));
  const pool = inCh.length ? inCh : set.sections.filter((s) => s.ch.length);
  if (!pool.length) return null;
  const topics = new Set(tpl.topics || []);
  const principles = new Set(tpl.principles || []);
  const score = (s) =>
    10 * (s.topics || []).filter((t) => topics.has(t) || principles.has(t)).length +
    (s.lab && s.lab === tpl.lab ? 2 : 0);
  const best = pool.reduce((a, s) => (score(s) > score(a) ? s : a), pool[0]);
  return { set, section: best };
}

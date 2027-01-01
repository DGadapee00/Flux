import u1 from './units/u1.js';
import u2 from './units/u2.js';
import u3 from './units/u3.js';
import u4 from './units/u4.js';
import u5 from './units/u5.js';
import u6 from './units/u6.js';
import u8 from './units/u8.js';
import u9 from './units/u9.js';
import u10 from './units/u10.js';

/** In teaching order. Keys are the units' ids. */
export const NOTES = { u1, u2, u5, u3, u6, u8, u9, u4, u10 };
export const notesForExam = (id) => NOTES[id] || null;
export const allNotes = () => Object.values(NOTES);

/** A problem opens the first section that teaches its chapter. */
export function sectionForProblem(tpl) {
  const set = NOTES[tpl.exam];
  if (!set) return null;
  const topic = tpl.topics?.[0];
  const teaches = set.sections.filter((s) => s.ch.includes(tpl.ch));
  return { set, section: teaches.find((s) => s.topics?.includes(topic)) || teaches[0] };
}

import u1 from './units/u1.js';
import u2 from './units/u2.js';
import u3 from './units/u3.js';
import u4 from './units/u4.js';
import u5 from './units/u5.js';
import u6 from './units/u6.js';
import u7 from './units/u7.js';
import u8 from './units/u8.js';

export const NOTES = { u1, u2, u3, u4, u5, u6, u7, u8 };
export const notesForExam = (id) => NOTES[id] || null;
export const allNotes = () => Object.values(NOTES);

/** The section a problem opens: the first one that teaches its principle in its chapter, or the chapter's first. */
export function sectionForProblem(tpl) {
  const set = NOTES[tpl.exam];
  if (!set) return null;
  const here = set.sections.filter((s) => s.ch.includes(tpl.ch));
  return { set, section: here.find((s) => s.topics?.includes(tpl.principles[0])) || here[0] };
}

import u1 from './units/u1.js';
import u2 from './units/u2.js';

export const NOTES = { u1, u2 };
export const notesForExam = (id) => NOTES[id] || null;
export const allNotes = () => Object.values(NOTES);
/** The section that teaches a problem's chapter. */
export function sectionForProblem(tpl) {
  const set = NOTES[tpl.exam];
  return set ? { set, section: set.sections.find((s) => s.ch.includes(tpl.ch)) } : null;
}

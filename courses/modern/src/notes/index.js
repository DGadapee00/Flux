import u1 from './units/u1.js';

export const NOTES = { u1 };
export const notesForExam = (id) => NOTES[id] || null;
export const allNotes = () => Object.values(NOTES);

/** A problem opens the section that teaches its chapter. */
export function sectionForProblem(tpl) {
  const set = NOTES[tpl.exam];
  return set ? { set, section: set.sections.find((s) => s.ch.includes(tpl.ch)) } : null;
}

import u1 from './units/u1.js';

export const NOTES = { u1 };
export const notesForExam = (id) => NOTES[id] || null;
export const allNotes = () => Object.values(NOTES);

const SECTION = { 1.1: 's1', 1.2: 's2', 1.3: 's3' };
export function sectionForProblem(tpl) {
  const set = NOTES[tpl.exam];
  return set ? { set, section: set.sections.find((s) => s.id === SECTION[tpl.ch]) } : null;
}

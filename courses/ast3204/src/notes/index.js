import u1 from './units/u1.js';
import u2 from './units/u2.js';
import u3 from './units/u3.js';
import u4 from './units/u4.js';

export const NOTES = { u1, u2, u3, u4 };
export const notesForExam = (id) => NOTES[id] || null;
export const allNotes = () => Object.values(NOTES);

const SECTION = { 1.1: 's1', 1.2: 's2', 1.3: 's3', 2.1: 's1', 2.2: 's2', 2.3: 's3', 2.4: 's4', 3.1: 's1', 3.2: 's2', 3.3: 's3', 4.1: 's1', 4.2: 's3', 4.3: 's4' };
export function sectionForProblem(tpl) {
  const set = NOTES[tpl.exam];
  return set ? { set, section: set.sections.find((s) => s.id === SECTION[tpl.ch]) } : null;
}

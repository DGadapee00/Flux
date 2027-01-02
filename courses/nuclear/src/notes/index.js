import { CHAPTER_TITLES, EXAMS } from '../data/catalog.js';

/** Each unit's file, and the lab each of its sections opens. There is one section for a chapter, then the limits. */
const FILES = {
  u2: { file: 'u2-decay.html', load: () => import('./content/u2-decay.html?raw'), labs: ['decay', 'chain', 'alpha', 'beta', null, 'decay'] },
  u3: { file: 'u3-matter.html', load: () => import('./content/u3-matter.html?raw'), labs: ['range', null, 'compton', 'attenuation', null] },
  u4: { file: 'u4-counting.html', load: () => import('./content/u4-counting.html?raw'), labs: ['counting', 'deadtime', 'dose', 'dose', null] },
  u1: { file: 'u1-nucleus.html', load: () => import('./content/u1-nucleus.html?raw'), labs: ['probe', null, 'binding', 'pull'] },
};
const first = (labs, i) => labs[i] && labs.indexOf(labs[i]) === i;

export const NOTES = Object.fromEntries(EXAMS.filter((e) => FILES[e.id]).map((e) => {
  const { file, load, labs } = FILES[e.id];
  const chapters = Object.keys(CHAPTER_TITLES).filter((c) => c.startsWith(`${e.n}.`));
  const sections = chapters.map((ch, i) => ({ id: `s${i + 1}`, n: i + 1, title: CHAPTER_TITLES[ch], lab: labs[i], ch: [ch], topics: [], ...(first(labs, i) ? { home: true } : {}) }));
  sections.push({ id: `s${chapters.length + 1}`, n: chapters.length + 1, title: 'What the model leaves out', lab: null, ch: [] });
  return [e.id, { exam: e.id, title: e.title, chapters: e.chapters, file, load: () => load().then((m) => m.default), sections }];
}));
export const notesForExam = (id) => NOTES[id] || null;
export const allNotes = () => Object.values(NOTES);
export function sectionForProblem(tpl) {
  const set = NOTES[tpl.exam];
  return set ? { set, section: set.sections.find((s) => s.ch.includes(tpl.ch)) } : null;
}

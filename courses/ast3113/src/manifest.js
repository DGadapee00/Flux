import { defineCourse } from '@flux/core';
import { CHAPTER_TITLES, EXAMS } from './data/catalog.js';

export const course = defineCourse({
  id: 'ast3113',
  code: 'AST 3113',
  title: 'Planetary Astronomy',
  subject: 'astronomy',
  track: 'astronomy',
  order: 1,
  term: '',
  text: 'Original Flux material. Four units, in our own order. There is no syllabus yet.',
  units: EXAMS.map((e) => ({ id: e.id, title: e.title, chapters: Object.keys(CHAPTER_TITLES).filter((c) => c.startsWith(`${e.n}.`)), date: e.date, labs: e.labs })),
  chapters: {},
  standard: false,
  labs: () => import('./labs/load.js'),
  problems: () => import('./problems/index.js'),
  notes: () => import('./notes/index.js'),
  prereqs: ['phy2049'],
});

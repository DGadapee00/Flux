import { defineCourse } from '@flux/core';
import { EXAMS } from './data/catalog.js';

export const course = defineCourse({
  id: 'ast3204',
  code: 'AST 3204',
  title: 'Stellar Astronomy',
  subject: 'astronomy',
  track: 'astronomy',
  order: 1,
  term: '',
  text: 'Original Flux material. One unit so far. There is no syllabus yet.',
  units: EXAMS.map((e) => ({ id: e.id, title: e.title, chapters: ['1.1', '1.2', '1.3'], date: e.date, labs: e.labs })),
  chapters: {},
  standard: false,
  labs: () => import('./labs/load.js'),
  problems: () => import('./problems/index.js'),
  notes: () => import('./notes/index.js'),
  prereqs: ['phy2049'],
});

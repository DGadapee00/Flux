import { defineCourse } from '@flux/core';
import { CHAPTER_ORDER, EXAMS } from './data/catalog.js';

export const course = defineCourse({
  id: 'quantum',
  code: 'QNT',
  title: 'Quantum Physics',
  subject: 'physics',
  track: 'physics',
  order: 4,
  term: '',
  text: 'Original Flux material, in our own order. There is no syllabus yet. Sources are linked in the notes.',
  units: EXAMS.map((e) => ({ id: e.id, title: e.title, chapters: CHAPTER_ORDER.filter((c) => c.startsWith(`${e.n}.`)), date: e.date, labs: e.labs })),
  chapters: {},
  standard: false,
  labs: () => import('./labs/load.js'),
  problems: () => import('./problems/index.js'),
  notes: () => import('./notes/index.js'),
  prereqs: ['modern', 'mac2311', 'map2302'],
});

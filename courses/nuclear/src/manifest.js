import { defineCourse } from '@flux/core';
import { CHAPTER_TITLES, EXAMS } from './data/catalog.js';

export const course = defineCourse({
  id: 'nuclear',
  code: 'NUC',
  title: 'Nuclear Physics',
  subject: 'physics',
  track: 'physics',
  order: 5,
  term: '',
  text: 'Original Flux material for a first course after Modern Physics. There is no syllabus yet. Each unit links its sources.',
  units: EXAMS.map((e) => ({ id: e.id, title: e.title, chapters: Object.keys(CHAPTER_TITLES).filter((c) => c.startsWith(`${e.n}.`)), date: e.date, labs: e.labs })),
  chapters: {},
  standard: false,
  labs: () => import('./labs/load.js'),
  problems: () => import('./problems/index.js'),
  notes: () => import('./notes/index.js'),
  prereqs: ['modern', 'phy2049'],
});

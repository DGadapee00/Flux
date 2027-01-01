import { defineCourse } from '@flux/core';
import { CHAPTER_TITLES, EXAMS } from './data/catalog.js';

export const course = defineCourse({
  id: 'modern',
  code: 'MOD',
  title: 'Modern Physics',
  subject: 'physics',
  track: 'physics',
  order: 3,
  term: '',
  text: 'Original Flux material. Eight units after the two courses of University Physics. The notes link what they cite.',
  units: EXAMS.map((e) => ({ id: e.id, title: e.title, chapters: Object.keys(CHAPTER_TITLES).filter((c) => c.startsWith(`${e.n}.`)), date: e.date, labs: e.labs })),
  chapters: {},
  standard: false,
  labs: () => import('./labs/load.js'),
  problems: () => import('./problems/index.js'),
  notes: () => import('./notes/index.js'),
  prereqs: ['phy2049', 'mac2311'],
});

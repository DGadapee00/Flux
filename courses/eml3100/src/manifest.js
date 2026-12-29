import { defineCourse } from '@flux/core';
import { EXAMS } from './data/catalog.js';

export const course = defineCourse({
  id: 'eml3100',
  code: 'EML 3100',
  title: 'Thermodynamics',
  subject: 'thermo',
  track: 'thermal',
  order: 1,
  term: 'Spring 2027',
  text: 'Çengel, Boles and Kanoğlu, Thermodynamics: An Engineering Approach, 10th ed.',
  units: EXAMS.map((exam) => ({
    id: exam.id,
    title: exam.title,
    chapters: [exam.chapters],
    date: exam.date,
    labs: exam.labs,
  })),
  chapters: {},
  // Measured by `npm run scorecard` against docs/COURSE-STANDARD.md. Set true only once it passes.
  standard: false,
  labs: () => import('./labs/load.js'),
  problems: () => import('./problems/index.js'),
  notes: () => import('./notes/index.js'),
  prereqs: ['phy2048', 'mac2311'],
});

import { createLabRouter } from '@flux/core';
import { EXAMS, LAB_META, RETIRED, examById } from '../data/catalog.js';

const router = createLabRouter({
  courseId: 'map2302',
  exams: EXAMS,
  labMeta: LAB_META,
  examById,
  emptyRoute: () => ({ examId: 'u1', labId: EXAMS[0].labs[0] || null }),
});

export const COURSE = router.courseId;
/** Send a link to a retired lab to the lab that took over its topic. */
const current = (hash) => String(hash || '').replace(/^([^?]*\/)([a-z0-9-]+)(?=$|\?)/, (all, head, lab) => head + (RETIRED[lab] || lab));
export const parseRoute = (hash) => router.parseRoute(current(hash));
export const courseHash = router.courseHash;
export const parseHash = (hash) => router.parseHash(current(hash ?? (typeof location === 'undefined' ? '' : location.hash)));
export const problemQuery = router.problemQuery;
export const writeHash = router.writeHash;
export const neighborExam = router.neighborExam;

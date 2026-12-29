import { createLabRouter } from '@flux/core';
import { EXAMS, LAB_META, RETIRED, examById } from '../data/catalog.js';

const router = createLabRouter({
  courseId: 'eml3100',
  exams: EXAMS,
  labMeta: LAB_META,
  examById,
  emptyRoute: () => ({ examId: 'intro', labId: 'manometer' }),
});

export const COURSE = router.courseId;
/** A link to a lab that was folded into another opens the lab that took over. */
const current = (hash) => String(hash || '').replace(/^([^?]*\/)([a-z0-9-]+)(?=$|\?)/, (all, head, lab) => head + (RETIRED[lab] || lab));
export const parseRoute = (hash) => router.parseRoute(current(hash));
export const courseHash = router.courseHash;
/** Read the address bar. A retired lab's link is rewritten to its successor first. */
export const parseHash = () => {
  if (typeof location !== 'undefined') {
    const next = current(location.hash);
    if (next !== location.hash) history.replaceState(null, '', next);
  }
  return router.parseHash();
};
export const problemQuery = router.problemQuery;
export const writeHash = router.writeHash;
export const neighborExam = router.neighborExam;

import { createLabRouter } from '@flux/core';
import { EXAMS, LAB_META, examById } from '../data/catalog.js';

const router = createLabRouter({
  courseId: 'ema3010',
  exams: EXAMS,
  labMeta: LAB_META,
  examById,
  emptyRoute: () => ({ examId: 'u1', labId: 'bond' }),
});

export const COURSE = router.courseId;
/** Labs that joined another one. An old link opens the lab that took them in. */
const RETIRED = { pane: 'chains' };
const renamed = (hash) => String(hash ?? '').replace(/^(#?\/(?:[^?]*\/)?)([\w-]+)(?=\?|$)/, (all, path, lab) => (Object.hasOwn(RETIRED, lab) ? path + RETIRED[lab] : all));
export const parseRoute = (hash) => router.parseRoute(renamed(hash));
export const courseHash = router.courseHash;
export const parseHash = () => parseRoute(location.hash);
export const problemQuery = router.problemQuery;
export const writeHash = router.writeHash;
export const neighborExam = router.neighborExam;

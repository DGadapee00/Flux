import { CHAPTER_ORDER } from './index.js';
import { INTERVAL_DAYS, MASTERED_BOX, createProgress as createCoreProgress, pickInterleave as corePickInterleave, pickSet as corePickSet } from '@flux/core';
import { browserStorage, courseStore } from '../storage.js';

export { EXAM_KEY, STORE_KEY, browserStorage, memoryStorage } from '../storage.js';
export { INTERVAL_DAYS, MASTERED_BOX };

export function createProgress(storage = browserStorage(), { now } = {}) {
  return createCoreProgress(courseStore(storage, now));
}

/**
 * The chapters with each unit's spread evenly through the list. The picker takes a run of chapters
 * from this order, and a cumulative final is shorter than the list, so in plain chapter order it
 * would test only two units.
 */
const DEAL_ORDER = (() => {
  const unitOf = (ch) => ch.split('.')[0];
  const place = (ch) => {
    const unit = CHAPTER_ORDER.filter((c) => unitOf(c) === unitOf(ch));
    return (unit.indexOf(ch) + 0.5) / unit.length;
  };
  return [...CHAPTER_ORDER].sort((a, b) => place(a) - place(b));
})();

export function pickSet(templates, progress, opts = {}) {
  return corePickSet(templates, progress, { ...opts, chapterOrder: DEAL_ORDER })
    .sort((a, b) => CHAPTER_ORDER.indexOf(a.ch) - CHAPTER_ORDER.indexOf(b.ch));
}

export function pickInterleave(templates, progress, opts = {}) {
  return corePickInterleave(templates, progress, { ...opts, chapterOrder: CHAPTER_ORDER });
}

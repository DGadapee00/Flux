import { builtCourses } from './tracks.js';

/** Calculus II kept its own progress before the two calculus courses became one app. */
const JOINED = { mac2312: 'mac2311' };

/**
 * The course practised last, and a link to the problem worked last in it, with the same numbers.
 * Read from the progress each course already keeps. Null when nothing has been practised.
 * @param {{ courseId: string, store: { readJSON: (name: string) => any } }[]} parts
 * @returns {{ course: object, href: string } | null}
 */
export function lastPractised(parts) {
  const courses = builtCourses();
  let best = null;
  for (const { courseId, store } of parts) {
    const course = courses.find((c) => c.id === (JOINED[courseId] ?? courseId));
    if (!course) continue;
    let items = null;
    try {
      items = store.readJSON('problems')?.items;
    } catch {
      continue;
    }
    for (const [id, item] of Object.entries(items || {})) {
      const at = Number(item?.last);
      if (!(at > (best?.at ?? 0))) continue;
      const query = JOINED[courseId] ? '' : `#/?p=${encodeURIComponent(id)}&s=${Number(item.lastSeed) || 0}`;
      best = { at, course, href: `${course.href}${query}` };
    }
  }
  return best && { course: best.course, href: best.href };
}

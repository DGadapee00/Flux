/**
 * Tracks the hub shows, courses in degree order.
 * A course with href is built and opens that app. href null is not built yet.
 * A relative href is the copy in this repo. An absolute href is that course's own site.
 * Statics is EGN 3311 and MAC 2313 was Spring 2026 (DECISIONS.md, D5).
 * Codes for courses that are not built yet are the Florida common numbers from the plan.
 * EGN 3321, EGN 3331 and EML 3100 are the codes on the owner's course packs (docs/history/PLAN-2026-10-18.md, Phase 8).
 * A track with no built course is not on the hub. It stays in this list, and the subject
 * appears when one of its courses has an href. Course headers read the same list.
 * `through` names the entry whose page leads to a course. The hub lists that entry and not the course.
 */
export const TRACKS = [
  {
    id: 'physics',
    name: 'Physics',
    courses: [
      { id: 'phy2048', code: 'PHY 2048', title: 'Physics I', term: null, href: 'phy2048/' },
      {
        id: 'phy2049',
        code: 'PHY 2049',
        title: 'Physics II',
        term: 'Fall 2026',
        href: 'phy2049/',
      },
      { id: 'modern', code: 'MOD', title: 'Modern Physics', term: null, href: 'modern/' },
      { id: 'quantum', code: 'QNT', title: 'Quantum Physics', term: null, href: 'quantum/' },
      { id: 'nuclear', code: 'NUC', title: 'Nuclear Physics', term: null, href: 'nuclear/' },
    ],
  },
  {
    id: 'math',
    name: 'Math',
    courses: [
      { id: 'mac2311', code: 'MAC 2311–2312', title: 'Calculus I and II', term: null, href: 'mac2311/' },
      {
        id: 'mac2313',
        code: 'MAC 2313',
        title: 'Calculus III',
        term: 'Spring 2026',
        href: 'mac2313/',
      },
      { id: 'map2302', code: 'MAP 2302', title: 'Differential Equations', term: null, href: 'map2302/' },
      { id: 'egn3203', code: 'EGN 3203', title: 'Modern Computation Methods', term: null, href: 'egn3203/' },
    ],
  },
  {
    id: 'mechanics',
    name: 'Mechanics',
    courses: [
      {
        id: 'statics',
        code: 'EGN 3311',
        title: 'Statics',
        term: null,
        href: 'statics/',
      },
      { id: 'egn3321', code: 'EGN 3321', title: 'Dynamics', term: null, href: 'egn3321/' },
      { id: 'ema3010', code: 'EMA 3010', title: 'Materials Science', term: null, href: 'ema3010/' },
      { id: 'egn3331', code: 'EGN 3331', title: 'Mechanics of Materials', term: null, href: 'egn3331/' },
    ],
  },
  {
    id: 'astronomy',
    name: 'Astronomy',
    courses: [
      { id: 'ast3204', code: 'AST 3204', title: 'Stellar Astronomy', term: null, href: 'ast3204/' },
      { id: 'ast3113', code: 'AST 3113', title: 'Planetary Astronomy', term: null, href: 'ast3113/' },
      { id: 'ast3303', code: 'AST 3303', title: 'Galactic Astronomy', term: null, href: 'ast3303/' },
      { id: 'ast3414', code: 'AST 3414', title: 'Cosmology', term: null, href: 'ast3414/' },
    ],
  },
  {
    id: 'stats',
    name: 'Statistics',
    courses: [
      {
        id: 'sta3032',
        code: 'STA 3032',
        title: 'Probability and Statistics',
        term: 'Fall 2026',
        href: 'sta3032/',
      },
    ],
  },
  {
    id: 'thermal',
    name: 'Thermal-fluids',
    courses: [
      { id: 'eml3100', code: 'EML 3100', title: 'Thermodynamics', term: 'Spring 2027', href: 'eml3100/' },
      { id: 'eml3101', code: 'EML 3101', title: 'Thermodynamics II', term: null, href: 'eml3101/' },
      { id: 'eml3015', code: 'EML 3015', title: 'Fluids', term: null, href: 'eml3015/' },
      { id: 'eml4140', code: 'EML 4140', title: 'Heat Transfer', term: null, href: 'eml4140/' },
    ],
  },
  {
    id: 'circuits',
    name: 'Circuits',
    courses: [{ id: 'eel3111', code: 'EEL 3111', title: 'Circuit Analysis I', term: null, href: 'eel3111/' }],
  },
  {
    // Personal projects outside the degree map (DECISIONS.md, D35).
    id: 'projects',
    name: 'Projects',
    courses: [
      { id: 'rocket', code: 'ROCKET', title: 'How a rocket part gets built', term: null, href: 'rocket/' },
      { id: 'satellite', code: 'SAT', title: 'Build a satellite', term: null, href: 'satellite/' },
      // The rocket page opens these two courses' labs, so the hub does not list them.
      { id: 'design', code: 'DES', title: 'Design practice', term: null, href: 'design/', through: 'rocket' },
      { id: 'dome', code: 'DOME', title: 'Tank dome', term: null, href: 'dome/', through: 'rocket' },
    ],
  },
];

/**
 * @param {{ courses: { href: string|null }[] }[]} [tracks]
 */
export function builtCourses(tracks = TRACKS) {
  return tracks.flatMap((track) => track.courses.filter((course) => course.href));
}

/** The courses the hub lists: all of them but the ones another entry's page leads to. */
export const listed = (track) => track.courses.filter((course) => !course.through);

/**
 * Hub subjects. A track with nothing built yet is left off the page.
 * @param {typeof TRACKS} [tracks]
 */
export function visibleTracks(tracks = TRACKS) {
  return tracks.filter((track) => track.courses.some((course) => course.href));
}

/**
 * Path from one course page to another. Hub hrefs are relative to the hub (`mac2311/`).
 * A course page is one directory down, so the sibling is `../mac2311/`.
 * @param {string} href
 */
export function siblingHref(href) {
  if (/^https?:\/\//.test(href)) return href;
  return `../${href.replace(/^\//, '')}`;
}

/**
 * Courses in this course's track, in the hub's order.
 * `href` is null when that course is not built.
 * @param {string} courseId
 * @param {typeof TRACKS} [tracks]
 * @returns {{ id: string, code: string, title: string, href: string|null }[]}
 */
export function trackSiblings(courseId, tracks = TRACKS) {
  const id = courseId === 'mac2312' ? 'mac2311' : courseId;
  const track = tracks.find((item) => item.courses.some((course) => course.id === id));
  if (!track) return [];
  return track.courses.map((course) => ({
    id: course.id,
    code: course.code,
    title: course.title,
    href: course.href ? siblingHref(course.href) : null,
  }));
}

/**
 * Hash grammar `#/<course>/<unit>/<lab>`, plus `?p=` and `?s=` for a problem and `?n=` for a notes
 * section (`notes` on the route; null when the link names none). `?with=` carries a lab's setup as
 * `name:value` pairs (`setup` on the route; see applySetup).
 * An old hash with no course prefix is the same route, and `legacy` is true.
 * The course supplies the catalog and what an empty hash opens.
 *
 * @param {{
 *   courseId: string,
 *   exams: { id: string }[],
 *   labMeta: Record<string, { exam: string }>,
 *   examById: (id: string) => { id: string, labs: string[] },
 *   emptyRoute: () => { examId: string, labId: string|null },
 *   seedFloor?: number,
 *   moved?: Record<string, string>,
 * }} spec `moved` sends a retired lab's id to the lab that took it over.
 */
export function createLabRouter({ courseId, exams, labMeta, examById, emptyRoute, seedFloor = 0, moved = {} }) {
  function parseRoute(hash) {
    const full = String(hash || '').replace(/^#\/?/, '');
    const qAt = full.indexOf('?');
    const raw = qAt === -1 ? full : full.slice(0, qAt);
    const query = qAt === -1 ? '' : full.slice(qAt);
    const params = new URLSearchParams(query.startsWith('?') ? query.slice(1) : query);
    const problemId = params.get('p') || null;
    const s = Number(params.get('s'));
    const problem = {
      problemId,
      notes: params.get('n') || null,
      setup: readSetup(params.get('with')),
      seed: Number.isFinite(s) ? Math.max(seedFloor, Math.floor(s)) : 0,
      query,
    };

    const parts = raw.split('/').filter(Boolean);
    const legacy = parts.length > 0 && parts[0] !== courseId;
    if (parts[0] === courseId) parts.shift();
    const [a, b] = parts.map((part) => (Object.hasOwn(moved, part) ? moved[part] : part));
    if (!a) return { ...emptyRoute(), ...problem, legacy };
    if (labMeta[a] && !b) {
      const meta = labMeta[a];
      return { examId: meta.exam, labId: a, ...problem, legacy };
    }
    const exam = examById(a);
    if (b && exam.labs.includes(b)) return { examId: exam.id, labId: b, ...problem, legacy };
    if (b && labMeta[b]) return { examId: labMeta[b].exam, labId: b, ...problem, legacy };
    return { examId: exam.id, labId: exam.labs[0] || null, ...problem, legacy };
  }

  function courseHash(examId, labId, query = '') {
    const tail = labId ? `${examId}/${labId}` : examId;
    return `#/${courseId}/${tail}${query}`;
  }

  function parseHash() {
    const hash = typeof location === 'undefined' ? '' : location.hash;
    const route = parseRoute(hash);
    if (typeof location !== 'undefined' && route.legacy && typeof history !== 'undefined') {
      const next = courseHash(route.examId, route.labId, route.query);
      if (location.hash !== next) history.replaceState(null, '', next);
    }
    return {
      examId: route.examId,
      labId: route.labId,
      problemId: route.problemId,
      seed: route.seed,
      notes: route.notes,
      setup: route.setup,
    };
  }

  function problemQuery(problemId, seed) {
    return problemId ? `?p=${encodeURIComponent(problemId)}&s=${seed | 0}` : '';
  }

  function writeHash(examId, labId, { replace = false, query = '' } = {}) {
    const next = courseHash(examId, labId, query);
    if (location.hash === next) return;
    const legacy = parseRoute(location.hash).legacy;
    if (replace || legacy) history.replaceState(null, '', next);
    else history.pushState(null, '', next);
  }

  function neighborExam(examId, dir) {
    const i = exams.findIndex((e) => e.id === examId);
    const j = Math.max(0, Math.min(exams.length - 1, i + dir));
    return exams[j];
  }

  return { courseId, parseRoute, courseHash, parseHash, problemQuery, writeHash, neighborExam };
}

const NAME = /^[A-Za-z][A-Za-z0-9]*$/;

/** `Fi:9,kind:full` as an object. Anything that is not a plain name with a value is left out. */
function readSetup(text) {
  const out = Object.create(null);
  for (const pair of (text || '').split(',')) {
    const [name, value, more] = pair.split(':');
    if (!NAME.test(name) || !value || more !== undefined) continue;
    const number = Number(value);
    out[name] = Number.isNaN(number) ? value : number;
  }
  return Object.keys(out).length ? out : null;
}

/** The query that carries a setup, for a link into a lab. */
export const setupQuery = (setup) => `?with=${Object.entries(setup).map(([k, v]) => `${k}:${v}`).join(',')}`;

/**
 * Write a link's setup over a lab's state. The link is not trusted: a name must already be in the
 * state, a number replaces a number, and a word must be one of the lab's scenarios' own.
 * `scenario` names the scenario to start from. True when anything was written.
 */
export function applySetup(lab, state, setup) {
  if (!setup) return false;
  const list = typeof lab.scenarios === 'function' ? lab.scenarios() : lab.scenarios || [];
  const { scenario, ...rest } = setup;
  let wrote = false;
  if (list.some((x) => x.id === scenario)) {
    lab.applyScenario?.(scenario, state);
    wrote = true;
  }
  for (const [key, value] of Object.entries(rest)) {
    if (!Object.hasOwn(state, key) || typeof state[key] !== typeof value || key === 'scenarioId') continue;
    if (typeof value === 'number' ? !Number.isFinite(value) : !list.some((x) => x[key] === value)) continue;
    state[key] = value;
    wrote = true;
  }
  if (wrote) state.scenarioId = 'linked';
  return wrote;
}

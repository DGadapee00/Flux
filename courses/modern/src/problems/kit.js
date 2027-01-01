/**
 * Authoring kit. Values inside `$` are SI. A range is sampled in its display unit
 * and multiplied by `si`.
 */
import { G, G_FT } from '@flux/subjects/mechanics/constants.js';

export { G, G_FT };

export const range = (min, max, step, unit = '', si = 1) => ({ type: 'range', min, max, step, unit, si });
export const choice = (...opts) => ({ type: 'choice', options: opts.map(([value, label]) => ({ value, label })) });

export const num = (id, get, unit, o = {}) => ({
  id,
  kind: 'numeric',
  get,
  unit,
  scale: o.scale ?? 1,
  tol: o.tol ?? 0.02,
  abs: o.abs ?? 1e-6,
  label: o.label ?? null,
  ...(o.traps ? { traps: o.traps } : {}),
});

export const mc = (id, options, correct, o = {}) => ({
  id,
  kind: 'choice',
  options: options.map(([value, label]) => ({ value, label })),
  correct,
  multi: !!o.multi,
  label: o.label ?? null,
});

export const sym = (id, expr, vars, get, o = {}) => ({
  id,
  kind: 'symbolic',
  expr,
  vars: Object.keys(vars),
  units: vars,
  unit: o.unit ?? null,
  get,
  alias: o.alias ?? {},
  label: o.label ?? null,
});

/** A number for a worked step, in TeX: four figures, or a power of ten. */
export const n3 = (x) => (Math.abs(x) < 1e-30 ? '0' : Math.abs(x) >= 1e6 || Math.abs(x) < 1e-3 ? String.raw`${(x / 10 ** Math.floor(Math.log10(Math.abs(x)))).toFixed(2)}\times10^{${Math.floor(Math.log10(Math.abs(x)))}}` : String(Number(x.toPrecision(4))));
/** A number to find. `traps` are [value, what went wrong] for the usual slips. */
export const val = (id, label, unit, get, traps = [], o = {}) => num(id, get, unit, { label, traps, abs: 0, ...o });
/** One question with several answers, each with its reason. */
export const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct: typeof correct === 'function' ? correct : () => correct, multi: false });
/**
 * A unit's bank. `q(id, chapter, principle, level, spec)` adds a problem. `cases` are [name, values, answers], with the
 * answers worked by hand, apart from the code. `varies` says what changes between versions besides the numbers.
 */
/** Turns each list of options by a step taken from the problem's id, so that the right one has no usual place. */
function mixed(spec) {
  const turn = Math.imul([...spec.id].reduce((h, x) => Math.imul(h ^ x.charCodeAt(0), 16777619), 2166136261), 2654435761) >>> 13;
  for (const [i, part] of spec.parts.entries()) if (part.kind === 'choice') { const k = (turn + i) % part.options.length; part.options = [...part.options.slice(k), ...part.options.slice(0, k)]; }
  return problem(spec);
}
export function bank(exam) {
  const list = [];
  const q = (id, ch, principle, level, { cases = [], varies, ...spec }) => list.push(mixed({
    id: `${exam}.${id}`, exam, ch, level, src: 'Flux', topics: [principle], principles: [principle], ...(varies ? { variety: varies } : {}), ...spec,
    cases: cases.map(([name, v, want]) => kase(`Flux, ${name}`, v, want)),
  }));
  return { list, q };
}

export function problem(spec) {
  return {
    level: 1,
    topics: [],
    vars: {},
    derive: () => ({}),
    valid: () => true,
    hints: [],
    steps: () => [],
    sim: null,
    cases: [],
    ...spec,
  };
}

export const kase = (src, v, want, o = {}) => ({ src, v, want, note: o.note ?? null });

/**
 * Authoring kit. Values inside `$` are SI. A range is sampled in its display unit
 * and multiplied by `si`.
 */
import { G, G_FT } from '@flux/subjects/mechanics/constants.js';

export { G, G_FT };

export const range = (min, max, step, unit = '', si = 1) => ({ type: 'range', min, max, step, unit, si });
/** One of several things, each `[value, words]`. */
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
export const n3 = (x) => (Math.abs(x) >= 1e6 || Math.abs(x) < 1e-3 ? String.raw`${(x / 10 ** Math.floor(Math.log10(Math.abs(x)))).toFixed(2)}\times10^{${Math.floor(Math.log10(Math.abs(x)))}}` : String(Number(x.toPrecision(4))));
const choices = (list) => list.map(([value, text, why]) => ({ value, label: text, why }));
/** One question with several answers, each with its reason. `options` may be a function of the values. */
export const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: typeof options === 'function' ? ($) => choices(options($)) : choices(options), correct: typeof correct === 'function' ? correct : () => correct, multi: false });
/** Problem `n` of a unit. `at` holds the values of its worked case, which is also the first version a student sees. */
export const inUnit = (exam) => (n, ch, principle, spec) => problem({ id: `${exam}.${n}`, exam, ch, src: 'Flux', topics: [principle], principles: [principle], cases: [kase(spec.from ?? 'Flux, worked by hand', spec.at ?? {})], ...spec });

export function problem(spec) {
  return { level: 1, topics: [], vars: {}, derive: () => ({}), valid: () => true, hints: [], steps: () => [], sim: null, ...spec };
}
export const kase = (src, v, want = {}) => ({ src, v, want });
/** A question with a number in it: three figures in plain words, for prose. */
export const say = (x) => (Math.abs(x) >= 1e5 || (x !== 0 && Math.abs(x) < 1e-3) ? `$${n3(x)}$` : Number(x.toPrecision(3)).toLocaleString('en-US'));

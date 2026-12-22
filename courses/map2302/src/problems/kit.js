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

/**
 * A formula answer. `vars` lists the symbols it may use, as names or as the keys of an object. `expr` is the key, or a function of the
 * version. `get` gives its value for the version's numbers. `traps` is a list of
 * [wrong formula, message]. `sample` narrows a symbol's range when the formula needs it to be real.
 */
export const sym = (id, expr, vars, get, o = {}) => ({
  id,
  kind: 'symbolic',
  expr,
  vars: Array.isArray(vars) ? vars : Object.keys(vars),
  get,
  alias: o.alias ?? {},
  label: o.label ?? null,
  noPlusC: o.noPlusC ?? 'The starting value fixes the constant. Write the formula with no C in it.',
  ...(o.traps ? { traps: o.traps } : {}),
  ...(o.sample ? { sample: o.sample } : {}),
});

/** An argument the student writes on paper and compares with a rubric. */
export const self = (id, label, rubric) => ({ id, kind: 'self', label, rubric });

/** A number with its article: "an 80", "a 75". */
export const an = (n, cap = false) => `${/^(8|11(\D|$)|18(\D|$))/.test(String(n)) ? (cap ? 'An' : 'an') : cap ? 'A' : 'a'} ${n}`;

/** A concept question's solution opens with the right option and its reason. */
function answerFirst(spec) {
  const [q] = spec.parts ?? [];
  if (spec.kind !== 'conceptual' || spec.parts.length !== 1 || q.kind !== 'choice' || q.multi) return spec;
  const steps = ($, sig, T) => {
    const right = typeof q.correct === 'function' ? q.correct($) : q.correct;
    const o = (typeof q.options === 'function' ? q.options($) : q.options).find((x) => x.value === right);
    const read = (x, ...args) => (typeof x === 'function' ? x(...args) : x);
    return [[`The answer: ${read(o.label, T, $)}.`, read(o.why, $)].filter(Boolean).join(' '), ...(spec.steps?.($, sig, T) ?? [])];
  };
  return { ...spec, steps };
}

export function problem(given) {
  const spec = answerFirst(given);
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

/** A given number as it reads in a prompt: up to six figures and a true minus sign. */
const given = (x) => String(Number(x.toPrecision(6))).replace('-', '−');

/**
 * A sum with clean coefficients, for prompts and for TeX. `lin([3, 'x″'], [1, 'x′'], [0, 'x'], [-2, ''])`
 * reads 3x″+x′−2: a coefficient of 1 is not printed and a zero term drops out.
 */
export const lin = (...terms) => {
  const kept = terms.filter(([c]) => c !== 0);
  if (!kept.length) return '0';
  return kept.map(([c, name], i) => {
    const size = Math.abs(c) === 1 && name ? name : given(Math.abs(c)) + name;
    return (c < 0 ? '−' : i ? '+' : '') + size;
  }).join('');
};

/** A 2×2 matrix [a, b, c, d] in TeX. */
export const mat = ([a, b, c, d]) => String.raw`\begin{pmatrix}${given(a)}&${given(b)}\\${given(c)}&${given(d)}\end{pmatrix}`;

/** A printed number, in brackets when it is negative or a power of ten, so it can follow an operator. */
export const par = (s) => (/^[-−]|×/.test(s) ? `(${s})` : s);

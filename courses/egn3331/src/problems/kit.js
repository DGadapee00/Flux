/**
 * Authoring kit. Values inside `$` are SI base units (N, m, Pa). A range is sampled in its display
 * unit and multiplied by `si`. A numeric part's `get` returns SI; `scale` divides it into the unit
 * the part asks for.
 */
export { cite } from '../data/textbook.js';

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
  ...(o.alt ? { alt: o.alt } : {}),
  // A trap returns SI, like `get`. The grader compares in the part's display unit.
  ...(o.traps ? { traps: o.traps.map(([fn, msg]) => [($) => fn($) / (o.scale ?? 1), msg]) } : {}),
});

export const mc = (id, options, correct, o = {}) => ({
  id,
  kind: 'choice',
  options: options.map(([value, label, why]) => ({ value, label, ...(why ? { why } : {}) })),
  correct,
  multi: !!o.multi,
  label: o.label ?? null,
});

/**
 * A symbolic part: the student types a formula in the named symbols. `vars` maps each symbol to its
 * unit, so the checker can confirm the key has the part's dimension; `get` is the same quantity in SI.
 */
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

/** The solution of a concept question opens with the right option. Its steps then say why. */
export function answerFirst(tpl) {
  if (tpl.kind !== 'conceptual' || !tpl.parts.every((q) => q.kind === 'choice' && !q.multi)) return tpl;
  const read = (x, ...args) => (typeof x === 'function' ? x(...args) : x);
  const steps = ($, sig, T) => {
    const names = tpl.parts.map((q) => read(read(q.options, $).find((o) => o.value === read(q.correct, $)).label, T, $).replace(/\.$/, ''));
    const first = names.length === 1 ? `The answer: ${names[0]}.` : `The answers: ${names.map((n, i) => `${tpl.parts[i].label}, ${n}`).join('; ')}.`;
    return [first, ...tpl.steps($, sig, T)];
  };
  return { ...tpl, steps };
}

/** "A 80 kg" reads "an 80 kg". A number takes "an" before 8, 11 and 18, in text or in `$…$`. */
export const articles = (s) => s.replace(/\b([Aa]) (?=\$?(?:8|1[18](?!\d)))/g, '$1n ');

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
    // A version can start its sentence with a part's name: "a stick of chalk ...".
    text: (...args) => articles(spec.text(...args)).replace(/^[a-z]/, (c) => c.toUpperCase()),
  };
}

export const kase = (src, v, want, o = {}) => ({ src, v, want, note: o.note ?? null });

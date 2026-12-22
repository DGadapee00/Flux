/**
 * Authoring kit. Values inside `$` are SI. A range is sampled in its display unit
 * and multiplied by `si`.
 */
import { G, G_FT } from '@flux/subjects/mechanics/constants.js';

export { G, G_FT };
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

/** "A 80 kg" reads "an 80 kg". A number takes "an" before 8, 11 and 18, in text or in `$…$`. */
export const articles = (s) => s.replace(/\b([Aa]) (?=\$?(?:8|1[18](?!\d)))/g, '$1n ');

/**
 * A sum as TeX: each term is a number and what follows its size. A zero term drops out and a
 * negative one is subtracted, so line([-1, ''], [3, 't'], [0, 't^2']) reads -1 + 3t.
 */
export const line = (...terms) =>
  terms
    .filter(([c]) => c !== 0)
    .map(([c, rest], i) => {
      const size = Math.abs(c);
      const body = typeof rest === 'function' ? rest(size) : `${size === 1 && rest ? '' : size}${rest}`;
      return `${i ? (c < 0 ? ' - ' : ' + ') : c < 0 ? '-' : ''}${body}`;
    })
    .join('') || '0';

/** A sum of rounded numbers: a negative one is subtracted, so sum(sig, 2, -3) reads 2 - 3. */
export const sum = (sig, ...xs) => xs.map((x, i) => (i ? `${x < 0 ? ' - ' : ' + '}${sig(Math.abs(x))}` : sig(x))).join('');

/**
 * The solution of a concept question opens with the right option and its reason. With two
 * questions in one, it opens with both answers and the steps give the reasons. Used on the bank
 * once the coaching is folded in.
 */
export function answerFirst(tpl) {
  if (tpl.kind !== 'conceptual' || !tpl.parts.every((q) => q.kind === 'choice' && !q.multi)) return tpl;
  const read = (x, ...args) => (typeof x === 'function' ? x(...args) : x);
  const steps = ($, sig, T) => {
    const right = tpl.parts.map((q) => read(q.options, $).find((o) => o.value === read(q.correct, $)));
    const names = right.map((o) => read(o.label, T, $));
    const why = read(right[0].why, $)?.replace(/^Right: ([a-z]?)/, (_, c) => c.toUpperCase());
    const first = names.length === 1
      ? `The answer: ${names[0]}.${why ? ` ${why}` : ''}`
      : `The answers: ${names.map((n, i) => `${tpl.parts[i].label}, ${n}`).join('; ')}.`;
    return [first, ...tpl.steps($, sig, T)];
  };
  return { ...tpl, steps };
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
    ...(spec.text ? { text: (...args) => articles(spec.text(...args)) } : {}),
    // A sum that comes to nothing leaves a rounding crumb such as 4e-15. The solution shows 0.
    ...(spec.steps ? { steps: ($, sig, T) => spec.steps($, (x, n) => sig(Math.abs(x) < 1e-9 ? 0 : x, n), T) } : {}),
  };
}

export const kase = (src, v, want, o = {}) => ({ src, v, want, note: o.note ?? null });

/** Three figures, or four when the first significant digit is 1. */
export function hibbeler(x) {
  if (!Number.isFinite(x) || x === 0) return 0;
  const exp = Math.floor(Math.log10(Math.abs(x)) + 1e-12);
  const lead = Math.floor(Math.abs(x) / 10 ** exp + 1e-9);
  return Number(x.toPrecision(lead === 1 ? 4 : 3));
}

/** The same rounding, read off the exponential form instead of toPrecision. */
export function hibbelerExp(x) {
  if (!Number.isFinite(x) || x === 0) return 0;
  const exp = Math.floor(Math.log10(Math.abs(x)) + 1e-12);
  const lead = Math.floor(Math.abs(x) / 10 ** exp + 1e-9);
  const n = lead === 1 ? 4 : 3;
  return Number(x.toExponential(n - 1));
}

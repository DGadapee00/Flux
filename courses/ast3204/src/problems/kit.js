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
export const n3 = (x) => (Math.abs(x) >= 1e6 || Math.abs(x) < 1e-3 ? String.raw`${(x / 10 ** Math.floor(Math.log10(Math.abs(x)))).toFixed(2)}\times10^{${Math.floor(Math.log10(Math.abs(x)))}}` : String(Number(x.toPrecision(4))));
/** One question with several answers, each with its reason. */
export const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct: typeof correct === 'function' ? correct : () => correct, multi: false });
/** Problem `n` of a unit. */
export const inUnit = (exam) => (n, ch, principle, spec) => problem({ id: `${exam}.${n}`, exam, ch, src: 'Flux', topics: [principle], principles: [principle], ...spec });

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

/** A numeric part. `traps` are [wrong answer, what went wrong]. */
export const ask = (id, label, unit, get, traps = [], tol = 0.03) => num(id, get, unit, { label, tol, traps });
/** A quantity in metres, or any number, as people write it in a sentence: 1.2 million, 0.05, 3 × 10⁸. */
const UP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export const say = (x, n = 3) => {
  const a = Math.abs(x);
  if (a >= 1e15 || (a < 1e-3 && a > 0)) { const e = Math.floor(Math.log10(a) + 1e-9); return `${Number((x / 10 ** e).toPrecision(n))} × 10${e < 0 ? '⁻' : ''}${[...String(Math.abs(e))].map((d) => UP[d]).join('')}`; }
  if (a >= 1e12) return `${Number((x / 1e12).toPrecision(n))} trillion`;
  if (a >= 1e9) return `${Number((x / 1e9).toPrecision(n))} billion`;
  if (a >= 1e6) return `${Number((x / 1e6).toPrecision(n))} million`;
  return Number(x.toPrecision(n)).toLocaleString('en-US');
};

/**
 * The same order every time, but one that gives nothing away: each answer goes where a hash of its words puts it.
 * The banks often write the right answer first. A choice of two keeps its order.
 */
const spot = (s) => [...s].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261) % 9973;
const order = (id, list) => (list.length < 3 ? list : [...list].sort((a, b) => spot(id + a.label) - spot(id + b.label)));
export const mixed = (p) => ({
  ...p,
  parts: p.parts.map((x) => (x.kind !== 'choice' ? x : { ...x, options: typeof x.options === 'function' ? ($) => order(p.id, x.options($)) : order(p.id, x.options) })),
});

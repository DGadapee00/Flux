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

/** A choice part. Each option is [value, text, why]. The `why` is shown when that option is picked. */
export const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct, multi: false });

/**
 * A maker for one unit's newer problems. `q(n, name, topic, level, spec)` has the id `<unit>.<n>.<name>`.
 * The topic is also its principle. The worked case comes from cases.js, frozen from the second method.
 */
export const maker = (exam) => (n, name, topic, level, spec) => problem({
  id: `${exam}.${n}.${name}`,
  exam,
  ch: exam.slice(1),
  kind: spec.parts.every((p) => p.kind === 'choice') ? 'conceptual' : undefined,
  lab: null,
  src: 'Flux',
  topics: [topic],
  principles: [topic],
  level,
  ...spec,
});
/** A number as the steps print it: three figures, four after a leading 1. */
export const n3 = (x) => {
  if (x === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(x)) + 1e-12);
  const s = x.toPrecision(Math.floor(Math.abs(x) / 10 ** e + 1e-9) === 1 ? 4 : 3);
  if (e >= 5 || e <= -3) {
    const [m, p] = Number(s).toExponential().split('e');
    return String.raw`${m}\times10^{${Number(p)}}`;
  }
  return String(Number(s));
};

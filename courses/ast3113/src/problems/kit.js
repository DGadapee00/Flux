/**
 * Authoring kit. Values inside `$` are SI. A range is sampled in its display unit
 * and multiplied by `si`.
 */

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

/** A number for a worked step, in TeX: four figures, or a power of ten. */
export const n3 = (x) => (Math.abs(x) >= 1e6 || Math.abs(x) < 1e-3 ? String.raw`${(x / 10 ** Math.floor(Math.log10(Math.abs(x)))).toFixed(2)}\times10^{${Math.floor(Math.log10(Math.abs(x)))}}` : String(Number(x.toPrecision(4))));
/** One question with several answers, each with its reason. The list starts at a place set by its words, so the right answer moves about. */
export const pick = (id, label, options, correct) => {
  const k = [...options[0][1]].reduce((n, c) => n + c.charCodeAt(0), label.length) % options.length;
  const turned = [...options.slice(k), ...options.slice(0, k)];
  return { id, kind: 'choice', label, options: turned.map(([value, text, why]) => ({ value, label: text, why })), correct: typeof correct === 'function' ? correct : () => correct, multi: false };
};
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

/** A choice among named things: `{ mars: ['Mars', …data] }`. The value is the key. */
export const named = (table, keys = Object.keys(table)) => choice(...keys.map((k) => [k, table[k][0]]));
/** Where f, rising or falling, crosses zero between lo and hi, by halving. */
export const root = (f, lo, hi) => { const up = f(hi) > 0; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if ((f(m) > 0) === up) hi = m; else lo = m; } return (lo + hi) / 2; };
/** The area under f from a to b, by the midpoint rule. */
export const area = (f, a, b, n = 2000) => { const h = (b - a) / n; let s = 0; for (let i = 0; i < n; i++) s += f(a + (i + 0.5) * h); return s * h; };

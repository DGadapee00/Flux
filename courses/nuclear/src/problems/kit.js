/**
 * Authoring kit for the banks. `unit('u1')` gives a maker: `P(number or id, chapter, principle, spec)`.
 *
 * Besides what the engine reads, a template carries
 *   second($)   every numeric answer again, by another route. The tests compare the two.
 *   worked      [vars, answers], a version worked by hand. It is the first version a student meets.
 *   variety     what changes between versions when it is more than the numbers.
 */
export const range = (min, max, step, unit = '') => ({ type: 'range', min, max, step, unit });
export const choice = (...opts) => ({ type: 'choice', options: opts.map((o) => (Array.isArray(o) ? { value: o[0], label: o[1] } : { value: o, label: String(o) })) });

/** A number to type. `traps` are `[wrong value, what went wrong]`. */
export const num = (id, label, unit, get, traps = [], o = {}) => ({ id, kind: 'numeric', get, unit, scale: 1, tol: o.tol ?? 0.02, abs: o.abs ?? 1e-30, label, traps });
/** One question with several answers, each with its reason. `correct` may depend on the version. */
export const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct: typeof correct === 'function' ? correct : () => correct, multi: false });

/** A number inside TeX: four figures, or a power of ten. */
export function n3(x, n = 4) {
  if (x === 0) return '0';
  const a = Math.abs(x);
  if (a >= 1e5 || a < 1e-3) { const [m, e] = x.toExponential(2).split('e'); return String.raw`${m}\times10^{${Number(e)}}`; }
  return Number(x.toPrecision(n)).toLocaleString('en-US', { maximumFractionDigits: 8 }).replace(/,/g, '{,}');
}
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
/** A number inside a sentence. */
export function say(x, n = 3) {
  const a = Math.abs(x);
  if (a !== 0 && (a >= 1e5 || a < 1e-3)) { const [m, e] = x.toExponential(n - 1).split('e'); return `${Number(m)} × 10${String(Number(e)).replace(/./g, (c) => SUP[c])}`; }
  return Number(x.toPrecision(n)).toLocaleString('en-US', { maximumFractionDigits: 8 });
}

export const unit = (exam) => (n, ch, principle, { worked, ...spec }) => ({
  id: typeof n === 'number' ? `${exam}.${n}` : n,
  exam, ch, src: 'Flux', level: 1, vars: {}, derive: () => ({}), valid: () => true, hints: [], steps: () => [], sim: null,
  topics: [principle], principles: [principle],
  cases: worked ? [{ src: 'Flux, worked by hand', v: worked[0], want: worked[1], note: null }] : [],
  ...spec,
});

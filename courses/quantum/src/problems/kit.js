/** Authoring kit. Values inside `$` are in the unit the prompt shows, or SI when `si` is given. */
export const range = (min, max, step, unit = '', si = 1) => ({ type: 'range', min, max, step, unit, si });
export const choice = (...opts) => ({ type: 'choice', options: opts.map(([value, label]) => ({ value, label })) });

/** A number to find. `abs` is small, so that a tiny answer still needs its power of ten. */
export const num = (id, get, unit, o = {}) => ({
  id, kind: 'numeric', get, unit, scale: 1, tol: o.tol ?? 0.02, abs: o.abs ?? 1e-60, label: o.label ?? null, ...(o.traps ? { traps: o.traps } : {}),
});
/** One question with several answers, each with its reason. */
export const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct: typeof correct === 'function' ? correct : () => correct, multi: false });
/** Several boxes to tick. */
export const ticks = (id, label, options, correct) => ({ ...pick(id, label, options, correct), multi: true });

/** A number for a worked step, in TeX: four figures, or a power of ten. */
export const n3 = (x) => {
  if (x === 0) return '0';
  const a = Math.abs(x);
  if (a >= 1e5 || a < 1e-3) { const e = Math.floor(Math.log10(a) + 1e-12); return String.raw`${Number((x / 10 ** e).toPrecision(4))}\times10^{${e}}`; }
  return String(Number(x.toPrecision(4)));
};
export const kase = (src, v, want) => ({ src, v, want, note: null });
/** A case worked on paper, with rounded numbers, before the code was run. It opens as the first version. */
export const byHand = (v, want) => [kase('Flux, worked by hand', v, want)];

/** Choices are listed in an order fixed by the problem's id, so that the right one has no usual place. */
const rank = (text) => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; return Math.imul(h, 2246822519) >>> 0; };
const mixed = (id, part) => (part.kind === 'choice' ? { ...part, options: [...part.options].sort((a, b) => rank(`${id}|${part.id}|${a.value}`) - rank(`${id}|${part.id}|${b.value}`)) } : part);

export function problem(spec) {
  spec.parts = spec.parts.map((part) => mixed(spec.id, part));
  return { level: 1, topics: [], vars: {}, derive: () => ({}), valid: () => true, hints: [], steps: () => [], sim: null, cases: [], ...spec };
}
/** A problem of one unit: id, chapter, the one idea that decides it, and the rest. */
export const inUnit = (exam) => (n, ch, principle, spec) => problem({ id: `${exam}.${n}`, exam, ch, src: 'Flux', topics: [principle], principles: [principle], ...spec });

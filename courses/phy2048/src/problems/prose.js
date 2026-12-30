/**
 * How a problem reads. The bank writes a symbol as `v_y` and a sample as a plain number. A page shows a
 * subscript, a true minus sign, `6.37 × 10⁶` for 6370000, and four figures for a worked case whose number
 * runs on. Only the words change: grading uses the values. Math between dollar signs is left as it is.
 */
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const raise = (e) => String(e).replace(/./g, (c) => SUP[c]);

function number(text) {
  const v = Number(text);
  const figures = text.replace('.', '').replace(/^0+/, '').length;
  if (v >= 1e6 || (v > 0 && v < 1e-3)) {
    const [m, e] = v.toExponential().split('e');
    return `${Number(Number(m).toPrecision(4))} × 10${raise(Number(e))}`;
  }
  return text.includes('.') && figures > 6 ? String(Number(v.toPrecision(4))) : text;
}

const words = (text) => text
  .replace(/(^|[\s(=,:])-(?=\d)/g, '$1−')
  .replace(/(?<=\d)\^(-?\d+)/g, (_, e) => raise(e))
  .replace(/(?<![\d.])\d+(?:\.\d+)?/g, number)
  .replace(/(?<![\p{L}\d_])(\p{L})_(\p{L}+|\d+)(?![\p{L}\d_])/gu, (_, base, sub) => `$${base}_{${sub.length > 1 ? `\\mathrm{${sub}}` : sub}}$`);

/** The text of a problem, ready to show. */
export const readable = (text) => (typeof text === 'string' ? text.split(/(\$[^$]*\$)/).map((s, i) => (i % 2 ? s : words(s))).join('') : text);

const each = (x, f) => (typeof x === 'function' ? (...a) => f(x(...a)) : f(x));
const lines = (list) => list.map((x) => each(x, readable));
const option = (o) => ({ ...o, label: each(o.label, readable), ...(o.why && { why: each(o.why, readable) }) });

/** Every string a learner reads in these templates, put through `readable`. */
export function typeset(templates) {
  for (const tpl of templates) {
    tpl.text = each(tpl.text, readable);
    tpl.hints = lines(tpl.hints);
    tpl.steps = each(tpl.steps, lines);
    for (const part of tpl.parts) {
      if (typeof part.label === 'string') part.label = readable(part.label);
      if (part.options) part.options = each(part.options, (list) => list.map(option));
      if (part.traps) part.traps = part.traps.map(([wrong, why]) => [wrong, each(why, readable)]);
    }
  }
  return templates;
}

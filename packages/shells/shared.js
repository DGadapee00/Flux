import { createTex } from '@flux/core';

const TEX_MACROS = {
  '\\qV': '\\textcolor{#58C4DD}{V}',
  '\\qI': '\\textcolor{#F4D345}{I}',
  '\\qR': '\\textcolor{#83C167}{R}',
  '\\qP': '\\textcolor{#FC6255}{P}',
  // House style, so every panel spells the same quantity the same way.
  '\\Qin': 'Q_{\\text{in}}',
  '\\eps': '\\varepsilon_0',
  '\\net': '_{\\text{net}}',
};

const { tex, mathText, mathProse, escapeHTML } = createTex(TEX_MACROS);

export { tex, mathText, mathProse, escapeHTML };

/**
 * Practice text. Math between `$…$` is typeset. Outside it, a subscript or an exponent written in
 * plain text (a_r, v_B/A, e^(−t/τ)) is set as one, and a negative number takes a true minus. The
 * rest is escaped.
 */
export function mathLine(s) {
  return String(s ?? '')
    .split(/(\$[^$]*\$)/)
    .map((piece, i) => (i % 2 ? mathProse(piece) : plainMath(escapeHTML(piece))))
    .join('');
}

const plainMath = (html) =>
  html
    .replace(/\^(?:\(((?:[^()]|\([^()]*\))*)\)|\{([^{}]*)\}|([−-]?[\p{L}\p{Nd}]+))/gu, (_, a, b, c) => `<sup>${a ?? b ?? c}</sup>`)
    // The slash belongs to the subscript only in a relative quantity: v_B/A, not v_A/v_B or I_O/M.
    .replace(/(?<=[varω])_([A-Z]\/[A-Z](?:,[xyz])?)(?![_\p{L}\p{Nd}])/gu, '<sub>$1</sub>')
    .replace(/(?<=[\p{L}\p{M}\p{N})])_([\p{L}\p{Nd}]+)/gu, '<sub>$1</sub>')
    .replace(/(^|[\s(=≈×])-(?=\d)/g, '$1−');

/** A displayed (centered) equation inside an explainer body. */
export const eq = (src) => ({ eq: src });

/**
 * An explainer body: a string, or a list of paragraphs and `eq(...)` display equations — the way a
 * textbook sets a short argument, with the equation it turns on given a line of its own.
 */
export function prose(body) {
  const blocks = Array.isArray(body) ? body : [body];
  return blocks
    .filter(Boolean)
    .map((b) => (b.eq ? `<div class="prose-eq">${tex(b.eq, true)}</div>` : `<p>${mathText(b)}</p>`))
    .join('');
}

export function kv(k, v) {
  return `<div class="row"><span class="k">${mathText(k)}</span><span class="v">${mathText(v)}</span></div>`;
}

export function qv(cls, v) {
  return `<span class="${cls}">${v}</span>`;
}

export function cells(items) {
  return items
    .map(
      ([label, value, cls]) =>
        `<div class="cell"><div class="label">${mathText(label)}</div><div class="value ${cls || ''}">${mathText(value)}</div></div>`,
    )
    .join('');
}

export function matchClass(pct) {
  if (pct >= 97) return 'ok';
  if (pct >= 90) return 'warn';
  return 'bad';
}

export function setLawEl(el, lines) {
  el.innerHTML = (lines || []).map((l) => `<div class="law-row">${tex(l)}</div>`).join('');
}

/** What the practice panel says about the lab beside an unsolved problem: its setup, or only its idea. */
export const labLine = (title, tpl) =>
  `The ${title} lab ${tpl.sim ? 'shows this setup' : 'covers the same idea'}. Its numbers are hidden until you solve it.`;

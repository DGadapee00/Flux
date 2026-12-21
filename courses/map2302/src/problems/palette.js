/**
 * The symbols of this course's formula answers: how each is typed, drawn on a key and typeset.
 * A template names a symbol by the first column. The grader reads the letter and the key alike.
 */
const SYMBOLS = [
  ['pi', 'π', '\\pi'],
  ['th', 'θ', '\\theta'],
  ['rho', 'ρ', '\\rho'],
  ['w', 'ω', '\\omega'],
  ['lam', 'λ', '\\lambda'],
  ['mu', 'μ', '\\mu'],
  ['z', 'ζ', '\\zeta'],
  ['tau', 'τ', '\\tau'],
  ['del', 'δ', '\\delta'],
  ['w0', 'ω₀', '\\omega_{0}'],
  ['w1', 'ω₁', '\\omega_{1}'],
  ['w2', 'ω₂', '\\omega_{2}'],
  ['k1', 'k₁', 'k_{1}'],
  ['k2', 'k₂', 'k_{2}'],
  ['P0', 'P₀', 'P_{0}'],
  ['x0', 'x₀', 'x_{0}'],
  ['y0', 'y₀', 'y_{0}'],
  ['v0', 'v₀', 'v_{0}'],
];

const SUBSCRIPT = '₀₁₂';
/** ω₀ is one symbol, and so is ω0, typed without the small zero. */
const typed = (glyph) => [glyph, glyph.replace(/[₀₁₂]/, (d) => SUBSCRIPT.indexOf(d))];

export const GREEK = Object.fromEntries(SYMBOLS.flatMap(([name, glyph]) => typed(glyph).map((g) => [g, name])));
export const GLYPHS = Object.fromEntries(SYMBOLS.map(([name, glyph]) => [name, glyph]));
export const TEX = Object.fromEntries(SYMBOLS.map(([name, , tex]) => [name, tex]));

/** Extra keys under a formula box: [label, text to insert]. The caret goes inside the brackets. */
export const PALETTE_FNS = [['e^', 'e^()'], ['ln', 'ln()'], ['sin', 'sin()'], ['cos', 'cos()'], ['atan', 'atan()']];

export const SYMBOL_HELP = 'Tap a key, or type. <code>e^(-kt)</code> and <code>exp(-kt)</code> are the same. Type <code>w</code> for ω and <code>y0</code> for y₀. <code>/</code> makes a fraction.';

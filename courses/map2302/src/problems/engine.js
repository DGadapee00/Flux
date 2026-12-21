/**
 * Problem engine for this course. Sampling and grading live in @flux/core.
 * Answers print three significant figures, four when the leading digit is 1.
 */
import { createEngine } from '@flux/core';
import { G, G_FT } from '@flux/subjects/mechanics/constants.js';
import { GLYPHS, GREEK, TEX } from './palette.js';
import {
  CONST_DIMS,
  ZERO,
  dimDiv,
  dimEqual,
  dimMul,
  dimScale,
  formatDim,
  isDimensionless,
  parseUnit,
} from '@flux/subjects/mechanics/units.js';

const engine = createEngine({
  consts: { pi: Math.PI, e: Math.E, g: G, gft: G_FT },
  greek: GREEK,
  glyph: GLYPHS,
  texSym: TEX,
  units: { ZERO, CONST_DIMS, parseUnit, formatDim, dimEqual, isDimensionless, dimMul, dimDiv, dimScale },
  prose: 'none',
  steps: 'sig',
  numbers: 'unit',
  sig: { figures: 3, lo: 0.01, hi: 1e5, tiny: true, leadingOne: true },
  // A wrong option's `why` comes back as its feedback.
  choiceNotes: true,
  optionWhy: true,
});

export const {
  rng,
  hashSeed,
  build,
  sampleValues,
  instance,
  sig,
  render,
  expected,
  answers,
  parseNumber,
  withinTol,
  grade,
  parseExpr,
  evalAst,
  evalAtScope,
  compile,
  dimensionOf,
  checkUnits,
  gradeSymbolic,
  evalSymbolic,
  choiceOptions,
  exprToTex,
  GLYPH,
} = engine;

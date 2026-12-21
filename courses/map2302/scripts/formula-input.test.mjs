/** What a student may type into a formula box, and what the panel shows back. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { GLYPH, exprToTex, gradeSymbolic } from '../src/problems/engine.js';
import { sym } from '../src/problems/kit.js';
import { PALETTE_FNS } from '../src/problems/palette.js';

const accepts = (key, vars, typed) => {
  const part = sym('f', key, vars, () => 0);
  for (const s of typed) assert.deepEqual(gradeSymbolic(part, s), { correct: true, feedback: '' }, s);
};

test('an exponential can be typed as e^(…) or exp(…)', () => {
  accepts('y0*e^(-k*t)', ['y0', 'k', 't'], ['y0*e^(-k*t)', 'y0e^(-kt)', 'y0 exp(-k t)', 'y₀e^(−kt)', 'y0/e^(kt)', 'e^(-kt)*y0']);
});

test('greek letters and subscripts can be tapped or typed', () => {
  accepts('cos(w0*t)/w', ['w0', 'w', 't'], ['cos(ω₀t)/ω', 'cos(ω0 t)/ω', 'cos(w0t)/w']);
  accepts('mu*lam-z*tau', ['mu', 'lam', 'z', 'tau'], ['μλ−ζτ']);
});

test('every key in the palette types something the grader reads', () => {
  for (const [name, glyph] of Object.entries(GLYPH)) {
    if (name === 'pi') continue;
    accepts(name, [name], [glyph]);
  }
  for (const [, ins] of PALETTE_FNS) {
    const typed = ins.replace('()', '(x)');
    accepts(typed, ['x'], [typed]);
  }
});

test('the preview typesets the course symbols', () => {
  assert.equal(exprToTex('y0*e^(-k*t)', ['y0', 'k', 't']), 'y_{0}\\,e^{-k\\,t}');
  assert.equal(exprToTex('w0^2-w^2', ['w0', 'w']), '\\omega_{0}^{2} - \\omega^{2}');
});

test('a formula box asks for no constant of integration, in words that fit this course', () => {
  const part = sym('f', 'y0*e^(-k*t)', ['y0', 'k', 't'], () => 0);
  assert.match(gradeSymbolic(part, 'y0e^(-kt)+C').feedback, /starting value/);
});

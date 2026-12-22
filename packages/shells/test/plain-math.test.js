import assert from 'node:assert/strict';
import test from 'node:test';
import { labLine, mathLine } from '../shared.js';

test('a plain subscript is set as one', () => {
  assert.equal(mathLine('v = √(v_r² + v_θ²)'), 'v = √(v<sub>r</sub>² + v<sub>θ</sub>²)');
  assert.equal(mathLine('add ½ I_G ω²'), 'add ½ I<sub>G</sub> ω²');
  assert.equal(mathLine('x = (v − v_f)/v_fg'), 'x = (v − v<sub>f</sub>)/v<sub>fg</sub>');
  assert.equal(mathLine('m₀/m_f'), 'm₀/m<sub>f</sub>');
});
test('a relative quantity keeps its slash and its axis in the subscript', () => {
  assert.equal(mathLine('v_B/A,x'), 'v<sub>B/A,x</sub>');
  assert.equal(mathLine('|v_B/A|'), '|v<sub>B/A</sub>|');
  assert.equal(mathLine('r_G/P × m v_G'), 'r<sub>G/P</sub> × m v<sub>G</sub>');
});
test('a ratio of two subscripted letters stays a ratio', () => {
  assert.equal(mathLine('(N_f/N_r) ω_crank'), '(N<sub>f</sub>/N<sub>r</sub>) ω<sub>crank</sub>');
  assert.equal(mathLine('T_L/T_H'), 'T<sub>L</sub>/T<sub>H</sub>');
  assert.equal(mathLine('v_A/v_B'), 'v<sub>A</sub>/v<sub>B</sub>');
  assert.equal(mathLine('I_O/M'), 'I<sub>O</sub>/M');
});
test('a plain exponent is raised, and its brackets go', () => {
  assert.equal(mathLine('v = v_t(1 − e^(−t/τ))'), 'v = v<sub>t</sub>(1 − e<sup>−t/τ</sup>)');
  assert.equal(mathLine('(P₂/P₁)^((k−1)/k)'), '(P₂/P₁)<sup>(k−1)/k</sup>');
  assert.equal(mathLine('(1 + y′²)^{3/2}'), '(1 + y′²)<sup>3/2</sup>');
  assert.equal(mathLine('z^3 and V^0'), 'z<sup>3</sup> and V<sup>0</sup>');
});
test('a negative number takes a true minus, and a range or a word keeps its hyphen', () => {
  assert.equal(mathLine('The speeds are -3.5 m/s and 2 m/s.'), 'The speeds are −3.5 m/s and 2 m/s.');
  assert.equal(mathLine('f = -0.333'), 'f = −0.333');
  assert.equal(mathLine('R-134a, a 12-tooth cog'), 'R-134a, a 12-tooth cog');
});
test('math between dollars is typeset and untouched, and markup is escaped', () => {
  const out = mathLine('At $v_r = -2$, r < R_1 & a_r > 0');
  assert.match(out, /katex/);
  assert.match(out, /r &lt; R<sub>1<\/sub> &amp; a<sub>r<\/sub> &gt; 0$/);
  assert.equal(mathLine('<b>x_1</b>'), '&lt;b&gt;x<sub>1</sub>&lt;/b&gt;');
  assert.equal(mathLine(null), '');
});
test('the line about the lab claims a setup only where the problem has one', () => {
  assert.match(labLine('Slope', { sim: { scenario: 'incline' } }), /shows this setup/);
  assert.match(labLine('Slope', {}), /covers the same idea/);
});

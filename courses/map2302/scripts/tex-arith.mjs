/**
 * Recomputes the arithmetic printed in the notes.
 * texValue reads one TeX expression as a number, or null when it holds a symbol without a value.
 * arithmetic compares the numeric sides of every = and ≈ chain in a formula.
 * algebra compares the sides that hold symbols, at given values of those symbols.
 */
const FN = { sin: Math.sin, cos: Math.cos, tan: Math.tan, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, arctan: Math.atan, ln: Math.log, exp: Math.exp };
const SPACE = /\\(?:left|right|[bB]igg?[lr]?|displaystyle)(?![A-Za-z])|\\[,;:! ]|~|\{,\}/g;
const CLOSE = { '(': ')', '[': ']' };

const clean = (tex) => tex.replace(/\\(?:text|mathrm)\{[^{}]*\}/g, ' ').replace(SPACE, ' ').replace(/_\{(\w)\}/g, '_$1');

class Symbolic extends Error {}

/**
 * A recursive-descent reader over the characters of a formula. `values` gives symbols their numbers,
 * keyed as TeX prints them: k, y_0, \omega. It throws at the first symbol without one.
 */
class Reader {
  constructor(tex, values = {}) {
    this.s = tex;
    this.i = 0;
    this.values = values;
    this.names = Object.keys(values).sort((a, b) => b.length - a.length);
  }
  /** The symbol that starts here, when it has a value. y is not read out of y_0, nor \in out of \infty. */
  symbol() {
    this.peek();
    const rest = this.s.slice(this.i);
    return this.names.find((n) => rest.startsWith(n) && !/^_/.test(rest.slice(n.length)) && !(/[A-Za-z]$/.test(n) && n[0] === '\\' && /^[A-Za-z]/.test(rest.slice(n.length)))) ?? '';
  }
  peek() { while (/\s/.test(this.s[this.i] ?? '')) this.i++; return this.s[this.i] ?? ''; }
  take(ch) { if (this.peek() !== ch) throw new Symbolic(ch); this.i++; }
  command() { return this.peek() === '\\' ? this.s.slice(this.i).match(/^\\([A-Za-z]+)/)?.[1] ?? '?' : ''; }
  skip(name) { this.i += name.length + 1; }

  sum() {
    let sign = 1;
    if (this.peek() === '-' || this.peek() === '+') sign = this.s[this.i++] === '-' ? -1 : 1;
    let total = sign * this.product();
    while (this.peek() === '+' || this.peek() === '-') total += (this.s[this.i++] === '-' ? -1 : 1) * this.product();
    return total;
  }

  product() {
    let v = this.power();
    for (;;) {
      const c = this.peek();
      const cmd = this.command();
      if (cmd === 'times' || cmd === 'cdot') { this.skip(cmd); v *= this.power(); }
      else if (c === '/') { this.i++; v /= this.power(); }
      else if (c && !'+-)]}'.includes(c)) v *= this.power();
      else return v;
    }
  }

  power() {
    const base = this.atom();
    if (this.peek() !== '^') return base;
    this.i++;
    return base ** this.argument();
  }

  /** A braced group, one command, or the one digit TeX takes without braces. */
  argument() {
    const c = this.peek();
    if (c === '{') { this.i++; const v = this.sum(); this.take('}'); return v; }
    if (/\d/.test(c)) { this.i++; return Number(c); }
    if (c === '\\' || this.symbol()) return this.atom();
    throw new Symbolic(c);
  }

  atom() {
    const c = this.peek();
    const name = this.symbol();
    if (name) { this.i += name.length; return this.values[name]; }
    const number = this.s.slice(this.i).match(/^\d+(?:\.\d+)?/);
    if (number) { this.i += number[0].length; return Number(number[0]); }
    if (CLOSE[c]) { this.i++; const v = this.sum(); this.take(CLOSE[c]); return v; }
    if (c === '{') return this.argument();
    if (c === 'e') { this.i++; return Math.E; }
    const cmd = this.command();
    if (/^[dt]?frac$/.test(cmd)) { this.skip(cmd); const top = this.argument(); return top / this.argument(); }
    if (cmd === 'sqrt') { this.skip(cmd); return Math.sqrt(this.argument()); }
    if (cmd === 'pi') { this.skip(cmd); return Math.PI; }
    if (FN[cmd]) return this.call(cmd);
    throw new Symbolic(c);
  }

  call(cmd) {
    this.skip(cmd);
    let exponent = 1;
    if (this.peek() === '^') { this.i++; exponent = this.argument(); }
    let x;
    if (CLOSE[this.peek()]) x = this.atom();
    else {
      // Without brackets the argument is the run of numbers, roots, fractions and π that follows.
      x = this.atom();
      while (/\d/.test(this.peek()) || this.symbol() || /^([dt]?frac|sqrt|pi)$/.test(this.command())) x *= this.atom();
    }
    return FN[cmd](x) ** exponent;
  }
}

export function texValue(tex, values) {
  const r = new Reader(clean(tex), values);
  try {
    const v = r.sum();
    return r.peek() === '' && Number.isFinite(v) ? v : null;
  } catch (error) {
    if (error instanceof Symbolic) return null;
    throw error;
  }
}

/** The formula's chains: each a list of sides, with the relation (= or ≈) in front of each side. */
export function chains(tex) {
  const s = clean(tex);
  const out = [];
  let chain = [];
  let rel = '';
  let depth = 0;
  let from = 0;
  const side = (end) => { chain.push({ tex: s.slice(from, end), rel }); };
  const finish = (end) => { side(end); out.push(chain); chain = []; rel = ''; };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if ('({['.includes(c)) depth++;
    else if (')}]'.includes(c)) depth--;
    if (depth) continue;
    const cmd = c === '\\' ? s.slice(i).match(/^\\(?:[A-Za-z]+|\\)/)?.[0] ?? '' : '';
    if (c === '=' || cmd === '\\approx') {
      side(i);
      rel = c === '=' ? '=' : '≈';
      i += Math.max(cmd.length, 1) - 1;
      from = i + 1;
    } else if (',;<>'.includes(c) || /^\\(?:\\|q?quad|Rightarrow|to|ne|le|ge|pm)$/.test(cmd)) {
      finish(i);
      i += Math.max(cmd.length, 1) - 1;
      from = i + 1;
    } else if (cmd) i += cmd.length - 1;
  }
  finish(s.length);
  return out;
}

/** One unit in the last place of a side that is a bare figure, 0 for working. */
const lastPlace = (tex) => {
  const m = tex.trim().match(/^[-+]?\d+(?:\.(\d+))?$/);
  return m ? 10 ** -(m[1]?.length ?? 0) : 0;
};

/**
 * An = must hold exactly. An ≈ may differ by one unit in the last place of the printed result, since
 * the working can start from rounded figures. Between two pieces of working it may differ by 0.1%.
 */
export function arithmetic(tex) {
  const wrong = [];
  let compared = 0;
  for (const chain of chains(tex)) {
    let prev = null;
    let rel = '';
    for (const side of chain) {
      if (side.rel === '≈' || !rel) rel = side.rel;
      const value = texValue(side.tex);
      if (value === null) continue;
      if (prev) {
        compared++;
        const room = rel === '≈' ? lastPlace(side.tex) || lastPlace(prev.tex) || 1e-3 * Math.abs(value) : 1e-9 * Math.max(1, Math.abs(value));
        if (Math.abs(value - prev.value) > room * 1.0001) wrong.push(`${prev.tex.trim()} ${rel} ${side.tex.trim()} does not hold: ${prev.value} against ${value}`);
      }
      prev = { tex: side.tex, value };
      rel = '';
    }
  }
  return { compared, wrong };
}

/**
 * Every pair of neighbouring sides that both hold symbols, compared at the symbols' values. A bare
 * symbol is a name for the quantity, such as u in u = f(t), so it is not compared.
 */
export function algebra(tex, values) {
  const wrong = [];
  let compared = 0;
  for (const chain of chains(tex)) {
    let prev = null;
    for (const side of chain) {
      const value = texValue(side.tex, values);
      if (value === null || texValue(side.tex) !== null || side.tex.trim() in values) continue;
      if (prev && side.rel === '=') {
        compared++;
        if (Math.abs(value - prev.value) > 1e-9 * Math.max(1, Math.abs(value))) wrong.push(`${prev.tex.trim()} = ${side.tex.trim()} does not hold: ${prev.value} against ${value}`);
      }
      prev = { tex: side.tex, value };
    }
  }
  return { compared, wrong };
}

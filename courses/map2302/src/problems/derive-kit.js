/** Shared pieces of the derivation problems: the template defaults and the numerical second routes. */
import { integrate } from '@flux/subjects/math/ode.js';
import { citation } from '../data/textbook.js';
import { kase, num, problem, self, sym } from './kit.js';

export { self, sym };

/** One unit's derivation template. The source line comes from the first topic. */
export const derivation = (exam) => (spec) => problem({ exam, kind: 'derivation', level: 2, ...spec, src: citation(spec.topics[0]) });

/** A value to work out from the formula above it. */
export const value = (id, get, label, traps) => num(id, get, '', { label, tol: 0.005, abs: 1e-9, traps });

export const worked = (v, want) => kase('Flux derivation, worked by hand and recomputed numerically', v, want);

/** y(t) from y′ = f(t, y) by RK4. */
export const solve = (f, y0, t, t0 = 0, n = 2048) => integrate(f, t0, y0, t, n).end;

/** [x, x′] at t from x″ = f(t, x, x′) by RK4. */
export const solve2 = (f, x0, v0, t, t0 = 0, n = 2048) => integrate((s, [x, v]) => [v, f(s, x, v)], t0, [x0, v0], t, n).end;

/** The root of f between a and b, by bisection. */
export function bisect(f, a, b, steps = 44) {
  let [lo, hi] = [a, b];
  const sign = Math.sign(f(lo));
  if (sign === Math.sign(f(hi))) throw new RangeError('No sign change to bisect');
  for (let i = 0; i < steps; i++) {
    const mid = (lo + hi) / 2;
    if (Math.sign(f(mid)) === sign) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

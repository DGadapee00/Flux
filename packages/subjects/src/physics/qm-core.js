/**
 * Shared tools for the Quantum Physics course. Lengths in nm, energies in eV, times in fs, masses in
 * electron masses unless a name says otherwise. Constants are CODATA 2022 values from
 * https://physics.nist.gov/cuu/Constants/.
 *
 * The solvers here (Crank and Nicolson, Sturm bisection, Runge and Kutta) are the second methods. The
 * closed forms live beside each topic, and the tests compare the two.
 */
export const HBAR_SI = 1.054571817e-34;
export const H_SI = 6.62607015e-34;
export const ME_SI = 9.1093837139e-31;
export const MP_SI = 1.67262192595e-27;
export const Q_SI = 1.602176634e-19;
export const C_SI = 299792458;
/** ħ in eV·fs. */
export const HBAR = (HBAR_SI / Q_SI) * 1e15;
/** ħ²/2mₑ in eV·nm². */
export const KE = (HBAR_SI ** 2 / (2 * ME_SI) / Q_SI) * 1e18;
/** hc in eV·nm. */
export const HC = ((H_SI * C_SI) / Q_SI) * 1e9;
/** Electron masses in one proton mass, and in one atomic mass unit. */
export const PROTON = MP_SI / ME_SI;
export const AMU = 1.66053906892e-27 / ME_SI;
export const RYDBERG = 13.605693123;
export const BOHR = 0.0529177210544;

export const gapOf = (a, b) => Math.abs(a - b) / Math.max(1e-300, Math.abs(a), Math.abs(b));

export function simpson(f, a, b, n = 1000) {
  const m = n + (n % 2);
  const h = (b - a) / m;
  let s = f(a) + f(b);
  for (let i = 1; i < m; i++) s += (i % 2 ? 4 : 2) * f(a + i * h);
  return (s * h) / 3;
}

/** Root of f between a and b, which must have opposite signs there. */
export function bisect(f, a, b, steps = 200) {
  let fa = f(a);
  for (let i = 0; i < steps; i++) {
    const m = (a + b) / 2;
    if (m === a || m === b) break;
    const fm = f(m);
    if (fm === 0) return m;
    if (fa * fm < 0) b = m;
    else { a = m; fa = fm; }
  }
  return (a + b) / 2;
}

/** A repeatable random number generator. */
export function dice(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One step of Runge and Kutta for an array state. */
export function rk4(f, t, y, h) {
  const add = (u, v, k) => u.map((x, i) => x + k * v[i]);
  const a = f(t, y);
  const b = f(t + h / 2, add(y, a, h / 2));
  const c = f(t + h / 2, add(y, b, h / 2));
  const d = f(t + h, add(y, c, h));
  return y.map((x, i) => x + (h / 6) * (a[i] + 2 * b[i] + 2 * c[i] + d[i]));
}

/**
 * The lowest `count` energies and states of −(ħ²/2m)ψ″ + Vψ = Eψ with ψ = 0 at both ends. `V` takes nm
 * and gives eV. `n` interior points. Energies by bisection on the sign changes of the tridiagonal
 * matrix, states by inverse iteration.
 */
export function boundStates(V, a, b, { n = 800, count = 4, mass = 1, states = false } = {}) {
  const h = (b - a) / (n + 1);
  const t = KE / mass / h ** 2;
  const d = Array.from({ length: n }, (_, i) => 2 * t + V(a + (i + 1) * h));
  const below = (E) => {
    let c = 0;
    let q = 1;
    for (let i = 0; i < n; i++) {
      q = d[i] - E - (i ? (t * t) / q : 0);
      if (q === 0) q = 1e-300;
      if (q < 0) c++;
    }
    return c;
  };
  let [lo0, hi0] = [Infinity, -Infinity];
  for (const x of d) { lo0 = Math.min(lo0, x - 2 * t); hi0 = Math.max(hi0, x + 2 * t); }
  const out = [];
  for (let k = 0; k < count; k++) {
    let [lo, hi] = [lo0, hi0];
    for (let i = 0; i < 90; i++) { const m = (lo + hi) / 2; if (below(m) > k) hi = m; else lo = m; }
    const E = (lo + hi) / 2;
    out.push({ E, psi: states ? inverse(d, t, E, h) : null });
  }
  return { levels: out, x: (i) => a + (i + 1) * h, h, n };
}

function inverse(d, t, E, h) {
  const n = d.length;
  let v = Array.from({ length: n }, (_, i) => 1 + 0.3 * Math.sin(1.7 * i));
  const s = E + 1e-9 * Math.max(1, Math.abs(E));
  for (let k = 0; k < 4; k++) {
    const c = new Array(n);
    const y = new Array(n);
    let q = d[0] - s;
    c[0] = -t / q;
    y[0] = v[0] / q;
    for (let i = 1; i < n; i++) { q = d[i] - s + t * c[i - 1]; c[i] = -t / q; y[i] = (v[i] + t * y[i - 1]) / q; }
    for (let i = n - 2; i >= 0; i--) y[i] -= c[i] * y[i + 1];
    const size = Math.sqrt(h * y.reduce((u, x) => u + x * x, 0));
    v = y.map((x) => x / size);
  }
  let big = 0;
  for (const x of v) big = Math.max(big, Math.abs(x));
  const first = v.find((x) => Math.abs(x) > 0.2 * big);
  return first < 0 ? v.map((x) => -x) : v;
}

/**
 * Steps a wave function in time by Crank and Nicolson. ψ is zero at both ends. The step is unitary, so
 * the total probability stays what it was. `re` and `im` are Float64Arrays and are changed in place.
 */
export function stepper({ V, x0, dx, n, dt, mass = 1 }) {
  const r = (KE / mass / dx ** 2) * (dt / (2 * HBAR));
  const v = Float64Array.from({ length: n }, (_, i) => (V ? V(x0 + i * dx) : 0) * (dt / (2 * HBAR)));
  // (1 + iA)ψ' = (1 − iA)ψ, with A = the matrix H dt/2ħ: 2r + v on the diagonal, −r beside it.
  const cr = new Float64Array(n);
  const ci = new Float64Array(n);
  const gr = new Float64Array(n);
  const gi = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const [pr, pi] = i ? [cr[i - 1], ci[i - 1]] : [0, 0];
    // pivot = 1 + i(2r+v) − (−ir)·c[i−1] = 1 + i(2r+v) + i r c
    const br = 1 - r * pi;
    const bi = 2 * r + v[i] + r * pr;
    const m = br * br + bi * bi;
    gr[i] = br / m;
    gi[i] = -bi / m;
    // c[i] = −ir / pivot
    cr[i] = r * gi[i];
    ci[i] = -r * gr[i];
  }
  const dr = new Float64Array(n);
  const di = new Float64Array(n);
  return function step(re, im, times = 1) {
    for (let k = 0; k < times; k++) {
      for (let i = 0; i < n; i++) {
        const a = 2 * r + v[i];
        const hr = a * re[i] - r * ((i ? re[i - 1] : 0) + (i < n - 1 ? re[i + 1] : 0));
        const hi = a * im[i] - r * ((i ? im[i - 1] : 0) + (i < n - 1 ? im[i + 1] : 0));
        let ur = re[i] + hi;
        let ui = im[i] - hr;
        if (i) { ur += -r * di[i - 1]; ui += r * dr[i - 1]; }
        dr[i] = ur * gr[i] - ui * gi[i];
        di[i] = ur * gi[i] + ui * gr[i];
      }
      re[n - 1] = dr[n - 1];
      im[n - 1] = di[n - 1];
      for (let i = n - 2; i >= 0; i--) {
        re[i] = dr[i] - (cr[i] * re[i + 1] - ci[i] * im[i + 1]);
        im[i] = di[i] - (cr[i] * im[i + 1] + ci[i] * re[i + 1]);
      }
    }
  };
}

/** Total probability, mean position and spread of a wave function on a grid. */
export function moments(re, im, x0, dx) {
  let [p, m, s] = [0, 0, 0];
  for (let i = 0; i < re.length; i++) {
    const w = (re[i] ** 2 + im[i] ** 2) * dx;
    const x = x0 + i * dx;
    p += w; m += w * x; s += w * x * x;
  }
  return { norm: p, mean: m / p, spread: Math.sqrt(Math.max(0, s / p - (m / p) ** 2)) };
}

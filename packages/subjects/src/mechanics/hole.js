/**
 * The plane stress around a hole, from Muskhelishvili's complex potentials. The load pulls along y.
 *
 * Everything comes from one function of place, F = φ + z·conj(φ′) + conj(ψ), whose real part is the
 * force along y carried between the middle line and x, per unit thickness. So a line of constant Re F is
 * a line of force: the same force flows between any two of them, and they crowd where the stress is
 * high. The stress σy is the slope of Re F along x. On the edge of a hole Re F is zero, because nothing
 * pulls on it. hole-selftest.js checks both fields against Kirsch, Inglis and equilibrium.
 *
 * Complex numbers are [re, im].
 */
const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const div = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
const root = ([x, y]) => { const r = Math.hypot(x, y); const u = Math.sqrt((r + Math.abs(x)) / 2); if (!u) return [0, 0]; return x >= 0 ? [u, y / (2 * u)] : [Math.abs(y) / (2 * u), y < 0 ? -u : u]; };

/**
 * An elliptical hole in a wide plate under a far stress of 1 along y: half-axis `a` across the load, `b`
 * along it. The plate outside the hole is the outside of a unit circle under z = R(ζ + m/ζ).
 */
export function ellipseHole(a, b) {
  const R = (a + b) / 2;
  const m = (a - b) / (a + b);
  const q = 1 + m + m * m;
  const inverse = (z) => {
    const s = root([z[0] * z[0] - z[1] * z[1] - 4 * R * R * m, 2 * z[0] * z[1]]);
    // Of the two roots, the one outside the unit circle.
    const p = [z[0] + s[0], z[1] + s[1]];
    const n = [z[0] - s[0], z[1] - s[1]];
    const w = p[0] * p[0] + p[1] * p[1] >= n[0] * n[0] + n[1] * n[1] ? p : n;
    return [w[0] / (2 * R), w[1] / (2 * R)];
  };
  const F = (k) => {
    const i1 = div([1, 0], k);
    const i2 = mul(i1, i1);
    const z = [R * (k[0] + m * i1[0]), R * (k[1] + m * i1[1])];
    const phi = [(R / 4) * (k[0] - (2 + m) * i1[0]), (R / 4) * (k[1] - (2 + m) * i1[1])];
    const slope = div([(R / 4) * (1 + (2 + m) * i2[0]), (R / 4) * (2 + m) * i2[1]], [R * (1 - m * i2[0]), -R * m * i2[1]]);
    const k2 = mul(k, k);
    const tail = div([q * k2[0] + 1, q * k2[1]], mul(k, [k2[0] - m, k2[1]]));
    const psi = [(R / 2) * (k[0] - tail[0]), (R / 2) * (k[1] - tail[1])];
    const t = mul(z, [slope[0], -slope[1]]);
    return [phi[0] + t[0] + psi[0], phi[1] + t[1] - psi[1]];
  };
  const inside = (x, y) => (x / a) ** 2 + (y / b) ** 2 < 1;
  return {
    /** The force along y between the middle line and x, at height y. */
    flow: (x, y) => (inside(x, y) ? 0 : F(inverse([x, y]))[0]),
    /** σy on the middle line, x from the edge outward. */
    middle(x) {
      const k = inverse([Math.max(x, a), 0])[0];
      const h = 1e-5;
      return (F([k + h, 0])[0] - F([k - h, 0])[0]) / (2 * h) / (R * (1 - m / (k * k)));
    },
    edge: (y) => (Math.abs(y) < b ? a * Math.sqrt(1 - (y / b) ** 2) : 0),
    Kt: 1 + (2 * a) / b,
  };
}

/** Least squares by turning the columns square to each other, twice over so that round-off does not build up. */
function leastSquares(cols, y) {
  const n = cols.length;
  const R = Array.from({ length: n }, () => new Array(n).fill(0));
  const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
  const c = new Array(n).fill(0);
  const rest = [...y];
  for (let j = 0; j < n; j++) {
    const v = cols[j];
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < j; i++) {
      const q = cols[i];
      const k = dot(q, v);
      R[i][j] += k;
      for (let r = 0; r < v.length; r++) v[r] -= k * q[r];
    }
    R[j][j] = Math.sqrt(dot(v, v));
    for (let r = 0; r < v.length; r++) v[r] /= R[j][j];
    c[j] = dot(v, rest);
    for (let r = 0; r < v.length; r++) rest[r] -= c[j] * v[r];
  }
  for (let i = n - 1; i >= 0; i--) {
    for (let j = i + 1; j < n; j++) c[i] -= R[i][j] * c[j];
    c[i] /= R[i][i];
  }
  return c;
}

/**
 * A round hole of diameter `d` in the middle of a strip of width `w`, under a gross stress of 1 along y.
 * φ is a sum of odd powers of z. ψ then follows from the free edge of the hole, so that edge is exact. The
 * weights are the least-squares fit to the straight edges of a piece `long` widths long: no force crosses
 * the sides, and the ends carry the gross stress.
 */
export function stripHole(d, w, { long = 1.5, up = 26, down = 12 } = {}) {
  const r = d / 2;
  const W = w / d; // the half-width in radii
  const H = long * 2 * W;
  const powers = [];
  for (let n = -(2 * down - 1); n <= 2 * up - 1; n += 2) powers.push(n);
  const pow = (z, n) => { const [R, t] = [Math.hypot(z[0], z[1]), Math.atan2(z[1], z[0])]; const s = R ** n; return [s * Math.cos(n * t), s * Math.sin(n * t)]; };
  // Each power is scaled so that it is about 1 on the outer edge or on the hole, whichever is larger.
  const size = powers.map((n) => (n > 0 ? W ** -n : 1));
  const part = (z, i) => {
    const n = powers[i];
    const p = pow(z, n);
    const g = pow(z, n - 1).map((v) => n * v);
    const t = mul(z, [g[0], -g[1]]);
    // ψ(z) = −φ(1/z) − φ′(z)/z, and its conjugate goes into F.
    const back = pow(z, -n);
    const over = pow(z, n - 2).map((v) => n * v);
    return [size[i] * (p[0] + t[0] - back[0] - over[0]), size[i] * (p[1] + t[1] + back[1] + over[1])];
  };
  const N = powers.length;
  const cols = Array.from({ length: N }, () => []);
  const y = [];
  const add = (z, want) => {
    y.push(...want);
    for (let i = 0; i < N; i++) cols[i].push(...part(z, i));
  };
  const E = 60;
  for (let i = 0; i <= E; i++) {
    add([W, (H * i) / E], [W, 0]);
    add([(W * i) / E, H], [(W * i) / E, 0]);
  }
  const a = leastSquares(cols, y);
  const F = (z) => { let s = 0; for (let i = 0; i < N; i++) s += a[i] * part(z, i)[0]; return s; };
  const inside = (x, h) => x * x + h * h < r * r;
  return {
    flow: (x, h) => (inside(x, h) ? 0 : Math.abs(h) > 0.96 * H * r ? x : r * F([x / r, h / r])),
    middle(x) { const u = Math.max(1, x / r); const h = 1e-5; return (F([u + h, 0]) - F([u - h, 0])) / (2 * h); },
    edge: (h) => (Math.abs(h) < r ? Math.sqrt(r * r - h * h) : 0),
  };
}

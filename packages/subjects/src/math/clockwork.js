/** Pendulums that keep time: one pushed once a beat, and one swinging too widely for sin θ ≈ θ. */

/**
 * x″ + 2βx′ + w₀²x = 0, and every time it passes the bottom it gains speed J the way it is going.
 * Between pushes the motion is a decaying sinusoid, and each beat keeps the fraction e^(−βπ/w) of
 * the speed. So the speed after push n is a geometric approach to J/(1 − e^(−βπ/w)).
 */
export function kickedPendulum(w0, beta, J, x0, v0, t) {
  if (!(w0 > beta && beta >= 0)) throw new RangeError('an underdamped pendulum is required');
  const w = Math.sqrt(w0 * w0 - beta * beta);
  const free = (x, v, s) => {
    const e = Math.exp(-beta * s);
    const [c, n] = [Math.cos(w * s), Math.sin(w * s)];
    const b = (v + beta * x) / w;
    return { x: e * (x * c + b * n), v: e * (v * c - ((w0 * w0 * x + beta * v) / w) * n) };
  };
  if (x0 === 0 && v0 === 0) return { x: 0, v: 0, kicks: 0, at: 0 };
  // The first time the bottom is passed, later than the start.
  let first = Math.atan2(-x0 * w, v0 + beta * x0) / w;
  while (first <= 1e-12 / w0) first += Math.PI / w;
  if (t < first) return { ...free(x0, v0, t), kicks: 0, at: 0 };
  const beat = Math.PI / w;
  const n = Math.floor((t - first) / beat + 1e-12);
  const keep = Math.exp(-beta * beat);
  const arrive = free(x0, v0, first).v;
  const u0 = Math.abs(arrive) + J;
  const speed = keep === 1 ? u0 + n * J : J / (1 - keep) + (u0 - J / (1 - keep)) * keep ** n;
  const way = Math.sign(arrive) * (n % 2 ? -1 : 1);
  return { ...free(0, way * speed, t - first - n * beat), kicks: n + 1, at: first + n * beat };
}

/** The one swing that repeats: its speed after a push, how far it goes, and what a beat keeps. */
export function steadyKick(w0, beta, J) {
  const w = Math.sqrt(w0 * w0 - beta * beta);
  const keep = Math.exp((-beta * Math.PI) / w);
  const speed = J / (1 - keep);
  return { keep, speed, amplitude: (speed / w0) * Math.exp((-beta * Math.atan2(w, beta)) / w) };
}

/** Jacobi's sn, cn and dn at u, for the parameter m = k², by the arithmetic-geometric mean. */
export function jacobi(u, m) {
  if (!(m >= 0 && m < 1)) throw new RangeError('m in [0, 1) required');
  const a = [1];
  const c = [Math.sqrt(m)];
  let b = Math.sqrt(1 - m);
  while (Math.abs(c.at(-1)) > 1e-16 && a.length < 30) {
    const A = a.at(-1);
    a.push((A + b) / 2);
    c.push((A - b) / 2);
    b = Math.sqrt(A * b);
  }
  let phi = 2 ** (a.length - 1) * a.at(-1) * u;
  for (let i = a.length - 1; i > 0; i--) phi = (phi + Math.asin((c[i] / a[i]) * Math.sin(phi))) / 2;
  const sn = Math.sin(phi);
  return { sn, cn: Math.cos(phi), dn: Math.sqrt(1 - m * sn * sn) };
}

/** θ″ = −α sin θ, let go from rest at angle A: sin(θ/2) = k cd(√α t) with k = sin(A/2). */
export function swingFromRest(alpha, A, t) {
  const k = Math.sin(A / 2);
  const m = k * k;
  const r = Math.sqrt(alpha);
  const { sn, cn, dn } = jacobi(r * t, m);
  const s = (k * cn) / dn;
  return { x: 2 * Math.asin(s), v: (-2 * k * (1 - m) * r * sn) / (dn * dn * Math.sqrt(1 - s * s)) };
}

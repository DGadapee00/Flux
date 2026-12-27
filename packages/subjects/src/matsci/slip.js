/**
 * Slip and Schmid's law (EMA 3010, Defects).
 *
 * A single crystal pulled with stress σ along its axis slips when the shear stress resolved onto a
 * slip plane, along a slip direction in it, reaches the critical resolved shear stress τ_crss:
 *   τ_R = σ cos φ cos λ,
 * with φ the angle between the axis and the plane's normal and λ the angle between the axis and the
 * slip direction. Here the slip direction is turned by ψ within the plane from the steepest line
 * down it, so cos λ = sin φ cos ψ and the Schmid factor m = cos φ sin φ cos ψ, at most ½ at φ = 45°,
 * ψ = 0. The crystal yields at σ_y = τ_crss/m.
 *
 * The second route builds the stress tensor σ a⊗a, rotates it into the slip system's frame
 * (slip direction, its in-plane normal, plane normal) and reads off the shear component.
 */
const deg = Math.PI / 180;

/** The slip system's unit vectors for the axis along z. */
export function slipSystem(phi, psi) {
  const [sp, cp, ss, cs] = [Math.sin(phi * deg), Math.cos(phi * deg), Math.sin(psi * deg), Math.cos(psi * deg)];
  const n = [sp, 0, cp];
  const steep = [-cp, 0, sp]; // in the plane, as close to the axis as the plane allows
  const across = [0, 1, 0];
  const d = steep.map((v, i) => cs * v + ss * across[i]);
  return { n, d };
}

export function schmid({ phi, psi, sigma, tauC }) {
  const cosPhi = Math.cos(phi * deg);
  const cosLam = Math.sin(phi * deg) * Math.cos(psi * deg);
  const m = cosPhi * cosLam;
  const tau = sigma * m;

  // Second route: rotate σ a⊗a into the frame (d, n × d, n) and take the d-n shear component.
  const { n, d } = slipSystem(phi, psi);
  const t = [n[1] * d[2] - n[2] * d[1], n[2] * d[0] - n[0] * d[2], n[0] * d[1] - n[1] * d[0]];
  const Q = [d, t, n];
  const S = [[0, 0, 0], [0, 0, 0], [0, 0, sigma]];
  const QS = Q.map((row) => [0, 1, 2].map((j) => row[0] * S[0][j] + row[1] * S[1][j] + row[2] * S[2][j]));
  const rotated = QS.map((row) => Q.map((q) => row[0] * q[0] + row[1] * q[1] + row[2] * q[2]));
  const tauTensor = rotated[0][2];
  const sigmaN = rotated[2][2];

  const slips = tau >= tauC - 1e-12;
  const sigmaY = m > 1e-12 ? tauC / m : null;
  return { m, cosPhi, cosLam, lambda: Math.acos(cosLam) / deg, tau, tauTensor, sigmaN, slips, sigmaY, n, d, gap: Math.abs(tauTensor - tau) / Math.max(Math.abs(sigma) * 0.5, 1e-12) };
}

const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };

/** The twelve ways an FCC crystal can slip: four {1 1 1} planes, each with the three ⟨1 1 0⟩ directions that lie in it. */
export const FCC_SYSTEMS = [[1, 1, 1], [-1, 1, 1], [1, -1, 1], [1, 1, -1]].flatMap((plane, p) =>
  [[0, 1, -1], [1, 0, -1], [1, -1, 0], [0, 1, 1], [1, 0, 1], [1, 1, 0]].filter((d) => dot(d, plane) === 0).map((dir) => ({ p, plane, dir, n: unit(plane), d: unit(dir) })));

/** A pull seen from the crystal: `tilt` degrees away from [0 0 1], and `turn` degrees round it from [1 0 0]. */
export const pullIn = (tilt, turn) => [Math.sin(tilt * deg) * Math.cos(turn * deg), Math.sin(tilt * deg) * Math.sin(turn * deg), Math.cos(tilt * deg)];

/** Every system's Schmid factor for a pull along `a`, largest first, and how many share the largest. */
export function schmidAll(a) {
  const p = unit(a);
  const list = FCC_SYSTEMS.map((s) => ({ ...s, m: Math.abs(dot(p, s.n) * dot(p, s.d)) })).sort((u, v) => v.m - u.m);
  return { list, best: list[0], shared: list.filter((s) => s.m > list[0].m - 1e-9).length };
}

/** The second route: the largest shear any FCC system carries, from the stress tensor a⊗a turned into each one's frame. */
export function schmidAllByTensor(a) {
  const p = unit(a);
  const S = p.map((x) => p.map((y) => x * y));
  let most = 0;
  for (const { n, d } of FCC_SYSTEMS) {
    const t = [n[1] * d[2] - n[2] * d[1], n[2] * d[0] - n[0] * d[2], n[0] * d[1] - n[1] * d[0]];
    const Q = [d, t, n];
    const turned = Q.map((row) => Q.map((q) => row.reduce((s, r, i) => s + r * dot(S[i], q), 0)));
    most = Math.max(most, Math.abs(turned[0][2]));
  }
  return most;
}

/** The shear it would take to slide a whole plane at once, G/2π, for a sine-shaped push back from the next plane. */
export const idealShear = (G) => G / (2 * Math.PI);
/** The same by searching the sine for its steepest start: τ = τ_max sin(2πx/b) must begin as G x/a, here with a = b. */
export function idealShearNumeric(G) {
  let [lo, hi] = [0, G];
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if ((m * Math.sin(2 * Math.PI * 1e-6)) / 1e-6 < G) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

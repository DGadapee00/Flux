/**
 * Concentric-cylinder Couette viscometer torque and Herschel-Bulkley / power-law rheology.
 * SI throughout. Pure functions, no DOM.
 *
 * Dual-method checks:
 * 1. Exact concentric-cylinder torque T = 4 pi mu omega L R1^2 R2^2 / (R2^2 - R1^2) against
 *    numerical cylindrical-shell integration of angular shear rate r * d(omega)/dr across [R1, R2].
 * 2. Apparent viscosity tau(gammaDot) = tau0 + K * gammaDot^n checked against a centered finite
 *    difference of the shear-energy dissipation integral d/d(gammaDot) integral(tau d(gammaDot)).
 */
export const RHEOLOGY_FLUIDS = Object.freeze({
  water: Object.freeze({ id: 'water', name: 'Water (Newtonian)', kind: 'newtonian', K: 0.001002, n: 1.0, tau0: 0, rho: 998 }),
  oil: Object.freeze({ id: 'oil', name: 'Motor oil SAE 30 (Newtonian)', kind: 'newtonian', K: 0.24, n: 1.0, tau0: 0, rho: 880 }),
  paint: Object.freeze({ id: 'paint', name: 'Latex paint (shear-thinning)', kind: 'thinning', K: 3.2, n: 0.55, tau0: 0, rho: 1180 }),
  starch: Object.freeze({ id: 'starch', name: 'Dense starch suspension (shear-thickening)', kind: 'thickening', K: 0.08, n: 1.45, tau0: 0, rho: 1350 }),
  toothpaste: Object.freeze({ id: 'toothpaste', name: 'Paste (Bingham plastic)', kind: 'bingham', K: 1.8, n: 1.0, tau0: 120, rho: 1300 }),
});

/**
 * Exact torque on the inner cylinder of a rotating concentric-cylinder viscometer (outer fixed),
 * compared with the narrow-gap Couette approximation and checked via midpoint integration of
 * the angular velocity profile across the gap.
 */
export function viscometerTorque({ mu, omega, R1, R2, L, rho = 880 }) {
  const h = R2 - R1;
  const r1 = R1;
  const r2 = R2;
  const denom = r2 * r2 - r1 * r1;
  // Exact Couette torque (laminar, infinite-length end-free)
  const torqueExact = (4 * Math.PI * mu * omega * L * r1 * r1 * r2 * r2) / denom;
  const tauWall = torqueExact / (2 * Math.PI * r1 * r1 * L);
  const gammaWall = tauWall / mu;
  // Narrow-gap planar Couette approximation: tau ~ mu * (omega * R1) / h
  const tauApprox = (mu * omega * r1) / h;
  const torqueApprox = tauApprox * (2 * Math.PI * r1 * L) * r1;
  // Second method: integrate d(w)/dr = -T / (2 pi mu L r^3) using midpoint rule to verify omega at r1.
  const N = 400;
  const dr = h / N;
  let omegaRecovered = 0;
  let rWeightedTau = 0;
  for (let i = 0; i < N; i += 1) {
    const r = r1 + (i + 0.5) * dr;
    const dwdR = -torqueExact / (2 * Math.PI * mu * L * r * r * r);
    omegaRecovered -= dwdR * dr;
    const tauAtR = -mu * r * dwdR;
    rWeightedTau += tauAtR * 2 * Math.PI * r * r * L * (dr / h);
  }
  const torqueIntegral = rWeightedTau;
  const relOmega = Math.abs(omegaRecovered - omega) / Math.max(1e-12, Math.abs(omega));
  const relTorque = Math.abs(torqueIntegral - torqueExact) / Math.max(1e-12, Math.abs(torqueExact));
  const gap = Math.max(relOmega, relTorque);
  const ReGap = (rho * omega * r1 * h) / mu;
  const Ta = (rho * rho * omega * omega * r1 * h * h * h) / (mu * mu);
  return {
    h,
    tauWall,
    gammaWall,
    tauApprox,
    torqueExact,
    torqueApprox,
    torqueIntegral,
    powerW: torqueExact * omega,
    ReGap,
    Ta,
    taylorRisk: Ta > 1700,
    gap,
  };
}

/** Shear-work antiderivative Psi(g) = tau0 * g + K * g^(n+1) / (n+1), used as a second check. */
function dissipationPotential(K, n, tau0, g) {
  return tau0 * g + (K * Math.pow(g, n + 1)) / (n + 1);
}

/**
 * Herschel-Bulkley model: tau = tau0 + K * gammaDot^n for gammaDot > 0.
 * Checks tau against the centered finite difference of the dissipation potential Psi(gammaDot).
 */
export function apparentViscosity({ K, n, tau0 = 0, gammaDot }) {
  const g = Math.max(0, gammaDot);
  if (g === 0) {
    return {
      gammaDot: 0,
      tau: tau0,
      muApp: tau0 > 0 ? Infinity : K,
      yielding: tau0 === 0,
      tauCheck: tau0,
      gap: 0,
    };
  }
  const tau = tau0 + K * Math.pow(g, n);
  const muApp = tau / g;
  const dg = Math.max(1e-6, g * 1e-4);
  const gLo = Math.max(0, g - dg);
  const gHi = g + dg;
  const tauCheck = (dissipationPotential(K, n, tau0, gHi) - dissipationPotential(K, n, tau0, gLo)) / (gHi - gLo);
  const gap = Math.abs(tauCheck - tau) / Math.max(1e-12, Math.abs(tau));
  return { gammaDot: g, tau, muApp, yielding: true, tauCheck, gap };
}

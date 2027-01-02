/**
 * Open-channel hydraulics: specific energy E(y), critical depth y_c, Froude number,
 * Manning uniform flow, and Belanger hydraulic jump checked against specific force M1 = M2.
 * Pure functions, no DOM.
 */
const G = 9.80665;

/** Specific energy E = y + q^2 / (2 g y^2) for a rectangular channel with unit discharge q = Q/b. */
export function specificEnergy(y, q) {
  return y + (q * q) / (2 * G * y * y);
}

/** Specific force (momentum function per unit width) M = y^2/2 + q^2/(g y). */
export function specificForce(y, q) {
  return 0.5 * y * y + (q * q) / (G * y);
}

/** Compute open-channel state at depth y, plus Manning flow Q for channel width b, roughness n, slope S0. */
export function channelFlow({ q = 2.5, y = 0.6, b = 3, n = 0.014, slope = 0.002 }) {
  const V = q / y;
  const Fr = V / Math.sqrt(G * y);
  const yc = (q * q / G) ** (1 / 3);
  const Ec = 1.5 * yc;
  const E = specificEnergy(y, q);
  // Second method: bisect finite-difference dE/dy = 0 to locate critical depth ycNum independently.
  const dEdy = (yy) => (specificEnergy(yy + 1e-6, q) - specificEnergy(yy - 1e-6, q)) / 2e-6;
  let lo = 0.01;
  let hi = Math.max(5, yc * 3);
  for (let i = 0; i < 60; i += 1) {
    const mid = 0.5 * (lo + hi);
    if (dEdy(mid) < 0) lo = mid;
    else hi = mid;
  }
  const ycNum = 0.5 * (lo + hi);
  // Manning equation in SI units: Q = (1/n) A R_h^(2/3) S0^(1/2)
  const A = b * y;
  const P = b + 2 * y;
  const Rh = A / P;
  const Qmanning = (1 / n) * A * Rh ** (2 / 3) * Math.sqrt(Math.max(0, slope));
  const regime = Math.abs(Fr - 1) < 0.03 ? 'critical' : Fr > 1 ? 'supercritical' : 'subcritical';
  const gap = Math.abs(ycNum - yc) / Math.max(1e-9, yc);
  return { q, y, b, n, slope, V, Fr, yc, ycNum, Ec, E, Rh, Qmanning, regime, gap };
}

/**
 * Hydraulic jump downstream depth y2 from Belanger equation, cross-checked against specific force M1 = M2.
 * Returns { possible: false, y2: y1, dE: 0, gap: 0 } when Fr1 <= 1.
 */
export function hydraulicJump({ q = 2.5, y1 = 0.4 }) {
  const V1 = q / y1;
  const Fr1 = V1 / Math.sqrt(G * y1);
  if (Fr1 <= 1) {
    return {
      possible: false,
      y1,
      y2: y1,
      Fr1,
      Fr2: Fr1,
      E1: specificEnergy(y1, q),
      E2: specificEnergy(y1, q),
      dE: 0,
      M1: specificForce(y1, q),
      M2: specificForce(y1, q),
      gap: 0,
    };
  }
  const y2 = 0.5 * y1 * (Math.sqrt(1 + 8 * Fr1 * Fr1) - 1);
  const V2 = q / y2;
  const Fr2 = V2 / Math.sqrt(G * y2);
  const E1 = specificEnergy(y1, q);
  const E2 = specificEnergy(y2, q);
  const dE = E1 - E2;
  const M1 = specificForce(y1, q);
  const M2 = specificForce(y2, q);
  const gap = Math.abs(M2 - M1) / Math.max(1e-9, M1);
  return { possible: true, y1, y2, V1, V2, Fr1, Fr2, E1, E2, dE, M1, M2, gap };
}

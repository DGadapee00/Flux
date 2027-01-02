/**
 * Airfoil lift, induced drag, parasitic drag, stall, and circulation-integral cross-check.
 * Pure functions, no DOM.
 */
export const AIRFOIL_PROFILES = Object.freeze({
  symmetric: Object.freeze({ id: 'symmetric', name: 'Symmetric (NACA 0012)', a0Deg: 0, stallDeg: 15, CLmax: 1.45, CD0: 0.008 }),
  cambered: Object.freeze({ id: 'cambered', name: 'Cambered (NACA 2412)', a0Deg: -2.1, stallDeg: 15.5, CLmax: 1.62, CD0: 0.0095 }),
  flapped: Object.freeze({ id: 'flapped', name: 'Cambered + flap', a0Deg: -6.5, stallDeg: 13, CLmax: 2.15, CD0: 0.022 }),
});

/**
 * Compute lift, drag, L/D, circulation Γ, and numerical vortex-sheet circulation check.
 * Finite-wing lift slope: a = a_2d / (1 + a_2d / (π e AR)) with a_2d = 2π.
 */
export function airfoilPerformance({
  profile = 'cambered',
  alphaDeg = 6,
  V = 40,
  chord = 1.2,
  span = 10,
  rho = 1.225,
  oswald = 0.85,
}) {
  const pf = AIRFOIL_PROFILES[profile] || AIRFOIL_PROFILES.cambered;
  const AR = span / chord;
  const S = span * chord;
  const a2d = 2 * Math.PI;
  const slope = a2d / (1 + a2d / (Math.PI * oswald * AR));
  const effRad = ((alphaDeg - pf.a0Deg) * Math.PI) / 180;
  const stallRad = ((pf.stallDeg - pf.a0Deg) * Math.PI) / 180;
  const rawCL = slope * effRad;
  const stalled = alphaDeg > pf.stallDeg || alphaDeg < -pf.stallDeg;

  let CL = rawCL;
  let CDsep = 0;
  if (alphaDeg > pf.stallDeg) {
    const over = alphaDeg - pf.stallDeg;
    const peak = Math.min(pf.CLmax, slope * stallRad);
    CL = Math.max(0.35, peak * Math.exp(-0.075 * over));
    CDsep = 0.045 * over + 0.0025 * over * over;
  } else if (alphaDeg < -pf.stallDeg) {
    const over = -pf.stallDeg - alphaDeg;
    const peak = Math.max(-pf.CLmax, slope * (((-pf.stallDeg - pf.a0Deg) * Math.PI) / 180));
    CL = Math.min(-0.35, peak * Math.exp(-0.075 * over));
    CDsep = 0.045 * over + 0.0025 * over * over;
  } else {
    CL = Math.max(-pf.CLmax, Math.min(pf.CLmax, rawCL));
  }

  const CD0 = pf.CD0;
  const CDi = (CL * CL) / (Math.PI * oswald * AR);
  const CD = CD0 + CDi + CDsep;
  const q = 0.5 * rho * V * V;
  const lift = q * S * CL;
  const drag = q * S * CD;
  const gamma = 0.5 * V * chord * CL;

  // Second method: numerical Glauert vortex-sheet integration over chord theta in [0, pi]:
  // gamma(theta) = (2/pi) * Gamma * (1 + cos(theta)) / sin(theta); integral over x = c/2 (1 - cos theta) dx = c/2 sin(theta) dtheta
  const N = 200;
  const dTheta = Math.PI / N;
  let gammaInt = 0;
  for (let i = 0; i < N; i += 1) {
    const theta = (i + 0.5) * dTheta;
    const sheet = ((2 * gamma) / (Math.PI * chord)) * ((1 + Math.cos(theta)) / Math.sin(theta));
    const dx = 0.5 * chord * Math.sin(theta) * dTheta;
    gammaInt += sheet * dx;
  }
  const liftKJ = rho * V * gammaInt * span;
  const gap = Math.abs(liftKJ - lift) / Math.max(1e-6, Math.abs(lift) + 1);
  const LoverD = CD > 0 ? CL / CD : 0;

  return {
    profile: pf.id,
    profileName: pf.name,
    AR,
    S,
    slope,
    CL,
    CD0,
    CDi,
    CDsep,
    CD,
    lift,
    drag,
    liftKJ,
    gamma,
    LoverD,
    stalled,
    gap,
  };
}

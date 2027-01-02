/**
 * Pump curve vs pipe system curve with major (Darcy-Weisbach/Churchill) + minor (K_L) losses,
 * NPSHa cavitation check, and dual-method operating point solver (bisection vs secant/Newton).
 * Pure functions, no DOM.
 */
const G = 9.80665;

/** Smooth friction factor covering laminar (64/Re) through turbulent Colebrook (Churchill 1977). */
export function frictionFactor(Re, relRough) {
  if (Re <= 0) return 0;
  if (Re < 2300) return 64 / Re;
  const A = (-2.457 * Math.log((7 / Re) ** 0.9 + 0.27 * relRough)) ** 16;
  const B = (37530 / Re) ** 16;
  return 8 * ((8 / Re) ** 12 + 1 / (A + B) ** 1.5) ** (1 / 12);
}

/** Pump head curve H_p(Q) = H0 - Kpump * Q^2. */
export function pumpHead(Q, H0, Kpump) {
  return H0 - Kpump * Q * Q;
}

/** System head curve: static lift dz + major pipe friction + minor losses. */
export function systemHead(Q, { dz = 0, L = 100, D = 0.08, eps = 0.00015, KL = 4, rho = 998, mu = 0.001002 }) {
  const A = (Math.PI * D * D) / 4;
  const V = Q / A;
  const Re = (rho * Math.abs(V) * D) / mu;
  const f = Re > 0 ? frictionFactor(Re, eps / D) : 0;
  const vHead = (V * V) / (2 * G);
  const major = f * (L / D) * vHead;
  const minor = KL * vHead;
  return { V, Re, f, vHead, major, minor, total: dz + major + minor };
}

/**
 * Solve H_pump(Q) = H_system(Q) by bisection and cross-check with secant/Newton.
 * Returns { Q: 0, stalled: true, gap: 0, ... } if dz >= H0.
 */
export function operatingPoint({
  H0 = 36,
  Kpump = 45000,
  dz = 10,
  L = 120,
  D = 0.08,
  eps = 0.00015,
  KL = 6,
  rho = 998,
  mu = 0.001002,
  pAtm = 101325,
  pVap = 2340,
  zSuction = 2,
  hLossSuction = 0.8,
  eta = 0.72,
}) {
  const sys = { dz, L, D, eps, KL, rho, mu };
  const resid = (q) => pumpHead(q, H0, Kpump) - systemHead(q, sys).total;
  const NPSHa = (pAtm - pVap) / (rho * G) - zSuction - hLossSuction;

  if (dz >= H0 || H0 <= 0) {
    return {
      stalled: true,
      Q: 0,
      H: H0,
      V: 0,
      Re: 0,
      f: 0,
      major: 0,
      minor: 0,
      powerW: 0,
      brakePowerW: 0,
      NPSHa,
      cavitating: NPSHa < 3,
      gap: 0,
      Qnewton: 0,
    };
  }

  // Method 1: Bisection between 0 and shut-off Qmax = sqrt(H0 / Kpump)
  let lo = 0;
  let hi = Math.sqrt(Math.max(1e-6, H0 - dz) / Math.max(1e-9, Kpump));
  for (let i = 0; i < 80; i += 1) {
    const mid = 0.5 * (lo + hi);
    if (resid(mid) > 0) lo = mid;
    else hi = mid;
  }
  const Q = 0.5 * (lo + hi);

  // Method 2: Secant/Newton polish starting from 0.6 * hi_init
  let q0 = 0.4 * Math.sqrt(Math.max(1e-6, H0 - dz) / Math.max(1e-9, Kpump));
  let q1 = 0.75 * Math.sqrt(Math.max(1e-6, H0 - dz) / Math.max(1e-9, Kpump));
  for (let i = 0; i < 40; i += 1) {
    const r0 = resid(q0);
    const r1 = resid(q1);
    const denom = r1 - r0;
    if (Math.abs(denom) < 1e-14) break;
    const q2 = Math.max(0, Math.min(Math.sqrt(H0 / Kpump), q1 - (r1 * (q1 - q0)) / denom));
    q0 = q1;
    q1 = q2;
    if (Math.abs(r1) < 1e-10) break;
  }
  const Qnewton = q1;
  const s = systemHead(Q, sys);
  const H = pumpHead(Q, H0, Kpump);
  const powerW = rho * G * Q * H;
  const brakePowerW = powerW / Math.max(0.05, eta);
  const gap = Math.max(Math.abs(Qnewton - Q) / Math.max(1e-9, Q), Math.abs(H - s.total) / Math.max(1e-9, H));
  return {
    stalled: false,
    Q,
    Qnewton,
    H,
    V: s.V,
    Re: s.Re,
    f: s.f,
    major: s.major,
    minor: s.minor,
    powerW,
    brakePowerW,
    NPSHa,
    cavitating: NPSHa < 3,
    gap,
  };
}

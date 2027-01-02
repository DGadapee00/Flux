/**
 * Compressible 1D gas dynamics: isentropic area-Mach relations, choking at M = 1,
 * normal shocks (with Rankine-Hugoniot check), and converging-diverging nozzle regimes.
 * Pure functions, no DOM.
 */

/** Isentropic stagnation and area ratios for Mach number M and specific heat ratio gamma. */
export function isentropicRatios(M, gamma = 1.4) {
  const m = Math.max(1e-4, M);
  const tFactor = 1 + 0.5 * (gamma - 1) * m * m;
  const TOverT0 = 1 / tFactor;
  const pOverP0 = tFactor ** (-gamma / (gamma - 1));
  const rhoOverRho0 = tFactor ** (-1 / (gamma - 1));
  const exp = (gamma + 1) / (2 * (gamma - 1));
  const AoverAstar = (1 / m) * ((2 / (gamma + 1)) * tFactor) ** exp;
  return { M: m, TOverT0, pOverP0, rhoOverRho0, AoverAstar };
}

/** Solve Mach number M for a given area ratio A/A* on either 'subsonic' or 'supersonic' branch. */
export function machFromAreaRatio(areaRatio, branch = 'subsonic', gamma = 1.4) {
  if (areaRatio <= 1 + 1e-12) return 1;
  let lo = branch === 'supersonic' ? 1 : 1e-4;
  let hi = branch === 'supersonic' ? 12 : 1;
  for (let i = 0; i < 80; i += 1) {
    const mid = 0.5 * (lo + hi);
    const r = isentropicRatios(mid, gamma).AoverAstar;
    if (branch === 'supersonic') {
      if (r < areaRatio) lo = mid;
      else hi = mid;
    } else {
      if (r > areaRatio) lo = mid;
      else hi = mid;
    }
  }
  return 0.5 * (lo + hi);
}

/**
 * Normal shock relations for upstream Mach M1 > 1.
 * Cross-checks pressure jump against Rankine-Hugoniot relation using density ratio.
 */
export function normalShock(M1, gamma = 1.4) {
  if (M1 <= 1) {
    return { valid: false, M1, M2: M1, p2OverP1: 1, rho2OverRho1: 1, T2OverT1: 1, p02OverP01: 1, gap: 0 };
  }
  const m12 = M1 * M1;
  const gp1 = gamma + 1;
  const gm1 = gamma - 1;
  const M2 = Math.sqrt((1 + 0.5 * gm1 * m12) / (gamma * m12 - 0.5 * gm1));
  const p2OverP1 = 1 + (2 * gamma / gp1) * (m12 - 1);
  const rho2OverRho1 = (gp1 * m12) / (2 + gm1 * m12);
  const T2OverT1 = p2OverP1 / rho2OverRho1;
  const p02OverP01 =
    ((gp1 * m12) / (2 + gm1 * m12)) ** (gamma / gm1) *
    (gp1 / (2 * gamma * m12 - gm1)) ** (1 / gm1);

  // Second method: Rankine-Hugoniot p2/p1 = ((g+1)/(g-1) * rho2/rho1 - 1) / ((g+1)/(g-1) - rho2/rho1)
  const k = gp1 / gm1;
  const p2RH = (k * rho2OverRho1 - 1) / (k - rho2OverRho1);
  const gap = Math.abs(p2RH - p2OverP1) / Math.max(1e-9, p2OverP1);

  return { valid: true, M1, M2, p2OverP1, rho2OverRho1, T2OverT1, p02OverP01, gap };
}

/**
 * Determine converging-diverging nozzle flow regime given exit back-pressure ratio p_b/p_0
 * and exit-to-throat area ratio A_e/A_t.
 */
export function nozzleFlow({ backRatio = 0.45, areaExitRatio = 2.0, gamma = 1.4 }) {
  const Msub = machFromAreaRatio(areaExitRatio, 'subsonic', gamma);
  const Msup = machFromAreaRatio(areaExitRatio, 'supersonic', gamma);
  const pSubCrit = isentropicRatios(Msub, gamma).pOverP0;
  const pDesign = isentropicRatios(Msup, gamma).pOverP0;
  const shockExit = normalShock(Msup, gamma);
  const pExitShock = pDesign * shockExit.p2OverP1;

  if (backRatio >= pSubCrit) {
    // Subsonic throughout, unchoked: solve true Mthroat from A_t/A* = (A_e/A*) / (A_e/A_t).
    const pRatio = Math.min(0.9999, Math.max(pSubCrit, backRatio));
    const Me = Math.sqrt((2 / (gamma - 1)) * (pRatio ** (-(gamma - 1) / gamma) - 1));
    const AeOverAstar = isentropicRatios(Me, gamma).AoverAstar;
    const AtOverAstar = Math.max(1, AeOverAstar / areaExitRatio);
    const Mthroat = machFromAreaRatio(AtOverAstar, 'subsonic', gamma);
    const massRatio = AtOverAstar > 0 ? 1 / AtOverAstar : 1;
    // Second method: verify throat mass flux equals exit mass flux (rho * V * A).
    const flux = (M, A) => A * M * (1 + 0.5 * (gamma - 1) * M * M) ** (-(gamma + 1) / (2 * (gamma - 1)));
    const fT = flux(Mthroat, 1);
    const fE = flux(Me, areaExitRatio);
    return {
      regime: 'subsonic',
      choked: false,
      Mexit: Me,
      Mthroat,
      pSubCrit,
      pExitShock,
      pDesign,
      massRatio,
      p0Loss: 1,
      gap: Math.abs(fT - fE) / Math.max(1e-9, fE),
    };
  }
  if (backRatio > pExitShock) {
    // Choked at throat (A_t = A_1*), normal shock stands at upstream Mach M_s in [1, M_sup].
    // Bisect M_s so that exit static pressure after subsonic expansion from shock to A_e matches backRatio.
    const peAtShock = (Ms) => {
      const sh = normalShock(Ms, gamma);
      const AeOverA2star = areaExitRatio * sh.p02OverP01;
      const Me = machFromAreaRatio(Math.max(1, AeOverA2star), 'subsonic', gamma);
      const peOverP02 = isentropicRatios(Me, gamma).pOverP0;
      return { peOverP01: peOverP02 * sh.p02OverP01, Me, p0Loss: sh.p02OverP01, shockMach: Ms };
    };
    let lo = 1.0001;
    let hi = Msup;
    for (let i = 0; i < 80; i += 1) {
      const mid = 0.5 * (lo + hi);
      if (peAtShock(mid).peOverP01 > backRatio) lo = mid;
      else hi = mid;
    }
    const sol = peAtShock(0.5 * (lo + hi));
    return {
      regime: 'shock-inside',
      choked: true,
      Mexit: sol.Me,
      Mthroat: 1,
      shockMach: sol.shockMach,
      pSubCrit,
      pExitShock,
      pDesign,
      massRatio: 1,
      p0Loss: sol.p0Loss,
      gap: Math.abs(sol.peOverP01 - backRatio) / Math.max(1e-9, backRatio),
    };
  }
  // Overexpanded / design / underexpanded supersonic exit (choked)
  const Acheck = isentropicRatios(Msup, gamma).AoverAstar;
  const regime = backRatio < pDesign * 0.98 ? 'underexpanded' : backRatio > pDesign * 1.02 ? 'overexpanded' : 'design';
  return {
    regime,
    choked: true,
    Mexit: Msup,
    Mthroat: 1,
    pSubCrit,
    pExitShock,
    pDesign,
    massRatio: 1,
    p0Loss: 1,
    gap: Math.abs(Acheck - areaExitRatio) / areaExitRatio,
  };
}

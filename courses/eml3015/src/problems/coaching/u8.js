/** Unit 8 coaching: named numeric traps per numeric part. */
import { channelFlow, hydraulicJump, specificEnergy } from '@flux/subjects/mechanics/eml3015-channel.js';
import { isentropicRatios, normalShock } from '@flux/subjects/mechanics/eml3015-compressible.js';

const G = 9.80665;
const Q_OPT = { small: 2.0, mid: 2.5, large: 4.0 };
const Y_OPT = { shallow: 0.4, deep: 1.4 };
const QJ_OPT = { mod: 2.5, strong: 3.5 };
const Y1_OPT = { a: 0.4, b: 0.45 };
const S_OPT = { mild: 0.002, steep: 0.005 };
const E_OPT = { low: 1.2, mid: 1.5, high: 1.8 };
const T_OPT = { alt: 220, sea: 300 };
const T0_OPT = { cool: 300, hot: 500 };

export default {
  'u8.1.crit-depth': {
    traps: {
      yc: [
        [($) => (Q_OPT[$.qk] ** 2 / G), 'Take the cube root: y_c = (q²/g)^{1/3}.'],
        [($) => Math.sqrt(Q_OPT[$.qk] ** 2 / G), 'Use cube root (1/3 power), not square root.'],
      ],
      Ec: [
        [($) => (Q_OPT[$.qk] ** 2 / G) ** (1 / 3), 'E_c includes velocity head: E_c = 1.5 y_c.'],
        [($) => 2 * (Q_OPT[$.qk] ** 2 / G) ** (1 / 3), 'For rectangular channels, E_c = 1.5 y_c, not 2 y_c.'],
      ],
    },
  },
  'u8.2.froude-regime': {
    traps: {
      V: [
        [($) => $.q * Y_OPT[$.yk], 'Divide unit discharge by depth: V = q/y.'],
        [($) => Y_OPT[$.yk] / $.q, 'Velocity is q/y, not y/q.'],
      ],
      Fr: [
        [($) => ($.q / Y_OPT[$.yk]) / (G * Y_OPT[$.yk]), 'Take the square root of gy: Fr = V/√(gy).'],
        [($) => ($.q / Y_OPT[$.yk]) / Math.sqrt(2 * G * Y_OPT[$.yk]), 'Drop the 2: wave speed is √(gy).'],
      ],
    },
  },
  'u8.3.spec-energy': {
    traps: {
      E: [
        [($) => Y_OPT[$.yk] + ($.q * $.q) / (G * Y_OPT[$.yk] ** 2), 'Divide velocity head by 2g, not g.'],
        [($) => ($.q * $.q) / (2 * G * Y_OPT[$.yk] ** 2), 'Add flow depth y to the velocity head V²/(2g).'],
      ],
      excess: [
        [($) => specificEnergy(Y_OPT[$.yk], $.q), 'Subtract E_c = 1.5 y_c to find excess energy.'],
        [($) => specificEnergy(Y_OPT[$.yk], $.q) - ($.q * $.q / G) ** (1 / 3), 'Subtract E_c = 1.5 y_c, not y_c alone.'],
      ],
    },
  },
  'u8.4.hydraulic-jump': {
    traps: {
      y2: [
        [($) => 0.5 * Y1_OPT[$.yk] * Math.sqrt(1 + 8 * ((QJ_OPT[$.qk] / Y1_OPT[$.yk]) ** 2 / (G * Y1_OPT[$.yk]))), 'Subtract 1 inside Belanger: ½y₁(√(1+8Fr₁²) − 1).'],
        [($) => Y1_OPT[$.yk] * (Math.sqrt(1 + 8 * ((QJ_OPT[$.qk] / Y1_OPT[$.yk]) ** 2 / (G * Y1_OPT[$.yk]))) - 1), 'Include the leading ½ in the Belanger equation.'],
      ],
      dE: [
        [($) => hydraulicJump({ q: QJ_OPT[$.qk], y1: Y1_OPT[$.yk] }).E2, 'Subtract E₂ from E₁ to get head loss ΔE, rather than reporting E₂.'],
        [($) => hydraulicJump({ q: QJ_OPT[$.qk], y1: Y1_OPT[$.yk] }).E1, 'Subtract downstream energy E₂ from upstream energy E₁.'],
      ],
    },
  },
  'u8.5.manning-q': {
    traps: {
      Rh: [
        [($) => $.y, 'Hydraulic radius is A/P = by/(b+2y), smaller than depth y.'],
        [($) => (3 * $.y) / (3 + $.y), 'Both vertical walls are wetted: P = b + 2y.'],
      ],
      Q: [
        [($) => (1 / 0.014) * (3 * $.y) * ((3 * $.y) / (3 + 2 * $.y)) ** (2 / 3) * S_OPT[$.sk], 'Take the square root of bed slope: S₀^{1/2}.'],
        [($) => (1 / 0.014) * (3 * $.y) * Math.sqrt(S_OPT[$.sk]), 'Include hydraulic radius factor R_h^{2/3}.'],
      ],
    },
  },
  'u8.9.jump-power-loss': {
    traps: {
      dE: [
        [($) => hydraulicJump({ q: QJ_OPT[$.qk], y1: 0.4 }).E2, 'Subtract E₂ from E₁ to get head loss ΔE, rather than reporting E₂.'],
        [($) => hydraulicJump({ q: QJ_OPT[$.qk], y1: 0.4 }).E1, 'Subtract downstream energy E₂ from upstream energy E₁.'],
      ],
      P: [
        [($) => (998 * G * QJ_OPT[$.qk] * hydraulicJump({ q: QJ_OPT[$.qk], y1: 0.4 }).dE) / 1000, 'Multiply unit discharge q by channel width b to get total Q.'],
        [($) => 998 * G * (QJ_OPT[$.qk] * $.b) * hydraulicJump({ q: QJ_OPT[$.qk], y1: 0.4 }).dE, 'Divide by 1000 to convert W to kW.'],
      ],
    },
  },
  'u8.10.weir-q': {
    traps: {
      yc: [
        [($) => E_OPT[$.ek], 'At critical flow E_c = 1.5 y_c, so y_c = (2/3) E_c.'],
        [($) => 0.5 * E_OPT[$.ek], 'Use y_c = (2/3) E_c, not half.'],
      ],
      q: [
        [($) => Math.sqrt(G * E_OPT[$.ek] ** 3), 'Use critical depth y_c = (2/3) E_c, not E_c.'],
        [($) => Math.sqrt(2 * G * ((2 / 3) * E_OPT[$.ek]) ** 3), 'At critical flow V_c = √(gy_c), without the 2.'],
      ],
    },
  },
  'u8.11.mach-speed': {
    traps: {
      a: [
        [($) => Math.sqrt(287 * T_OPT[$.tk]), 'Include specific heat ratio γ = 1.4 inside √(γRT).'],
        [($) => 1.4 * 287 * T_OPT[$.tk], 'Take the square root to get speed of sound a.'],
      ],
      M: [
        [($) => Math.sqrt(1.4 * 287 * T_OPT[$.tk]) / $.V, 'Mach number is V/a, not a/V.'],
        [($) => $.V / Math.sqrt(287 * T_OPT[$.tk]), 'Use a = √(γRT) with γ = 1.4.'],
      ],
    },
  },
  'u8.12.crit-ratios': {
    traps: {
      Ts: [
        [($) => T0_OPT[$.t0k] * 0.52828, '0.5283 is the pressure ratio p*/p₀; use 0.8333 for T*/T₀.'],
        [($) => T0_OPT[$.t0k] / 0.83333, 'Temperature drops as gas accelerates: T* < T₀.'],
      ],
      ps: [
        [($) => $.p0 * 0.83333, '0.8333 is T*/T₀; use 0.5283 for pressure ratio p*/p₀.'],
        [($) => $.p0 * 0.63394, '0.6339 is density ratio ρ*/ρ₀; use 0.5283 for p*/p₀.'],
      ],
    },
  },
  'u8.13.isentropic-area': {
    traps: {
      pRatio: [
        [($) => isentropicRatios($.M, 1.4).TOverT0, 'Pressure ratio uses exponent −3.5, not −1 (temperature).'],
        [($) => isentropicRatios($.M, 1.4).rhoOverRho0, 'That is density ratio ρ/ρ₀; pressure uses exponent −γ/(γ−1) = −3.5.'],
      ],
      areaRatio: [
        [($) => 1 / isentropicRatios($.M, 1.4).AoverAstar, 'Compute A/A* (always ≥ 1), not A*/A.'],
        [($) => ((1 + 0.2 * $.M * $.M) / 1.2) ** 3, 'Remember the leading 1/M factor in A/A*.'],
      ],
    },
  },
  'u8.14.normal-shock': {
    traps: {
      M2: [
        [($) => normalShock($.M1, 1.4).M2 ** 2, 'Take the square root to get M₂.'],
        [($) => 1 / $.M1, 'M₂ is not simply 1/M₁; use the normal shock formula.'],
      ],
      pRatio: [
        [($) => 1 + (2 / 2.4) * ($.M1 * $.M1 - 1), 'Include γ = 1.4 in the numerator: 2γ/(γ+1).'],
        [($) => (2 * 1.4 / 2.4) * ($.M1 * $.M1 - 1), 'Add 1: p₂/p₁ = 1 + (2γ/(γ+1))(M₁² − 1).'],
      ],
    },
  },
  'u8.15.shock-loss': {
    traps: {
      ratio: [
        [($) => 1, 'Stagnation pressure drops permanently across a normal shock.'],
        [($) => 1 / normalShock($.M1, 1.4).p02OverP01, 'p₀₂/p₀₁ must be less than 1.'],
      ],
      p02: [
        [($) => $.p01, 'Stagnation pressure decreases across a shock: p₀₂ < p₀₁.'],
        [($) => $.p01 * normalShock($.M1, 1.4).p2OverP1, 'Multiply by stagnation ratio p₀₂/p₀₁, not static ratio p₂/p₁.'],
      ],
    },
  },
  'u8.19.stagnation-temp': {
    traps: {
      T0: [
        [($) => $.T / (1 + 0.2 * $.M * $.M), 'Stagnation temperature is higher than static: multiply by (1 + 0.2 M²).'],
        [($) => $.T * (1 + 0.4 * $.M * $.M), 'Use (γ−1)/2 = 0.2, not 0.4.'],
      ],
      p0: [
        [($) => 100 * (1 + 0.2 * $.M * $.M), 'Raise (1 + 0.2 M²) to the power γ/(γ−1) = 3.5.'],
        [($) => 100 * (1 + 0.2 * $.M * $.M) ** 2.5, 'Exponent for pressure is γ/(γ−1) = 3.5, not 2.5.'],
      ],
    },
  },
};

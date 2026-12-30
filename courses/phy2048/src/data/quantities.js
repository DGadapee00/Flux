/**
 * What the symbols in each lab mean, and what they are measured in. The base-SI column is computed
 * from `unit` by the same parser that checks symbolic answers, so it cannot drift from the grader.
 */
import { parseUnit } from '@flux/subjects/mechanics/units.js';

export const QUANTITIES = {
  x: { sym: 'x', name: 'Position', unit: 'm', unitName: 'meter', from: 'x = x_0 + v_0 t + \\tfrac12 a t^2' },
  v: { sym: 'v', name: 'Speed or velocity', unit: 'm/s', unitName: '', from: 'v = \\dfrac{dx}{dt}' },
  a: { sym: 'a', name: 'Acceleration', unit: 'm/s^2', unitName: '', from: 'a = \\dfrac{dv}{dt}' },
  t: { sym: 't', name: 'Time', unit: 's', unitName: 'second', from: '' },
  m: { sym: 'm', name: 'Mass', unit: 'kg', unitName: 'kilogram', from: '' },
  g: { sym: 'g', name: 'Free-fall acceleration', unit: 'm/s^2', unitName: '', equals: '9.81', from: 'g = 9.81\\ \\mathrm{m/s^2}', constant: true },
  F: { sym: 'F', name: 'Force', unit: 'N', unitName: 'newton', equals: 'kg·m/s²', from: '\\sum \\vec F = m\\vec a' },
  N: { sym: 'N', name: 'Normal force', unit: 'N', unitName: 'newton', equals: '', from: 'N = mg\\cos\\theta' },
  mu: { sym: '\\mu', name: 'Coefficient of friction', unit: '', unitName: '', from: 'f = \\mu N' },
  theta: { sym: '\\theta', name: 'Angle', unit: 'rad', unitName: 'radian', from: '' },
  R: { sym: 'R', name: 'Range', unit: 'm', unitName: 'meter', from: 'R = \\dfrac{v_0^2 \\sin 2\\theta}{g}' },
  U: { sym: 'U', name: 'Potential energy', unit: 'J', unitName: 'joule', equals: 'N·m', from: 'U = mgh' },
  K: { sym: 'K', name: 'Kinetic energy', unit: 'J', unitName: 'joule', equals: 'N·m', from: 'K = \\tfrac12 m v^2' },
  p: { sym: 'p', name: 'Momentum', unit: 'kg*m/s', unitName: '', equals: 'N·s', from: '\\vec p = m\\vec v' },
  L: { sym: 'L', name: 'Angular momentum', unit: 'kg*m^2/s', unitName: '', equals: 'N·m·s', from: '\\vec L = \\vec r \\times \\vec p' },
  e: { sym: 'e', name: 'Restitution', unit: '', unitName: '', from: 'e = \\dfrac{v_{2}-v_{1}}{u_{1}-u_{2}}' },
  tau: { sym: '\\tau', name: 'Torque', unit: 'N*m', unitName: '', from: '\\tau = rF\\sin\\phi' },
  I: { sym: 'I', name: 'Moment of inertia', unit: 'kg*m^2', unitName: '', from: 'I = \\sum m_i r_i^2' },
  alpha: { sym: '\\alpha', name: 'Angular acceleration', unit: 'rad/s^2', unitName: '', from: '\\alpha = \\dfrac{\\tau}{I}' },
  r: { sym: 'r', name: 'Radius', unit: 'm', unitName: 'meter', from: '' },
  omega: { sym: '\\omega', name: 'Angular speed', unit: 'rad/s', unitName: '', from: '\\omega = \\dfrac{v}{r} = \\dfrac{2\\pi}{T}' },
  T: { sym: 'T', name: 'Period, one lap', unit: 's', unitName: 'second', from: 'T = \\dfrac{2\\pi r}{v}' },
  ac: { sym: 'a_c', name: 'Centripetal acceleration', unit: 'm/s^2', unitName: '', from: 'a_c = \\dfrac{v^2}{r} = \\omega^2 r' },
  aT: { sym: 'a_T', name: 'Tangential acceleration', unit: 'm/s^2', unitName: '', from: 'a_T = \\dfrac{dv}{dt}' },
  tension: { sym: 'T', name: 'Tension', unit: 'N', unitName: 'newton', equals: 'kg·m/s²', from: 'T - m_1 g = m_1 a' },
  f: { sym: 'f', name: 'Friction force', unit: 'N', unitName: 'newton', equals: 'kg·m/s²', from: 'f \\le \\mu N' },
  FD: { sym: 'F_D', name: 'Drag force', unit: 'N', unitName: 'newton', equals: 'kg·m/s²', from: 'F_D = \\tfrac12 \\rho C A v^2' },
  b: { sym: 'b', name: 'Linear drag constant', unit: 'kg/s', unitName: '', from: 'F_D = bv' },
  rho: { sym: '\\rho', name: 'Density of the air', unit: 'kg/m^3', unitName: '', from: '' },
  C: { sym: 'C', name: 'Drag coefficient', unit: '', unitName: '', from: 'F_D = \\tfrac12 \\rho C A v^2' },
  A: { sym: 'A', name: 'Area facing the flow', unit: 'm^2', unitName: '', from: '' },
  vt: { sym: 'v_t', name: 'Terminal speed', unit: 'm/s', unitName: '', from: 'v_t = \\sqrt{2mg/\\rho C A}' },
  W: { sym: 'W', name: 'Work', unit: 'J', unitName: 'joule', equals: 'N·m', from: 'W = \\int \\vec F\\cdot d\\vec r' },
  k: { sym: 'k', name: 'Spring constant', unit: 'N/m', unitName: '', from: 'F = -kx' },
  P: { sym: 'P', name: 'Power', unit: 'W', unitName: 'watt', equals: 'J/s', from: 'P = \\vec F\\cdot\\vec v' },
  vrel: { sym: '\\vec v_{PG}', name: 'Velocity over the ground', unit: 'm/s', unitName: '', from: '\\vec v_{PG} = \\vec v_{PF} + \\vec v_{FG}' },
  sigma: { sym: '\\sigma', name: 'Stress', unit: 'Pa', unitName: 'pascal', equals: 'N/m²', from: '\\sigma = F/A' },
  eps: { sym: '\\varepsilon', name: 'Strain', unit: '', unitName: '', from: '\\varepsilon = \\Delta L/L_0' },
  Y: { sym: 'Y', name: "Young's modulus", unit: 'Pa', unitName: 'pascal', equals: 'N/m²', from: '\\sigma = Y\\varepsilon' },
  rhoL: { sym: '\\rho', name: 'Fluid density', unit: 'kg/m^3', unitName: '', from: 'p = \\rho g h' },
  press: { sym: 'p', name: 'Pressure', unit: 'Pa', unitName: 'pascal', equals: 'N/m²', from: 'p = F/A' },
  depth: { sym: 'h', name: 'Depth', unit: 'm', unitName: 'meter', from: 'p = \\rho g h' },
  Qflow: { sym: 'Q', name: 'Volume flow', unit: 'm^3/s', unitName: '', from: 'Q = A v' },
  freq: { sym: 'f', name: 'Frequency', unit: 'Hz', unitName: 'hertz', from: 'f = 1/T' },
  amp: { sym: 'A', name: 'Amplitude', unit: 'm', unitName: 'meter', from: 'x = A\\cos(\\omega t)' },
  lambda: { sym: '\\lambda', name: 'Wavelength', unit: 'm', unitName: 'meter', from: 'v = f\\lambda' },
  muS: { sym: '\\mu', name: 'Mass per length', unit: 'kg/m', unitName: '', from: 'v = \\sqrt{F/\\mu}' },
  len: { sym: 'L', name: 'Length', unit: 'm', unitName: 'meter', from: 'f = v/(2L)' },
  intens: { sym: 'I', name: 'Intensity', unit: 'W/m^2', unitName: '', from: 'I = P/(4\\pi r^{2})' },
  beta: { sym: '\\beta', name: 'Sound level', unit: '', unitName: 'decibel', from: '\\beta = 10\\log_{10}(I/I_0)' },
};

export const LAB_UNITS = {
  projectile: ['v', 'theta', 'x', 't', 'R', 'g'],
  'circular-motion': ['r', 'v', 'omega', 'T', 'ac', 'aT'],
  'relative-motion': ['vrel', 'theta', 't', 'x'],
  'wind-triangle': ['vrel', 'theta', 't'],
  incline: ['m', 'theta', 'mu', 'F', 'N', 'f', 'a', 'g'],
  atwood: ['m', 'g', 'tension', 'a', 'mu', 'f'],
  'banked-curve': ['m', 'v', 'r', 'theta', 'N', 'f', 'mu'],
  drag: ['m', 'v', 'FD', 'b', 'C', 'A', 'rho', 'vt'],
  'elevator-scale': ['m', 'N', 'a', 'g'],
  'work-energy': ['m', 'theta', 'mu', 'F', 'N', 'W', 'K', 'v'],
  'work-path': ['F', 'k', 'W', 'x'],
  track: ['m', 'x', 'U', 'K', 'v', 'g', 'mu'],
  'energy-diagram': ['x', 'U', 'K', 'F', 'T'],
  'automotive-power': ['m', 'v', 'P', 'FD', 'C', 'A', 'rho'],
  impulse: ['m', 'v', 'F', 'p'],
  collide: ['m', 'v', 'p', 'e', 'K'],
  'collide-2d': ['m', 'v', 'p', 'e', 'K'],
  'center-of-mass': ['m', 'x'],
  rocket: ['m', 'v', 'F', 'a'],
  'crumple-zone': ['m', 'v', 'F', 'K'],
  'crash-reconstruction': ['m', 'v', 'mu', 'x', 'K'],
  rotor: ['tau', 'I', 'alpha', 'omega', 'aT', 'ac'],
  inertia: ['I', 'm', 'r'],
  'massive-pulley': ['m', 'a', 'tension', 'I', 'alpha'],
  'helicopter-rotor': ['I', 'omega', 'K', 'v'],
  rolling: ['a', 'v', 'alpha', 'f', 'mu'],
  'particle-l': ['L', 'tau', 'm', 'v', 'p'],
  spinner: ['I', 'omega', 'L', 'K'],
  gyro: ['omega', 'L', 'tau', 'm', 'g'],
  'rover-wheel': ['v', 'K', 'I', 'm', 'g'],
  beam: ['F', 'm', 'g'],
  ladder: ['F', 'N', 'f', 'mu'],
  'car-balance': ['F', 'm', 'x'],
  'stress-strain': ['F', 'sigma', 'eps', 'Y'],
  orbit: ['v', 'T', 'g', 'r', 'm', 'K', 'U'],
  kepler: ['T', 'r', 'L', 'm'],
  'pressure-depth': ['press', 'F', 'rhoL', 'depth'],
  buoyancy: ['F', 'rhoL', 'm', 'g'],
  bernoulli: ['press', 'v', 'Qflow', 'rhoL', 'depth'],
  'brake-hydraulics': ['F', 'press', 'A'],
  'spring-mass': ['m', 'k', 'T', 'omega', 'amp', 'v', 'x'],
  pendulum: ['T', 'g', 'omega', 'theta'],
  resonance: ['m', 'k', 'b', 'omega', 'amp', 'F'],
  'skyscraper-damper': ['freq', 'T', 'm', 'I', 'g'],
  'traveling-wave': ['v', 'freq', 'T', 'amp', 'tension', 'muS', 'P'],
  superposition: ['amp', 'lambda', 'v', 'T', 'freq'],
  'standing-wave': ['v', 'freq', 'len', 'tension', 'muS', 'P'],
  'guitar-string': ['v', 'freq', 'len', 'tension', 'muS'],
  intensity: ['intens', 'beta', 'P', 'r'],
  'pipe-modes': ['v', 'freq', 'len', 'T'],
  doppler: ['freq', 'v', 'theta'],
};

const BASE = ['kg', 'm', 's', 'A'];
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const sup = (n) => String(n).split('').map((ch) => SUP[ch] ?? ch).join('');

/** Always expand to base SI. */
export function baseUnits(unit) {
  if (!unit) return 'dimensionless';
  let dim;
  try {
    dim = parseUnit(unit);
  } catch {
    return '';
  }
  const parts = dim.map((e, i) => (e === 0 ? null : e === 1 ? BASE[i] : BASE[i] + sup(e))).filter(Boolean);
  return parts.length ? parts.join('·') : 'dimensionless';
}

const pretty = (u) => String(u).replace(/\*/g, '·').replace(/\^2/g, '²').replace(/\^3/g, '³');
const normalise = (u) => String(u).replace(/\s+/g, '').replace(/\*/g, '·').replace(/\^2/g, '²').replace(/\^3/g, '³');

/** The quantities for a lab, resolved and ready to render. */
export function unitsForLab(labId) {
  return (LAB_UNITS[labId] || []).map((id) => {
    const qty = QUANTITIES[id];
    const base = baseUnits(qty.unit);
    const same = base === normalise(qty.unit);
    const none = base === 'dimensionless';
    const unit = qty.unit ? pretty(qty.unit) : 'no unit';
    return {
      id,
      ...qty,
      unit,
      base: same || none ? '' : base,
      equals: qty.equals && pretty(qty.equals) !== unit ? qty.equals : '',
    };
  });
}

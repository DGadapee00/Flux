/** Unit 3 worked examples linked to Nozzle, Continuity, Transport, and Vane labs. */
const nozzle = (xf, ramp = 0) => (s) => Object.assign(s, { u0: 1, L: 0.5, CR: 4, ramp, xf });

export default {
  s1: [
    { tag: 'a particle leaving the nozzle', lab: 'nozzle', scenario: 'steady', setup: nozzle(1), read: (c) => ({ u: [c.u, 4], accel: [c.accel, 96], T: [c.T, 0.313] }) },
    { tag: 'ramping inflow in the nozzle', lab: 'nozzle', scenario: 'ramp', setup: nozzle(1, 0.4), read: (c) => ({ u: [c.u, 4.47], local: [c.local, 1.6], accel: [c.accel, 121.6] }) },
  ],
  s2: [
    { tag: 'air squeezed by a piston', lab: 'continuity', scenario: 'piston', read: (c) => ({ in: [c.in, 0.468], out: [c.out, 0.252], net: [c.net, -0.216], rate: [c.dRhoDt, 2.4] }) },
    { tag: 'air expanding as it heats', lab: 'continuity', scenario: 'heated', read: (c) => ({ net: [c.net, 0.108], rate: [c.dRhoDt, -1.2] }) },
  ],
  s3: [
    { tag: 'a steady nozzle box', lab: 'transport', scenario: 'nozzle', read: (c) => ({ uIn: [c.uIn, 0.696], uOut: [c.uOut, 0.941], F: [c.sysRate, 2.46] }) },
    { tag: 'a surging nozzle', lab: 'transport', scenario: 'both', read: (c) => ({ store: [c.boxRate, 2.5], flux: [c.outflow, 5.52], F: [c.sysRate, 8.02] }) },
  ],
  s4: [
    { tag: 'a fixed 180° turning vane', lab: 'vane', scenario: 'fixed180', read: (c) => ({ 'mdot (kg/s)': [c.mdot, 6.27], 'Fx (N)': [c.Fx, 250.8] }) },
    { tag: 'peak power on a moving vane', lab: 'vane', scenario: 'fixed180', setup(s) { s.u = 1 / 3; }, read: (c) => ({ 'Fx (N)': [c.Fx, 111.5], 'P (W)': [c.power, 743.2] }) },
  ],
};

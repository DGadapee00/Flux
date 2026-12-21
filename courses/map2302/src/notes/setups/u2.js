/** Each example opens in the lab that shows its situation and runs up to the time in the question.
 * Method examples are bare equations for exam practice. They open a lab only where one shows them. */
const mount = { m: 64, c: 320, k: 40000, F: 80, w: 30, x0: 0, v0: 0, t: 0.5 };
const at = (tag, lab, scenario, values, read) => ({ tag, lab, scenario, setup: (s) => Object.assign(s, structuredClone(values)), read });
export default {
  s1: [at('A mass pulled and pushed', 'oscillator', 'none', { m: 2, c: 0, k: 50, x0: 0.06, v0: 0.4, t: 0.3 }, (c) => ({ x: [100 * c.x, 8.40438], v: [100 * c.v, -27.0954] }))],
  s2: [
    at('The door that creeps shut', 'oscillator', 'over', { m: 20, c: 160, k: 80, x0: 1, v0: 0, t: 1 }, (c) => ({ x: [c.x, 0.63036] })),
    at('Measuring damping from a ring-down', 'oscillator', 'under', { m: 3, c: 2.07944, k: 740.58, x0: 0.008, v0: 0, t: 4 }, (c) => ({ x: [c.x, 0.002], energy: [c.energy, 0.00148116] })),
  ],
  s3: [at('Resonance at a repeated root', 'resonance', 'exponential', { m: 1, c: 2, k: 1, F: 1, w: -1, t: 2 }, (c) => ({ x: [c.x, 0.270671] }))],
  s4: [at('A washing machine at one speed', 'resonance', 'damped', mount, (c) => ({ amplitude: [c.amplitude, 0.00399043], lag: [c.phase, 2.64225], x: [c.x, 0.00497123] }))],
  s5: [at('The second derivative reaches the constant equation', 'resonance', 'polynomial', { t: 1 }, (c) => ({ x: [c.x, 1.25], constant: [c.C, 0.5] }))],
  s6: [at('Twice the unbalance', 'resonance', 'damped', { ...mount, F: 160 }, (c) => ({ x: [c.x, 0.00994246] }))],
  s7: [at('The mount with its damper gone', 'resonance', 'pure', { ...mount, c: 0, w: 25, t: 0.75 }, (c) => ({ x: [c.x, -0.00186359] }))],
  s8: [
    at('A real spring with a chosen body mass', 'suspension', 'bump', { m: 300, c: 2000, B: 0.05, duration: 0.4, t: 0.8 }, (c) => ({ x: [c.x, 0.0122190], zeta: [c.zeta, 0.251885] })),
    { tag: 'Road motion can be amplified', lab: 'suspension', scenario: 'washboard', setup: (s) => Object.assign(s, { w: Math.sqrt(s.k / s.m), t: 1 }), read: (c, s) => ({ gain: [c.amplitude / s.B, 2.22269], x: [c.x, 0.0391913] }) },
  ],
  s9: [at('Charged capacitor, zero initial current', 'rlc', 'ring', { L: 0.1, R: 40, C: 1e-5, V: 0, x0: 5e-5, v0: 0, t: 0.004 }, (c) => ({ q: [c.q, -0.0000192271], I: [c.I, 0.0160867], energy: [c.energy, 0.0000314231] }))],
  s11: [
    at('Forcing by sec t', 'resonance', 'secant', { t: 1.2 }, (c) => ({ y: [c.y, 0.750609] })),
    at('A repeated root and e^t/t', 'resonance', 'repeated', { t: 2 }, (c) => ({ y: [c.y, 2.85435] })),
    at('The mount under a recorded force', 'resonance', 'record', { samples: [100, 300, 200, 0, 0, 0, 0, 0, 0, 0, 0, 0], t: 0.1 }, (c) => ({ pushes: [c.pushes, 0.0073636], x: [c.x, 0.00693996] })),
  ],
  s12: [
    at('Stress in a pipe under pressure', 'cauchy-euler', 'stress', { r: 0.04 }, (c) => ({ hoop: [c.hoop / 1e6, 66.6667], u: [c.u, 0.0157333e-3] })),
    at('Temperature through a pipe wall', 'cauchy-euler', 'heat', { r: 0.06 }, (c) => ({ T: [c.T, 159.609], C: [c.C2, -346.247] })),
  ],
  s13: [
    at('A rail under a wheel', 'higher-order', 'wheel', {}, (c) => ({ sink: [c.sink, 0.00139755], beta: [c.beta, 1.11803], lift: [c.lift, 0.0000603932] })),
    at('A loaded beam', 'higher-order', 'beam', {}, (c) => ({ tip: [c.tip, 0.010125], moment: [c.wallMoment, 9000] })),
  ],
};

const at = (tag, lab, scenario, values, read) => ({ tag, lab, scenario, setup: (s) => Object.assign(s, values), read });
export default {
  s1: [
    at('The frequencies inside a motor drive', 'fourier', 'square', { t: 0.005 }, (c) => ({ sum: [c.sum, 25.5133] })),
    at('A sawtooth', 'fourier', 'saw', { t: Math.PI / 2 }, (c) => ({ sum: [c.sum, 0.551737] })),
  ],
  s2: [at('The current is smoother than the voltage', 'fourier', 'triangle', { t: 0.004 }, (c) => ({ sum: [c.sum, 0.800251] }))],
  s3: [at('A slow shake that finds the resonance', 'fourier', 'periodic', {}, (c) => ({ third: [c.leaderSize, 0.0042158], first: [c.first, 0.0028605] }))],
  s4: [at('One tap with a hammer', 'laplace', 'impulse', { t: 0.2 }, (c) => ({ x: [c.x, 0], v: [c.v, 0.25] }))],
  s5: [at('Putting a load on the mount', 'laplace', 'step', { t: 0.326297 }, (c) => ({ x: [c.x, 0.0172925], still: [c.still, 0.01] }))],
  s6: [at('A probe that is always late', 'convolution', 'pulse', { t: 10 }, (c) => ({ y: [c.y, 18.8478], peak: [c.peak, 31.0748] }))],
  s7: [at('A heater that comes on late', 'laplace', 'heater', { on: 200, period: 200, t: 35, long: 70 }, (c) => ({ y: [c.x, 42.8097], still: [c.still, 60] }))],
  s8: [at('Two poles with opposite residues', 'laplace', 'moving', { m: 1, c: 4, k: 3, x0: 0, v0: 1, F: 0, t: 1 }, (c) => ({ x: [c.x, 0.159046] }))],
  s9: [
    at('Delayed input does not delay existing motion', 'laplace', 'moving', { m: 1, c: 1, k: 4, x0: 1, v0: 0, F: 1, delay: 1, t: 0.5 }, (c) => ({ x: [c.x, 0.607055], v: [c.v, -1.32538] })),
    at('Starting a motor, then loading it', 'laplace', 'motor', { t: 3 }, (c) => ({ w: [c.x, 106.395], still: [c.still, 100] })),
  ],
  s10: [at('A critically damped pulse', 'laplace', 'pulse', { m: 1, c: 2, k: 1, F: 1, delay: 0.5, duration: 1, t: 2 }, (c) => ({ x: [c.x, 0.351971] }))],
  s11: [at('Sharp tuning is slow tuning', 'radio-tuner', 'tuned', {}, (c) => ({ Q: [c.Q, 20], time: [c.tau, 0.000106103], other: [c.there, 4.6066] }))],
  s13: [at('A heater on a timer', 'laplace', 'heater', { delay: 0, t: 100 }, (c) => ({ high: [c.high, 37.3476], low: [c.low, 22.6524] }))],
};

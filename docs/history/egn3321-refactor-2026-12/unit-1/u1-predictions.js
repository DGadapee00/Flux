/**
 * Predict first, two or three prompts per lab. `expect` is what the lab's own
 * recompute says after `apply`, checked by labs-check. The panel grades the
 * same way.
 */

const speed = (id, label, get) => ({ id, label, get });

export const PREDICTIONS = {
  rectilinear: [
    {
      id: 'rl-stop',
      scenario: 'brake',
      ask: 'Move the probe from the end of the run to the instant the particle stops.',
      apply(s) { s.t = 2; },
      watch: [
        speed('v', 'the speed', (c) => c.v),
        speed('s', 'the distance from the origin', (c) => c.s),
      ],
      mode: 'dir',
      expect: { v: 'smaller', s: 'smaller' },
      why: 'It stops at 2 s, where the velocity is zero and the position is 4 m, closer to the origin than the −5 m at the end.',
    },
    {
      id: 'rl-zero-a',
      scenario: 'brake',
      ask: 'Move the probe to the instant the particle stops, 2 s in.',
      apply(s) { s.t = 2; },
      watch: [{ id: 'a0', label: 'its acceleration is zero there', get: (c) => Math.abs(c.a) < 1e-9, mode: 'bool' }],
      mode: 'bool',
      expect: { a0: false },
      why: 'Stopped is not the same as unforced. The acceleration stays −2 m/s² through the stop; that is what turns the particle round. The velocity is zero for one instant only.',
    },
    {
      id: 'rl-v0',
      scenario: 'brake',
      ask: 'Double the starting speed, from 4 to 8 m/s, with the same braking.',
      apply(s) { s.v0 = 8; },
      watch: [{ id: 'out', label: 'how far it gets before it turns', get: (c) => Math.max(...c.ss) }],
      mode: 'factor',
      expect: { out: 4 },
      why: 'It turns where $v = 0$: $s = v_0^2/2a$. Twice the speed, four times the distance, 16 m instead of 4 m. The time to stop only doubles.',
    },
  ],
  'path-nt': [
    {
      id: 'nt-speed',
      scenario: 'parabola',
      ask: 'Double the speed, and leave the path alone.',
      apply(s) { s.speed *= 2; },
      watch: [
        { id: 'an', label: 'the normal acceleration', get: (c) => c.an },
        { id: 'rho', label: 'the radius of curvature', get: (c) => c.rho },
      ],
      mode: 'factor',
      expect: { an: 4, rho: 1 },
      why: '$a_n = v^2/\\rho$. The path, and so $\\rho$, does not change. Doubling $v$ multiplies $a_n$ by four.',
    },
    {
      id: 'nt-sharp',
      scenario: 'parabola',
      ask: 'Double $c$ in $y = (c/2) x^2$, at the same point and the same speed.',
      apply(s) { s.c *= 2; },
      watch: [
        speed('rho', 'the radius of curvature', (c) => c.rho),
        speed('an', 'the normal acceleration', (c) => c.an),
      ],
      mode: 'dir',
      expect: { rho: 'bigger', an: 'smaller' },
      why: 'At $x = 2$ the slope grows faster than the second derivative. $\\rho = (1+y\'^2)^{3/2}/|y\'\'|$ increases, so $a_n = v^2/\\rho$ falls.',
    },
  ],
  relative: [
    {
      id: 'rel-fall',
      scenario: 'fall',
      ask: 'Both fall under gravity. Change B’s velocity to 3 m/s across, and watch from A.',
      apply(s) { s.vbx = 3; },
      watch: [{ id: 'curve', label: 'A sees B move on a curved path', get: (c) => c.accel > 1e-6, mode: 'bool' }],
      mode: 'bool',
      expect: { curve: false },
      why: 'Both accelerate at $g$, so $\\vec a_{B/A} = \\vec g - \\vec g = 0$. Seen from A, B moves in a straight line at constant speed, though the ground sees two parabolas.',
    },
    {
      id: 'rel-ride',
      scenario: 'cross',
      ask: 'Put both on a ship moving 3 m/s in $x$: add 3 m/s to both $x$ velocities.',
      apply(s) { s.vax += 3; s.vbx += 3; },
      watch: [speed('speed', 'the relative speed', (c) => c.speed)],
      mode: 'dir',
      expect: { speed: 'same' },
      why: 'A velocity both share cancels in $\\vec v_B - \\vec v_A$. The relative speed stays 3.61 m/s, whatever the ship does.',
    },
    {
      id: 'rel-accel',
      scenario: 'cross',
      ask: 'Give A an acceleration of 2 m/s² in $x$, and leave the velocities alone.',
      apply(s) { s.aax = 2; },
      watch: [
        speed('speed', 'the relative speed', (c) => c.speed),
        speed('accel', 'the relative acceleration', (c) => c.accel),
      ],
      mode: 'dir',
      expect: { speed: 'same', accel: 'bigger' },
      why: 'Translating axes subtract the accelerations too. The velocities have not changed, so the relative speed is the same. The relative acceleration was zero.',
    },
  ],
};

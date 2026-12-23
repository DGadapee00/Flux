  'tension-test': [
    {
      id: 'tt-past',
      scenario: 'steel',
      ask: 'The steel is still elastic, at 0.8 millistrain. Take it to 4 millistrain.',
      apply(s) { s.eps = 0.004; },
      watch: [
        watch('stress', 'the stress', (c) => c.stress),
        watch('slope', 'the slope of the curve', (c) => c.slope),
      ],
      mode: 'dir',
      expect: { stress: 'bigger', slope: 'smaller' },
      why: 'At 0.8 millistrain the stress is $E\\varepsilon = 160$ MPa, on the elastic line. Yield is at 1.25 millistrain. At 4 millistrain the stress is 278 MPa and the slope has fallen from 200 GPa to the 10 GPa tangent modulus.',
    },
    {
      id: 'tt-elastic-off',
      scenario: 'steel',
      ask: 'The steel is still elastic, at 0.8 millistrain. Take the load off.',
      apply(s) { s.unload = 1; },
      watch: [
        watch('shownStress', 'the stress after release', (c) => c.shownStress),
        watch('set', 'the permanent set', (c) => c.set),
      ],
      mode: 'dir',
      expect: { shownStress: 'smaller', set: 'same' },
      why: 'Below yield the unload line is the loading line. Stress falls from 160 MPa to zero, and the permanent set stays zero. A set appears only after the curve has passed the corner.',
    },
    {
      id: 'tt-unload',
      scenario: 'yielded',
      ask: 'The steel is held at 10 millistrain, past yield. Release the load.',
      apply(s) { s.unload = 1; },
      watch: [
        watch('shownStress', 'the stress after release', (c) => c.shownStress),
        watch('set', 'the permanent set', (c) => c.set),
      ],
      mode: 'dir',
      expect: { shownStress: 'smaller', set: 'same' },
      why: 'Releasing the load follows $E$ down to zero stress. The permanent set is already fixed by the peak strain: 8310 µε. It does not change when the load comes off.',
    },
  ],

  poisson: [
    {
      id: 'ps-nu',
      scenario: 'steel',
      ask: 'Keep the axial strain at 1 millistrain. Raise Poisson\'s ratio from 0.30 to 0.45.',
      apply(s) { s.nu = 0.45; },
      watch: [
        watch('lateral', 'the size of the lateral strain', (c) => c.lateral),
        watch('linear', 'the linear volume strain', (c) => c.linear),
      ],
      mode: 'dir',
      expect: { lateral: 'bigger', linear: 'smaller' },
      why: 'Lateral strain is $\\nu\\varepsilon$, so it grows from 0.0003 to 0.00045. The linear volume change is $\\varepsilon(1-2\\nu)$, which falls from 0.0004 to 0.0001.',
    },
    {
      id: 'ps-squeeze',
      scenario: 'steel',
      ask: 'Keep $\\nu = 0.30$. Squeeze the bar instead of pulling it: axial strain −1 millistrain.',
      apply(s) { s.eps = -0.001; },
      watch: [
        watch('wider', 'does the bar now grow sideways?', (c) => c.lateral > 0, { mode: 'bool' }),
        watch('more', 'does its volume grow?', (c) => c.linear > 0, { mode: 'bool' }),
      ],
      mode: 'dir',
      expect: { wider: true, more: false },
      why: 'Squeezed, the bar grows sideways: the lateral strain turns positive, +0.3 millistrain. The volume still follows $(1-2\\nu)\\varepsilon$, now −0.4 millistrain. Steel loses volume in compression and gains it in tension.',
    },
  ],

  brace: [
    {
      id: 'br-length',
      scenario: 'service',
      ask: 'Keep 8 kip, and double the length from 10 ft to 20 ft.',
      apply(s) { s.L = s.L * 2; },
      watch: [
        watch('delta', 'the elongation', (c) => c.delta),
        watch('stress', 'the stress', (c) => c.stress),
      ],
      mode: 'factor',
      expect: { delta: 2, stress: 1 },
      why: 'Stress is $P/A$ and does not depend on length. Elongation is $PL/AE$, so twice the length gives twice the stretch.',
    },
    {
      id: 'br-over',
      scenario: 'service',
      ask: 'Take the load from 8 kip up to 20 kip, past yield.',
      apply(s) { s.P = s.P * 2.5; },
      watch: [
        watch('set', 'the permanent set if the load is released', (c) => c.set),
        watch('stress', 'the stress', (c) => c.stress),
      ],
      mode: 'dir',
      expect: { set: 'bigger', stress: 'bigger' },
      why: '8 kip is under the 15.9 kip yield load, so the set is zero. At 20 kip the stress is above 36 ksi and releasing the load leaves a permanent set.',
    },
  ],


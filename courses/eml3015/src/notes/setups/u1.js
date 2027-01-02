/** Unit 1 worked examples linked to the Viscosity, Viscometer, and Capillary labs. */
export default {
  s1: [
    {
      tag: 'water under a plate',
      lab: 'viscosity',
      scenario: 'water',
      setup(s) {
        s.fluid = 'water';
        s.U = 0.5;
        s.h = 2;
      },
      read: (c) => ({ tau: [c.tau, 0.2504], F: [c.force, 0.02504] }),
    },
    {
      tag: 'mercury under the same plate',
      lab: 'viscosity',
      scenario: 'mercury',
      setup(s) {
        s.fluid = 'mercury';
        s.U = 0.5;
        s.h = 2;
      },
      read: (c) => ({ tau: [c.tau, 0.3815] }),
    },
  ],
  s2: [
    {
      tag: 'water settles',
      lab: 'viscosity',
      scenario: 'water',
      setup(s) {
        s.fluid = 'water';
        s.h = 2;
      },
      read: (c) => ({ t1: [c.t1, 1.68] }),
    },
    {
      tag: 'glycerol settles fast',
      lab: 'viscosity',
      scenario: 'glycerol',
      setup(s) {
        s.fluid = 'glycerol';
        s.h = 2;
      },
      read: (c) => ({ 't1 (ms)': [c.t1 * 1000, 1.5] }),
    },
  ],
  s3: [
    {
      tag: 'oil in a 4 mm viscometer gap',
      lab: 'viscometer',
      scenario: 'oil',
      setup(s) {
        Object.assign(s, { fluid: 'oil', omega: 12, gapMm: 4 });
      },
      read: (c) => ({ 'T exact (mN·m)': [c.torqueExact * 1000, 59.83], 'T approx (mN·m)': [c.torqueApprox * 1000, 52.84] }),
    },
    {
      tag: 'paint thins as speed doubles',
      lab: 'viscometer',
      scenario: 'paint',
      setup(s) {
        Object.assign(s, { fluid: 'paint', omega: 24, gapMm: 4 });
      },
      read: (c) => ({ 'mu_app (Pa·s)': [c.rheo.muApp, 0.255] }),
    },
  ],
  s4: [
    {
      tag: 'water in a 0.5 mm tube',
      lab: 'capillary',
      scenario: 'water',
      setup(s) {
        Object.assign(s, { liquid: 'water', rmm: 0.5 });
      },
      read: (c) => ({ 'h (mm)': [c.hmm, 29.7] }),
    },
    {
      tag: 'mercury in a 0.5 mm tube',
      lab: 'capillary',
      scenario: 'mercury',
      setup(s) {
        Object.assign(s, { liquid: 'mercury', rmm: 0.5 });
      },
      read: (c) => ({ 'h (mm)': [c.hmm, -11.2] }),
    },
  ],
};

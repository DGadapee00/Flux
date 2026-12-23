/** Unit 3 lab setups before the rebuild, as they stood in src/notes/setups.js. */
  u3: {
    s1: [
      {
        tag: 'a uniform bar at 20 kN',
        lab: 'axial',
        scenario: 'uniform',
        read: (c) => ({ delta: [c.delta * 1e3, 0.7] }),
      },
    ],
    s2: [
      {
        tag: 'the stepped bar',
        lab: 'axial',
        scenario: 'step',
        read: (c) => ({ delta: [c.delta * 1e3, 0.613], Nmax: [c.Nmax / 1e3, 32] }),
      },
      {
        tag: 'the tapered bar',
        lab: 'axial',
        scenario: 'taper',
        read: (c) => ({ delta: [c.delta * 1e3, 0.1432] }),
      },
    ],
    s4: [
      {
        tag: 'the load near the left wall',
        lab: 'indeterminate',
        scenario: 'left',
        read: (c) => ({ left: [c.left / 1e3, 16], right: [c.right / 1e3, 4] }),
      },
      {
        tag: 'the load at midspan',
        lab: 'indeterminate',
        scenario: 'mid',
        read: (c) => ({ left: [c.left / 1e3, 10], right: [c.right / 1e3, 10] }),
      },
    ],
    s6: [
      {
        tag: 'a held rail at +30 °C',
        lab: 'rail',
        scenario: 'summer',
        read: (c) => ({ stress: [c.stress / 1e6, -70.2], free: [c.free * 1e3, 7.02] }),
      },
      {
        tag: 'the same rail in ksi',
        lab: 'rail',
        scenario: 'summer',
        setup(s) {
          s.gap = 0;
          s.L = 20;
          s.dT = 50 / 1.8;
        },
        read: (c) => ({ stress: [c.stress / (1000 * PA_PER_PSI), -9.43] }),
      },
    ],
    s7: [
      {
        tag: 'the gap still open',
        lab: 'rail',
        scenario: 'joint',
        read: (c) => ({ stress: [c.stress / 1e6, 0], free: [c.free * 1e3, 4.68] }),
      },
      {
        tag: 'past the closing temperature',
        lab: 'rail',
        scenario: 'joint',
        setup(s) {
          s.dT = 40;
        },
        read: (c) => ({ stress: [c.stress / 1e6, -33.6], closeAt: [c.closeAt, 25.6] }),
      },
    ],
  },
  u3: {
    s3: [{ tag: 'a two-leg rope bridle', lab: 'bridle', scenario: 'two', read: (c) => ({ T: [c.side / LBF, 1155], drop: [c.drop / M_PER_IN, 0.0513] }) }],
    s5: [{ tag: 'a third leg on the bridle', lab: 'bridle', scenario: 'three', read: (c) => ({ mid: [c.middle / LBF, 870], side: [c.side / LBF, 652], drop: [c.drop / M_PER_IN, 0.029] }) }],
    s8: [{ tag: 'stop-drilling a crack', lab: 'crack', scenario: 'drill40', read: (c) => ({ Kt: [c.Kt, 10.0], peak: [c.peak / KSI, 100] }) }],
  },

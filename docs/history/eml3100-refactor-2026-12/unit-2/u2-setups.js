/** The lab setups for Unit 2's worked examples before December 2026. */
export default {
  u2: {
    s1: [
      {
        tag: 'a paddle wheel in a tank',
        lab: 'balance',
        scenario: 'paddle',
        read: (c) => ({ dU: [c.dU / 1e3, 15] }),
      },
      {
        tag: 'a heater and a paddle',
        lab: 'balance',
        scenario: 'heater',
        read: (c) => ({ dU: [c.dU / 1e3, 42] }),
      },
      {
        tag: 'a motor and a pump',
        lab: 'balance',
        scenario: 'chain',
        read: (c) => ({ overall: [c.overall, 0.72], fluid: [c.fluid / 1e3, 1.8] }),
      },
    ],
    s2: [
      {
        tag: 'expansion at constant pressure',
        lab: 'piston',
        scenario: 'isobaric',
        read: (c) => ({ W: [c.W / 1e3, 10.0], Q: [c.Q / 1e3, 35.64], T2: [toC(c.T2), 327.1] }),
      },
      {
        tag: 'expansion at constant temperature',
        lab: 'piston',
        scenario: 'isothermal',
        read: (c) => ({ W: [c.W / 1e3, 8.789], Q: [c.Q / 1e3, 8.789] }),
      },
      {
        tag: 'a compression',
        lab: 'piston',
        scenario: 'isothermal',
        setup(s) {
          s.p1 = 100e3;
          s.T1 = fromC(30);
          s.m = 1;
          s.V2 = (s.m * AIR.R * s.T1) / (s.p1 * 3);
        },
        read: (c) => ({ W: [c.W / 1e3, -95.6], Q: [c.Q / 1e3, -95.6] }),
      },
    ],
    s3: [
      {
        tag: 'a polytropic expansion',
        lab: 'piston',
        scenario: 'polytropic',
        read: (c) => ({ p2: [c.p2 / 1e3, 164.9], W: [c.W / 1e3, 11.34], T2: [toC(c.T2), 122.8], Q: [c.Q / 1e3, 2.534] }),
      },
      {
        tag: 'polytropic with n = 1.4',
        lab: 'piston',
        scenario: 'polytropic',
        setup(s) {
          const T1 = fromC(200);
          s.p1 = 800e3;
          s.T1 = T1;
          s.n = 1.4;
          s.m = (s.p1 * 0.02) / (AIR.R * T1);
          s.V2 = 0.05;
        },
        read: (c) => ({
          p2: [c.p2 / 1e3, 221.8],
          W: [c.W / 1e3, 12.27],
          T2: [toC(c.T2), 54.81],
          Q: [c.Q / 1e3, -0.1627],
        }),
      },
    ],
    s5: [
      {
        tag: 'boiling in a piston–cylinder',
        lab: 'piston',
        scenario: 'steam',
        read: (c) => ({ W: [c.W / 1e3, 21.04], Q: [c.Q / 1e3, 237.4], x2: [c.x2, 0.4252], T2: [toC(c.T2), 151.8] }),
      },
      {
        tag: 'past the dome',
        lab: 'piston',
        scenario: 'steam',
        setup(s) {
          s.m = 1;
          s.x1 = 0.4;
          s.V2 = 0.4986;
        },
        read: (c) => ({ W: [c.W / 1e3, 174.0], Q: [c.Q / 1e3, 1530] }),
      },
      {
        tag: 'a six-inch coil',
        lab: 'kettle',
        scenario: 'six',
        read: (c) => ({ Q: [c.q / 1e3, 335.0], t: [c.time, 363.6] }),
      },
      {
        tag: 'the eight-inch coil',
        lab: 'kettle',
        scenario: 'eight',
        read: (c) => ({ Q: [c.q / 1e3, 335.0], t: [c.time, 216.4] }),
      },
      {
        tag: 'half a kilogram',
        lab: 'kettle',
        scenario: 'half',
        read: (c) => ({ Q: [c.q / 1e3, 167.5], t: [c.time, 181.8] }),
      },
      {
        tag: 'a warmer start',
        lab: 'kettle',
        scenario: 'six',
        setup(s) { s.T1 = fromC(60); },
        read: (c) => ({ Q: [c.q / 1e3, 167.8], t: [c.time, 182.1] }),
      },
    ],
  },
};

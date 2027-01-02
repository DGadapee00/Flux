export default {
  s1: [{ tag: 'Sixty degrees', lab: 'spin', scenario: 'base', read: (c) => ({ P: [c.plus, 0.75], m: [c.mean / 2, 0.25] }) }],
  s2: [{ tag: 'Read a state', lab: 'spin', scenario: 'base', setup(s) { s.theta = 106; s.analyzer = 0; }, read: (c) => ({ P: [c.plus, 0.362] }) }],
  s3: [{ tag: 'Average and spread', lab: 'spin', scenario: 'base', setup(s) { s.theta = 60; s.analyzer = 0; }, read: (c) => ({ m: [c.mean / 2, 0.25] }) }],
  s4: [{ tag: 'Three magnets', lab: 'spin', scenario: 'plus', read: (c) => ({ out: [c.out, 0.25], first: [c.pass, 0.5] }) }],
  s5: [
    { tag: 'An electron in one tesla', lab: 'bloch', scenario: 'base', read: (c) => ({ f: [c.f, 28.02], T: [c.period, 0.0357], E: [c.levels, 116] }) },
    { tag: 'The note of a scanner', lab: 'bloch', scenario: 'mri', read: (c) => ({ f: [c.f, 63.9] }) },
    { tag: 'Tipped to forty degrees', lab: 'bloch', scenario: 'tilt', setup(s) { s.t = 0.5; }, read: (c) => ({ P: [c.plusX, 0.179] }) },
  ],
  s6: [
    { tag: 'A full flip', lab: 'rabi', scenario: 'pi', read: (c) => ({ P: [c.flip, 1], t: [c.pi, 1] }) },
    { tag: 'Out of tune', lab: 'rabi', scenario: 'off', read: (c) => ({ top: [c.top, 0.281], f: [c.full, 0.943], P: [c.flip, 0.281] }) },
  ],
};

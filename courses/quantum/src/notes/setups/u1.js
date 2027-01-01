export default {
  s1: [
    { tag: 'A window in the box', lab: 'chance', scenario: 'one', read: (c) => ({ P: [c.P, 0.409] }) },
    { tag: 'The dead spot', lab: 'chance', scenario: 'two', read: (c) => ({ P: [c.P, 0.0486] }) },
  ],
  s2: [{ tag: 'A state that leans', lab: 'chance', scenario: 'lean', read: (c) => ({ mean: [c.mean, 0.625], spread: [c.spread, 0.161] }) }],
  s3: [{ tag: 'Speed and energy of a packet', lab: 'packet', scenario: 'base', read: (c) => ({ p: [c.meanMomentum, 5.27e-25], E: [c.energy, 0.991] }) }],
  s4: [{ tag: 'Squeezing an electron', lab: 'packet', scenario: 'tight', read: (c) => ({ dk: [c.dk, 3.33], E: [c.energy, 1.376] }) }],
  s5: [
    { tag: 'Ten femtoseconds of freedom', lab: 'spread', scenario: 'base', setup(s) { s.t = 10; }, read: (c) => ({ x: [c.x, 4.63], tau: [c.tau, 4.32], width: [c.width, 1.261] }) },
    { tag: 'The same start with more mass', lab: 'spread', scenario: 'heavy', setup(s) { s.t = 10; }, read: (c) => ({ tau: [c.tau, 17.27], width: [c.width, 0.578] }) },
  ],
};

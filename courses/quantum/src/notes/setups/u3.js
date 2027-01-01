export default {
  s2: [{ tag: 'Through two atoms of barrier', lab: 'tunnel', scenario: 'base', read: (c) => ({ kw: [c.depth, 1.025], T: [c.T, 0.274] }) }],
  s3: [
    { tag: 'The first clear passage', lab: 'tunnel', scenario: 'over', setup(s) { s.energy = 7.5; }, read: (c) => ({ T: [c.T, 1] }) },
    { tag: 'An atom that vanishes', lab: 'tunnel', scenario: 'well', setup(s) { Object.assign(s, { energy: 1, barrier: -8, width: 0.204 }); }, read: (c) => ({ T: [c.T, 1] }) },
  ],
  s4: [
    { tag: 'A real wall', lab: 'tunnel', scenario: 'thick', read: (c) => ({ T: [c.T, 7.6e-5], rough: [c.rough, 7.6e-5] }) },
    { tag: 'One tenth of a nanometre', lab: 'stm', scenario: 'base', read: (c) => ({ kappa: [c.kappa, 10.87], f: [c.per, 8.79] }) },
  ],
  s5: [
    { tag: 'An even split', lab: 'hit', scenario: 'base', setup(s) { s.t = 1; }, read: (c) => ({ p: [Math.round(c.past * 100), 43] }) },
    { tag: 'When the average matters', lab: 'hit', scenario: 'over', setup(s) { s.t = 1; }, read: (c) => ({ p: [Math.round(c.past * 100), 91] }) },
  ],
};

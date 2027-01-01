export default {
  s1: [
    { tag: 'An electron in one nanometre', lab: 'well', scenario: 'base', read: (c) => ({ E: [c.energy, 0.376], up: [c.up, 1.128], light: [c.light, 1099] }) },
    { tag: 'A box tuned to red', lab: 'well', scenario: 'base', setup(s) { s.width = 0.75; }, read: (c) => ({ up: [c.up, 2.0] }) },
  ],
  s2: [
    { tag: 'Counting levels', lab: 'finite', scenario: 'first', read: (c) => ({ n: [c.count, 4], E: [c.E, 0.715] }) },
    { tag: 'Outside the walls', lab: 'finite', scenario: 'first', read: (c) => ({ kap: [c.kap, 15.61], out: [c.out, 0.0126] }) },
  ],
  s4: [
    { tag: 'The bond in hydrogen chloride', lab: 'oscillator', scenario: 'hcl', setup(s) { s.n = 0; }, read: (c) => ({ E: [c.E, 0.179], b: [c.b, 0.0109], dx: [c.spread, 0.0077] }) },
    { tag: 'Past the turning points', lab: 'oscillator', scenario: 'base', read: (c) => ({ b: [c.b, 0.39], past: [c.past, 0.157] }) },
  ],
  s5: [{ tag: 'A slower clock', lab: 'double', scenario: 'base', setup(s) { s.t = 0.5; }, read: (c) => ({ gap: [c.split, 0.0788], T: [c.period, 52.5] }) }],
  s6: [{ tag: 'A barrier twice as thick', lab: 'double', scenario: 'thick', read: (c) => ({ gap: [c.split, 0.0153], T: [c.period, 270] }) }],
};

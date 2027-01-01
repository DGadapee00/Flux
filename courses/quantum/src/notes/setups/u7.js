export default {
  s1: [
    { tag: 'No turning of the knob', lab: 'helium', scenario: 'base', read: (c) => ({ E: [c.E, -74.8], push: [c.push, 34] }) },
    { tag: 'The best clouds', lab: 'helium', scenario: 'best', read: (c) => ({ E: [c.E, -77.5], miss: [c.over, 1.51] }) },
  ],
  s2: [
    { tag: 'A bump in the middle', lab: 'nudge', scenario: 'base', read: (c) => ({ first: [c.first, 0.0992], second: [c.second, -0.0046], exact: [c.shift, 0.0947] }) },
    { tag: 'The same bump, level 2', lab: 'nudge', scenario: 'node', read: (c) => ({ first: [c.first, 0.00323] }) },
  ],
  s4: [
    { tag: 'Uranium-238', lab: 'alpha', scenario: 'base', read: (c) => ({ G: [c.G, 88], b: [c.far, 60.7], f: [c.tries, 7.8e20] }) },
    { tag: 'Polonium-212', lab: 'alpha', scenario: 'fast', read: (c) => ({ G: [c.G, 32.3], b: [c.far, 26.4], T: [c.half, 65.5e-9] }) },
  ],
};

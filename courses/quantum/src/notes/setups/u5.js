export default {
  s1: [
    { tag: 'The lowest level of a cube', lab: 'box3', scenario: 'base', read: (c) => ({ E: [c.E, 0.282], up: [c.next, 0.282] }) },
    { tag: 'Stretch one side', lab: 'box3', scenario: 'tall', read: (c) => ({ E: [c.E, 0.429], other: [c.levels.find((g) => g.states.length === 2).E, 0.53] }) },
  ],
  s2: [{ tag: 'Length and lean', lab: 'angular', scenario: 'two', read: (c) => ({ L: [c.L, 2.45], a: [c.tilt, 65.9] }) }],
  s3: [
    { tag: 'Inside two cones', lab: 'angular', scenario: 'base', read: (c) => ({ P: [c.P, 0.646] }) },
    { tag: 'The same cones, more turning', lab: 'angular', scenario: 'belt', read: (c) => ({ P: [c.P, 0.116] }) },
  ],
  s4: [{ tag: 'Take the electron away', lab: 'orbital', scenario: 'helium', read: (c) => ({ E: [c.E, -54.4] }) }],
  s5: [
    { tag: 'The likeliest distance', lab: 'orbital', scenario: 'base', read: (c) => ({ peak: [c.peak, 0.0529], mean: [c.mean, 0.0794] }) },
    { tag: 'Inside one Bohr radius', lab: 'orbital', scenario: 'base', read: (c) => ({ P: [c.P, 0.323] }) },
    { tag: 'The ring of 3d', lab: 'orbital', scenario: 'd3', read: (c) => ({ peak: [c.peak, 0.476], mean: [c.mean, 0.556] }) },
  ],
};

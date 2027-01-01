export const U1 = {
  s1: [
    { tag: 'Mars at its farthest', lab: 'mars', scenario: 'far', read: (c) => ({ r: [c.r, 1.666] }) },
    { tag: 'A wrong year', lab: 'mars', scenario: 'wrong', read: (c) => ({ gaps: [c.miss, 0.378] }) },
  ],
  s2: [
    { tag: 'Mercury, closest and farthest', lab: 'ellipse', scenario: 'mercury', setup(s) { s.phase = 0; }, read: (c) => ({ near: [c.near, 0.3075], fast: [c.fast, 59.0], far: [c.far, 0.467], slow: [c.slow, 38.9] }) },
    { tag: 'Where comets spend their time', lab: 'ellipse', scenario: 'halley', setup(s) { s.phase = 0.5; }, read: (c) => ({ years: [c.years, 74.7], near: [c.near, 0.593], far: [c.far, 34.9], fast: [c.fast, 54.2], slow: [c.slow, 0.92] }) },
  ],
  s3: [
    { tag: 'Nine months to Mars', lab: 'trip', scenario: 'mars', read: (c) => ({ a: [c.a, 1.262], t: [c.trip, 259], v1: [c.v1, 32.73], one: [c.dv1, 2.945], v2: [c.v2, 21.48], c2: [c.c2, 24.13], two: [c.dv2, 2.65] }) },
    { tag: 'When to leave', lab: 'trip', scenario: 'mars', read: (c) => ({ lead: [c.lead, 44.3], wait: [c.wait, 780] }) },
    { tag: 'Inward to Venus', lab: 'trip', scenario: 'venus', read: (c) => ({ a: [c.a, 0.862], t: [c.trip, 146], v1: [c.v1, 27.3], dv: [c.dv1, 2.5], v2: [c.v2, 37.7], c2: [c.c2, 35.0] }) },
  ],
};

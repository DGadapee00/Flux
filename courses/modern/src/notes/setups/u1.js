/** Worked examples of this unit that open in a lab. `read` pairs the lab's number with the notes'. */
export default {
  s1: [
    { tag: "A beacon on a passing probe", lab: 'relativity', scenario: 'quick', read: (c) => ({ time: [c.time, 2.5], contracted: [c.contracted, 0.72] }) },
    { tag: "The muon that reached the ground", lab: 'relativity', scenario: 'muon', read: (c) => ({ gamma: [c.gamma, 3.203], time: [c.time, 7.046], c_drift_299_792: [c.drift*299.792, 2007] }) },
  ],
  s2: [
    { tag: "A satellite goes by", lab: 'relativity', scenario: 'base', setup(s) { Object.assign(s, { length: 3 }); }, read: (c) => ({ contracted: [c.contracted, 2.4] }) },
  ],
  s3: [
    { tag: "Two lamps", lab: 'spacetime', scenario: 'lamps', read: (c) => ({ t2: [c.t2, -2.309], x2: [c.x2, 4.619] }) },
    { tag: "The ladder in the barn", lab: 'spacetime', scenario: 'ladder', read: (c) => ({ t2: [c.t2, -4], x2: [c.x2, 5] }) },
  ],
  s4: [
    { tag: "A throw and a catch", lab: 'spacetime', scenario: 'cause', read: (c) => ({ s2: [c.s2, 13.75], proper: [c.proper, 3.708], t2: [c.t2, 3.753], x2: [c.x2, -0.577] }) },
    { tag: "Four light-years and back", lab: 'twins', scenario: 'near', read: (c) => ({ home: [c.home, 10], away: [c.away, 6], younger: [c.younger, 4], near: [c.near, 2.4] }) },
    { tag: "Twenty-five light-years at 0.99", lab: 'twins', scenario: 'vega', read: (c) => ({ home: [c.home, 50.5], away: [c.away, 7.125], younger: [c.younger, 43.4] }) },
  ],
};

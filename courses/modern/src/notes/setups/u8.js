/** Worked examples of this unit that open in a lab. `read` pairs the lab's number with the notes'. */
export default {
  s1: [
    { tag: "Iron by the formula", lab: 'binding', scenario: 'iron', read: (c) => ({ each: [c.each, 8.674], best: [c.best, 25.17], R: [c.R, 4.59] }) },
  ],
  s2: [
    { tag: "Charcoal with an eighth left", lab: 'decay-clock', scenario: 'three', read: (c) => ({ left: [c.left, 0.125] }) },
    { tag: "A day after the scan", lab: 'decay-clock', scenario: 'scan', read: (c) => ({ left: [c.left, 0.0627] }) },
    { tag: "Clicks from one gram", lab: 'decay-clock', scenario: 'one', read: (c) => ({ A0: [c.A0, 165756094323], half: [c.half, 1.798767e11] }) },
  ],
  s3: [
    { tag: "Two halves of uranium", lab: 'binding', scenario: 'u', read: (c) => ({ split: [c.split, 179.4], each: [c.each, 7.572] }) },
  ],
  s4: [
    { tag: "The proton and the neutron", lab: 'quarks', scenario: 'neutron', read: (c) => ({ Q: [c.Q, 0], B: [c.B, 1], mass: [c.mass, 939.57] }) },
    { tag: "Three strange quarks", lab: 'quarks', scenario: 'omega', read: (c) => ({ Q: [c.Q, -1], S: [c.S, -3], mass: [c.mass, 1672.5] }) },
  ],
};

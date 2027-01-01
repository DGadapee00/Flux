/** Worked examples of this unit that open in a lab. `read` pairs the lab's number with the notes'. */
export default {
  s1: [
    { tag: "Straight at a gold nucleus", lab: 'rutherford', scenario: 'head', read: (c) => ({ near: [c.near, 41.37], R: [c.R, 6.98] }) },
    { tag: "Twenty femtometres off", lab: 'rutherford', scenario: 'aim', read: (c) => ({ deg: [c.deg, 91.93], near: [c.near, 49.4] }) },
  ],
  s2: [
    { tag: "The red line of hydrogen", lab: 'hydrogen', scenario: 'base', read: (c) => ({ E: [c.E, 1.8887], nm: [c.nm, 656.5] }) },
    { tag: "The way down to the ground", lab: 'hydrogen', scenario: 'lyman', read: (c) => ({ E: [c.E, 10.199], nm: [c.nm, 121.57] }) },
    { tag: "Helium with one electron", lab: 'hydrogen', scenario: 'he', read: (c) => ({ E: [c.E, 2.645], nm: [c.nm, 468.7] }) },
  ],
  s3: [
    { tag: "Light that lifts", lab: 'hydrogen', scenario: 'up', read: (c) => ({ E: [c.E, 12.088], nm: [c.nm, 102.57] }) },
  ],
  s4: [
    { tag: "Mercury at 12 volts", lab: 'franck-hertz', scenario: 'two', read: (c) => ({ hits: [c.hits, 2], left: [c.left, 2.2], nm: [c.nm, 253.0] }) },
    { tag: "Neon glows in bands", lab: 'franck-hertz', scenario: 'neon', read: (c) => ({ hits: [c.hits, 2], left: [c.left, 7.6] }) },
  ],
};

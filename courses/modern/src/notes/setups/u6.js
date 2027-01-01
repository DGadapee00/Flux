/** Worked examples of this unit that open in a lab. `read` pairs the lab's number with the notes'. */
export default {
  s1: [
    { tag: "An electron in one nanometre", lab: 'box', scenario: 'one', read: (c) => ({ E: [c.E, 0.376], nm: [c.nm, 1099], share: [c.share, 0.0908] }) },
    { tag: "Where is it?", lab: 'box', scenario: 'three', read: (c) => ({ share: [c.share, 0.3333] }) },
  ],
  s2: [
    { tag: "The lowest level in a soft well", lab: 'allowed', scenario: 'first', read: (c) => ({ level: [c.level, 0.2718], hard: [c.hard, 0.376], n: [c.n, 4], leak: [c.leak, 0.09] }) },
    { tag: "A well with room for one", lab: 'allowed', scenario: 'narrow', read: (c) => ({ n: [c.n, 1], outside: [c.outside, 0.1846] }) },
  ],
  s3: [
    { tag: "One tenth of a nanometre", lab: 'stm', scenario: 'up', read: (c) => ({ I: [c.I, 0.1138], tenfold: [c.tenfold, 0.106] }) },
    { tag: "Over an atom", lab: 'stm', scenario: 'atom', read: (c) => ({ d: [c.d, 0.5], I: [c.I, 1] }) },
  ],
  s5: [
    { tag: "Neon and sodium", lab: 'shells', scenario: 'na', read: (c) => ({ ion: [c.ion, 5.139], zeff: [c.zeff, 1.844], outer: [c.outer, 1] }) },
    { tag: "Chlorine wants one", lab: 'shells', scenario: 'cl', read: (c) => ({ ion: [c.ion, 12.97], outer: [c.outer, 7] }) },
  ],
};

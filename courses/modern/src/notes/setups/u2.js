/** Worked examples of this unit that open in a lab. `read` pairs the lab's number with the notes'. */
export default {
  s1: [
    { tag: "The Sun’s surface", lab: 'blackbody', scenario: 'sun', read: (c) => ({ peak: [c.peak, 0.50204], total: [c.total, 62938000] }) },
    { tag: "You, glowing in the dark", lab: 'blackbody', scenario: 'body', read: (c) => ({ peak: [c.peak, 9.47], total: [c.total, 497.2] }) },
  ],
  s2: [
    { tag: "Violet light on potassium", lab: 'photoelectric', scenario: 'base', read: (c) => ({ E: [c.E, 3.0996], K: [c.K, 0.8096], edge: [c.edge, 541.4], c_rate_1e15: [c.rate/1e15, 2.0137] }) },
    { tag: "Strong red light", lab: 'photoelectric', scenario: 'red', read: (c) => ({ E: [c.E, 1.9074], uA: [c.uA, 0] }) },
    { tag: "Ultraviolet on sodium, held back", lab: 'photoelectric', scenario: 'stop', read: (c) => ({ K: [c.K, 1.3828], c_uA_c_full: [c.uA/c.full, 0.2768] }) },
  ],
  s3: [
    { tag: "Compton’s own X-rays", lab: 'compton', scenario: 'moly', read: (c) => ({ pm: [c.pm, 70.85], pm1: [c.pm1, 73.28], K: [c.K, 0.5794] }) },
    { tag: "A photon in a PET scan", lab: 'compton', scenario: 'pet', read: (c) => ({ E1: [c.E1, 340.66], K: [c.K, 170.34], phi: [c.phi, 40.9] }) },
  ],
  s4: [
    { tag: "A gamma ray sent straight back", lab: 'compton', scenario: 'back', read: (c) => ({ E1: [c.E1, 184.3], K: [c.K, 477.7] }) },
  ],
};

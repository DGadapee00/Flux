/** Worked examples of this unit that open in a lab. `read` pairs the lab's number with the notes'. */
export default {
  s1: [
    { tag: "A probe from a fast ship", lab: 'add-speeds', scenario: 'probe', read: (c) => ({ w: [c.w, 0.8462], plain: [c.plain, 1.1] }) },
    { tag: "Nearly light, twice", lab: 'add-speeds', scenario: 'both', read: (c) => ({ w: [c.w, 0.99448] }) },
  ],
  s2: [
    { tag: "A red lamp leaves", lab: 'doppler', scenario: 'away', read: (c) => ({ ratio: [c.ratio, 1.2247], seen: [c.seen, 803.8] }) },
    { tag: "Blue-green light from far off", lab: 'doppler', scenario: 'quasar', read: (c) => ({ seen: [c.seen, 972.2], ratio: [c.ratio, 2] }) },
  ],
  s3: [
    { tag: "Electrons with 1.5 MeV", lab: 'push', scenario: 'bertozzi', read: (c) => ({ gamma: [c.gamma, 3.935], beta: [c.beta, 0.9672], pc: [c.pc, 1.945], newton: [c.newton, 2.423] }) },
    { tag: "An X-ray tube", lab: 'push', scenario: 'tube', read: (c) => ({ gamma: [c.gamma, 1.1957], beta: [c.beta, 0.5482], newton: [c.newton, 0.6256] }) },
    { tag: "A proton at 6.8 TeV", lab: 'push', scenario: 'lhc', read: (c) => ({ gamma: [c.gamma, 7248], pc: [c.pc, 6800938] }) },
  ],
  s4: [
    { tag: "Two lumps stick", lab: 'collide', scenario: 'lumps', read: (c) => ({ E: [c.E, 2.25], M: [c.M, 2.1213], beta: [c.beta, 0.3333] }) },
    { tag: "Making an antiproton", lab: 'collide', scenario: 'fixed', read: (c) => ({ E: [c.E, 7.506], M: [c.M, 3.753] }) },
    { tag: "The same with two beams", lab: 'collide', scenario: 'head', read: (c) => ({ E: [c.E, 3.753], p: [c.p, 0], M: [c.M, 3.753] }) },
  ],
};

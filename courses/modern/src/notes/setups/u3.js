/** Worked examples of this unit that open in a lab. `read` pairs the lab's number with the notes'. */
export default {
  s1: [
    { tag: "Electrons from a classroom tube", lab: 'matter-wave', scenario: 'base', read: (c) => ({ pm: [c.pm, 17.30], beta: [c.beta, 0.1389] }) },
  ],
  s2: [
    { tag: "Slower electrons, wider rings", lab: 'matter-wave', scenario: 'slow', read: (c) => ({ pm: [c.pm, 24.50], c_radii_0_: [c.radii[0], 16.2], c_radii_1_: [c.radii[1], 28.31] }) },
  ],
  s3: [
    { tag: "Fringes from electrons", lab: 'one-by-one', scenario: 'many', read: (c) => ({ fringe: [c.fringe, 12.5], top: [c.top, 2] }) },
    { tag: "A detector at the slits", lab: 'one-by-one', scenario: 'watch', read: (c) => ({ top: [c.top, 1], mid: [c.mid, 0.9496] }) },
  ],
  s4: [
    { tag: "An electron in the space of an atom", lab: 'spread', scenario: 'atom', read: (c) => ({ dpc: [c.dpc, 986.6], Kmin: [c.Kmin, 0.9524] }) },
    { tag: "A proton in a nucleus", lab: 'spread', scenario: 'nucleus', read: (c) => ({ c_dpc_1e6: [c.dpc/1e6, 49.33], c_Kmin_1e6: [c.Kmin/1e6, 1.296] }) },
    { tag: "Let it go", lab: 'spread', scenario: 'free', read: (c) => ({ wide: [c.wide, 0.2236], c_tau_1e16: [c.tau*1e16, 1.7277] }) },
  ],
};

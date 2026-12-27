/** Unit 1 worked examples the labs can show. `tag` matches the text after "Worked example · ". */
export default {
  s1: [{ tag: 'Method · An Na⁺Cl⁻ ion pair', lab: 'bond', scenario: 'nacl', setup(s) { s.x = 1; }, read: (c) => ({ E0: [c.E0, 5.42], 'E0 by integration': [c.numeric.depth, 5.42] }) }],
  s2: [
    { tag: 'Method · Squeezing the ion pair', lab: 'bond', scenario: 'squeeze', read: (c) => ({ F: [c.Fr, 9.55], B: [c.B, 1540] }) },
    { tag: 'Situation · Pulling the pair apart', lab: 'bond', scenario: 'nacl', setup(s) { s.x = 2.886 / 2.36; }, read: (c) => ({ 'largest pull': [c.most, 1.38], 'where': [c.rMost, 2.89], 'F here': [-c.Fr, 1.38] }) },
  ],
  s3: [{ tag: 'Method · A deep well and a shallow one', lab: 'bond', scenario: 'shallow', read: (c) => ({ k: [c.k, 3.84], 'k (N/m)': [c.kN, 61.5] }) }],
  s4: [{ tag: 'Method · Copper from its atoms', lab: 'crystal', scenario: 'cu', read: (c) => ({ a: [c.a, 0.3615], density: [c.density, 8.94] }) }],
  s7: [
    { tag: 'Method · Name a plane and find its spacing', lab: 'crystal', scenario: 'p111', setup(s) { Object.assign(s, { h: 2, k: 1, l: 0 }); }, read: (c) => ({ d: [c.plane.d, 0.1617] }) },
    { tag: 'Situation · Where will a copper crystal slip?', lab: 'crystal', scenario: 'p111', read: (c) => ({ d: [c.plane.d, 0.2087], 'atoms per nm²': [c.plane.perArea, 17.7] }) },
  ],
  s6: [
    { tag: 'Method · Copper’s first peak', lab: 'xrd', scenario: 'copper', read: (c) => ({ '2θ (°)': [c.first.tt, 43.3], 'd (nm)': [c.first.d, 0.2087] }) },
    { tag: 'Situation · Two grey powders', lab: 'xrd', scenario: 'iron', read: (c) => ({ first: [c.first.tt, 44.7], second: [c.peaks[1].tt, 65] }) },
  ],
};

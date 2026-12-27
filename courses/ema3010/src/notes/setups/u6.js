/** Unit 3 worked examples the labs can show. `tag` matches the text after "Worked example · ". */
export default {
  s1: [
    { tag: 'Method · A crystal at 40°', lab: 'slip', scenario: 'fortyfive', setup(s) { s.phi = 40; }, read: (c) => ({ 'cos φ cos λ': [c.m, 0.492], 'shear (MPa)': [c.tau, 1.08], 'pull (MPa)': [c.sigmaY, 2.03] }) },
    { tag: 'Situation · Two crystals from one bar of copper', lab: 'slip', scenario: 'copper', read: (c) => ({ 'cos φ cos λ': [c.m, 0.467], 'pull (MPa)': [c.sigmaY, 2.14] }) },
  ],
  s3: [
    { tag: 'Method · A wire drawn to half its area', lab: 'coldwork', scenario: 'wire', read: (c) => ({ 'yield (MPa)': [c.cold, 271], soft: [c.soft, 40.6], 'line (1/m²)': [c.rho, 4.2e14] }) },
    { tag: 'Situation · The bent wire', lab: 'coldwork', scenario: 'twice', setup(s) { Object.assign(s, { e: Math.log(4 / 3.5), first: 0 }); }, read: (c) => ({ 'yield (MPa)': [c.cold, 119] }) },
  ],
  s4: [
    { tag: 'Method · An hour at 250 °C', lab: 'coldwork', scenario: 'anneal', setup(s) { s.TC = 250; }, read: (c) => ({ 'new share': [c.X, 0.486], 'new grains (MPa)': [c.fresh, 59.7], 'yield (MPa)': [c.sy, 168] }) },
    { tag: 'Situation · From 2 mm to half a millimetre', lab: 'coldwork', scenario: 'anneal', read: (c) => ({ 'soft again (MPa)': [c.sy, 59.6] }) },
  ],
  s5: [
    { tag: 'Method · Mild steel with fine grains', lab: 'grain', scenario: 'fine', read: (c) => ({ 'σ_y (MPa)': [c.sy, 304] }) },
    { tag: 'Situation · Beside the weld', lab: 'grain', scenario: 'coarse', setup(s) { s.fine = 1 / Math.sqrt(120); }, read: (c) => ({ 'σ_y (MPa)': [c.sy, 138] }) },
  ],
};

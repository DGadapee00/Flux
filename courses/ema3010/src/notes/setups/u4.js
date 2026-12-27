/** Unit 5 worked examples the labs can show. `tag` matches the text after "Worked example · ". */
export default {
  s2: [
    { tag: 'Method · An aluminum plate', lab: 'griffith', scenario: 'alu', read: (c) => ({ 'breaks at (MPa)': [c.sc, 135] }) },
    { tag: 'Situation · A safety factor of two', lab: 'griffith', scenario: 'safety', read: (c) => ({ 'a (mm)': [c.ac * 1000, 1.47] }) },
  ],
  s3: [
    { tag: 'Method · From 1 mm at 100 MPa', lab: 'paris', scenario: 'fifth', read: (c) => ({ 'runs at (mm)': [c.ac * 1000, 91.4], cycles: [c.N, 724000] }) },
    { tag: 'Situation · How long until the next inspection?', lab: 'paris', scenario: 'fifth', read: (c) => ({ 'cycles to find it': [c.window, 277000] }) },
  ],
  s4: [
    { tag: 'Method · A blade at 850 °C', lab: 'creep', scenario: 'base', read: (c) => ({ 'rate (1/s)': [c.rate, 1.01e-8], 'touches after (h)': [c.lifeH, 460] }) },
    { tag: 'Situation · Cool the blade', lab: 'creep', scenario: 'hotter', read: (c) => ({ 'touches after (h)': [c.lifeH, 34] }) },
  ],
};

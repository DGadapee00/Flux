/** Unit 6 worked examples the labs can show. `tag` matches the text after "Worked example · ". */
export default {
  s2: [{ tag: 'Method · Polystyrene at p = 0.99', lab: 'chains', scenario: 'mid', read: (c) => ({ 'number average (g/mol)': [c.Mn, 10400], 'weight average (g/mol)': [c.Mw, 20700] }) }],
  s5: [{ tag: 'Method · A hundred units', lab: 'chains', scenario: 'mid', read: (c) => ({ 'softens at (°C)': [c.Tg, 90.4] }) }],
  s3: [{ tag: 'Method · A pane at 500 °C', lab: 'chains', scenario: 'anneal', read: (c) => ({ 'days to sink 0.1 mm': [365.25 * 10 ** c.ly, 17] }) }],
  s6: [
    { tag: 'Method · Half glass, half epoxy', lab: 'composite', scenario: 'along', read: (c) => ({ 'along (GPa)': [c.E, 37.8], 'across (GPa)': [c.E2, 6.68], 'load on the fibres': [c.share, 0.954] }) },
    { tag: 'Situation · Ten degrees off', lab: 'composite', scenario: 'skew', read: (c) => ({ 'stiffness (GPa)': [c.E, 62.7], 'of the best': [c.kept, 0.45] }) },
  ],
  s4: [
    { tag: 'Method · Equal areas', lab: 'couple', scenario: 'equal', read: (c) => ({ 'mm a year': [c.rate, 0.066], 'years for 6 mm': [c.lasts, 91] }) },
    { tag: 'Situation · Rivets in a roof', lab: 'couple', scenario: 'rivet', read: (c) => ({ 'mm a year': [c.rate, 1.43], 'against equal areas': [c.rate / c.equal, 21.5] }) },
  ],
};

/** Unit 2 worked examples the labs can show. `tag` matches the text after "Worked example · ". */
export default {
  s1: [
    { tag: 'Method · One electronvolt, hot and cold', lab: 'vacancy', scenario: 'hot', read: (c) => ({ fraction: [c.c, 9.1e-6], 'per cm³': [c.perCm3, 7.7e17] }) },
    { tag: 'Situation · Out of the furnace and into the water', lab: 'vacancy', scenario: 'hot', setup(s) { s.T = 1300; }, read: (c) => ({ fraction: [c.c, 1.33e-4] }) },
  ],
  s2: [
    { tag: 'Method · Four hours at 900 °C', lab: 'diffusion', scenario: 'base', read: (c) => ({ '√(Dt) (mm)': [c.ell * 1e3, 0.292], 'carbon at 0.3 mm': [c.C(0.3e-3), 0.574], 'case (mm)': [c.depthMM, 0.278] }) },
    { tag: 'Situation · The grinder takes a little off', lab: 'diffusion', scenario: 'base', read: (c) => ({ 'carbon at 0.1 mm': [c.C(0.1e-3), 0.847] }) },
  ],
  s7: [
    { tag: 'Method · Fifty degrees more', lab: 'diffusion', scenario: 'base', setup(s) { s.TC = 950; }, read: (c) => ({ D: [c.D, 1.1e-11], 'case (mm)': [c.depthMM, 0.38] }) },
    { tag: 'Situation · A gear for a truck', lab: 'diffusion', scenario: 'base', setup(s) { Object.assign(s, { TC: 984, hours: 12 }); }, read: (c) => ({ D: [c.D, 1.63e-11], 'case (mm)': [c.depthMM, 0.8] }) },
  ],
};

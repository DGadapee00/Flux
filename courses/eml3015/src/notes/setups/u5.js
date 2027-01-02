/** Unit 5 worked examples linked to Buckingham Pi and Model labs. */
export default {
  s1: [
    { tag: 'sphere drag in water', lab: 'pi-groups', scenario: 'sphere', read: (c) => ({ 'Re': [c.Re, 49800], 'C_D': [c.Cd, 0.455] }) },
    { tag: 'large ball in air', lab: 'pi-groups', scenario: 'air', read: (c) => ({ 'Re': [c.Re, 66500], 'F (N)': [c.F, 0.213] }) },
    { tag: 'small bead in oil', lab: 'pi-groups', scenario: 'oil', read: (c) => ({ 'Re': [c.Re, 852], 'C_D': [c.Cd, 0.464] }) },
  ],
  s2: [
    { tag: '1/25 ship model in water', lab: 'model', scenario: 'tank', read: (c) => ({ 'V_m (m/s)': [c.Vm, 2.0], 'Re_m/Re_p': [c.reRatio, 0.008] }) },
    { tag: 'same ship model in mercury', lab: 'model', scenario: 'mercury', read: (c) => ({ 'V_m (m/s)': [c.Vm, 2.0], 'Re_m/Re_p': [c.reRatio, 0.0711] }) },
    { tag: 'submerged submarine model', lab: 'model', scenario: 'sub', read: (c) => ({ 'V_m (m/s)': [c.Vm, 160], 'Re_m/Re_p': [c.reRatio, 1.0] }) },
  ],
};

/** Unit 8 worked examples linked to Open channel and CD nozzle labs. */
export default {
  s1: [
    { tag: 'supercritical spillway flow', lab: 'channel', scenario: 'super', read: (c) => ({ 'Fr': [c.Fr, 3.16], 'y_c (m)': [c.yc, 0.861], 'y_2 (m)': [c.jump.y2, 1.596] }) },
    { tag: 'critical minimum energy', lab: 'channel', scenario: 'crit', read: (c) => ({ 'E_c (m)': [c.Ec, 1.291], 'Fr': [c.Fr, 1.0] }) },
    { tag: 'strong hydraulic jump', lab: 'channel', scenario: 'jump', read: (c) => ({ 'y_2 (m)': [c.jump.y2, 2.142], 'dE (m)': [c.jump.dE, 1.256] }) },
  ],
  s2: [
    { tag: 'subsonic unchoked nozzle', lab: 'choked', scenario: 'subsonic', read: (c) => ({ 'M_exit': [c.Mexit, 0.242], 'pSubCrit': [c.pSubCrit, 0.937] }) },
    { tag: 'shock inside diverging nozzle', lab: 'choked', scenario: 'shock', read: (c) => ({ 'M_exit': [c.Mexit, 0.396], 'pExitShock': [c.pExitShock, 0.513] }) },
    { tag: 'design supersonic expansion', lab: 'choked', scenario: 'design', read: (c) => ({ 'M_exit': [c.Mexit, 2.197], 'pDesign': [c.pDesign, 0.094] }) },
  ],
};

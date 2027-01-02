/** Unit 7 worked examples linked to Boundary layer, Drag, and Airfoil labs. */
export default {
  s1: [
    { tag: 'air at 5 m/s along a 1 m plate', lab: 'layer', scenario: 'air', read: (c) => ({ 'delta (mm)': [c.deltaEnd * 1000, 8.61], 'delta* (mm)': [c.deltaStar * 1000, 3.02] }) },
    { tag: 'transition at 10 m/s', lab: 'layer', scenario: 'faster', read: (c) => ({ 'x_tr (m)': [c.xTr, 0.769], 'delta (mm)': [c.deltaEnd * 1000, 5.34] }) },
  ],
  s2: [
    { tag: 'smooth football past its crisis', lab: 'drag', scenario: 'crisis', read: (c) => ({ 'C_D': [c.cd, 0.102], 'F_D (N)': [c.F, 1.458] }) },
    { tag: 'dimpled golf ball advantage', lab: 'drag', scenario: 'golf', read: (c) => ({ 'F_D (N)': [c.F, 0.333], 'coast (m)': [c.coast, 133.7] }) },
  ],
  s3: [
    { tag: 'cambered wing at cruise', lab: 'airfoil', scenario: 'cruise', read: (c) => ({ 'C_L': [c.CL, 0.522], 'L/D': [c.LoverD, 24.0] }) },
    { tag: 'stalled cambered wing', lab: 'airfoil', scenario: 'stall', read: (c) => ({ 'drag (N)': [c.drag, 3812], 'L/D': [c.LoverD, 3.61] }) },
  ],
};

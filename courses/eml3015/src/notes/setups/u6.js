/** Unit 6 worked examples linked to Pipe, Head loss, Network, and Pump labs. */
export default {
  s1: [
    { tag: 'olive oil in a 4 mm tube', lab: 'pipe', scenario: 'oil', read: (c) => ({ 'Q (mL/s)': [c.Q * 1e6, 1.118], 'umax (m/s)': [c.umax, 0.178] }) },
    { tag: 'doubling the radius', lab: 'pipe', scenario: 'oil-wide', read: (c) => ({ 'Q (mL/s)': [c.Q * 1e6, 17.89] }) },
  ],
  s2: [
    { tag: 'laminar oil in 5 cm steel', lab: 'headloss', scenario: 'laminar', read: (c) => ({ 'Re': [c.Re, 255], 'h_L (m)': [c.hL, 0.665] }) },
    { tag: 'rough water pipe', lab: 'headloss', scenario: 'rough', read: (c) => ({ 'f': [c.f, 0.0494], 'h_L (m)': [c.hL, 0.522] }) },
  ],
  s3: [
    { tag: 'shower running alone', lab: 'network', scenario: 'shower', read: (c) => ({ 'Q_s (L/s)': [c.Qs * 1000, 0.785], 'A share (%)': [c.shareA * 100, 54.7] }) },
    { tag: 'opening the downstairs tap', lab: 'network', scenario: 'tap', read: (c) => ({ 'Q_s (L/s)': [c.Qs * 1000, 0.328], 'H_J (m)': [c.HJ, 9.85] }) },
  ],
  s4: [
    { tag: 'normal pump delivery', lab: 'pump', scenario: 'normal', read: (c) => ({ 'Q (L/s)': [c.Q * 1000, 14.15], 'H (m)': [c.H, 26.99] }) },
    { tag: 'suction cavitation risk', lab: 'pump', scenario: 'cavitate', read: (c) => ({ 'NPSHa (m)': [c.NPSHa, 2.11] }) },
  ],
};

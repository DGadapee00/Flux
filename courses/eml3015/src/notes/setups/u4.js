/** Unit 4 worked examples linked to Bend, Bernoulli, and Flow meters labs. */
export default {
  s1: [
    { tag: 'a water elbow', lab: 'bend', scenario: 'elbow', read: (c) => ({ 'uIn (m/s)': [c.uIn, 2.89], 'dp (kPa)': [c.dp / 1000, 3.12] }) },
    { tag: 'tight bend doubles the push', lab: 'bend', scenario: 'tight', read: (c) => ({ 'dp (kPa)': [c.dp / 1000, 11.8] }) },
  ],
  s2: [
    { tag: 'safe throat constriction', lab: 'bernoulli', scenario: 'normal', read: (c) => ({ 'EGL (m)': [c.H0, 18.74], 'p2 (kPa)': [c.stations[1].pAbs / 1000, 112.6] }) },
    { tag: 'throat drops into cavitation', lab: 'bernoulli', scenario: 'cavitate', read: (c) => ({ 'v2 (m/s)': [c.stations[1].v, 28.3] }) },
  ],
  s3: [
    { tag: 'Venturi meter at 15 L/s', lab: 'flowmeter', scenario: 'venturi', read: (c) => ({ 'dp (kPa)': [c.dp / 1000, 28.4], 'loss (m)': [c.lossPermanent, 0.348] }) },
    { tag: 'orifice plate at the same flow', lab: 'flowmeter', scenario: 'orifice', read: (c) => ({ 'dp (kPa)': [c.dp / 1000, 71.0], 'loss (m)': [c.lossPermanent, 5.44] }) },
  ],
};

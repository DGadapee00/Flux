/** Unit 2 worked examples linked to the Manometer, Gate, Floating, and Accelerating tank labs. */
const gate3 = (s) => Object.assign(s, { fluid: 'water', d: 3, L: 2, b: 1, theta: 90 });

export default {
  s1: [
    {
      tag: 'water tank with a mercury U-tube',
      lab: 'manometer',
      scenario: 'water-hg',
      setup(s) {
        Object.assign(s, { pKpa: 15, f1: 'water', f2: 'mercury', h1: 0.25, theta: 90 });
      },
      read: (c) => ({ 'h2 (cm)': [c.h2 * 100, 13.1] }),
    },
    {
      tag: 'inclined oil manometer at 30°',
      lab: 'manometer',
      scenario: 'air-oil',
      setup(s) {
        Object.assign(s, { pKpa: 0.8, f1: 'air', f2: 'oil', h1: 0.05, theta: 30 });
      },
      read: (c) => ({ 'h2 (cm)': [c.h2 * 100, 9.49], 'L2 (cm)': [c.L2 * 100, 19.0] }),
    },
  ],
  s2: [
    { tag: 'a gate 3 m down', lab: 'gate', scenario: 'surface', setup: gate3, read: (c) => ({ F: [c.F / 1000, 78.3] }) },
  ],
  s3: [
    { tag: "where the gate's force acts", lab: 'gate', scenario: 'surface', setup: gate3, read: (c) => ({ ycp: [c.ycp, 4.08], hold: [c.hold / 1000, 42.4] }) },
  ],
  s4: [
    { tag: 'a wide barge', lab: 'float', scenario: 'wide', read: (c) => ({ 'BM (m)': [c.BM, 2.67], 'GM (m)': [c.GM, 1.42] }) },
    { tag: 'a narrow barge capsizes', lab: 'float', scenario: 'narrow', read: (c) => ({ 'GM (m)': [c.GM, -0.193] }) },
  ],
  s5: [
    {
      tag: 'water in a truck',
      lab: 'rigid-tank',
      scenario: 'truck',
      setup(s) {
        Object.assign(s, { mode: 'linear', fluid: 'water', ax: 3, az: 0 });
      },
      read: (c) => ({ angle: [c.angle, 17.0], rise: [c.rise * 100, 15.3], p: [c.pInner / 1000, 5.9] }),
    },
  ],
  s6: [
    {
      tag: 'water spun at 6 rad/s',
      lab: 'rigid-tank',
      scenario: 'spin',
      setup(s) {
        Object.assign(s, { mode: 'spin', fluid: 'water', omega: 6, az: 0 });
      },
      read: (c) => ({ drop: [c.rise * 100, 8.26], p: [c.pOuter / 1000, 5.21] }),
    },
  ],
};

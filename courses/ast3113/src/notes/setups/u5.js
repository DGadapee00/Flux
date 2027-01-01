export const U5 = {
  s1: [
    { tag: 'Earth with no such gas', lab: 'blanket', scenario: 'bare', read: (c) => ({ q: [c.taken, 238], T: [c.T, 255] }) },
    { tag: 'How much gas does Earth need?', lab: 'blanket', scenario: 'earth', read: (c) => ({ T: [c.T, 288], n: [c.n, 0.637] }) },
    { tag: 'Venus under a hundred blankets', lab: 'blanket', scenario: 'venus', read: (c) => ({ bare: [c.cold, 227], T: [c.T, 737] }) },
  ],
  s2: [
    { tag: 'Hydrogen leaves Earth', lab: 'keep', scenario: 'earth', read: (c) => ({ v: [c.rms, 4.99], r: [c.ratio, 2.16], f: [c.fast, 0.00287] }) },
    { tag: 'Nitrogen stays', lab: 'keep', scenario: 'nitrogen', read: (c) => ({ v: [c.rms, 0.944], r: [c.ratio, 11.4] }) },
  ],
  s3: [
    { tag: 'Above half the air', lab: 'column', scenario: 'half', read: (c) => ({ H: [c.H, 8.43], p: [c.share, 0.498], T: [c.T, 252] }) },
    { tag: 'A mild place on Venus', lab: 'column', scenario: 'venus', read: (c) => ({ T: [c.T, 352], P: [c.P, 1.08] }) },
  ],
};

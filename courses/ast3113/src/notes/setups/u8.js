export const U8 = {
  s1: [
    { tag: 'The first planet seen to cross', lab: 'transit', scenario: 'hd', setup(s) { s.x = 0; }, read: (c) => ({ k: [c.k, 0.1137], dip: [c.deep, 0.0129], h: [c.hours, 3.18] }) },
    { tag: 'The Earth from afar', lab: 'transit', scenario: 'earth', read: (c) => ({ dip: [c.deep, 8.39e-5], p: [c.chance, 0.00465] }) },
    { tag: 'A small star makes it easy', lab: 'transit', scenario: 'trappist', read: (c) => ({ dip: [c.deep, 0.005], P: [c.P, 6.1] }) },
  ],
  s2: [
    { tag: 'The first planet of a star like ours', lab: 'wobble', scenario: 'peg', read: (c) => ({ K: [c.K, 54.9], a: [c.a, 0.0529], m: [c.least, 0.466] }) },
    { tag: 'The Earth moves the Sun', lab: 'wobble', scenario: 'earth', read: (c) => ({ K: [c.K, 0.0895] }) },
  ],
  s3: [
    { tag: 'A puffy giant', lab: 'sniff', scenario: 'wasp', read: (c) => ({ H: [c.H, 984], one: [c.one, 4.17e-4] }) },
    { tag: 'Air like ours, far away', lab: 'sniff', scenario: 'rocky', read: (c) => ({ H: [c.H, 7.45], one: [c.one, 1.38e-5] }) },
  ],
};

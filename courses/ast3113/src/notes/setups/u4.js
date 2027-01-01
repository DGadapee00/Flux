export const U4 = {
  s1: [
    { tag: 'Earth from two numbers', lab: 'core', scenario: 'earth', read: (c) => ({ rock: [c.rock, 4.03], k: [c.k, 0.3308], km: [c.km, 3800] }) },
    { tag: 'The Moon is nearly all rock', lab: 'core', scenario: 'moon', read: (c) => ({ km: [c.km, 448], share: [100 * c.massShare, 3.6] }) },
    { tag: 'Ganymede under its ice', lab: 'core', scenario: 'ganymede', read: (c) => ({ rock: [c.rock, 1.35], km: [c.km, 1372] }) },
  ],
  s3: [{ tag: 'A cold start', lab: 'warm', scenario: 'cold', read: (c) => ({ mid: [c.middle, 1720], r: [c.heat, 7.4e-12] }) }],
  s4: [
    { tag: 'An asteroid 100 km in radius', lab: 'warm', scenario: 'hundred', read: (c) => ({ fade: [c.fade * 1000, 32.1], mid: [c.middle, 809] }) },
    { tag: 'A ball as large as the Moon', lab: 'warm', scenario: 'moon', read: (c) => ({ fade: [c.fade, 9.7], lid: [c.lid, 262] }) },
  ],
};

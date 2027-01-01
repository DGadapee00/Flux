export const U6 = {
  s1: [
    { tag: 'The heat of Io', lab: 'icemoon', scenario: 'io', read: (c) => ({ E: [c.heat, 9.34e13], F: [c.tidal, 2.24] }) },
    { tag: 'The ice of Europa', lab: 'icemoon', scenario: 'europa', read: (c) => ({ F: [c.flow, 0.0439], D: [c.ice, 12.8] }) },
  ],
  s3: [
    { tag: 'Halley at its nearest', lab: 'comet', scenario: 'halley', read: (c) => ({ S: [c.inn, 948], T: [c.T, 202.2], s: [c.share, 0.9], g: [c.gas, 22840] }) },
    { tag: '67P at its nearest', lab: 'comet', scenario: '67p', read: (c) => ({ S: [c.inn, 212], T: [c.T, 190.6], g: [c.gas, 146] }) },
  ],
  s4: [
    { tag: 'The rock over Chelyabinsk', lab: 'impact', scenario: 'chelyabinsk', read: (c) => ({ m: [c.kg, 1.38e7], E: [c.joules, 2.5e15], z: [c.burst, 31] }) },
    { tag: 'The rock of Chicxulub', lab: 'impact', scenario: 'chicxulub', read: (c) => ({ m: [c.kg, 1.36e15], E: [c.joules, 2.72e23] }) },
  ],
};

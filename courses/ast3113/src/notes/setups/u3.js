export const U3 = {
  s1: [
    { tag: 'Where Apollo 11 landed', lab: 'craters', scenario: 'tranquil', read: (c) => ({ n: [c.count, 67] }) },
    { tag: 'Old hills beside the lava', lab: 'craters', scenario: 'old', read: (c) => ({ n: [c.count, 136] }) },
  ],
  s2: [
    { tag: 'The age of the Solar System', lab: 'isochron', scenario: 'meteorite', read: (c) => ({ m: [c.slope, 0.0662], t: [c.age, 4.55] }) },
    { tag: 'A granite with little time', lab: 'isochron', scenario: 'granite', read: (c) => ({ m: [c.slope, 0.00423], t: [c.age, 0.3] }) },
  ],
  s3: [
    { tag: 'Everest', lab: 'mountain', scenario: 'everest', read: (c) => ({ most: [c.most, 9.44], load: [c.load, 234] }) },
    { tag: 'Olympus Mons', lab: 'mountain', scenario: 'olympus', read: (c) => ({ most: [c.most, 23.2], load: [c.load, 236] }) },
  ],
  s4: [{ tag: 'A face half a billion years old', lab: 'craters', scenario: 'venus', read: (c) => ({ n: [c.count, 4.2] }) }],
};

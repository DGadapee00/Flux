export default {
  s1: [{ tag: 'The energy of a pair', lab: 'exchange', scenario: 'fermi', read: (c) => ({ E: [c.E, 1.88] }) }],
  s2: [
    { tag: 'Three kinds of pair', lab: 'exchange', scenario: 'base', read: (c) => ({ gap: [c.gapSize, 0.321] }) },
    { tag: 'Close encounters', lab: 'exchange', scenario: 'fermi', read: (c) => ({ P: [c.P, 0.112], plain: [c.plain, 0.399] }) },
  ],
  s3: [
    { tag: 'Six electrons', lab: 'filling', scenario: 'base', read: (c) => ({ E: [c.total, 10.5], up: [c.step, 2.63], light: [c.light, 471] }) },
    { tag: 'The color of a carrot', lab: 'filling', scenario: 'carotene', read: (c) => ({ up: [c.step, 1.5], light: [c.light, 826] }) },
  ],
  s5: [
    { tag: 'The settings that do best', lab: 'bell', scenario: 'base', read: (c) => ({ S: [c.S, 2.83] }) },
    { tag: 'A weaker choice', lab: 'bell', scenario: 'close', read: (c) => ({ S: [c.S, 2.6] }) },
  ],
};

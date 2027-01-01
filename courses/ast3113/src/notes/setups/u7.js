export const U7 = {
  s1: [
    { tag: 'Ice at Jupiter, none at Earth', lab: 'disc', scenario: 'jupiter', read: (c) => ({ T: [c.T, 123], line: [c.line, 2.71], s: [c.sigma, 25.3] }) },
  ],
  s3: [
    { tag: 'A rock aimed wide', lab: 'gather', scenario: 'slow', read: (c) => ({ e: [c.out, 0.648], b: [c.wide, 3.39], F: [c.times, 11.5] }) },
    { tag: 'An asteroid and the Earth', lab: 'gather', scenario: 'earth', read: (c) => ({ b: [c.wide, 1.25], F: [c.times, 1.56] }) },
    { tag: 'A seed at 1 AU', lab: 'disc', scenario: 'earth', read: (c) => ({ M: [c.mass, 0.0394], w: [c.reach, 0.0117] }) },
  ],
  s4: [
    { tag: 'Is this core large enough?', lab: 'disc', scenario: 'rich', read: (c) => ({ M: [c.mass, 13.2], s: [c.sigma, 126.5] }) },
    { tag: 'A disc round a small red star', lab: 'disc', scenario: 'dwarf', read: (c) => ({ line: [c.line, 0.271], T: [c.T, 125] }) },
  ],
};

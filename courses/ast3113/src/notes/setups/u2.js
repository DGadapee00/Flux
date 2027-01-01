export const U2 = {
  s1: [{ tag: 'How much does Earth stretch the Moon?', lab: 'tide', scenario: 'moon', read: (c) => ({ pct: [100 * c.ratio, 0.0015] }) }],
  s3: [
    { tag: 'The edge of Saturn’s rings', lab: 'tide', scenario: 'rings', read: (c) => ({ limit: [c.liquid, 2.22], share: [100 * c.ratio, 12.8] }) },
    { tag: 'A comet torn by Jupiter', lab: 'tide', scenario: 'levy', read: (c) => ({ limit: [c.liquid, 3.38], share: [c.ratio, 2.25] }) },
    { tag: 'Phobos on borrowed time', lab: 'tide', scenario: 'phobos', read: (c) => ({ limit: [c.liquid, 3.14], share: [100 * c.ratio, 20.2] }) },
  ],
  s4: [
    { tag: 'Earth’s leash', lab: 'leash', scenario: 'moon', read: (c) => ({ km: [c.km / 1000, 384], f: [c.f, 0.257] }) },
    { tag: 'The Moon at twice its distance', lab: 'leash', scenario: 'twice', read: (c) => ({ km: [c.km / 1000, 769], month: [c.month * 365.25, 77.7] }) },
  ],
  s5: [
    { tag: 'The gap at 2.5 AU', lab: 'meet', scenario: 'three', read: (c) => ({ P: [c.P, 3.957], S: [c.S, 5.94], turn: [c.turn, 180] }) },
    { tag: 'An ordinary asteroid', lab: 'meet', scenario: 'free', read: (c) => ({ P: [c.P, 4.44], S: [c.S, 7.08], turn: [c.turn, 214.8] }) },
  ],
};

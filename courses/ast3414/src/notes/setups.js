/** Worked examples the labs can show. `tag` matches the text after "Worked example · ". */
export const SETUPS = {
  u1: {
    s1: [{ tag: 'The bright point in Virgo', lab: 'galaxies', scenario: 'now', setup(s) { s.d = 701.5; }, read: (c) => ({ v: [c.v, 47500], share: [c.share, 0.158] }) }],
    s2: [{ tag: 'The Hercules Cluster', lab: 'galaxies', scenario: 'now', setup(s) { s.d = 162; }, read: (c) => ({ v: [c.v, 10970], d: [c.d, 162] }) }],
    s3: [
      { tag: 'The view from the second galaxy', lab: 'galaxies', scenario: 'now', setup(s) { s.d = 200; }, read: (c) => ({ v: [c.v, 13540] }) },
      { tag: 'An age from the faster rate', lab: 'galaxies', scenario: 'fast', read: (c) => ({ t: [c.back, 13.3] }) },
    ],
    s4: [
      { tag: 'The small wood', lab: 'night', scenario: 'edge', read: (c) => ({ l: [c.free, 100], b: [c.share, 0.259] }) },
      { tag: 'The deep forest', lab: 'night', scenario: 'deep', read: (c) => ({ l: [c.free, 55.6], b: [c.share, 0.961] }) },
    ],
  },
  u2: {
    s1: [
      { tag: 'Light from 3C 273', lab: 'stretch', scenario: 'quasar', read: (c) => ({ a: [c.sent, 0.864], t: [c.travel, 2.04] }) },
      { tag: 'The galaxy record', lab: 'stretch', scenario: 'far', read: (c) => ({ a: [c.sent, 0.0653], t: [c.age, 0.287] }) },
    ],
    s2: [
      { tag: 'Three distances at z = 1', lab: 'stretch', scenario: 'one', read: (c) => ({ now: [c.now, 11.1], then: [c.then, 5.54], t: [c.travel, 7.94] }) },
      { tag: 'Faster than light?', lab: 'stretch', scenario: 'far', read: (c) => ({ v: [c.speedNow, 2.34], then: [c.then, 2.21] }) },
    ],
    s3: [
      { tag: 'An eighth of a ball', lab: 'triangle', scenario: 'eighth', read: (c) => ({ sum: [c.sum, 270], A: [c.area, 1.571] }) },
      { tag: 'Three cities', lab: 'triangle', scenario: 'ball', setup(s) { s.s = 0.2; }, read: (c) => ({ extra: [c.sum, 180.99] }) },
      { tag: 'A thin triangle', lab: 'triangle', scenario: 'saddle', read: (c) => ({ sum: [c.sum, 136.3], each: [c.angle, 45.4], A: [c.area, 0.763] }) },
    ],
    s4: [{ tag: 'Once round a circle', lab: 'triangle', scenario: 'ball', setup(s) { s.s = 1; }, read: (c) => ({ round: [c.round, 5.29], flat: [c.plainRound, 6.28] }) }],
  },
  u3: {
    s1: [
      { tag: 'The critical density today', lab: 'throw', scenario: 'edge', read: (c) => ({ n: [c.crit, 5.15], omega: [c.omega, 1] }) },
      { tag: 'All the matter we know of', lab: 'throw', scenario: 'ours', read: (c) => ({ omega: [c.omega, 0.311], t: [c.age, 11.6] }) },
      { tag: 'Three times the critical density', lab: 'throw', scenario: 'heavy', read: (c) => ({ top: [c.top, 1.5], end: [c.crunch, 48.1] }) },
    ],
    s2: [
      { tag: 'When light and matter were equal', lab: 'mix', scenario: 'even', read: (c) => ({ a: [c.a, 2.94e-4], T: [c.T, 9280], t: [c.age, 5.1e-5] }) },
      { tag: 'When the fog cleared', lab: 'mix', scenario: 'clear', read: (c) => ({ r: [c.r, 0.242], m: [c.m, 0.758] }) },
    ],
    s3: [
      { tag: 'Matter only', lab: 'fate', scenario: 'matter', read: (c) => ({ t: [c.age, 9.63] }) },
      { tag: 'The measured mix', lab: 'fate', scenario: 'ours', read: (c) => ({ t: [c.age, 13.8] }) },
    ],
    s4: [
      { tag: 'When did the push win?', lab: 'mix', scenario: 'now', setup(s) { s.logA = Math.log10(0.608); }, read: (c) => ({ t: [c.age, 7.63], m: [c.m, 0.666] }) },
      { tag: 'The empty future', lab: 'mix', scenario: 'later', read: (c) => ({ L: [c.L, 0.947] }) },
      { tag: 'Twice the critical density', lab: 'fate', scenario: 'crunch', read: (c) => ({ t: [c.age, 8.24], top: [c.turn, 2] }) },
    ],
  },
  u4: {
    s1: [
      { tag: 'A supernova near by', lab: 'candle', scenario: 'near', read: (c) => ({ m: [c.seen, 17.43], D: [c.D, 222], now: [c.now, 211.6] }) },
      { tag: 'A supernova at z = 0.5', lab: 'candle', scenario: 'ours', read: (c) => ({ D: [c.D, 2823], m: [c.seen, 22.95], now: [c.now, 1882] }) },
    ],
    s2: [
      { tag: 'Brightness against matter only', lab: 'candle', scenario: 'ours', read: (c) => ({ share: [c.share, 0.697], plain: [c.plain, 2358] }) },
      { tag: 'Is low density enough?', lab: 'candle', scenario: 'thin', read: (c) => ({ share: [c.share, 0.845], D: [c.D, 2565] }) },
    ],
    s3: [
      { tag: 'A galaxy like ours at z = 0.1', lab: 'ruler', scenario: 'near', read: (c) => ({ a: [c.angle, 16.1], then: [c.thenGly, 1.28] }) },
      { tag: 'The same galaxy at z = 6', lab: 'ruler', scenario: 'far', read: (c) => ({ a: [c.angle, 5.25], then: [c.thenGly, 3.93] }) },
      { tag: 'The ruler in the sky', lab: 'ruler', scenario: 'sound', read: (c) => ({ a: [c.angle / 3600, 4.42] }) },
    ],
    s4: [{ tag: 'The rate from a near supernova', lab: 'candle', scenario: 'near', read: (c, s) => ({ H: [(299792 * s.z) / c.now, 70.8] }) }],
  },
  u5: {
    s1: [
      { tag: 'The light around you', lab: 'glow', scenario: 'now', read: (c) => ({ peak: [c.peak, 1.063], n: [c.cc, 411] }) },
      { tag: 'A sky as warm as you', lab: 'glow', scenario: 'warm', read: (c) => ({ a: [c.a, 0.00879], z: [c.z, 112.7] }) },
      { tag: 'The light when it set out', lab: 'glow', scenario: 'clear', read: (c) => ({ T: [c.T, 2971], nm: [c.peak * 1e6, 975] }) },
    ],
    s2: [
      { tag: 'Half and half', lab: 'fog', scenario: 'half', read: (c) => ({ x: [c.x, 0.5], z: [c.z, 1370] }) },
      { tag: 'How far did light go?', lab: 'fog', scenario: 'hot', read: (c) => ({ l: [c.path, 2350], x: [c.x, 0.979] }) },
    ],
    s4: [
      { tag: 'The angle in flat space', lab: 'patches', scenario: 'flat', read: (c) => ({ d: [c.degrees, 0.597], D: [c.D, 13890] }) },
      { tag: 'If space were like a ball', lab: 'patches', scenario: 'ball', read: (c) => ({ d: [c.degrees, 0.696], D: [c.D, 11920], s: [c.straight, 14250] }) },
    ],
  },
  u6: {
    s1: [{ tag: 'One second', lab: 'neutrons', scenario: 'freeze', read: (c) => ({ kT: [c.T, 0.865], H: [c.H, 0.5] }) }],
    s2: [
      { tag: 'A hundredth of a second', lab: 'neutrons', scenario: 'early', read: (c) => ({ kT: [c.T, 8.59], x: [c.X, 0.463] }) },
      { tag: 'Waiting for fusion', lab: 'neutrons', scenario: 'start', read: (c) => ({ x: [c.X, 0.125], pn: [c.pn, 7.02] }) },
    ],
    s3: [
      { tag: 'One in seven', lab: 'helium', scenario: 'ours', read: (c) => ({ Y: [c.Y, 0.25] }) },
      { tag: 'When does deuterium last?', lab: 'helium', scenario: 'ours', read: (c) => ({ t: [c.t, 223], T: [c.heat, 8.8e8] }) },
    ],
    s4: [
      { tag: 'From photons to atoms', lab: 'helium', scenario: 'ours', read: (c) => ({ n: [c.atoms, 0.252], share: [c.share, 4.9] }) },
      { tag: 'A fourth kind of neutrino', lab: 'helium', scenario: 'four', read: (c) => ({ Y: [c.Y, 0.262], x: [c.X, 0.131] }) },
      { tag: 'Six times fewer atoms', lab: 'helium', scenario: 'thin', read: (c) => ({ Y: [c.Y, 0.24], t: [c.t, 256] }) },
    ],
  },
  u7: {
    s2: [
      { tag: 'A galaxy as a lens', lab: 'lens', scenario: 'line', read: (c) => ({ E: [c.E, 1.28], DL: [c.Dl, 948], DS: [c.Ds, 1698], DLS: [c.Dls, 1082] }) },
      { tag: 'Two pictures', lab: 'lens', scenario: 'galaxy', read: (c) => ({ far: [c.far, 1.56], near: [c.near, 1.06] }) },
      { tag: 'Weighing a cluster', lab: 'lens', scenario: 'cluster', read: (c) => ({ E: [c.E, 45.7], M: [c.M, 2e14], R: [c.across, 143] }) },
    ],
    s3: [
      { tag: 'Gas alone is not enough', lab: 'growth', scenario: 'gas', read: (c) => ({ times: [c.times, 705], now: [c.now, 0.0705] }) },
      { tag: 'A strong dark ripple', lab: 'growth', scenario: 'dark', read: (c) => ({ now: [c.now, 2.23], a: [c.done, 0.65], age: [c.doneAge, 8.3] }) },
      { tag: 'The first lumps', lab: 'growth', scenario: 'early', read: (c) => ({ a: [c.done, 0.0937], age: [c.doneAge, 0.493] }) },
    ],
  },
  u8: {
    s1: [
      { tag: 'Two patches 60 degrees apart', lab: 'horizon', scenario: 'apart', read: (c) => ({ apart: [c.apart, 13890], reach: [c.reach, 281], times: [c.times, 24.7] }) },
      { tag: 'How close is close enough?', lab: 'horizon', scenario: 'close', read: (c) => ({ widest: [c.widest, 2.32] }) },
    ],
    s3: [
      { tag: 'How much is enough?', lab: 'horizon', scenario: 'inflated', read: (c) => ({ need: [c.need, 60.3], half: [c.half, 6950] }) },
      { tag: 'What is left of a bend', lab: 'flat', scenario: 'enough', read: (c) => ({ before: [c.before, 1], end: [c.end, 3.48e-57], now: [c.now, 3.87e-5] }) },
      { tag: 'At the edge of what we could see', lab: 'flat', scenario: 'edge', read: (c) => ({ before: [c.before, -0.5], now: [c.now, -0.00192] }) },
      { tag: 'Too short a burst', lab: 'flat', scenario: 'short', read: (c) => ({ now: [c.now, 344], omega: [c.omegaNow, 0.0029] }) },
    ],
  },
};

/** An example's tag as the notes write it, without "Worked example · ". */
export function exampleTag(tagText) {
  return tagText.replace(/^\s*Worked examples?\s*(·\s*)?/, '').trim();
}

/** Index of each tag's setup, or −1 when that example has no lab setup. */
export function matchExamples(exam, sectionId, tags) {
  const list = setupsFor(exam, sectionId);
  return tags.map((raw) => list.findIndex((ex) => ex.tag === exampleTag(raw)));
}

export function setupsFor(exam, sectionId) {
  return SETUPS[exam]?.[sectionId] || [];
}

/** Reset the slice to the example's scenario, then write its numbers. */
export function applyExample(lab, slice, ex) {
  const list = typeof lab.scenarios === 'function' ? lab.scenarios() : lab.scenarios || [];
  const id = ex.scenario ?? list[0]?.id;
  if (id != null && lab.applyScenario) lab.applyScenario(id, slice);
  ex.setup?.(slice);
  slice.dirty = true;
}

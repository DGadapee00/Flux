/** Worked examples the labs can show. `tag` matches the text after "Worked example · ". */
export const SETUPS = {
  u1: {
    s1: [{ tag: 'A telescope with nothing in the way', lab: 'reach', scenario: 'clear', read: (c) => ({ d: [c.d, 4.37] }) }],
    s2: [
      { tag: 'How far Herschel saw', lab: 'reach', scenario: 'herschel', read: (c) => ({ d: [c.d, 1.86], ly: [c.ly, 6060] }) },
      { tag: 'A bigger telescope barely helps', lab: 'reach', scenario: 'big', read: (c) => ({ d: [c.d, 13.4], clear: [c.clear, 6300] }) },
    ],
    s3: [
      { tag: 'From where the Sun is', lab: 'center', scenario: 'sun', read: (c) => ({ toward: [c.toward, 138], away: [c.away, 12], mean: [c.mean, 8.2] }) },
      { tag: 'If we were 3 kpc out', lab: 'center', scenario: 'near', read: (c) => ({ toward: [c.toward, 121], away: [c.away, 29] }) },
    ],
    s4: [
      { tag: 'Barnard’s Star', lab: 'motion', scenario: 'barnard', read: (c) => ({ mu: [c.mu, 10.39], v: [c.v, 142.5], moon: [c.moon, 173] }) },
      { tag: 'A star that seems to stand still', lab: 'motion', scenario: 'head', read: (c) => ({ p: [c.p, 0.2], shift: [c.shift, -0.1313] }) },
    ],
    s5: [{ tag: 'A visitor from the halo', lab: 'motion', scenario: 'halo', read: (c) => ({ v: [c.v, 233], mu: [c.mu, 0.844] }) }],
  },
  u2: {
    s1: [
      { tag: 'A hot star turned yellow', lab: 'dust', scenario: 'blue', read: (c) => ({ E: [c.E, 0.516], A: [c.A, 1.6], left: [c.leftV, 0.23], far: [c.far, 2.09] }) },
      { tag: 'A dark cloud in two kinds of light', lab: 'dust', scenario: 'infrared', read: (c) => ({ V: [c.leftV, 1e-4], A: [c.here, 1.76], left: [c.left, 0.198] }) },
    ],
    s2: [
      { tag: 'A hot star in a cloud', lab: 'bubble', scenario: 'hot', read: (c) => ({ R: [c.full, 3.15], t: [c.trec, 1219] }) },
      { tag: 'The same star in thicker gas', lab: 'bubble', scenario: 'dense', read: (c) => ({ R: [c.full, 0.679] }) },
    ],
    s5: [
      { tag: 'A small cloud holds', lab: 'collapse', scenario: 'small', read: (c) => ({ MJ: [c.MJ, 17], ratio: [c.ratio, 0.442] }) },
      { tag: 'A dense core falls', lab: 'collapse', scenario: 'core', read: (c) => ({ MJ: [c.MJ, 1.7] }) },
      { tag: 'A hundred Suns let go', lab: 'collapse', scenario: 'cloud', read: (c) => ({ MJ: [c.MJ, 17], fall: [c.fall, 1.066], cores: [c.cores, 5.88] }) },
    ],
  },
  u3: {
    s1: [{ tag: 'Weighing everything inside our orbit', lab: 'spin', scenario: 'sun', read: (c) => ({ M: [c.M / 1e11, 1.01], lap: [c.lap, 219] }) }],
    s2: [
      { tag: 'The speed that should be', lab: 'spin', scenario: 'bare', read: (c) => ({ V: [c.V, 109], M: [c.M / 1e10, 5.48] }) },
      { tag: 'How much of it is dark?', lab: 'spin', scenario: 'out', read: (c) => ({ V: [c.V, 228], dark: [c.dark, 0.773], M: [c.M / 1e11, 2.42] }) },
    ],
    s3: [
      { tag: 'Reading one cloud', lab: 'sightline', scenario: 'near', read: (c) => ({ R: [c.R, 5.14], v: [c.v, 68.4], other: [c.other, 10.2] }) },
      { tag: 'The fastest gas on the line', lab: 'sightline', scenario: 'tangent', read: (c) => ({ R: [c.R, 4.1], v: [c.v, 115] }) },
    ],
    s4: [
      { tag: 'One lap later', lab: 'arms', scenario: 'lap', read: (c) => ({ pitch: [c.pitch, 6.32], turns: [c.turns, 1] }) },
      { tag: 'A billion years later', lab: 'arms', scenario: 'billion', read: (c) => ({ pitch: [c.pitch, 1.82], wraps: [c.wraps, 6.72] }) },
      { tag: 'Where stars keep step', lab: 'arms', scenario: 'start', read: (c) => ({ co: [c.co, 9.2], between: [c.between, 1008] }) },
    ],
  },
  u4: {
    s2: [
      { tag: 'Weighing with S2', lab: 's2', scenario: 'real', read: (c) => ({ M: [c.M / 1e6, 4.24] }) },
      { tag: 'S2 at its closest', lab: 's2', scenario: 'pass', read: (c) => ({ near: [c.near, 118], v: [c.v, 7740] }) },
    ],
    s4: [
      { tag: 'The shadow at our center', lab: 'shadow', scenario: 'milky', read: (c) => ({ size: [c.size, 53.8], au: [c.au, 0.0849] }) },
      { tag: 'The heavy one far away', lab: 'shadow', scenario: 'm87', read: (c) => ({ size: [c.size, 40.7], au: [c.au, 128] }) },
    ],
    s5: [
      { tag: 'The Sun at our own black hole', lab: 'torn', scenario: 'ours', read: (c) => ({ au: [c.au, 0.953], ratio: [c.ratio, 11.2] }) },
      { tag: 'The Sun at a giant', lab: 'torn', scenario: 'giant', read: (c) => ({ au: [c.au, 5.86], rs: [c.rsau, 19.7] }) },
    ],
  },
  u5: {
    s2: [
      { tag: 'Twice the half-light radius', lab: 'light', scenario: 'wide', read: (c) => ({ share: [c.share, 0.848], C: [c.C, 2.8] }) },
      { tag: 'The same circle on an elliptical', lab: 'light', scenario: 'halo', read: (c) => ({ share: [c.share, 0.69], dim: [c.dim, 0.403], C: [c.C, 5.27] }) },
    ],
    s3: [{ tag: 'From a line to a distance', lab: 'width', scenario: 'spiral', read: (c) => ({ W: [c.W, 381], L: [c.L / 1e10, 2.93], M: [c.M, -21.4], m: [c.m, 10.1] }) }],
    s4: [
      { tag: 'A star in Andromeda', lab: 'cepheid', scenario: 'm31', read: (c) => ({ M: [c.M, -5.19], d: [c.d / 1e5, 7.56] }) },
      { tag: 'The galaxy M100', lab: 'cepheid', scenario: 'm100', read: (c) => ({ M: [c.M, -5.15], mpc: [c.mpc, 16.9] }) },
      { tag: 'Now there is dust', lab: 'cepheid', scenario: 'dusty', read: (c) => ({ mpc: [c.mpc, 10.7] }) },
    ],
  },
  u6: {
    s3: [
      { tag: 'The ring of a cluster', lab: 'lens', scenario: 'ring', setup: (s) => { s.logM = Math.log10(4e14); }, read: (c) => ({ E: [c.E, 40.3] }) },
      { tag: 'Two images of a quasar', lab: 'lens', scenario: 'galaxy', read: (c) => ({ E: [c.E, 2.02], far: [c.far, 2.58], near: [c.near, -1.58] }) },
    ],
    s4: [
      { tag: 'The dwarf in Sagittarius', lab: 'strip', scenario: 'dwarf', read: (c) => ({ r: [c.r, 1.87], host: [c.host / 1e11, 2.46] }) },
      { tag: 'The Large Magellanic Cloud', lab: 'strip', scenario: 'cloud', read: (c) => ({ r: [c.r, 12.7], host: [c.host / 1e11, 6.15] }) },
    ],
    s5: [
      { tag: 'A large satellite', lab: 'sink', scenario: 'cloud', read: (c) => ({ T: [c.T, 2.55] }) },
      { tag: 'A light one', lab: 'sink', scenario: 'small', read: (c) => ({ T: [c.T, 50.9] }) },
    ],
  },
  u7: {
    s2: [
      { tag: 'Running a quasar', lab: 'feed', scenario: 'quasar', read: (c) => ({ D: [c.D, 5], L: [c.suns / 1e12, 7.4] }) },
      { tag: 'The heat of the inner disc', lab: 'feed', scenario: 'quasar', read: (c) => ({ T: [c.T, 59300], wave: [c.wave, 48.8] }) },
    ],
    s3: [{ tag: 'The least mass for a quasar', lab: 'feed', scenario: 'quasar', read: (c) => ({ share: [c.f, 0.225], least: [(c.M * c.f) / 1e8, 2.25] }) }],
    s4: [
      { tag: 'Six times light speed', lab: 'jet', scenario: 'near', read: (c) => ({ seen: [c.seen, 5.91], days: [c.wait * 365.25, 10.6] }) },
      { tag: 'How fast at the least?', lab: 'jet', scenario: 'blazar', setup: (s) => { s.th = 5.7; }, read: (c) => ({ seen: [c.seen, 9.96], b: [c.b, 0.995] }) },
    ],
    s5: [{ tag: 'Weigh it by its echo', lab: 'echo', scenario: 'seyfert', read: (c) => ({ R: [c.R, 3460], M: [c.M / 1e7, 6.25] }) }],
  },
};

/** An example's tag as the notes write it, without "Worked example · ". */
export function exampleTag(tagText) {
  return tagText.replace(/^\s*Worked examples?\s*(·\s*)?/, '').trim();
}

/** Index of each tag's setup, or −1 when that example has no lab setup. */
export function matchExamples(exam, sectionId, tags) {
  const list = setupsFor(exam, sectionId);
  let untagged = -1;
  return tags.map((raw) => {
    const tag = exampleTag(raw);
    if (!tag) untagged++;
    return list.findIndex((ex) => (tag ? ex.tag === tag : ex.tag == null && ex.n === untagged));
  });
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


/**
 * Worked examples the labs can show, by unit and section. `tag` matches the text after "Worked example · " in the
 * notes. `read` gives each number of the example as [the lab's, the notes'], and the tests compare them.
 */
export const SETUPS = {
  u1: {
    s1: [
      { tag: 'Lead’s dark ring', lab: 'probe', scenario: 'lead', setup(s) { s.angle = 29; }, read: (c) => ({ dark: [c.dark, 28.9], R: [c.R, 7.11] }) },
      { tag: 'A smaller target', lab: 'probe', scenario: 'calcium', setup(s) { s.angle = 31.5; }, read: (c) => ({ dark: [c.dark, 31.3], R: [c.R, 4.1] }) },
    ],
    s3: [
      { tag: 'Helium-4', lab: 'binding', scenario: 'base', read: (c) => ({ d: [c.defect, 0.030377], B: [c.B, 28.3], per: [c.per, 7.07] }) },
      { tag: 'Uranium-235', lab: 'binding', scenario: 'uranium', read: (c) => ({ d: [c.defect, 1.91506], B: [c.B, 1784], per: [c.per, 7.59] }) },
    ],
    s4: [
      { tag: 'Calcium-40, then one more', lab: 'pull', scenario: 'after', read: (c) => ({ S: [c.S, 8.36] }) },
      { tag: 'The odd one in tin', lab: 'pull', scenario: 'tin', setup(s) { s.A = 119; }, read: (c) => ({ S: [c.S, 6.48] }) },
    ],
  },
  u2: {
    s1: [
      { tag: 'Iodine for a thyroid', lab: 'decay', scenario: 'start', setup(s) { s.x = 24 / 8.025; }, read: (c) => ({ A0: [c.A0, 1e9], A: [c.A, 0.126e9], x: [c.t / 86400, 24] }) },
      { tag: 'A scan, one day on', lab: 'decay', scenario: 'base', read: (c) => ({ left: [c.left, 0.0627] }) },
    ],
    s2: [
      { tag: 'The generator after a day', lab: 'chain', scenario: 'moly', setup(s) { s.x = 24 / 6.007; }, read: (c) => ({ parent: [c.one, 0.777], daughter: [c.two, 0.786], peak: [c.best * c.T2, 22.8] }) },
      { tag: 'Strontium and yttrium', lab: 'chain', scenario: 'strontium', read: (c) => ({ daughter: [c.ratio, 0.875] }) },
    ],
    s3: [
      { tag: 'Radium-226', lab: 'alpha', scenario: 'radium', read: (c) => ({ R: [c.R, 9.17], V: [c.height, 27.0], b: [c.out, 50.9], G: [c.G, 72.8] }) },
      { tag: 'Polonium-212', lab: 'alpha', scenario: 'fast', read: (c) => ({ V: [c.height, 26.2], b: [c.out, 26.4], G: [c.G, 32.3] }) },
    ],
    s4: [
      { tag: 'An electron from phosphorus', lab: 'beta', scenario: 'phosphorus', setup(s) { s.part = 0.684 / 1.711; }, read: (c) => ({ nu: [c.rest, 1.027], v: [c.speed, 0.904], mean: [c.mean, 0.72] }) },
      { tag: 'A slow one from carbon', lab: 'beta', scenario: 'carbon', setup(s) { s.part = 50 / 156.5; }, read: (c) => ({ nu: [c.rest, 0.1065], v: [c.speed, 0.413] }) },
    ],
    s6: [
      { tag: 'The boat', lab: 'decay', scenario: 'old', setup(s) { s.x = 2930 / 5700; }, read: (c) => ({ left: [c.left, 0.7], t: [c.t / 3.15576e7, 2930] }) },
    ],
  },
  u3: {
    s1: [
      { tag: 'A tumor 16 cm deep', lab: 'range', scenario: 'tumor', setup(s) { s.logE = Math.log10(150); }, read: (c) => ({ v: [c.speed, 0.507], loss: [c.loss, 5.45], R: [c.R, 15.8] }) },
      { tag: 'An alpha on skin', lab: 'range', scenario: 'skin', read: (c) => ({ v: [c.speed, 0.0542], loss: [c.loss, 856], R: [c.R, 0.00372] }) },
    ],
    s3: [
      { tag: 'A cesium gamma at 60°', lab: 'compton', scenario: 'cesium', read: (c) => ({ out: [c.Eout, 401.8], T: [c.T, 260.2], angle: [c.electron, 37] }) },
      { tag: 'A PET photon at 90°', lab: 'compton', scenario: 'pet', read: (c) => ({ out: [c.Eout, 255.5], T: [c.T, 255.5] }) },
    ],
    s4: [
      { tag: 'Cesium gammas and lead', lab: 'attenuation', scenario: 'base', read: (c) => ({ mu: [c.mu, 1.26], through: [c.through, 0.284], half: [c.half, 0.55] }) },
      { tag: 'A lead apron', lab: 'attenuation', scenario: 'apron', read: (c) => ({ mu: [c.mu, 56.9], through: [c.through, 0.058] }) },
    ],
    s5: [
      { tag: 'A wall for cobalt', lab: 'attenuation', scenario: 'bunker', read: (c) => ({ mu: [c.mu, 0.1336], through: [c.through, 0.0692] }) },
    ],
  },
  u4: {
    s1: [
      { tag: 'A weak source on a bench', lab: 'counting', scenario: 'base', read: (c) => ({ G: [c.G, 900], K: [c.K, 1260], rate: [c.rate, 2], sigma: [c.sigma, 0.187] }) },
      { tag: 'Is this salt radioactive?', lab: 'counting', scenario: 'salt', read: (c) => ({ rate: [c.rate, 0.1], sigma: [c.sigma, 0.0606], sure: [c.sure, 1.65] }) },
    ],
    s2: [
      { tag: 'A Geiger counter near a hot source', lab: 'deadtime', scenario: 'geiger', read: (c) => ({ m: [c.m, 2308], lost: [c.lost, 0.2308] }) },
      { tag: 'A counter that chokes', lab: 'deadtime', scenario: 'choke', read: (c) => ({ m: [c.m, 3347], x: [c.x, 1.5] }) },
    ],
    s4: [
      { tag: 'Beside a patient after a bone scan', lab: 'dose', scenario: 'scan', read: (c) => ({ rate: [c.rate, 9.37] }) },
      { tag: 'A cobalt source that X-rays welds', lab: 'dose', scenario: 'weld', read: (c) => ({ open: [c.open, 37800], rate: [c.rate, 2630], dose: [c.dose, 263] }) },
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


/** Worked examples the labs can show. `tag` matches the text after "Worked example · ". */
export const SETUPS = {
  u1: {
    s1: [{ tag: 'Betelgeuse', lab: 'color', scenario: 'red', read: (c) => ({ peak: [c.peak, 805] }) }],
    s2: [{ tag: 'A white dwarf’s surface', lab: 'color', scenario: 'sun', setup(s) { s.T = 12000; }, read: (c) => ({ times: [c.times, 18.7] }) }],
    s3: [
      { tag: 'A red supergiant', lab: 'size', scenario: 'giant', read: (c) => ({ R: [c.R, 551], km: [c.km, 3.84e8] }) },
      { tag: 'A white dwarf', lab: 'size', scenario: 'dwarf', read: (c) => ({ R: [c.R, 0.01395], km: [c.km, 9700] }) },
    ],
  },
  u2: {
    s1: [{ tag: 'The Sun’s strange calcium', lab: 'lines', scenario: 'sun', read: (c) => ({ hydrogen: [c.hydrogen, 4.98], calcium: [c.calcium, 2170] }) }],
    s2: [{ tag: 'Two Suns', lab: 'orbit', scenario: 'twins', read: (c) => ({ v: [c.seen, 62.3], shift: [(656.3 * c.seen) / 299792.458, 0.1364] }) }],
    s3: [{ tag: 'Cygnus X-1', lab: 'orbit', scenario: 'cygnus', read: (c) => ({ a: [c.a, 0.24], a1: [c.a1, 0.0798], v: [c.speed, 155], seen: [c.seen, 74.7] }) }],
  },
  u3: {
    s1: [{ tag: 'A young Sun', lab: 'balance', scenario: 'young', read: (c) => ({ core: [c.core, 7.5], made: [c.made, 0.00773] }) }],
    s3: [{ tag: 'The cluster M41', lab: 'cluster', scenario: 'm41', read: (c) => ({ M: [c.M, 6.43] }) }],
  },
  u4: {
    s1: [{ tag: '40 Eridani B again', lab: 'dwarf', scenario: 'eridani', read: (c) => ({ km: [c.km, 9210], earths: [c.earths, 1.446], spoon: [c.spoon, 1700] }) }],
    s2: [{ tag: 'Near the limit', lab: 'dwarf', scenario: 'edge', read: (c) => ({ km: [c.km, 1990], spoon: [c.spoon, 424000] }) }],
    s3: [{ tag: 'A neutron star', lab: 'squeeze', scenario: 'neutron', read: (c) => ({ rs: [c.rs, 4.43], v: [c.v, 0.666] }) }],
    s4: [{ tag: 'The dark mass in Cygnus X-1', lab: 'squeeze', scenario: 'hole', read: (c) => ({ rs: [c.rs, 57.6] }) }],
  },
  u5: {
    s1: [
      { tag: 'The Sun’s visible surface', lab: 'fog', scenario: 'sun', read: (c) => ({ l: [c.free, 1.667e5], t: [c.tau, 1.8], left: [c.left, 0.165] }) },
      { tag: 'Fog on a road', lab: 'fog', scenario: 'road', read: (c) => ({ l: [c.free, 66.7], t: [c.tau, 3], left: [c.left, 0.0498] }) },
    ],
    s2: [{ tag: 'Hotter and clearer', lab: 'fog', scenario: 'deep', setup(s) { s.logK = -1.0537; }, read: (c) => ({ k: [c.kappa / 0.07, 0.0884], l: [c.free, 0.1146] }) }],
    s3: [{ tag: 'Ten steps to the edge', lab: 'walk', scenario: 'ten', setup(s) { s.t = Infinity; }, read: (c) => ({ rule: [c.rule, 100], mean: [c.mean, 103], one: [c.took, 73] }) }],
    s4: [
      { tag: 'A weak line with a little more iron', lab: 'growth', scenario: 'weak', setup(s) { s.logTau = -1; }, read: (c) => ({ W: [c.W, 0.171] }) },
      { tag: 'A very strong line', lab: 'growth', scenario: 'spread', setup(s) { s.logTau = Math.log10(20000); }, read: (c) => ({ W: [c.W, 37.8] }) }],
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
  if (slice.anim) slice.anim = false;
  ex.setup?.(slice);
  slice.dirty = true;
}


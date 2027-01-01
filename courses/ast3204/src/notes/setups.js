/** Worked examples the labs can show. `tag` matches the text after "Worked example · ". */
export const SETUPS = {
  u1: {
    s1: [{ tag: 'Betelgeuse', lab: 'color', scenario: 'red', read: (c) => ({ peak: [c.peak, 805] }) }, { tag: 'Spica', lab: 'color', scenario: 'blue', read: (c) => ({ peak: [c.peak, 115.9], seen: [c.visible, 0.0798] }) }],
    s2: [{ tag: 'A white dwarf’s surface', lab: 'color', scenario: 'sun', setup(s) { s.T = 17200; }, read: (c) => ({ times: [c.times, 78.9] }) }, { tag: 'A sunspot', lab: 'color', scenario: 'sun', setup(s) { s.T = 3800; }, read: (c) => ({ times: [c.times, 0.188] }) }],
    s3: [
      { tag: 'A red supergiant', lab: 'size', scenario: 'giant', read: (c) => ({ R: [c.R, 551], km: [c.km, 3.84e8] }) },
      { tag: 'A white dwarf', lab: 'size', scenario: 'dwarf', read: (c) => ({ R: [c.R, 0.01308], km: [c.km, 9100] }) },
      { tag: 'A red dwarf', lab: 'size', scenario: 'red', read: (c) => ({ R: [c.R, 0.608], x: [c.times, 0.1352] }) },
    ],
  },
  u2: {
    s1: [
      { tag: 'The Sun’s strange calcium', lab: 'lines', scenario: 'sun', read: (c) => ({ hydrogen: [c.hydrogen, 4.98], calcium: [c.calcium, 2170] }) },
      { tag: 'Vega at its best', lab: 'lines', scenario: 'white', read: (c) => ({ hydrogen: [c.hydrogen, 8680], calcium: [c.calcium, 120] }) },
      { tag: 'Spica is too hot', lab: 'lines', scenario: 'blue', read: (c) => ({ hydrogen: [c.hydrogen, 117.6] }) },
    ],
    s2: [{ tag: 'Two Suns', lab: 'orbit', scenario: 'twins', read: (c) => ({ v: [c.seen, 62.3], shift: [(656.3 * c.seen) / 299792.458, 0.1364] }) }],
    s3: [
      { tag: 'Cygnus X-1', lab: 'orbit', scenario: 'cygnus', read: (c) => ({ a: [c.a, 0.24], a1: [c.a1, 0.0798], v: [c.speed, 155], seen: [c.seen, 74.7] }) },
      { tag: 'A big star and a small one', lab: 'orbit', scenario: 'unequal', read: (c) => ({ a: [c.a, 0.1553], a1: [c.a1, 0.0311], v: [c.speed, 33.8], w: [c.other, 135.2] }) },
      { tag: 'Jupiter’s pull on the Sun', lab: 'orbit', scenario: 'jupiter', read: (c) => ({ a: [c.a, 5.2], a1: [c.a1, 0.00496], v: [1000 * c.speed, 12.46] }) },
    ],
  },
  u3: {
    s1: [
      { tag: 'A young Sun', lab: 'balance', scenario: 'young', read: (c) => ({ core: [c.core, 7.5], made: [c.made, 0.00773] }) },
      { tag: 'The Sun, squeezed', lab: 'balance', scenario: 'squeezed', read: (c) => ({ core: [c.core, 18.75], made: [c.made, 5.8] }) },
      { tag: 'Ten Suns of gas', lab: 'balance', scenario: 'big', read: (c) => ({ core: [c.core, 18.75], made: [c.made, 0.5805], lost: [c.lost, 3162], rest: [c.rest, 4.9] }) },
    ],
    s3: [
      { tag: 'The cluster M41', lab: 'cluster', scenario: 'm41', read: (c) => ({ M: [c.M, 6.43] }) },
      { tag: 'The young cluster NGC 3293', lab: 'cluster', scenario: 'young', read: (c) => ({ M: [c.M, 16.2], L: [c.L, 17000] }) },
      { tag: 'A globular cluster', lab: 'cluster', scenario: 'globular', read: (c) => ({ M: [c.M, 0.982], L: [c.L, 0.937] }) },
    ],
  },
  u4: {
    s1: [{ tag: '40 Eridani B again', lab: 'dwarf', scenario: 'eridani', read: (c) => ({ km: [c.km, 9210], earths: [c.earths, 1.446], spoon: [c.spoon, 1700] }) }, { tag: 'A light white dwarf', lab: 'dwarf', scenario: 'light', read: (c) => ({ km: [c.km, 12460], spoon: [c.spoon, 368] }) }],
    s2: [{ tag: 'Near the limit', lab: 'dwarf', scenario: 'edge', read: (c) => ({ km: [c.km, 1990], spoon: [c.spoon, 424000] }) }],
    s3: [{ tag: 'A neutron star', lab: 'squeeze', scenario: 'neutron', read: (c) => ({ rs: [c.rs, 4.43], v: [c.v, 0.666] }) }],
    s4: [{ tag: 'Leaving a white dwarf', lab: 'squeeze', scenario: 'dwarf', read: (c) => ({ rs: [c.rs, 1.77], v: [c.v, 0.01416], kms: [c.kms, 4244] }) }, { tag: 'The dark mass in Cygnus X-1', lab: 'squeeze', scenario: 'hole', read: (c) => ({ rs: [c.rs, 57.6] }) }],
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
  u6: {
    s1: [
      { tag: 'The Sun, a third of the way out', lab: 'layers', scenario: 'sun', read: (c) => ({ in: [c.inside, 0.545], P: [c.PAt, 1.27e15], T: [c.TAt, 6.81e6], Pc: [c.P, 1.245e16], rho: [c.rho, 76400], Tc: [c.T, 1.205e7] }) },
      { tag: 'Halfway out in a red dwarf', lab: 'layers', scenario: 'dwarf', read: (c) => ({ Tc: [c.T, 6.6e6], rho: [c.rho, 138800], T: [c.TAt, 3.7e6], in: [c.inside, 0.46] }) },
    ],
    s3: [
      { tag: 'The Sun’s very middle', lab: 'chains', scenario: 'sun', read: (c) => ({ pp: [c.pp, 6.41e-4], cno: [c.cno, 8.19e-5] }) },
      { tag: 'The core of a star of 10 Suns', lab: 'chains', scenario: 'hot', read: (c) => ({ pp: [c.pp, 0.01372], cno: [c.cno, 17.51] }) },
      { tag: 'A star with no carbon', lab: 'chains', scenario: 'first', read: (c) => ({ pp: [c.pp, 0.01391], cno: [c.cno, 0.00864] }) },
    ],
    s4: [
      { tag: 'Halfway out in the Sun', lab: 'boil', scenario: 'mid', read: (c) => ({ g: [c.grad, 0.193], b: [c.blob, 3.323e6], a: [c.around, 3.61e6] }) },
      { tag: 'The Sun’s outer layers', lab: 'boil', scenario: 'outer', read: (c) => ({ g: [c.grad, 4.99] }) },
      { tag: 'The heart of a star of 10 Suns', lab: 'boil', scenario: 'heavy', read: (c) => ({ g: [c.grad, 0.518] }) },
    ],
  },
  u9: {
    s1: [
      { tag: 'The Sun as a giant', lab: 'giant', scenario: 'tip', read: (c) => ({ R: [c.R, 166], m: [c.orbits.mercury, 83.3], v: [c.orbits.venus, 155.6] }) },
      { tag: 'A giant for the second time', lab: 'giant', scenario: 'last', read: (c) => ({ R: [c.R, 250], a: [c.orbits.earth, 307], T: [c.earth, 1809] }) },
    ],
    s2: [{ tag: 'The Sun burning helium', lab: 'giant', scenario: 'helium', read: (c) => ({ R: [c.R, 10.2], L: [c.L, 50] }) }],
    s3: [
      { tag: 'Delta Cephei', lab: 'cepheid', scenario: 'delta', read: (c) => ({ M: [c.M, -3.394], d: [c.d, 268] }) },
      { tag: 'A Cepheid in a nearby galaxy', lab: 'cepheid', scenario: 'next', read: (c) => ({ M: [c.M, -5.265], L: [c.L, 10900], d: [c.d, 746000] }) },
    ],
    s4: [
      { tag: 'A thin bubble of gas', lab: 'shell', scenario: 'thin', read: (c) => ({ m: [c.middle, 0.24], r: [c.rim, 0.95], k: [c.contrast, 3.96] }) },
      { tag: 'A full ball of gas', lab: 'shell', scenario: 'full', read: (c) => ({ m: [c.middle, 2], k: [c.contrast, 1] }) },
    ],
  },
  u10: {
    s1: [
      { tag: 'Algol', lab: 'eclipse', scenario: 'algol', read: (c) => ({ L1: [c.L1, 192], L2: [c.L2, 4.47], d: [c.first, 0.731], e: [c.second, 0.0105] }) },
      { tag: 'Two red dwarfs, CM Draconis', lab: 'eclipse', scenario: 'twins', read: (c) => ({ d: [c.first, 0.472], e: [c.second, 0.456], t: [c.lasts * 30.43, 1.32] }) },
      { tag: 'A small cool star and a Sun', lab: 'eclipse', scenario: 'small', read: (c) => ({ d: [c.first, 0.089], e: [c.second, 0.0107] }) },
    ],
    s2: [
      { tag: 'Algol now', lab: 'roche', scenario: 'algol', read: (c) => ({ q: [c.q, 0.221], r: [c.room, 3.45] }) },
      { tag: 'A swelling star of 3 Suns', lab: 'roche', scenario: 'spill', read: (c) => ({ q: [c.q, 2], r: [c.room, 6.6] }) },
    ],
    s3: [{ tag: 'T Coronae Borealis', lab: 'roche', scenario: 'tcrb', read: (c) => ({ r: [c.room, 71.7], R: [c.R, 69], P: [c.days, 227.55] }) }],
    s4: [
      { tag: 'Two black holes, GW150914', lab: 'chirp', scenario: 'holes', read: (c) => ({ m: [c.pace, 28.6], f: [c.f, 34], a: [c.km, 916] }) },
      { tag: 'Two neutron stars, GW170817', lab: 'chirp', scenario: 'stars', read: (c) => ({ f: [c.f, 24.2], a: [c.km, 398] }) },
    ],
  },
  u8: {
    s1: [
      { tag: 'A Bok globule', lab: 'jeans', scenario: 'bok', read: (c) => ({ n: [c.n, 11500], need: [c.need, 5.02], t: [c.time, 315000] }) },
      { tag: 'The dark cloud Barnard 68', lab: 'jeans', scenario: 'b68', read: (c) => ({ need: [c.need, 3.81], d: [2 * c.R, 0.486] }) },
      { tag: 'Warm, thin gas between the stars', lab: 'jeans', scenario: 'thin', read: (c) => ({ need: [c.need, 2163] }) },
    ],
    s2: [
      { tag: 'A dark cloud', lab: 'dust', scenario: 'dark', read: (c) => ({ g: [c.green, 1e-8] }) },
      { tag: 'A thin veil of dust', lab: 'dust', scenario: 'veil', read: (c) => ({ g: [c.green, 0.158] }) },
    ],
    s3: [
      { tag: 'The young Sun', lab: 'track', scenario: 'sun', read: (c) => ({ R: [c.R, 5.79], L: [c.L, 7.74], T: [c.T, 4000] }) },
      { tag: 'A young star of 3 Suns', lab: 'track', scenario: 'heavy', read: (c) => ({ R: [c.R, 13.1], L: [c.L, 61.5], end: [c.total, 1.377e6] }) },
      { tag: 'A young star of half a Sun', lab: 'track', scenario: 'small', read: (c) => ({ R: [c.R, 1.858], L: [c.L, 0.603], end: [c.total, 4.147e7] }) },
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
  if (slice.anim) slice.anim = false;
  ex.setup?.(slice);
  slice.dirty = true;
}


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


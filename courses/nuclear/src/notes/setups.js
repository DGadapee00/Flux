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
      { tag: 'Helium-4', lab: 'binding', scenario: 'helium', read: (c) => ({ d: [c.defect, 0.030377], B: [c.B, 28.3], per: [c.per, 7.07] }) },
      { tag: 'Uranium-235', lab: 'binding', scenario: 'uranium', read: (c) => ({ d: [c.defect, 1.91506], B: [c.B, 1784], per: [c.per, 7.59] }) },
    ],
    s4: [
      { tag: 'Calcium-40, then one more', lab: 'pull', scenario: 'after', read: (c) => ({ S: [c.S, 8.36] }) },
      { tag: 'The odd one in tin', lab: 'pull', scenario: 'tin', setup(s) { s.A = 119; }, read: (c) => ({ S: [c.S, 6.48] }) },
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


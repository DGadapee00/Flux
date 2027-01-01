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


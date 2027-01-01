/** Worked examples the labs can show. `tag` matches the text after "Worked example · ". `read` pairs a lab value with the number in the notes. */
import { U1 } from './setups/u1.js';
import { U2 } from './setups/u2.js';
import { U3 } from './setups/u3.js';
import { U4 } from './setups/u4.js';
import { U5 } from './setups/u5.js';
import { U6 } from './setups/u6.js';
import { U7 } from './setups/u7.js';
import { U8 } from './setups/u8.js';

export const SETUPS = { u1: U1, u2: U2, u3: U3, u4: U4, u5: U5, u6: U6, u7: U7, u8: U8 };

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

/**
 * What a problem gives away. While a problem is unsolved its lab shows the setup, and some setups are worked out from
 * the answer: a launch speed, the speed of a car on a bank. So a picture may show a number only if the question does.
 */
const NUMBER = /\d+(?:(?:,|\\,|[\u2009\u202f\u00a0 ](?=\d{3}(?!\d)))\d{3})*(?:\.\d+)?/g;
const numbers = (text) => [...String(text).matchAll(NUMBER)].map(([n]) => Number(n.replace(/[^\d.]/g, '')));

/** @param {string|null} question The question's words, or null when nothing is being asked. */
export function givenBy(question) {
  const list = question == null ? null : numbers(question);
  // A label rounds to three figures or so.
  const value = (v) => !list || list.some((q) => Math.abs(Math.abs(v) - q) <= 0.005 * q);
  return { value, label: (text) => numbers(text).every(value) };
}

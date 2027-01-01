/**
 * One version of each problem, worked apart from the code: [where the facts are, the numbers given, the answers].
 * A numeric answer was worked from the words of the problem in a separate script. test/course.test.js grades it.
 */
export const CASES = {
  'u5.1': ['OpenStax Astronomy 2e, 16.3, on how far light goes inside the Sun', { where: "sun", k: 3 }, { l: 166667.0, t: 1.8 }],
  'u5.2': ['OpenStax Astronomy 2e, 16.3, on how far light goes inside the Sun', { t: 2, ask: "left" }, { p: 13.5335 }],
  'u5.3': ['OpenStax Astronomy 2e, 16.3, on how far light goes inside the Sun', {}, { a: "tau" }],
  'u5.4': ['OpenStax Astronomy 2e, 16.3, on how far light goes inside the Sun', { p: 5 }, { t: 2.99573 }],
  'u5.5': ['OpenStax Astronomy 2e, 16.3, on how far light goes inside the Sun', { a: 50, b: 20 }, { p: 10, t: 2.30259 }],
  'u5.6': ['Wikipedia, Kramers’ opacity law', { where: "top" }, { a: "ion" }],
  'u5.7': ['Wikipedia, Kramers’ opacity law', { mix: 0.7, rho: 10 }, { k: 0.034, l: 2.94118 }],
  'u5.8': ['Wikipedia, Kramers’ opacity law', { t: 2, d: 1 }, { k: 0.0883883 }],
  'u5.9': ['Wikipedia, Eddington luminosity', { dir: "more" }, { a: "blow" }],
  'u5.10': ['OpenStax Astronomy 2e, 16.3, on how far light goes inside the Sun', { star: "sun", mm: 10 }, { N: 4.84416e21, t: 5119.76 }],
  'u5.11': ['OpenStax Astronomy 2e, 16.3, on how far light goes inside the Sun', { who: "photon", N: 10000 }, { d: 1.0 }],
  'u5.12': ['OpenStax Astronomy 2e, 16.3, on how far light goes inside the Sun', { kind: "light" }, { a: "no" }],
  'u5.13': ['Wikipedia, Equivalent width', { depth: 80, w: 0.06, shape: "tri" }, { W: 24 }],
  'u5.14': ['Wikipedia, Curve of growth', { kind: "wing", k: 3 }, { N: 9 }],
  'u5.15': ['Wikipedia, Curve of growth', {}, { a: "weak" }],
  'u5.16': ['Wikipedia, Limb darkening, on seeing down to an optical depth near 1', {}, { a: "high" }],
  'u5.17': ['OpenStax Astronomy 2e, 16.3, on how far light goes inside the Sun', { star: "sun" }, { l: 166667.0, h: 111111.0, p: 0.0159642 }],
  'u5.18': ['Wikipedia, Eddington luminosity', { M: 50 }, { L: 1921240.0, p: 46.0059, m: 68.2095 }],
  'u5.19': ['OpenStax Astronomy 2e, 20.3, on starlight dimmed by dust', { m: 20, dim: "mag" }, { f: 7.38906, x: 2.17147 }],
};

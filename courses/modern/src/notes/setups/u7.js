/** Worked examples of this unit that open in a lab. `read` pairs the lab's number with the notes'. */
export default {
  s1: [
    { tag: "Air in a room", lab: 'gas-speeds', scenario: 'air', read: (c) => ({ likely: [c.likely, 422], ave: [c.ave, 476.2], rms: [c.rms, 516.8], faster: [c.faster, 0.0661] }) },
    { tag: "Helium in the same room", lab: 'gas-speeds', scenario: 'light', read: (c) => ({ ave: [c.ave, 1260], faster: [c.faster, 0.0929] }) },
  ],
  s2: [
    { tag: "A state above the sea", lab: 'occupancy', scenario: 'metal', read: (c) => ({ n: [c.n, 0.1263], x: [c.x, 1.934] }) },
    { tag: "Bosons near μ", lab: 'occupancy', scenario: 'photons', read: (c) => ({ n: [c.n, 2.118] }) },
  ],
  s3: [
    { tag: "Will it run?", lab: 'laser', scenario: 'works', read: (c) => ({ g: [c.g, 0.08], pass: [c.pass, 1.896], round: [c.round, 1.798], need: [c.need, 55.4] }) },
    { tag: "The least that works", lab: 'laser', scenario: 'strong', read: (c) => ({ g: [c.g, 0.16], round: [c.round, 1.798] }) },
  ],
  s4: [
    { tag: "Silicon and infrared light", lab: 'bands', scenario: 'infra', read: (c) => ({ nm: [c.nm, 1088], light: [c.light, 1550] }) },
    { tag: "A pinch of phosphorus", lab: 'bands', scenario: 'doped', read: (c) => ({ n: [c.n, 1e16], p: [c.p, 6240] }) },
  ],
};

/** Unit 1 worked examples the labs can show. `tag` matches the text after "Worked example · ". */
import { LIQUIDS, riseClosed } from '@flux/subjects/mechanics/capillary.js';

export default {
  s1: [
    { tag: 'water under a plate', lab: 'viscosity', scenario: 'water', read: (c) => ({ tau: [c.tau, 0.25], F: [c.force, 0.025] }) },
    { tag: 'the same plate on glycerol', lab: 'viscosity', scenario: 'glycerol', read: (c) => ({ tau: [c.tau, 353], F: [c.force, 35.3] }) },
  ],
  s6: [{ tag: 'reading a viscometer', lab: 'viscometer', scenario: 'oil', read: (c) => ({ 'T (mN·m)': [c.T * 1000, 2.73], mu: [c.mu, 0.25] }) }],
  s7: [
    { tag: 'finding n from two readings', lab: 'viscometer', scenario: 'paint', read: (c) => ({ 'T at 6 rpm (mN·m)': [c.T * 1000, 2.55], n: [c.n, 0.5] }) },
  ],
  s2: [{ tag: 'water settles', lab: 'viscosity', scenario: 'start', read: (c) => ({ t1: [c.t1, 1.68] }) }],
  s4: [
    { tag: 'water in a 0.5 mm tube', lab: 'capillary', scenario: 'water', read: (c) => ({ 'h (mm)': [c.hmm, 29.7], 'five times narrower': [riseClosed({ liquid: 'water', rmm: 0.1 }).hmm, 149] }) },
    { tag: 'mercury in the same tube', lab: 'capillary', scenario: 'mercury', read: (c) => ({ 'h (mm)': [c.hmm, -11.2], sigma: [LIQUIDS.mercury.sigma, 0.485] }) },
  ],
};

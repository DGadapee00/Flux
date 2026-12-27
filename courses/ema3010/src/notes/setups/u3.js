/** Unit 3 worked examples the labs can show. `tag` matches the text after "Worked example · ". */
import { cooledTo } from '@flux/subjects/matsci/eutectic.js';
import { endOf } from '@flux/subjects/matsci/steel.js';
import { TOP } from '@flux/subjects/matsci/phasediagram.js';

export default {
  s1: [
    { tag: 'Method · The tie line at 1550 K', lab: 'lever', scenario: 'mid', read: (c) => ({ 'Ni in liquid': [c.xL, 0.471], 'Ni in α': [c.xS, 0.541] }) },
    { tag: 'Situation · Pouring a 50% nickel casting', lab: 'lever', scenario: 'mid', setup(s) { s.cool = TOP - 1560.6; }, read: (c) => ({ 'Ni in the first α': [c.xS, 0.57], 'liquid left': [c.WL, 1] }) },
  ],
  s2: [
    { tag: 'Method · 50% nickel at 1550 K', lab: 'lever', scenario: 'mid', read: (c) => ({ W_L: [c.WL, 0.586], W_α: [c.WS, 0.414] }) },
    { tag: 'Situation · Is the bar solid enough to move?', lab: 'lever', scenario: 'nickel', read: (c) => ({ W_α: [c.WS, 0.305] }) },
  ],
  s5: [
    { tag: 'Method · 40% tin, cooled past 183 °C', lab: 'eutectic', scenario: 'lead', setup(s) { s.cool = cooledTo(s.w0, 175); }, read: (c) => ({ stripes: [c.stripes, 0.49], 'early α': [c.first, 0.51], 'all α': [c.alpha, 0.731] }) },
    { tag: 'Situation · Soldering a joint', lab: 'eutectic', scenario: 'lead', setup(s) { s.w0 = 60; s.cool = cooledTo(60, 175); }, read: (c) => ({ 'starts at': [c.starts, 188], stripes: [c.stripes, 0.956] }) },
  ],
  s7: [
    { tag: 'Method · Half way at 600 °C', lab: 'steel', scenario: 'pearlite', setup(s) {
      // Stop at the end of the hold, before the quench adds to it.
      Object.assign(s, { hold: 600, cool: 0.05, wait: 4.99 });
      s.u = (Math.log10(s.cool + s.wait) + 1) / (Math.log10(endOf(s)) + 1);
    }, read: (c) => ({ pearlite: [c.pearlite, 0.5] }) },
    { tag: 'Situation · Hardening a thin blade', lab: 'steel', scenario: 'water', read: (c) => ({ martensite: [c.martensite, 0.9], hardness: [c.hardness, 65] }) },
    { tag: 'Situation · A tougher spring', lab: 'steel', scenario: 'bainite', read: (c) => ({ bainite: [c.bainite, 0.999], hardness: [c.hardness, 53] }) },
  ],
  s4: [
    { tag: 'Method · 5 mm from the end', lab: 'jominy', scenario: 'end', read: (c) => ({ 'rate (K/s)': [c.rate, 156], 'time (s)': [c.t, 1.16], HRC: [c.H, 41] }) },
    { tag: 'Situation · Choosing the steel for a shaft', lab: 'jominy', scenario: 'alloy', read: (c) => ({ 'rate (K/s)': [c.rate, 17.3], HRC: [c.H, 55] }) },
  ],
};

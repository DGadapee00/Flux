/**
 * Worked examples the labs can show. `tag` matches the notes after "Worked example · ".
 * `read` pairs a lab value with the number printed in the notes. notes-check allows 2%.
 */
import { fromC, fromF, gas, mixP, satT, toC, toF, waterTP } from '@flux/subjects/thermo';

const AIR = gas('air');

const KJ = 1e3;

const onIsobar = (p, tC) => (s) => {
  s.p = p;
  s.h = waterTP(fromC(tC), p).h;
};

export const SETUPS = {
  u1: {
    s0: [
      {
        tag: 'Situation · An air filter that needs changing',
        lab: 'manometer',
        scenario: 'filter',
        read: (c, s) => ({ gauge: [c.gauge, 204.0], length: [s.lengthCm, 12], height: [c.height * 100, 2.084] }),
      },
      {
        tag: 'Method · Water above mercury',
        lab: 'manometer',
        scenario: 'multi',
        read: (c) => ({ gauge: [c.gauge / 1e3, 4.139], p: [c.pAbs / 1e3, 105.5] }),
      },
    ],
    s1: [
      {
        tag: 'Method · Which phase is it?',
        lab: 'phase',
        scenario: 'boil',
        setup: onIsobar(500e3, 120),
        read: (c) => ({ T: [toC(c.T), 120], h: [c.h / 1e3, 504.0] }),
      },
      {
        tag: 'Situation · A pressure canner',
        lab: 'phase',
        scenario: 'boil',
        setup(s) {
          s.p = 170.27e3;
          s.h = mixP(s.p, 0.5).h;
        },
        read: (c) => ({ T: [toC(c.T), 115.2], Tf: [toF(c.T), 239.4] }),
      },
    ],
    s2: [
      {
        tag: 'Method · A tank with two phases',
        lab: 'phase',
        scenario: 'tank',
        setup(s) {
          s.T = fromC(151);
          s.v = 0.05;
        },
        read: (c) => ({ x: [c.x, 0.1281], p: [c.p / 1e3, 489.0] }),
      },
      {
        tag: 'Method · Two rigid tanks',
        lab: 'phase',
        scenario: 'tank',
        setup(s) {
          s.T = fromC(140);
        },
        read: (c) => ({ x: [c.x, 0.667], p: [c.p / 1e3, 361.5] }),
      },
      {
        tag: 'Situation · A can of refrigerant in a hot car',
        lab: 'phase',
        scenario: 'can',
        setup(s) {
          s.T = fromC(60);
        },
        read: (c) => ({ p: [c.p / 1e3, 1682], x: [c.x, 0.01039], v: [c.v, 0.0010588] }),
      },
    ],
    s3: [
      {
        tag: 'Method · Interpolating twice',
        lab: 'phase',
        scenario: 'boil',
        setup: onIsobar(0.9e6, 275),
        read: (c) => ({ v: [c.v, 0.2736], h: [c.h / 1e3, 3001] }),
      },
      {
        tag: 'Method · The liquid shortcut',
        lab: 'phase',
        scenario: 'boil',
        setup: onIsobar(500e3, 120),
        read: (c) => ({ h: [c.h / 1e3, 504.0], v: [c.v, 0.0010602] }),
      },
    ],
    s5: [
      {
        tag: 'Method · Steam at 3 MPa',
        lab: 'real-gas',
        scenario: 'boiler',
        setup(s) {
          s.p = 3e6;
          s.T = fromC(300);
        },
        read: (c) => ({ v: [c.v, 0.08118], Z: [c.Z, 0.9206] }),
      },
      {
        tag: 'Situation · Air in a diving cylinder',
        lab: 'real-gas',
        scenario: 'cylinder',
        read: (c) => ({ Z: [c.Z, 1.026], v: [c.v, 0.004317] }),
      },
    ],
  },
  u2: {
    s1: [
      {
        tag: 'Situation · A water heater through a day',
        lab: 'balance',
        scenario: 'day',
        read: (c) => ({ put: [c.put / 1e6, 38.05], lost: [c.lost / 1e6, 8.06], first: [c.first, 6748], mass: [c.mass, 179.8] }),
      },
      {
        tag: 'Situation · Switching it off for a weekend',
        lab: 'balance',
        scenario: 'off',
        setup(s) {
          s.t = 48 * 3600 - 1;
        },
        read: (c) => ({ T: [c.T, 37.4], lost: [c.lost / 1e6, 13.06], other: [c.otherLost / 1e6, 16.89], saved: [c.saved / 1e6, 3.83] }),
      },
    ],
    s2: [
      {
        tag: 'Method · Heating under a fixed load',
        lab: 'piston',
        scenario: 'isobaric',
        read: (c) => ({ W: [c.W / 1e3, 10.0], dU: [c.dU / 1e3, 25.64], Q: [c.Q / 1e3, 35.64], m: [c.m, 0.1161] }),
      },
      {
        tag: 'Method · Expansion at constant temperature',
        lab: 'piston',
        scenario: 'isothermal',
        read: (c) => ({ W: [c.W / 1e3, 8.789], Q: [c.Q / 1e3, 8.789] }),
      },
      {
        tag: 'Method · A piston against a spring',
        lab: 'piston',
        scenario: 'spring',
        read: (c) => ({ p2: [c.p2 / 1e3, 300], W: [c.W / 1e3, 2.5], T2: [c.T2, 675.3] }),
      },
    ],
    s3: [
      {
        tag: 'Method · A polytropic expansion',
        lab: 'piston',
        scenario: 'polytropic',
        read: (c) => ({ p2: [c.p2 / 1e3, 164.9], W: [c.W / 1e3, 11.34], T2: [c.T2, 395.9], Q: [c.Q / 1e3, 2.53] }),
      },
      {
        tag: 'Situation · A hand pump, quick and slow',
        lab: 'piston',
        scenario: 'push',
        read: (c) => ({ T2: [toC(c.T2), 172.2], p2: [c.p2 / 1e3, 467], W: [c.W, -56.2], Q: [c.Q, -3.8], n: [c.n, 1.37] }),
      },
      {
        tag: 'Situation · A diesel with no spark plug',
        lab: 'piston',
        scenario: 'diesel',
        read: (c) => ({ T2: [toC(c.T2), 658.4], p2: [c.p2 / 1e6, 5.35], W: [c.W, -265.7] }),
      },
    ],
    s7: [
      {
        tag: 'Situation · Quenching a steel part',
        lab: 'quench',
        scenario: 'steel',
        read: (c) => ({ Tf: [c.Tf, 71.2], Q: [c.Qend / 1e3, 856] }),
      },
      {
        tag: 'Situation · Naming a metal',
        lab: 'quench',
        scenario: 'metal',
        read: (c) => ({ Tf: [c.Tf, 40.5], Q: [c.Qend / 1e3, 21.42] }),
      },
      {
        tag: 'Situation · An electric kettle',
        lab: 'balance',
        scenario: 'kettle',
        read: (c) => ({ first: [c.first, 230], mass: [c.mass, 0.998] }),
      },
    ],
    s5: [
      {
        tag: 'Situation · Steam lifting a loaded piston',
        lab: 'piston',
        scenario: 'steam',
        read: (c) => ({ W: [c.W / 1e3, 21.04], Q: [c.Q / 1e3, 237.4], x2: [c.x2, 0.4252] }),
      },
      {
        tag: 'Method · Past the dome',
        lab: 'piston',
        scenario: 'steam',
        setup(s) {
          s.m = 1;
          s.x1 = 0.4;
          s.V2 = 0.49862;
        },
        read: (c) => ({ W: [c.W / 1e3, 174.0], Q: [c.Q / 1e3, 1530], T2: [toC(c.T2), 275] }),
      },
      {
        tag: 'Method · A rigid tank of wet steam',
        lab: 'phase',
        scenario: 'tank',
        setup(s) {
          s.T = fromC(141);
          s.v = mixP(satT(fromC(101)).p, 0.1).v;
        },
        read: (c) => ({ x: [c.x, 0.327], p: [c.p / 1e3, 371.8] }),
      },
    ],
  },
  u3: {
    s1: [
      {
        tag: 'Method · Air in a duct',
        lab: 'nozzle',
        scenario: 'shop',
        setup(s) {
          Object.assign(s, { T1: fromC(127), p1: 600e3, V1: 30, p2: 400e3, A1: 0.01 });
        },
        read: (c) => ({ mdot: [c.mdot, 1.567] }),
      },
      {
        tag: 'Situation · How much air a nozzle uses',
        lab: 'nozzle',
        scenario: 'shop',
        read: (c) => ({ mdot: [c.mdot, 0.01664] }),
      },
    ],
    s2: [
      {
        tag: 'Method · A steam turbine',
        lab: 'devices',
        scenario: 'turbine',
        setup(s) {
          Object.assign(s, { m: 2, p1: 3e6, T1: fromC(400) });
        },
        read: (c) => ({ W: [c.W / KJ, 1774], T2: [toC(c.T2), 45.81] }),
      },
    ],
    s3: [
      {
        tag: 'Situation · A power-station turbine',
        lab: 'devices',
        scenario: 'turbine',
        read: (c) => ({ w: [c.w / KJ, 1054.7], W: [c.W / 1e6, 52.7] }),
      },
      {
        tag: 'Situation · The pump that feeds the boiler',
        lab: 'devices',
        scenario: 'pump',
        read: (c) => ({ w: [-c.w / KJ, 8.07], W: [-c.W / KJ, 403] }),
      },
      {
        tag: 'Method · An air compressor',
        lab: 'devices',
        scenario: 'compressor',
        setup(s) {
          Object.assign(s, { m: 1, T1: fromC(27), T2: fromC(247), p2: 500e3 });
        },
        read: (c) => ({ W: [-c.W / KJ, 223.6] }),
      },
      {
        tag: 'Situation · Where a shop compressor\'s electricity goes',
        lab: 'devices',
        scenario: 'compressor',
        read: (c) => ({ w: [-c.w / KJ, 285.7], W: [-c.W / KJ, 28.57] }),
      },
    ],
    s4: [
      {
        tag: 'Situation · A shop air nozzle',
        lab: 'nozzle',
        scenario: 'shop',
        read: (c) => ({ V2: [c.V2, 501.5], T2: [c.T2, 168], neckP: [c.neckP / KJ, 370.6], neckV: [c.neckV, 313.5], neck: [c.neck * 1e4, 0.1005] }),
      },
      {
        tag: 'Method · A converging nozzle',
        lab: 'nozzle',
        scenario: 'shop',
        setup(s) {
          Object.assign(s, { T1: 400, p1: 600e3, V1: 30, p2: 400e3, A1: 0.01 });
        },
        read: (c) => ({ V2: [c.V2, 298.1], T2: [toC(c.T2), 83.35], A2: [c.A2 * 1e4, 13.45], M2: [c.M2, 0.788] }),
      },
      {
        tag: 'Method · Steam through a nozzle',
        lab: 'nozzle',
        scenario: 'steam',
        read: (c) => ({ V2: [c.V2, 773.4], dh: [-c.dh / KJ, 298.3], x2: [c.x2, 0.9895] }),
      },
      {
        tag: 'Situation · A jet engine\'s intake',
        lab: 'nozzle',
        scenario: 'intake',
        read: (c) => ({ V2: [c.V2, 132.8], T2: [c.T2, 245.5], A2: [c.A2, 1.484], mdot: [c.mdot, 103.4] }),
      },
    ],
    s5: [
      {
        tag: 'Method · Throttling steam',
        lab: 'devices',
        scenario: 'throttle',
        read: (c) => ({ T2: [toC(c.T2), 274.9] }),
      },
      {
        tag: 'Method · Throttling air',
        lab: 'devices',
        scenario: 'air',
        read: (c) => ({ T2: [toC(c.T2), 27.0] }),
      },
      {
        tag: 'Situation · A refrigerator\'s expansion valve',
        lab: 'devices',
        scenario: 'fridge',
        read: (c) => ({ x2: [c.x2, 0.354], T2: [toC(c.T2), -20], h: [c.h1 / KJ, 100.9] }),
      },
      {
        tag: 'Situation · Steam from a hot drain',
        lab: 'devices',
        scenario: 'throttle',
        setup(s) {
          Object.assign(s, { T1: fromC(180), p1: 1.5e6 });
        },
        read: (c) => ({ x2: [c.x2, 0.1533], T2: [toC(c.T2), 99.61] }),
      },
    ],
    s6: [
      {
        tag: 'Method · Hot and cold water',
        lab: 'heater',
        scenario: 'mixer',
        setup(s) {
          Object.assign(s, { mh: 1, mc: 2 });
        },
        read: (c) => ({ T3: [toC(c.T3), 29.99] }),
      },
      {
        tag: 'Situation · Setting a shower tap',
        lab: 'heater',
        scenario: 'mixer',
        setup(s) {
          Object.assign(s, { mh: 0.0818, mc: 0.0782 });
        },
        read: (c) => ({ T3: [toC(c.T3), 38.0], m: [c.m3, 0.16] }),
      },
      {
        tag: 'Situation · A car radiator',
        lab: 'heater',
        scenario: 'radiator',
        read: (c) => ({ Q: [c.Q / KJ, 50.4], Tco: [toC(c.Tco), 56.3], most: [c.most / KJ, 104.7] }),
      },
      {
        tag: 'Situation · A power station\'s condenser',
        lab: 'heater',
        scenario: 'condenser',
        read: (c) => ({ Q: [c.Q / 1e6, 107.6], Tco: [toC(c.Tco), 25.3] }),
      },
    ],
    s7: [
      {
        tag: 'Situation · One shower',
        lab: 'heater',
        scenario: 'heater',
        setup(s) {
          s.Tin = fromC(15);
        },
        read: (c) => ({ Q: [c.Q / KJ, 22.33], P: [c.elec / KJ, 22.79], maxGpm: [c.maxGpm, 2.96] }),
      },
      {
        tag: 'Situation · The same shower in winter',
        lab: 'heater',
        scenario: 'heater',
        read: (c) => ({ P: [c.elec / KJ, 29.56], Tout: [toC(c.Tout), 45.1], maxGpm: [c.maxGpm, 2.28] }),
      },
      {
        tag: 'Situation · Two showers at once',
        lab: 'heater',
        scenario: 'heater',
        setup(s) {
          Object.assign(s, { Tin: fromC(15), gpm: 5, rated: 36e3 });
        },
        read: (c) => ({ P: [c.elec / KJ, 45.58], Tout: [toC(c.Tout), 41.8], maxGpm: [c.maxGpm, 3.95] }),
      },
    ],
  },
  u4: {
    s1: [
      {
        tag: 'a fair engine',
        lab: 'claims',
        scenario: 'fair',
        read: (c) => ({ eta: [c.eta, 0.4], QL: [c.QL / KJ, 300] }),
      },
    ],
    s2: [
      {
        tag: 'a kitchen freezer',
        lab: 'carnot',
        scenario: 'fridge',
        read: (c) => ({ copR: [c.copR, 6.379], copHP: [c.copHP, 7.379] }),
      },
    ],
    s3: [
      {
        tag: 'kelvin, not celsius',
        lab: 'carnot',
        scenario: 'engine',
        read: (c) => ({ eta: [c.eta, 0.6317], etaC: [c.etaC, 0.9455] }),
      },
      {
        tag: 'one kilogram of air',
        lab: 'carnot',
        scenario: 'engine',
        read: (c) => ({ qH: [c.qH / KJ, 163.8], wNet: [c.wNet / KJ, 103.5] }),
      },
      {
        tag: 'five hundred degrees Fahrenheit',
        lab: 'carnot',
        scenario: 'engine',
        setup(s) {
          s.TH = fromF(500);
          s.TL = fromF(100);
        },
        read: (c) => ({ eta: [c.eta, 0.4168] }),
      },
    ],
    s4: [
      {
        tag: 'an impossible engine',
        lab: 'claims',
        scenario: 'impossible',
        read: (c) => ({ eta: [c.eta, 0.8], carnot: [c.carnot, 0.625] }),
      },
    ],
    s5: [
      {
        tag: 'a pressure ratio of 12',
        lab: 'carnot',
        scenario: 'brayton',
        read: (c) => ({ etaB: [c.etaB, 0.4812], T2: [toC(c.T2), 307.4], wB: [c.wB / KJ, 489.4] }),
      },
      {
        tag: 'cold air at the same ratio',
        lab: 'carnot',
        scenario: 'brayton',
        read: (c) => ({ cold: [c.cold, 0.5085], etaB: [c.etaB, 0.4812] }),
      },
      {
        tag: 'a pressure ratio of 18',
        lab: 'carnot',
        scenario: 'brayton',
        setup(s) { s.rp = 18; },
        read: (c) => ({ etaB: [c.etaB, 0.5348], T2: [toC(c.T2), 375.2] }),
      },
    ],
    s6: [
      {
        tag: 'the rating point',
        lab: 'ac',
        scenario: 'rated',
        read: (c) => ({ copK: [c.copK, 35.98], copE: [c.copE, 3.224], power: [c.power / KJ, 3.273] }),
      },
      {
        tag: 'a hotter afternoon',
        lab: 'ac',
        scenario: 'hot',
        read: (c) => ({ copK: [c.copK, 21.59], ratio: [c.ratio, 0.1493] }),
      },
    ],
  },
  u5: {
    s2: [
      {
        tag: 'liquid water in the tables',
        lab: 'ts',
        scenario: 'heat',
        setup(s) {
          s.p = 1e5;
          s.T1 = fromC(20);
          s.T2 = fromC(80);
        },
        read: (c) => ({ q: [c.q / KJ, 251], ds: [c.ds, 778.9] }),
      },
    ],
    s3: [
      {
        tag: 'steam from 200 to 400',
        lab: 'ts',
        scenario: 'heat',
        read: (c) => ({ q: [c.q / KJ, 416.4], ds: [c.ds, 734.3] }),
      },
    ],
    s4: [
      {
        tag: 'still superheated',
        lab: 'efficiency',
        scenario: 'turbine',
        read: (c) => ({ w: [c.w / KJ, 373], sgen: [c.sgen, 143.4], T2: [toC(c.T2), 201.2] }),
      },
      {
        tag: 'into the dome',
        lab: 'ts',
        scenario: 'real',
        read: (c) => ({ w: [c.w / KJ, 882.8], sgen: [c.sgen, 488.4], x2: [c.x2, 0.9017] }),
      },
      {
        tag: 'straight down the isentrope',
        lab: 'ts',
        scenario: 'isen',
        read: (c) => ({ w: [c.w / KJ, 1039], sgen: [c.sgen, 0] }),
      },
    ],
    s5: [
      {
        tag: 'air to 800 kPa',
        lab: 'efficiency',
        scenario: 'compressor',
        read: (c) => ({ w: [c.w / KJ, 295], T2: [toC(c.T2), 305.9], sgen: [c.sgen, 107.2] }),
      },
      {
        tag: 'a nozzle at 92 percent',
        lab: 'efficiency',
        scenario: 'nozzle',
        read: (c) => ({ V2: [c.V2, 522.3], sgen: [c.sgen, 45.86] }),
      },
    ],
    s6: [
      {
        tag: 'the wood-frame wall',
        lab: 'wall',
        scenario: 'wall',
        read: (c) => ({ q: [c.q, 190.8], sgen: [c.sgen, 0.04987], lost: [c.lost, 14.67] }),
      },
      {
        tag: 'the attic ceiling',
        lab: 'wall',
        scenario: 'ceiling',
        read: (c) => ({ q: [c.q, 159], sgen: [c.sgen, 0.04155], lost: [c.lost, 12.22] }),
      },
      {
        tag: 'a milder day',
        lab: 'wall',
        scenario: 'mild',
        read: (c) => ({ q: [c.q, 99.94], sgen: [c.sgen, 0.0132] }),
      },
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

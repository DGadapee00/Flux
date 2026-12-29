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
  intro: {
    s6: [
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
  },
  energy: {
    s5: [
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
  },
  u1: {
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
    s9: [
      {
        tag: 'Method · Filling an empty tank',
        lab: 'fill',
        scenario: 'empty',
        read: (c) => ({ T: [toC(c.Tshut), 136.6], m: [c.mend, 0.85] }),
      },
      {
        tag: 'Situation · Topping up a shop tank',
        lab: 'fill',
        scenario: 'topup',
        read: (c) => ({ T: [toC(c.Tshut), 117.3], m: [c.mend, 1.426] }),
      },
      {
        tag: 'Situation · The gauge that falls after the fill',
        lab: 'fill',
        scenario: 'cools',
        read: (c) => ({ T: [toC(c.Tshut), 112.4], p: [c.pshut / KJ, 1000], end: [c.pend / KJ, 760] }),
      },
      {
        tag: 'Situation · Letting air out of a tank',
        lab: 'fill',
        scenario: 'vent',
        read: (c) => ({ T: [toC(c.Tshut), -75.9], m: [c.mend, 0.53] }),
      },
    ],
  },
  u4: {
    s9: [
      { tag: 'Method · Perfect recovery', lab: 'stirling', scenario: 'ideal',
        read: c => ({ work: [c.work, 5.97], power: [c.power, 29.84], efficiency: [c.efficiency, 0.5] }) },
      { tag: 'Method · Replacing lost heat', lab: 'stirling', scenario: 'bench',
        read: c => ({ work: [c.work, 5.97], heat: [c.heat, 18.40], efficiency: [c.efficiency, 0.324] }) },
      { tag: 'Situation · The same air on a crank', lab: 'stirling', scenario: 'crank',
        read: c => ({ work: [c.work, 1.614], load: [c.load, 9.50], heat: [c.heat, 6.08], efficiency: [c.efficiency, 0.266], dead: [c.dead, 39.6] }) },
    ],
    s1: [
      {
        tag: 'Situation · A power station’s waste heat',
        lab: 'claims',
        scenario: 'coal',
        setup(s) { Object.assign(s, { QH: 1389, W: 500, QL: 889 }); },
        read: (c) => ({ eta: [c.eta, 0.36], QL: [c.QL / KJ, 889] }),
      },
    ],
    s3: [
      {
        tag: 'Method · Kelvin, not Celsius',
        lab: 'carnot',
        scenario: 'engine',
        setup(s) { Object.assign(s, { TH: fromC(550), TL: fromC(30) }); },
        read: (c) => ({ eta: [c.eta, 0.6317] }),
      },
      {
        tag: 'Method · One kilogram of air',
        lab: 'carnot',
        scenario: 'engine',
        setup(s) { Object.assign(s, { TH: fromC(550), TL: fromC(30) }); },
        read: (c) => ({ qH: [c.qH / KJ, 163.8], qL: [c.qL / KJ, 60.3], wNet: [c.wNet / KJ, 103.5] }),
      },
      {
        tag: 'Method · Fahrenheit',
        lab: 'carnot',
        scenario: 'engine',
        setup(s) { Object.assign(s, { TH: fromF(500), TL: fromF(100) }); },
        read: (c) => ({ eta: [c.eta, 0.4168] }),
      },
      {
        tag: 'Situation · Three power stations against their limit',
        lab: 'claims',
        scenario: 'nuclear',
        read: (c) => ({ limit: [c.limit, 0.48], share: [c.score / c.limit, 0.63] }),
      },
      {
        tag: 'Situation · A geothermal plant on warm water',
        lab: 'carnot',
        scenario: 'geothermal',
        setup(s) { Object.assign(s, { TH: fromC(57), TL: fromC(4) }); },
        read: (c) => ({ eta: [c.eta, 0.161] }),
      },
    ],
    s4: [
      {
        tag: 'Method · Three claims, one pair of temperatures',
        lab: 'claims',
        scenario: 'coal',
        setup(s) { Object.assign(s, { TH: 800, TL: 300, QH: 500, W: 400, QL: 100 }); },
        read: (c) => ({ limit: [c.limit, 0.625], clausius: [c.clausius / KJ, 0.292] }),
      },
      {
        tag: 'Situation · A brochure that claims too much',
        lab: 'claims',
        scenario: 'heatpump',
        read: (c) => ({ limit: [c.limit, 9.49], cop: [c.copHP, 12] }),
      },
      {
        tag: 'Situation · An engine on a hot spring',
        lab: 'claims',
        scenario: 'inventor',
        read: (c) => ({ limit: [c.limit, 0.217], most: [c.most / KJ, 109] }),
      },
    ],
    s5: [
      {
        tag: 'Method · With the air table',
        lab: 'brayton',
        scenario: 'station',
        read: (c) => ({ etaB: [c.etaB, 0.481], T2: [c.T2, 581], T4: [c.T4, 795], wB: [c.wB / KJ, 488] }),
      },
      {
        tag: 'Situation · A hot afternoon',
        lab: 'brayton',
        scenario: 'hot',
        read: (c) => ({ wc: [c.wc / KJ, 322], wt: [c.wt / KJ, 788], wB: [c.wB / KJ, 466] }),
      },
      {
        tag: 'Situation · Choosing a pressure ratio',
        lab: 'brayton',
        scenario: 'station',
        setup(s) { s.rp = 18; },
        read: (c) => ({ etaB: [c.etaB, 0.535], wB: [c.wB / KJ, 506], best: [c.best, 21.5] }),
      },
    ],
    s6: [
      {
        tag: 'Situation · A heat pump in January',
        lab: 'ac',
        scenario: 'january',
        read: (c) => ({ copE: [c.copE, 2.91], power: [c.power, 2.75], copK: [c.copK, 10], ratio: [c.ratio, 0.29] }),
      },
      {
        tag: 'Situation · The label on an air conditioner',
        lab: 'ac',
        scenario: 'rated',
        read: (c) => ({ eer: [c.eer, 14.5], power: [c.power, 1.88], other: [c.other, 9.88], copK: [c.copK, 36] }),
      },
      {
        tag: 'Situation · Radiators or a warm floor',
        lab: 'ac',
        scenario: 'water',
        setup(s) { Object.assign(s, { Tin: fromC(35), Tout: fromC(0) }); },
        read: (c) => ({ copK: [c.copK, 8.8] }),
      },
    ],
  },
  u5: {
    s1: [
      {
        tag: 'Situation · The quenched part again',
        lab: 'equilibrium',
        scenario: 'steel',
        read: (c) => ({ sgen: [c.sgen, 1014], hot: [c.endHot, -1677], cold: [c.endCold, 2691], Tf: [toC(c.Tf), 71.2] }),
      },
      {
        tag: 'Method · Water warmed for a tank',
        lab: 'ts',
        scenario: 'warm',
        read: (c) => ({ q: [c.q / KJ, 251], ds: [c.ds, 778] }),
      },
    ],
    s2: [
      {
        tag: 'Method · Steam from 200 to 400 °C',
        lab: 'ts',
        scenario: 'heat',
        read: (c) => ({ q: [c.q / KJ, 416.4], ds: [c.ds, 734.3], mean: [c.mean, 567] }),
      },
      {
        tag: 'Situation · A power station’s boiler',
        lab: 'ts',
        scenario: 'boiler',
        read: (c) => ({ q: [c.q / KJ, 3204], ds: [c.ds, 6091.2], mean: [c.mean, 526] }),
      },
      {
        tag: 'Situation · The heat a condenser throws away',
        lab: 'ts',
        scenario: 'condenser',
        read: (c) => ({ q: [c.q / KJ, -2153], ds: [c.ds, -6750] }),
      },
    ],
    s4: [
      {
        tag: 'Method · An ideal exit in the dome',
        lab: 'efficiency',
        scenario: 'station',
        setup(s) { Object.assign(s, { p1: 3e6, T1: fromC(400), eta: 1 }); },
        read: (c) => ({ w: [c.w / KJ, 1039], x2: [c.x2, 0.8366] }),
      },
    ],
    s5: [
      {
        tag: 'Method · Steam for a factory',
        lab: 'efficiency',
        scenario: 'turbine',
        read: (c) => ({ w: [c.w / KJ, 373], sgen: [c.sgen, 143], T2: [toC(c.T2), 201] }),
      },
      {
        tag: 'Situation · A power station’s last stage',
        lab: 'efficiency',
        scenario: 'station',
        read: (c) => ({ w: [c.w / KJ, 1079], x2: [c.x2, 0.89], x2s: [c.x2s, 0.81] }),
      },
      {
        tag: 'Situation · A worn turbine',
        lab: 'efficiency',
        scenario: 'turbine',
        setup(s) { s.eta = 0.783; },
        read: (c) => ({ w: [c.w / KJ, 343.8], T2: [toC(c.T2), 215] }),
      },
    ],
    s6: [
      {
        tag: 'Method · A nozzle at 92 percent',
        lab: 'efficiency',
        scenario: 'nozzle',
        read: (c) => ({ V2: [c.V2, 522] }),
      },
      {
        tag: 'Situation · A compressor in a workshop',
        lab: 'efficiency',
        scenario: 'compressor',
        read: (c) => ({ w: [c.w / KJ, 341], T2: [toC(c.T2), 352] }),
      },
    ],
    s8: [
      {
        tag: 'Situation · A house wall',
        lab: 'wall',
        scenario: 'wall',
        read: (c) => ({ q: [c.q, 191], sgen: [c.sgen, 0.0499], lost: [c.lost, 13.6] }),
      },
      {
        tag: 'Situation · A furnace door',
        lab: 'wall',
        scenario: 'furnace',
        read: (c) => ({ q: [c.q, 3360], sIn: [c.sIn, 2.86], sOut: [c.sOut, 10.09], sgen: [c.sgen, 7.22] }),
      },
      {
        tag: 'Method · In Fahrenheit',
        lab: 'wall',
        scenario: 'ceiling',
        setup(s) { Object.assign(s, { area: 800 * 0.3048 ** 2, Tin: (529.67 * 5) / 9, Tout: (491.67 * 5) / 9 }); },
        read: (c) => ({ q: [c.qIp, 507], sgen: [c.sgenR, 0.0739] }),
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

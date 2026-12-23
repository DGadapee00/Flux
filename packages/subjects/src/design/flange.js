/**
 * One flange on a liquid oxygen line, from requirement to proof test. The part is invented, as a
 * teaching sample. The Projects page (site/rocket) shows these numbers and sends them to the labs.
 *
 * Dimensions are in inches, pressures in psi and forces in lbf, as on a US shop drawing. The labs
 * work in SI, so `labs` holds the same numbers converted.
 *
 * `flangeNumbers` uses closed forms. `flangeChecks` finds each number again another way.
 */
import { boltedJoint, boltedJointNetwork } from './joints.js';
import { domeNumbers } from '../mechanics/tank-dome.js';
import { vibChecked } from '../mechanics/randomvib.js';

const LBF = 4.4482216152605; // N
const PSI = 6.894757293168; // kPa
const MM = 25.4;
const G = 9.80665;

/** The part, the bolts, the seal and the line, as the drawing and the requirements give them. */
export const FLANGE = {
  od: 4, odTol: 0.01, bore: 1.5, boreTol: 0.005, hub: 1.75, hubTol: 0.005,
  thickness: 0.5, thicknessTol: 0.01, length: 1, lengthTol: 0.01,
  boltCircle: 3, bolts: 6, hole: 0.266, holeTol: 0.005, position: 0.014,
  groove: { id: 1.75, od: 2.25, depth: 0.1, tol: 0.003 },
  seal: { height: 0.12, tol: 0.003, squeezeTol: 0.005 },
  bolt: { d: 0.25, pitch: 28, ultimate: 160e3, preload: 2000, scatter: 0.25, k: 0.2 },
  matePlate: 0.5, // the engine's flange, in
  operating: 400, maximum: 500, // psi
  ultimateFactor: 1.4, proofFactor: 1.5,
  density: 0.289, // lb/in³, 316L stainless
  flow: 5, oxygen: 1141, // kg/s and kg/m³
  leak: { limit: 1e-4, measured: 2e-5 }, // sccs of helium
  drill: 0.002, // in, scatter of the hole's place each way
  lathe: { sigma: 0.0005, wear: 0.0001 }, // in, and in per subgroup
  found: { groove: 0.106, thickness: 0.502, length: 1.002 },
  sensor: { mass: 0.3, fn: 200, Q: 10, W: 0.04, sample: 250 }, // PT-02 on its bracket: kg, Hz, g²/Hz, samples/s
  tank: { diameterM: 1.2 },
};

/** Tensile stress area of a unified inch thread. */
const stressArea = (d, pitch) => (Math.PI / 4) * (d - 0.9743 / pitch) ** 2;

/** Stiffness of the clamped plates over that of the bolt: two 30° cones of steel, bolt and plates of one modulus. */
function stiffnessRatio(d, grip) {
  const t = Math.tan(Math.PI / 6);
  const plates = (Math.PI * t * d) / (2 * Math.log((5 * (t * grip + 0.5 * d)) / (t * grip + 2.5 * d)));
  return { plates, bolt: stressArea(d, FLANGE.bolt.pitch) / grip };
}

export function flangeNumbers(f = FLANGE) {
  const area = (Math.PI * f.groove.od ** 2) / 4;
  const separation = f.maximum * area;
  const each = separation / f.bolts;
  const at = stressArea(f.bolt.d, f.bolt.pitch);
  const allow = at * f.bolt.ultimate;
  const proofPsi = f.proofFactor * f.maximum;
  const eachProof = (proofPsi * area) / f.bolts;

  const k = stiffnessRatio(f.bolt.d, f.thickness + f.matePlate);
  const ratio = k.plates / k.bolt;
  const low = f.bolt.preload * (1 - f.bolt.scatter);
  const high = f.bolt.preload * (1 + f.bolt.scatter);
  const loose = boltedJoint({ Fi: low, P: eachProof, ratio });
  const tight = boltedJoint({ Fi: high, P: eachProof, ratio });

  const ri = f.bore / 2;
  const ro = f.hub / 2;
  const hoop = (f.maximum * (ro ** 2 + ri ** 2)) / (ro ** 2 - ri ** 2);

  const squeeze = {
    nominal: f.seal.height - f.groove.depth,
    worst: f.seal.tol + f.groove.tol,
    rss: Math.hypot(f.seal.tol, f.groove.tol),
  };
  squeeze.min = squeeze.nominal - f.seal.squeezeTol;
  squeeze.max = squeeze.nominal + f.seal.squeezeTol;

  const skim = f.found.groove - f.groove.depth;
  const disc = (od, id, h) => (Math.PI / 4) * (od ** 2 - id ** 2) * h;
  const volume = disc(f.od, f.bore, f.thickness) + disc(f.hub, f.bore, f.length - f.thickness)
    - disc(f.groove.od, f.groove.id, f.groove.depth) - f.bolts * disc(f.hole, 0, f.thickness);

  const Q = f.flow / f.oxygen; // m³/s
  const shake = Math.sqrt((Math.PI / 2) * f.sensor.fn * f.sensor.Q * f.sensor.W);
  const tank = domeNumbers({ pressureKPa: f.operating * PSI, diameterM: f.tank.diameterM });

  return {
    bolt: { area, separation, each, at, allow, margin: allow / (f.ultimateFactor * each) - 1, torque: f.bolt.k * f.bolt.d * f.bolt.preload },
    joint: { ratio, share: loose.C, low, high, clampAtProof: loose.Fm, boltAtProof: tight.Fb, partsAt: loose.Psep, stressAtProof: tight.Fb / at },
    proof: { psi: proofPsi, each: eachProof },
    wall: { hoop, thin: (f.maximum * ri) / (ro - ri) },
    hole: { allowed: f.hole - f.bolt.d, gapWorst: (f.hole - f.bolt.d - f.position) / 2, bonus: f.position + f.holeTol, box: f.position / (2 * Math.SQRT2) },
    squeeze,
    capability: { cp: f.groove.tol / (3 * f.lathe.sigma) },
    rework: { skim, squeezeBefore: f.seal.height - f.found.groove, grooveAfter: f.found.groove - skim, thicknessAfter: f.found.thickness - skim, lengthAfter: f.found.length - skim },
    mass: { volume, lb: volume * f.density, aluminium: volume * 0.098, titanium: volume * 0.16 },
    flow: { m3h: Q * 3600, speed: Q / ((Math.PI / 4) * ((f.bore * MM) / 1000) ** 2) },
    sensor: { rms: shake, peak: 3 * shake, load: 3 * shake * f.sensor.mass * G, ghost: Math.abs(f.sensor.sample - f.sensor.fn) },
    tank: { kPa: f.operating * PSI, landMm: tank.seams.long.landMm, loadNmm: tank.seams.long.load, proofPsi: tank.proofKPa / PSI },
  };
}

const simpson = (fn, a, b, m = 2000) => {
  let sum = fn(a) + fn(b);
  for (let i = 1; i < m; i++) sum += (i % 2 ? 4 : 2) * fn(a + (i * (b - a)) / m);
  return (sum * (b - a)) / m / 3;
};
const bisect = (fn, lo, hi) => {
  for (let i = 0; i < 100; i++) {
    const m = (lo + hi) / 2;
    if (fn(m) > 0) hi = m;
    else lo = m;
  }
  return (lo + hi) / 2;
};

/** [what, closed form, second method, relative tolerance] for each number the page prints. */
export function flangeChecks(f = FLANGE) {
  const n = flangeNumbers(f);
  const ring = (p, r) => simpson((x) => 2 * Math.PI * x * p, 0, r);
  const pull = ring(f.maximum, f.groove.od / 2) / f.bolts;
  // Plates as a stack of thin rings, each as wide as a 30° cone from the bolt head reaches there.
  const grip = f.thickness + f.matePlate;
  const soft = 2 * simpson((x) => 1 / ((Math.PI / 4) * ((1.5 * f.bolt.d + 2 * x * Math.tan(Math.PI / 6)) ** 2 - f.bolt.d ** 2)), 0, grip / 2);
  const ratio = 1 / soft / (n.bolt.at / grip);
  const pullProof = ring(f.proofFactor * f.maximum, f.groove.od / 2) / f.bolts;
  const ri = f.bore / 2;
  const ro = f.hub / 2;
  // Hoop stress through the hub wall must carry the pressure on its bore.
  const A = (f.maximum * ri ** 2) / (ro ** 2 - ri ** 2);
  const carried = simpson((r) => A * (1 + (ro / r) ** 2), ri, ro);
  // The solid, sliced across its axis.
  const slice = (z) => {
    const outer = z < f.thickness ? f.od : f.hub;
    let a = (Math.PI / 4) * (outer ** 2 - f.bore ** 2);
    if (z < f.thickness) a -= f.bolts * (Math.PI / 4) * f.hole ** 2;
    if (z < f.groove.depth) a -= (Math.PI / 4) * (f.groove.od ** 2 - f.groove.id ** 2);
    return a;
  };
  const cuts = [0, f.groove.depth, f.thickness, f.length];
  const volume = cuts.slice(1).reduce((v, z, i) => v + slice((cuts[i] + z) / 2) * (z - cuts[i]), 0);
  const vib = vibChecked({ fn: f.sensor.fn, Q: f.sensor.Q, W: f.sensor.W });
  // The spread of the squeeze from 40,000 evenly spread normal pairs: 3σ of a sum of two ±3σ parts.
  const m = 200;
  let sum = 0;
  let w = 0;
  for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) {
    const a = (i / m) * 6;
    const b = (j / m) * 6;
    const p = Math.exp(-(a * a + b * b) / 2);
    sum += p * ((a * f.seal.tol) / 3 - (b * f.groove.tol) / 3) ** 2;
    w += p;
  }
  // How far a hole at its smallest can sit off true before a bolt at true position touches it.
  const touch = bisect((x) => x + f.bolt.d / 2 - f.hole / 2, 0, f.hole);
  return [
    ['bolt load', n.bolt.each, pull],
    ['margin', n.bolt.margin, bisect((x) => (x + 1) * f.ultimateFactor * pull - n.bolt.allow, 0, 100)],
    ['stiffness ratio', n.joint.ratio, ratio, 1e-5],
    ['clamp at proof', n.joint.clampAtProof, boltedJointNetwork({ Fi: n.joint.low, P: pullProof, ratio }).Fm, 1e-5],
    ['bolt at proof', n.joint.boltAtProof, boltedJointNetwork({ Fi: n.joint.high, P: pullProof, ratio }).Fb, 1e-5],
    ['hoop stress carries the bore', carried, f.maximum * ri],
    ['hoop stress at the bore', n.wall.hoop, A * (1 + (ro / ri) ** 2)],
    ['squeeze spread', n.squeeze.rss, 3 * Math.sqrt(sum / w), 1e-5],
    ['hole allowance', n.hole.allowed, 2 * touch],
    ['volume', n.mass.volume, volume],
    ['sensor shake', n.sensor.rms, vib.grms, 0.006], // Miles leaves out a 1/Q² term
    ['sensor ghost', n.sensor.ghost, bisect((x) => Math.cos(2 * Math.PI * (f.sensor.fn / f.sensor.sample)) - Math.cos(2 * Math.PI * (x / f.sensor.sample)), 0, f.sensor.sample / 2)],
    ['tank seam load', n.tank.loadNmm, simpson((th) => (n.tank.kPa / 1000) * f.tank.diameterM * 500 * Math.cos(th), -Math.PI / 2, Math.PI / 2) / 2],
  ];
}

const to = (x, step) => Number((Math.round(x / step) * step).toFixed(6));

/**
 * The part's numbers for each lab a step opens, in that lab's own names and units, rounded to the
 * lab's slider steps. The flange is not in every lab: `verify`, `bridge`, `shake` and `random` take
 * the bracket that holds the line's pressure sensor, and the dome labs take the tank above the line.
 */
export function flangeLabs(f = FLANGE, n = flangeNumbers(f)) {
  const kN = LBF / 1000;
  const dome = { pressureKPa: to(n.tank.kPa, 5), diameterM: f.tank.diameterM };
  return {
    verify: { P: to(n.sensor.load, 5), h: 8, logk: 8, FS: 1.5 },
    valve: { kind: 'linear', dp10: 0.2, x: 0.5 },
    orifice: { D: to(f.bore * MM, 1), beta: 0.6, Q: to(n.flow.m3h, 0.1), span: 1.5 },
    decision: { scenario: 'flight' },
    bolted: { Fi: to(n.joint.low * kN, 0.1), P: to(n.proof.each * kN, 0.1), ratio: to(n.joint.ratio, 0.1) },
    lands: dome,
    stackup: { n: 2, T: to(f.groove.tol * MM, 0.005), S: to(f.seal.squeezeTol * MM, 0.01), kind: 'normal' },
    position: { t: to(n.hole.box * MM, 0.005), sigma: to(f.drill * MM, 0.001), zone: 'circle' },
    allocate: { T: to(f.seal.squeezeTol * MM, 0.005), mode: 'rss' },
    capability: { offset: 0, sigma: to(f.lathe.sigma * MM, 0.0005), tol: to(f.groove.tol * MM, 0.001), drift: to(f.lathe.wear * MM, 0.0001) },
    inspection: dome,
    repairs: dome,
    proof: dome,
    shake: { lfn: to(Math.log10(f.sensor.fn), 0.01), zeta: 1 / (2 * f.sensor.Q), lf: 1.6, Ain: 1 },
    random: { fn: f.sensor.fn, Q: f.sensor.Q, W: f.sensor.W },
    bridge: { kind: 'full', P: to(n.sensor.load, 1), dT: -20, Vex: 5, gain: 100 },
    sampling: { f: f.sensor.fn, fs: f.sensor.sample },
  };
}

const STEEL = 29e6; // psi, modulus of the bolts

/** The joint at any pressure, with its bolts at their loosest: pull on each bolt, clamp left on the plates, and any gap. */
export function jointAt(psi, f = FLANGE, n = flangeNumbers(f)) {
  const each = (psi * n.bolt.area) / f.bolts;
  const { Fb, Fm, separated } = boltedJoint({ Fi: n.joint.low, P: each, ratio: n.joint.ratio });
  const stiff = (n.bolt.at * STEEL) / (f.thickness + f.matePlate); // lbf/in, one bolt
  return { each, bolt: Fb, clamp: Fm, open: separated, gap: separated ? (each - n.joint.partsAt) / stiff : 0 };
}

/** The pressure at which the plates let go. */
export const partingPsi = (f = FLANGE, n = flangeNumbers(f)) => (n.joint.partsAt * f.bolts) / n.bolt.area;

/** The joint of serial 007 after `skim` is taken off its sealing face: groove, seal squeeze, thickness and length. */
export function skimmed(skim, f = FLANGE) {
  const groove = f.found.groove - skim;
  return { groove, squeeze: f.seal.height - groove, thickness: f.found.thickness - skim, length: f.found.length - skim };
}

/**
 * What the lathe leaves. A round-nosed tool of radius `nose` that moves `feed` a turn cuts a row of shallow cups. Each is
 * close to a parabola of height feed²/(8 nose), and its average roughness Ra is 4/(9√3) of that. All in inches.
 */
export function turnedFinish(ra, nose = 1 / 32) {
  const height = (ra * 9 * Math.sqrt(3)) / 4;
  return { height, feed: Math.sqrt(8 * nose * height), nose };
}

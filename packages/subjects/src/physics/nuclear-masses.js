/**
 * Atomic masses in u, and what follows from them: binding energy, separation energies and Q values.
 * Masses are AME2020 values read from Wikipedia's "Isotopes of ..." tables in January 2027, rounded to 1e-6 u (0.9 keV).
 * Si, S, Cl, Ar, Ti, Mo, I, Ba, Bi, Po and Ra are the same evaluation's mass excesses; the tests check them
 * against the measured energies of the decays that join them to the others.
 */
export const U_MEV = 931.49410372;
export const M_N = 1.00866491606;
export const M_H = 1.00782503190;
export const M_P = 1.0072764665789;
export const M_E = 5.48579909065e-4;
const U_KG = 1.66053906892e-27;
const C = 299792458;
const MEV = 1.602176634e-13;

export const SYMBOLS = 'n H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf'.split(' ');
export const NAMES = { n: 'neutron', H: 'hydrogen', He: 'helium', Li: 'lithium', Be: 'beryllium', B: 'boron', C: 'carbon', N: 'nitrogen', O: 'oxygen', F: 'fluorine', Ne: 'neon', Na: 'sodium', Mg: 'magnesium', Al: 'aluminum', Si: 'silicon', P: 'phosphorus', S: 'sulfur', Cl: 'chlorine', Ar: 'argon', K: 'potassium', Ca: 'calcium', Ti: 'titanium', Fe: 'iron', Co: 'cobalt', Ni: 'nickel', Cu: 'copper', Zn: 'zinc', Kr: 'krypton', Sr: 'strontium', Y: 'yttrium', Zr: 'zirconium', Mo: 'molybdenum', Tc: 'technetium', Ag: 'silver', Sn: 'tin', I: 'iodine', Xe: 'xenon', Cs: 'cesium', Ba: 'barium', La: 'lanthanum', Nd: 'neodymium', Sm: 'samarium', W: 'tungsten', Au: 'gold', Hg: 'mercury', Tl: 'thallium', Pb: 'lead', Bi: 'bismuth', Po: 'polonium', Rn: 'radon', Ra: 'radium', Th: 'thorium', Pa: 'protactinium', U: 'uranium', Np: 'neptunium', Pu: 'plutonium', Am: 'americium' };

/** Atomic mass in u, by element and mass number. */
export const MASS = {
  n: { 1: 1.008665 },
  H: { 1: 1.007825, 2: 2.014102, 3: 3.016049 },
  He: { 3: 3.016029, 4: 4.002603 },
  Li: { 6: 6.015123, 7: 7.016003 },
  Be: { 7: 7.016929, 8: 8.005305, 9: 9.012183 },
  B: { 8: 8.024607, 9: 9.013330, 10: 10.012937, 11: 11.009305 },
  C: { 11: 11.011433, 12: 12.000000, 13: 13.003355, 14: 14.003242 },
  N: { 13: 13.005739, 14: 14.003074, 15: 15.000109 },
  O: { 14: 14.008597, 15: 15.003066, 16: 15.994915, 17: 16.999132, 18: 17.999160, 19: 19.003578, 20: 20.004075, 21: 21.008655, 22: 22.009970, 23: 23.015700, 24: 24.019860 },
  F: { 17: 17.002095, 18: 18.000937, 19: 18.998403 },
  Ne: { 20: 19.992440, 21: 20.993847, 22: 21.991385 },
  Na: { 22: 21.994438, 23: 22.989769, 24: 23.990963 },
  Mg: { 23: 22.994124, 24: 23.985042, 25: 24.985837, 26: 25.982593 },
  Al: { 27: 26.981538, 28: 27.981910 },
  Si: { 28: 27.976927 },
  P: { 31: 30.973762, 32: 31.973908 },
  S: { 32: 31.972071 },
  Cl: { 35: 34.968853, 37: 36.965903 },
  Ar: { 40: 39.962383 },
  K: { 39: 38.963706, 40: 39.963998, 41: 40.961825 },
  Ca: { 36: 35.993074, 37: 36.985898, 38: 37.976319, 39: 38.970711, 40: 39.962591, 41: 40.962278, 42: 41.958618, 43: 42.958766, 44: 43.955481, 45: 44.956186, 46: 45.953688, 47: 46.954541, 48: 47.952523, 49: 48.955663, 50: 49.957499, 51: 50.960996, 52: 51.963214 },
  Ti: { 48: 47.947941 },
  Fe: { 54: 53.939608, 55: 54.938291, 56: 55.934936, 57: 56.935392, 58: 57.933274, 59: 58.934873 },
  Co: { 57: 56.936290, 58: 57.935751, 59: 58.933194, 60: 59.933816 },
  Ni: { 56: 55.942128, 57: 56.939791, 58: 57.935342, 59: 58.934345, 60: 59.930785, 61: 60.931055, 62: 61.928345, 63: 62.929669, 64: 63.927966 },
  Cu: { 63: 62.929597, 64: 63.929764, 65: 64.927789 },
  Zn: { 64: 63.929142, 65: 64.929241, 66: 65.926034, 67: 66.927127, 68: 67.924844 },
  Kr: { 84: 83.911498, 85: 84.912527, 86: 85.910611, 87: 86.913355, 88: 87.914448, 89: 88.917835, 90: 89.919528, 91: 90.923806, 92: 91.926173, 93: 92.931147, 94: 93.934140 },
  Sr: { 86: 85.909261, 87: 86.908877, 88: 87.905612, 89: 88.907451, 90: 89.907728, 91: 90.910196, 92: 91.911038, 93: 92.914024, 94: 93.915356, 95: 94.919358, 96: 95.921719 },
  Y: { 89: 88.905838, 90: 89.907142, 91: 90.907298, 92: 91.908946, 93: 92.909578, 94: 93.911592, 95: 94.912820, 96: 95.915909 },
  Zr: { 90: 89.904699, 91: 90.905640, 92: 91.905035, 93: 92.906471, 94: 93.906313, 95: 94.908040, 96: 95.908278, 97: 96.910964, 98: 97.912740 },
  Mo: { 98: 97.905404, 99: 98.907707, 100: 99.907468 },
  Tc: { 97: 96.906361, 98: 97.907211, 99: 98.906250, 100: 99.907653, 101: 100.907305 },
  Ag: { 107: 106.905091, 108: 107.905950, 109: 108.904756, 110: 109.906111 },
  Sn: { 100: 99.938650, 101: 100.935580, 102: 101.930290, 103: 102.927960, 104: 103.923105, 105: 104.921268, 106: 105.916957, 107: 106.915714, 108: 107.911894, 109: 108.911293, 110: 109.907845, 111: 110.907741, 112: 111.904825, 113: 112.905176, 114: 113.902780, 115: 114.903345, 116: 115.901743, 117: 116.902954, 118: 117.901607, 119: 118.903311, 120: 119.902203, 121: 120.904244, 122: 121.903446, 123: 122.905727, 124: 123.905280, 125: 124.907789, 126: 125.907658, 127: 126.910392, 128: 127.910508, 129: 128.913482, 130: 129.913974, 131: 130.917053, 132: 131.917824, 133: 132.923914, 134: 133.928680 },
  I: { 127: 126.904472, 131: 130.906126 },
  Xe: { 129: 128.904781, 130: 129.903509, 131: 130.905084, 132: 131.904155, 133: 132.905911, 134: 133.905393, 135: 134.907231, 136: 135.907214, 137: 136.911558, 138: 137.914146, 139: 138.918792, 140: 139.921646 },
  Cs: { 133: 132.905452, 134: 133.906719, 135: 134.905977, 136: 135.907311, 137: 136.907089, 138: 137.911017, 139: 138.913364, 140: 139.917284, 141: 140.920045 },
  Ba: { 137: 136.905827, 138: 137.905247, 141: 140.914403 },
  La: { 139: 138.906363, 140: 139.909487, 141: 140.910971 },
  Nd: { 142: 141.907729, 143: 142.909820, 144: 143.910093, 145: 144.912579, 146: 145.913122, 147: 146.916106, 148: 147.916899, 149: 148.920155, 150: 149.920901 },
  Sm: { 144: 143.912006, 145: 144.913417, 146: 145.913047, 147: 146.914904, 148: 147.914829, 149: 148.917191, 150: 149.917282, 151: 150.919939, 152: 151.919739, 153: 152.922104, 154: 153.922216 },
  W: { 180: 179.946713, 181: 180.948219, 182: 181.948206, 183: 182.950224, 184: 183.950933, 185: 184.953421, 186: 185.954365 },
  Au: { 195: 194.965038, 196: 195.966571, 197: 196.966570, 198: 197.968244, 199: 198.968767 },
  Hg: { 196: 195.965833, 197: 196.967214, 198: 197.966769, 199: 198.968281, 200: 199.968327, 201: 200.970303, 202: 201.970644, 203: 202.972872, 204: 203.973494 },
  Tl: { 201: 200.970820, 202: 201.972109, 203: 202.972344, 204: 203.973863, 205: 204.974427, 206: 205.976110, 207: 206.977419, 208: 207.982018, 209: 208.985352, 210: 209.990073 },
  Pb: { 200: 199.971819, 201: 200.972870, 202: 201.972152, 203: 202.973391, 204: 203.973043, 205: 204.974482, 206: 205.974465, 207: 206.975897, 208: 207.976652, 209: 208.981090, 210: 209.984188, 211: 210.988735, 212: 211.991896, 213: 212.996561, 214: 213.999804 },
  Bi: { 209: 208.980398, 210: 209.984120 },
  Po: { 210: 209.982874, 212: 211.988868, 214: 213.995201, 218: 218.008971 },
  Rn: { 219: 219.009479, 220: 220.011392, 221: 221.015536, 222: 222.017576 },
  Ra: { 224: 224.020209, 226: 226.025408, 228: 228.031068 },
  Th: { 228: 228.028740, 229: 229.031761, 230: 230.033132, 231: 231.036303, 232: 232.038054, 233: 233.041580, 234: 234.043600 },
  Pa: { 231: 231.035883, 232: 232.038590, 233: 233.040246, 234: 234.043306 },
  U: { 232: 232.037155, 233: 233.039634, 234: 234.040950, 235: 235.043928, 236: 236.045566, 237: 237.048728, 238: 238.050788, 239: 239.054292 },
  Np: { 237: 237.048172, 238: 238.050945, 239: 239.052938 },
  Pu: { 238: 238.049558, 239: 239.052162, 240: 240.053812, 241: 241.056850, 242: 242.058741 },
  Am: { 241: 241.056827 },
};

/** 'Pb-208' to { Z, A, N, symbol, mass }. */
export function nuclide(key) {
  const [symbol, a] = key.split('-');
  const mass = MASS[symbol]?.[a];
  if (!mass) throw Error(`No mass for ${key}`);
  const Z = SYMBOLS.indexOf(symbol);
  return { key, symbol, Z, A: Number(a), N: Number(a) - Z, mass, name: NAMES[symbol] };
}
export const keyOf = (Z, A) => `${SYMBOLS[Z]}-${A}`;
export const has = (key) => { const [s, a] = key.split('-'); return !!MASS[s]?.[a]; };
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** ²⁰⁸Pb */
export const pretty = (key) => { const [s, a] = key.split('-'); return `${[...a].map((d) => SUP[d]).join('')}${s}`; };
const gapOf = (a, b) => Math.abs(a - b) / Math.max(1e-30, Math.abs(a), Math.abs(b));

/**
 * Binding energy in MeV, from atomic masses. The second route strips the electrons, works in kilograms with bare
 * protons and nuclei, and multiplies by c².
 */
export function bindingOf(key) {
  const x = nuclide(key);
  const free = x.Z * M_H + x.N * M_N;
  const defect = free - x.mass;
  const B = defect * U_MEV;
  const bare = (x.Z * M_P + x.N * M_N - (x.mass - x.Z * M_E)) * U_KG;
  const other = (bare * C * C) / MEV;
  return { ...x, free, defect, B, per: x.A ? B / x.A : 0, kg: defect * U_KG, other, gap: x.A === 1 ? 0 : gapOf(B, other) };
}

/** Energy to take one neutron out, MeV. By masses, and by the change in binding energy. */
export function neutronSeparation(key) {
  const x = nuclide(key);
  const left = keyOf(x.Z, x.A - 1);
  const S = (nuclide(left).mass + M_N - x.mass) * U_MEV;
  return { S, left, gap: Math.abs(S - (bindingOf(key).B - bindingOf(left).B)) / Math.max(1, Math.abs(S)) };
}
export function protonSeparation(key) {
  const x = nuclide(key);
  const left = keyOf(x.Z - 1, x.A - 1);
  return (nuclide(left).mass + M_H - x.mass) * U_MEV;
}
/** Energy released, MeV, by lists of atoms. Electrons must balance, so β⁺ needs two more electron masses by hand. */
export const qValue = (from, to) => (from.reduce((t, k) => t + nuclide(k).mass, 0) - to.reduce((t, k) => t + nuclide(k).mass, 0)) * U_MEV;

/** One well-bound nuclide for a spread of mass numbers, for the curve of binding energy. */
export const CURVE = ['H-2', 'H-3', 'He-3', 'He-4', 'Li-6', 'Li-7', 'Be-9', 'B-10', 'B-11', 'C-12', 'C-13', 'N-14', 'N-15', 'O-16', 'O-17', 'O-18', 'F-19', 'Ne-20', 'Ne-21', 'Ne-22', 'Na-23', 'Mg-24', 'Mg-25', 'Mg-26', 'Al-27', 'Si-28', 'P-31', 'S-32', 'Cl-35', 'Cl-37', 'K-39', 'Ca-40', 'Ca-44', 'Ti-48', 'Fe-54', 'Fe-56', 'Fe-57', 'Co-59', 'Ni-60', 'Ni-62', 'Cu-63', 'Zn-64', 'Cu-65', 'Zn-66', 'Zn-68', 'Kr-84', 'Kr-86', 'Sr-88', 'Y-89', 'Zr-90', 'Zr-92', 'Mo-98', 'Ag-107', 'Ag-109', 'Sn-116', 'Sn-118', 'Sn-120', 'I-127', 'Xe-129', 'Xe-132', 'Cs-133', 'Ba-138', 'La-139', 'Nd-142', 'Nd-146', 'Sm-152', 'W-182', 'W-184', 'Au-197', 'Hg-202', 'Pb-206', 'Pb-208', 'Bi-209', 'Ra-226', 'Th-232', 'U-235', 'U-238', 'Pu-239'];

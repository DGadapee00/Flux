import { satP, waterTP } from '@flux/subjects/thermo';
import { PA_PER_PSI, J_PER_BTU, KG_PER_LBM, M_PER_FT, W_PER_HP } from '@flux/subjects/convert.js';

export const terms = ['Mass in', 'Mass out', 'Heat in', 'Heat out', 'Work in', 'Work out'];
export const boundaries = ['Fixed mass', 'Steady control volume', 'Unsteady control volume'];
export const kinds = ['Sealed tank', 'Piston work', 'Turbine', 'Tank filling', 'Gas pressure', 'Saturated water', 'Superheated steam', 'Stirling test'];
// Three distinct storage models. Ask for the balance before showing numbers.
export const balances = [
  'ΔU = Q in − Q out + W in − W out',
  'Power out = ṁ (h in − h out)',
  'ΔU = m in × h in',
  'Net shaft work = Q in − Q out per cycle',
];
const round = n => Number(n.toFixed(2));
const field = (label, value, hint, tolerance = 0.005) => ({ label, value, hint, tolerance });

// All numbers in a question, including the cells used for grading, are rounded
// to what the student sees. English steam rows keep the IF97 reference state.
function steam(superheated, english, seed) {
  const pUnit = english ? 'psia' : 'kPa';
  const tUnit = english ? '°F' : '°C';
  const hUnit = english ? 'Btu/lbm' : 'kJ/kg';
  const pScale = english ? PA_PER_PSI : 1000;
  const hScale = english ? J_PER_BTU / KG_PER_LBM : 1000;
  const pressures = [1, 2, 3, 4, 5].map(i => i * (english ? 20 : 150));
  const temps = english ? [400, 500, 600, 700] : [200, 250, 300, 350];
  const rows = pressures.map(p => {
    if (superheated) return temps.map(t => {
      const T = (english ? (t - 32) / 1.8 : t) + 273.15;
      return round(waterTP(T, p * pScale).h / hScale);
    });
    const sat = satP(p * pScale);
    return [round(sat.hf / hScale), round(sat.hg / hScale)];
  });
  const i = seed % 4;
  const j = superheated ? seed % 3 : 0;
  const f = [0.4, 0.6, 0.2, 0.8, 0.5][seed % 5];
  const x = [0.25, 0.7, 0.45, 0.3, 0.85, 0.6, 0.55][seed % 7];
  const mix = (l, r, fraction) => l + fraction * (r - l);
  const p = round(mix(pressures[i], pressures[i + 1], f));
  const state = superheated ? `${round(mix(temps[j], temps[j + 1], x))} ${tUnit}` : `quality ${x}`;
  const lower = mix(rows[i][j], rows[i][j + 1], x);
  const upper = mix(rows[i + 1][j], rows[i + 1][j + 1], x);
  const h = mix(lower, upper, f);
  const hint = superheated ? 'Find the temperature fraction between adjacent columns.' : 'Start at liquid enthalpy and add the vapor fraction of the difference.';
  return {
    prompt: `Find specific enthalpy at ${p} ${pUnit} and ${state}. Select the two pressure rows that bracket the state. Use the printed values.`,
    table: { rows, pressures, i, pUnit, hUnit, headings: superheated ? temps.map(t => t + ' ' + tUnit) : ['Liquid hƒ', 'Vapor hg'] },
    fields: [
      field('Pressure fraction (0 to 1)', f, 'Divide the rise above the lower pressure by the full pressure interval.'),
      field(`Lower row (${hUnit})`, lower, hint, 0.0001),
      field(`Upper row (${hUnit})`, upper, hint, 0.0001),
      field(`Final h (${hUnit})`, h, 'Interpolate between your two row answers using the pressure fraction.', 0.0001),
    ],
    solution: `Use ${pressures[i]} and ${pressures[i + 1]} ${pUnit}. In each row take ${x} of the distance from ${rows[i][j]} to ${rows[i][j + 1]} (lower row) or ${rows[i + 1][j]} to ${rows[i + 1][j + 1]} (upper row). Then ${round(lower)} + ${f} × (${round(upper)} − ${round(lower)}) ≈ ${round(h)} ${hUnit}.`,
  };
}

export function drill(kind, english, seed) {
  const k = seed % 12;
  const energy = english ? 'Btu' : 'kJ';
  const pressure = english ? 'psia' : 'kPa';
  const vol = english ? 'ft³' : 'm³';
  const mass = english ? 'lbm' : 'kg';
  const hp = J_PER_BTU / W_PER_HP;
  const base = { balance: ({ 2: 1, 3: 2, 7: 3 })[kind] ?? 0, boundary: 0, flows: [], outline: '', fields: [] };
  switch (kind) {
    case 0: {
      const w = 50 + k * 5;
      const q = 12 + k;
      return { ...base, flows: [3, 4], outline: 'Enclose the gas only. The shaft crosses the boundary even though the tank walls stay fixed.',
        prompt: `A paddle does ${w} ${energy} of work on gas in a sealed rigid tank. The gas loses ${q} ${energy} to the room. Find the change in internal energy. Ignore bulk motion and height changes.`,
        fields: [field(`ΔU (${energy})`, w - q, 'Work enters and heat leaves. Account for both.')],
        solution: `ΔU = W in − Q out = ${w} − ${q} = ${w - q} ${energy}.` };
    }
    case 1: {
      const p = english ? 30 + k : 200 + k * 10;
      const dv = english ? 2 : 0.1;
      const w = english ? p * PA_PER_PSI * dv * M_PER_FT ** 3 / J_PER_BTU : p * dv;
      const q = 50 + k;
      return { ...base, flows: [2, 5], outline: 'Follow the trapped gas. Its moving face does work on the piston.',
        prompt: `Gas in a sealed piston-cylinder absorbs ${q} ${energy} while expanding slowly against ${p} ${pressure} absolute. Volume increases by ${dv} ${vol}. Pressure stays constant. Ignore motion and elevation changes.`,
        fields: [field(`Work out (${energy})`, w, english ? 'Multiply psi by 144 to get lbf/ft². Divide ft·lbf by 778.17 for Btu.' : 'One kPa times one cubic metre gives one kJ.'),
          field(`ΔU (${energy})`, q - w, 'Subtract work leaving from heat entering.')],
        solution: `W = P ΔV = ${p} × ${dv}${english ? ' × 144 / 778.17' : ''} = ${round(w)} ${energy}. ΔU = ${q} − ${round(w)} = ${round(q - w)} ${energy}.` };
    }
    case 2: {
      const flow = 2 + k;
      const h1 = english ? 1350 : 3200;
      const h2 = english ? 1180 : 2800;
      const power = flow * (h1 - h2) * (english ? hp : 1);
      const unit = english ? 'hp' : 'kW';
      return { ...base, boundary: 1, flows: [0, 1, 5], outline: 'Draw the turbine casing. Include inlet, exhaust and shaft. Flow work is included in enthalpy.',
        prompt: `An insulated turbine runs steadily at ${flow} ${mass}/s. Enthalpy falls from ${h1} to ${h2} ${energy}/${mass}. Ignore speed and height changes.`,
        fields: [field(`Shaft power (${unit})`, power, 'Multiply mass flow by enthalpy drop.' + (english ? ' One Btu/s is about 1.415 hp.' : ''))],
        solution: `Power = ${flow} × (${h1} − ${h2})${english ? ' × 1.41485' : ''} ≈ ${round(power)} ${unit}.` };
    }
    case 3: {
      const m = 2 + k;
      const h = english ? 120 : 280;
      return { ...base, boundary: 2, flows: [0], outline: 'Enclose the fixed tank interior. Mass accumulates during filling. Include flow work once through inlet enthalpy.',
        prompt: `An evacuated, insulated rigid tank takes in ${m} ${mass} of air from a line at constant enthalpy ${h} ${energy}/${mass}. There is no outlet or shaft. Neglect speed and height changes.`,
        fields: [field(`Final total U (${energy})`, m * h, 'The incoming stream carries enthalpy. Multiply by the admitted mass.')],
        solution: `U₂ − 0 = m in × h in = ${m} × ${h} = ${m * h} ${energy}.` };
    }
    case 4: {
      const gauge = english ? 30 + k : 200 + k;
      const atm = english ? 14.7 : 101.3;
      const offset = english ? 459.67 : 273.15;
      const start = english ? 68 : 20;
      const end = english ? 212 : 100;
      const final = (gauge + atm) * (end + offset) / (start + offset);
      return { ...base, flows: [2], outline: 'Follow the sealed gas. A rigid boundary has zero displacement work. Apply the gas law using absolute states.',
        prompt: `Heat a sealed rigid ideal-gas tank from ${start} to ${end} °${english ? 'F' : 'C'} with no shaft. The initial gauge reads ${gauge} ${english ? 'psig' : 'kPa'}. Local atmosphere is ${atm} ${pressure}.`,
        fields: [field(`Initial absolute pressure (${pressure})`, gauge + atm, 'Add the local atmosphere.'),
          field(`Final absolute temperature (${english ? '°R' : 'K'})`, end + offset, `Add ${offset} to the temperature reading.`),
          field(`Final absolute pressure (${pressure})`, final, 'At fixed volume P/T is constant.')],
        solution: `P₂ = (${gauge} + ${atm}) × ${round(end + offset)} / ${round(start + offset)} = ${round(final)} ${pressure}.` };
    }
    case 5: case 6: return steam(kind === 6, english, seed);
    case 7: {
      const speed = 300 + 60 * k;
      const work = english ? 4 : 5.4;
      const torque = round((english ? 0.38 : 0.51) + k * 0.01);
      const factor = english ? 1 / 550 : 1;
      const unit = english ? 'hp' : 'W';
      const indicated = work * speed / 60 * factor;
      const shaft = 2 * Math.PI * torque * speed / 60 * factor;
      return { ...base, flows: [2, 3, 5], outline: 'Enclose the whole sealed engine over one full cycle. Heat enters and leaves. Only net shaft work crosses this boundary.',
        prompt: `A Stirling engine runs at ${speed} rpm with one cycle per turn. Measured loop area is ${work} ${english ? 'ft·lbf' : 'J'} per cycle and mean load torque is ${torque} ${english ? 'ft·lbf' : 'N·m'}. Compare gas work with usable output.`,
        fields: [field(`Indicated power (${unit})`, indicated, 'Multiply loop area by turns per second.' + (english ? ' Divide ft·lbf/s by 550.' : '')),
          field(`Shaft power (${unit})`, shaft, 'Multiply torque by angular speed in radians per second.'),
          field('Mechanical efficiency (%)', 100 * shaft / indicated, 'Divide shaft power by indicated power and multiply by 100.')],
        solution: `At ${speed / 60} turns/s, indicated power is ${round(indicated * 10000) / 10000} ${unit}. Shaft power is torque × 2π × turns/s${english ? ' / 550' : ''}, or ${round(shaft * 10000) / 10000} ${unit}. The shaft delivers ${round(100 * shaft / indicated)}% of the gas work.` };
    }
    default: throw new RangeError('Unknown drill');
  }
}

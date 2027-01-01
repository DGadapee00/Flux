/** Unit 1, the second half of the bank: labels, films, bearings, paint, drops, cold boiling. */
import { FLOW_CURVES, viscometer } from '@flux/subjects/mechanics/fluid-rest.js';
import { vapor } from '@flux/subjects/mechanics/fluid-pipes.js';
import { M_PER_FT, M_PER_IN, N_PER_LBF, W_PER_HP } from '@flux/subjects/convert.js';
import { choice, maker, n3, num, pick, range } from '../kit.js';

const q = maker('u1');
const { PI, log10 } = Math;
const rpm = (N) => (N * 2 * PI) / 60;
const SG = { gasoline: 0.74, diesel: 0.85, glycerol: 1.26 };
const drum = ($) => ($.V / 7.48) * SG[$.oil] * 62.4;
const bear = ($, r = $.D / 2) => (2 * PI * $.mu * rpm($.N) * r ** 3 * 0.1) / $.h;
const film = ($) => ($.mu * $.U * $.A) / $.h;

export default [
  q(9, 'drum', 'properties', 1, {
    title: 'How heavy is the tank?',
    vars: { oil: choice(['gasoline', 'gasoline, SG 0.74'], ['diesel', 'diesel, SG 0.85'], ['glycerol', 'glycerol, SG 1.26']), V: range(5, 60, 5, 'gal') },
    text: (T) => `A tank holds ${T.V} gal of ${T.oil}. Water weighs 62.4 lbf/ft³, and 1 ft³ is 7.48 gal. What does the liquid weigh?`,
    parts: [num('W', drum, 'lbf', { label: 'weight', traps: [[($) => drum($) / SG[$.oil], 'That is water. Multiply by the specific gravity.'], [($) => drum($) / 32.2, 'The 62.4 is already a weight per volume. Do not divide by 32.2.']] })],
    hints: ['Turn gallons into cubic feet first.', 'The specific weight of the liquid is SG × 62.4 lbf/ft³.'],
    steps: ($) => [`$${$.V}/7.48 = ${n3($.V / 7.48)}$ ft³`, String.raw`$\gamma = ${SG[$.oil]} \times 62.4 = ${n3(SG[$.oil] * 62.4)}$ lbf/ft³`, `$W = ${n3(drum($))}$ lbf`],
    second: ($) => ({ W: (SG[$.oil] * 999.55 * 9.80665 * $.V * (0.3048 ** 3 / 7.48)) / N_PER_LBF }),
  }),
  q(10, 'two-liquids', 'properties', 1, {
    title: 'What the label tells you',
    vars: { ask: choice(['moon', 'taken to the Moon, where gravity is a sixth of ours'], ['half', 'half emptied'], ['hot', 'warmed until it swells by 2%']) },
    text: (T) => `A sealed can holds oil with a specific gravity of 0.87. The can is ${T.ask}. Which number changes for the oil inside?`,
    parts: [pick('w', 'what changes', [
      ['gamma', 'only its specific weight', 'Specific weight is ρg, so it follows gravity. The density and SG do not.'],
      ['rho', 'its density, and with it the specific gravity and specific weight', 'The same mass fills more room, so the density falls. SG and γ both follow the density.'],
      ['none', 'none of the three', 'Density, SG and specific weight are all per volume. Less oil means less mass and less volume in the same ratio.'],
      ['sg', 'only its specific gravity', 'SG is the density over a fixed number, 1000 kg/m³. It cannot change alone.'],
    ], ($) => ({ moon: 'gamma', half: 'none', hot: 'rho' })[$.ask])],
    hints: ['Write the three: ρ = m/V, SG = ρ/1000, γ = ρg.', 'Ask which of m/V and g has changed.'],
    steps: ($) => [{ moon: 'Mass and volume stay, so ρ and SG stay. g falls, so γ = ρg falls.', half: 'Mass and volume both halve. Their ratio stays, and so do all three.', hot: 'The same mass takes 2% more volume. ρ falls by 2%, and SG and γ fall with it.' }[$.ask]],
  }),
  q(11, 'sled', 'viscosity', 2, {
    title: 'A sled on a film of meltwater',
    vars: { U: range(3, 12, 1, 'm/s'), h: range(20, 80, 10, 'μm', 1e-6), A: range(0.02, 0.06, 0.01, 'm²') },
    derive: () => ({ mu: 1.8e-3 }),
    text: (T) => `A sled glides at ${T.U} m/s on a film of meltwater ${T.h} μm thick. The runners touch ${T.A} m² of it in all. At 0 °C water has μ = 1.8 × 10⁻³ Pa·s. Find the drag, and the power it takes.`,
    parts: [num('F', film, 'N', { label: 'drag', traps: [[($) => film($) / $.A, 'That is the stress in pascals. Multiply by the area.'], [($) => film($) / $.U, 'You left out the speed. The stress is μU/h.']] }), num('P', ($) => film($) * $.U, 'W', { label: 'power', traps: [[film, 'That is the force. Power is force times speed.'], [($) => (film($) * $.U) / 2, 'No half here. At a steady speed the power is F × U.']] })],
    hints: ['The stress in the film is μU/h, with h in metres.', 'Power is force times speed.'],
    steps: ($) => [String.raw`$\tau = \mu U/h = ${n3(($.mu * $.U) / $.h)}$ Pa`, String.raw`$F = \tau A = ${n3(film($))}$ N`, `$P = FU = ${n3(film($) * $.U)}$ W`],
    second: ($) => { const P = $.mu * ($.U / $.h) ** 2 * ($.A * $.h); return { P, F: P / $.U }; },
  }),
  q(12, 'two-films', 'viscosity', 3, {
    title: 'A plate between two oils',
    vars: { a: range(1, 4, 0.5, 'mm', 1e-3), b: range(1, 4, 0.5, 'mm', 1e-3), U: range(0.2, 1, 0.1, 'm/s') },
    valid: ($) => $.a !== $.b,
    text: (T) => `A thin 0.20 m² plate is pulled at ${T.U} m/s between two still walls. Above it is ${T.a} mm of oil with μ = 0.10 Pa·s. Below it is ${T.b} mm of oil with μ = 0.40 Pa·s. What pull is needed? Which side takes more of it?`,
    parts: [
      num('F', ($) => 0.2 * $.U * (0.1 / $.a + 0.4 / $.b), 'N', { label: 'pull', traps: [[($) => (0.2 * $.U * 0.1) / $.a, 'That is the upper film alone. Both faces are dragged.'], [($) => (0.2 * $.U * 0.5) / ($.a + $.b), 'The films are not one layer. Each has its own gradient U/h.']] }),
      pick('side', 'the larger drag', [['top', 'the film above', 'The film above has the lower viscosity. It wins only if it is more than four times thinner.'], ['bottom', 'the film below', 'Compare μ/h on the two sides. The speed is the same for both.'], ['same', 'they are equal', 'They would be equal only if μ/h were the same on both sides.']], ($) => { const d = 0.1 / $.a - 0.4 / $.b; return Math.abs(d) < 1e-9 ? 'same' : d > 0 ? 'top' : 'bottom'; }),
    ],
    hints: ['The plate touches both films. Each pulls on it with μU/h.', 'Add the two stresses, then multiply by the area.'],
    steps: ($) => [String.raw`Above: $\tau = 0.10(${n3($.U)})/${n3($.a)} = ${n3((0.1 * $.U) / $.a)}$ Pa`, String.raw`Below: $\tau = 0.40(${n3($.U)})/${n3($.b)} = ${n3((0.4 * $.U) / $.b)}$ Pa`, `$F = 0.20 \\times ${n3($.U * (0.1 / $.a + 0.4 / $.b))} = ${n3(0.2 * $.U * (0.1 / $.a + 0.4 / $.b))}$ N`],
    second: ($) => { const [k1, k2] = [(0.1 * 0.2) / $.a, (0.4 * 0.2) / $.b]; return { F: (k1 + k2) * $.U, side: Math.abs(k1 - k2) < 1e-9 ? 'same' : k1 > k2 ? 'top' : 'bottom' }; },
  }),
  q(13, 'bearing', 'rotating', 2, {
    title: 'The heat in a bearing',
    vars: { D: range(30, 80, 10, 'mm', 1e-3), N: range(600, 3600, 300, 'rpm'), h: range(0.05, 0.2, 0.05, 'mm', 1e-3), mu: range(0.02, 0.05, 0.01, 'Pa·s') },
    text: (T) => `A shaft ${T.D} mm in diameter turns at ${T.N} rpm in a bearing 100 mm long. The oil film is ${T.h} mm thick with μ = ${T.mu} Pa·s. Find the torque the oil puts on the shaft, and the power lost to heat.`,
    parts: [num('T', ($) => bear($), 'N·m', { label: 'torque', traps: [[($) => bear($, $.D), 'You used the diameter as the radius. R³ makes that 8 times too big.'], [($) => bear($) / ($.D / 2), 'That is the drag force. Multiply by the radius for the torque.']] }), num('P', ($) => bear($) * rpm($.N), 'W', { label: 'power', traps: [[($) => (bear($) * $.N) / 60, 'Use radians a second. One turn is 2π radians.'], [($) => bear($) * $.N, 'Turn rpm into rad/s before you multiply.']] })],
    hints: ['Unroll the film. The surface moves at ωR and the area is 2πRL.', 'Torque is stress × area × radius. Power is Tω.'],
    steps: ($) => [String.raw`$\omega = ${n3(rpm($.N))}$ rad/s and $U = \omega R = ${n3((rpm($.N) * $.D) / 2)}$ m/s`, String.raw`$\tau = \mu U/h = ${n3(($.mu * rpm($.N) * $.D) / 2 / $.h)}$ Pa`, String.raw`$T = \tau(2\pi RL)R = ${n3(bear($))}$ N·m`, String.raw`$P = T\omega = ${n3(bear($) * rpm($.N))}$ W`],
    second: ($) => { const V = PI * $.D * 0.1 * $.h; const rate = (rpm($.N) * $.D) / 2 / $.h; const P = $.mu * rate ** 2 * V; return { P, T: P / rpm($.N) }; },
  }),
  q(14, 'bearing-us', 'rotating', 3, {
    title: 'A bearing in inches and horsepower',
    vars: { D: range(2, 5, 0.5, 'in'), N: range(900, 3600, 450, 'rpm'), h: range(0.002, 0.006, 0.001, 'in') },
    derive: () => ({ mu: 8e-4 }),
    text: (T) => `A shaft ${T.D} in across turns at ${T.N} rpm in a sleeve 6 in long. The gap is ${T.h} in of oil with μ = 8.0 × 10⁻⁴ lbf·s/ft². How much power does the oil take? Then the oil warms and its viscosity halves. What is the power at the same speed?`,
    parts: [num('P', (v) => hp(v), 'hp', { label: 'power, cold', traps: [[($) => hp($, $.D), 'You used the diameter as the radius.'], [($) => hp($) * 550, 'That is in ft·lbf/s. One horsepower is 550 of those.']] }), num('P2', ($) => hp($) / 2, 'hp', { label: 'power, warm', traps: [[($) => hp($) / 4, 'The power goes as μ, not as μ².'], [hp, 'The loss follows the viscosity. Halve it.']] })],
    hints: ['Put every length in feet. The gap and the radius are both in inches.', 'P = 2πμω²R³L/h, in ft·lbf/s. Divide by 550.'],
    steps: ($) => [String.raw`$R = ${n3($.D / 24)}$ ft, $L = 0.5$ ft, $h = ${n3($.h / 12)}$ ft, $\omega = ${n3(rpm($.N))}$ rad/s`, String.raw`$P = 2\pi\mu\omega^2R^3L/h = ${n3(hp($) * 550)}$ ft·lbf/s $= ${n3(hp($))}$ hp`, `Half the viscosity takes half the power: $${n3(hp($) / 2)}$ hp`],
    second: ($) => { const R = ($.D / 2) * M_PER_IN; const mu = (8e-4 * N_PER_LBF) / M_PER_FT ** 2; const w = rpm($.N); const P = (mu * w * R * (2 * PI * R * 6 * M_PER_IN) * R * w) / ($.h * M_PER_IN) / W_PER_HP; return { P, P2: P / 2 }; },
  }),
  q(15, 'cup-and-bob', 'rotating', 2, {
    title: 'Read the viscometer',
    lab: 'viscometer',
    vars: { N: range(30, 120, 10, 'rpm'), g: range(1, 2, 0.5, 'mm', 1e-3), mu0: range(0.1, 0.5, 0.05) },
    derive: ($) => ({ T: n(2 * PI * $.mu0 * rpm($.N) * 0.02 ** 3 * 0.06 * 1000 / $.g) }),
    text: (T, $) => `A bob of radius 20 mm turns at ${T.N} rpm in a cup of oil. It is 60 mm deep, and the gap is ${T.g} mm. The torque reads ${$.T} mN·m. Treat the gap as a flat layer. What is the oil’s viscosity?`,
    parts: [num('mu', ($) => ($.T * 1e-3 * $.g) / (2 * PI * rpm($.N) * 0.02 ** 3 * 0.06), 'Pa·s', { label: 'viscosity', traps: [[($) => ($.T * 1e-3 * $.g) / (2 * PI * $.N * 0.02 ** 3 * 0.06), 'Turn rpm into rad/s.'], [($) => ($.T * 1e-3 * $.g) / (2 * PI * rpm($.N) * 0.02 ** 2 * 0.06), 'The radius enters three times: in the speed, the area and the lever arm.']] })],
    hints: ['Work back: torque, then force, then stress, then viscosity.', 'T = 2πμωR³L/h. Solve for μ.'],
    steps: ($) => { const t = ($.T * 1e-3) / (2 * PI * 0.02 ** 2 * 0.06); return [String.raw`$\tau = T/(2\pi R^2L) = ${n3(t)}$ Pa`, String.raw`$\dot\gamma = \omega R/h = ${n3((rpm($.N) * 0.02) / $.g)}$ s⁻¹`, String.raw`$\mu = \tau/\dot\gamma = ${n3((t * $.g) / (rpm($.N) * 0.02))}$ Pa·s. The round gap would bring it down by a few percent.`]; },
    second: ($) => { const F = ($.T * 1e-3) / 0.02; return { mu: F / (2 * PI * 0.02 * 0.06) / ((rpm($.N) * 0.02) / $.g) }; },
    sim: { scenario: 'oil', setup(s, $) { Object.assign(s, { liquid: 'oil', logN: log10($.N), gapMm: $.g * 1000 }); } },
  }),
  q(16, 'thick-or-thin', 'rheology', 2, {
    title: 'Stir it ten times faster',
    lab: 'viscometer',
    vars: { liquid: choice(['oil', 'motor oil, a Newtonian liquid'], ['paint', 'wall paint, with τ = Kγ̇ⁿ and n = 0.5'], ['starch', 'cornstarch in water, with τ = Kγ̇ⁿ and n = 1.5']) },
    text: (T) => `A viscometer turns in ${T.liquid}. You turn it ten times faster. What happens to the ratio of stress to shear rate, which the dial calls the viscosity?`,
    parts: [pick('v', 'the viscosity shown', [['same', 'it stays the same', 'That is the mark of a Newtonian liquid, where n = 1.'], ['down', 'it drops to about a third', 'Stress ÷ rate goes as the rate to the power n − 1. For n = 0.5 that is 10 to the −0.5, or 0.32.'], ['up', 'it grows to about three times', 'For n = 1.5 the ratio goes as 10 to the 0.5, or 3.2.'], ['ten', 'it grows ten times', 'The stress of a Newtonian liquid grows ten times. The ratio of stress to rate does not.']], ($) => ({ oil: 'same', paint: 'down', starch: 'up' })[$.liquid])],
    hints: ['Divide τ = Kγ̇ⁿ by γ̇.', 'The ratio goes as γ̇ to the power n − 1. Put in 10.'],
    steps: ($) => [String.raw`$\tau/\dot\gamma = K\dot\gamma^{\,n-1}$`, String.raw`$10^{${FLOW_CURVES[$.liquid].n - 1}} = ${n3(10 ** (FLOW_CURVES[$.liquid].n - 1))}$`],
    sim: { scenario: 'oil', setup(s, $) { s.liquid = $.liquid; }, read: (c, s) => { const r = viscometer({ liquid: s.liquid, rpm: 10 ** (s.logN + 1), gapMm: s.gapMm }).mu / c.mu; return { v: r > 2 ? 'up' : r < 0.5 ? 'down' : 'same' }; } },
  }),
  q(17, 'power-law', 'rheology', 3, {
    title: 'Two readings of a shampoo',
    vars: { n: choice([0.4, '0.4'], [0.5, '0.5'], [0.6, '0.6'], [0.7, '0.7']), K: range(5, 20, 1), r2: choice([20, '20'], [50, '50'], [100, '100']) },
    derive: ($) => ({ t1: n($.K), t2: n($.K * $.r2 ** $.n) }),
    variety: ['which exponent'],
    text: (T, $) => `A shampoo needs a stress of ${$.t1} Pa at a shear rate of 1 s⁻¹, and ${$.t2} Pa at ${T.r2} s⁻¹. Fit τ = Kγ̇ⁿ. What is n? What viscosity, stress over rate, does it show at 1000 s⁻¹?`,
    parts: [num('n', ($) => log10($.t2 / $.t1) / log10($.r2), '', { label: 'n', traps: [[($) => $.t2 / $.t1 / $.r2, 'Do not divide. Take logs of both ratios.'], [($) => log10($.t2 / $.t1), 'Divide by the log of the ratio of the rates.']] }), num('mu', ($) => $.t1 * 1000 ** (log10($.t2 / $.t1) / log10($.r2) - 1), 'Pa·s', { label: 'viscosity at 1000 s⁻¹', tol: 0.03, traps: [[($) => $.t1 * 1000 ** (log10($.t2 / $.t1) / log10($.r2)), 'That is the stress. Divide by the shear rate.'], [($) => $.t1, 'That is its viscosity at 1 s⁻¹. It thins as you work it.']] })],
    hints: ['Divide the two readings. K cancels.', 'Take logs: n = log(stress ratio)/log(rate ratio). Then μ = Kγ̇ⁿ⁻¹.'],
    steps: ($) => { const N = log10($.t2 / $.t1) / log10($.r2); return [String.raw`$n = \log(${n3($.t2 / $.t1)})/\log(${$.r2}) = ${n3(N)}$`, String.raw`$K = ${$.t1}$ Pa·sⁿ, from the reading at 1 s⁻¹`, String.raw`$\mu = ${$.t1}(1000)^{${n3(N - 1)}} = ${n3($.t1 * 1000 ** (N - 1))}$ Pa·s`]; },
    second: ($) => { const N = Math.log($.t2 / $.t1) / Math.log($.r2); return { n: N, mu: ($.t1 * Math.exp(N * Math.log(1000))) / 1000 }; },
  }),
  q(18, 'start', 'diffusion', 2, {
    title: 'Which layer settles first?',
    vars: { what: choice(['thick', 'twice as thick'], ['mu', 'made of a liquid twice as viscous, with the same density'], ['rho', 'made of a liquid twice as dense, with the same viscosity'], ['U', 'dragged twice as fast']) },
    text: (T) => `A plate starts to move over a thin still layer of liquid. Now the layer is ${T.what}. What happens to the time it needs to reach its steady straight-line profile?`,
    parts: [pick('t', 'the time', [['four', 'four times as long', 'The time goes as h²/ν. Only the thickness is squared.'], ['double', 'twice as long', 'ν = μ/ρ. Twice the density halves ν, so motion spreads half as fast.'], ['half', 'half as long', 'Twice the viscosity doubles ν, so motion spreads twice as fast.'], ['same', 'the same', 'The plate’s speed scales the whole profile. It does not change how fast the shape settles.']], ($) => ({ thick: 'four', mu: 'half', rho: 'double', U: 'same' })[$.what])],
    hints: ['The settling time goes as h²/ν.', 'ν is μ/ρ. See what the change does to h, μ and ρ.'],
    steps: ($) => [String.raw`$t \propto h^2/\nu = \rho h^2/\mu$`, { thick: 'h doubles, so t is 4 times longer.', mu: 'μ doubles, so t halves.', rho: 'ρ doubles, so t doubles.', U: 'U is not in the formula, so t stays.' }[$.what]],
  }),
  q(19, 'bubble', 'capillarity', 2, {
    title: 'Blow a soap bubble',
    vars: { d: range(2, 8, 1, 'cm', 1e-2), s: range(0.025, 0.04, 0.005, 'N/m') },
    text: (T) => `A soap bubble ${T.d} cm across has a film with σ = ${T.s} N/m. What is the extra pressure inside? How high a column of water would it hold up, in mm?`,
    parts: [num('p', ($) => (8 * $.s) / $.d, 'Pa', { label: 'extra pressure', traps: [[($) => (4 * $.s) / $.d, 'A bubble has an inner and an outer surface. Count both.'], [($) => (4 * $.s) / $.d / 2, 'Use the radius, and count both surfaces.']] }), num('h', ($) => ((8 * $.s) / $.d / 9790) * 1000, 'mm', { label: 'water column', traps: [[($) => (8 * $.s) / $.d / 9790, 'That is in metres. The question wants millimetres.'], [($) => ((8 * $.s) / $.d / 998) * 1000, 'Divide by ρg, not by ρ.']] })],
    hints: ['One curved surface holds 2σ/R. A bubble has two.', 'The column is Δp/ρg, with ρg = 9790 N/m³.'],
    steps: ($) => [String.raw`$\Delta p = 4\sigma/R = 4(${$.s})/${n3($.d / 2)} = ${n3((8 * $.s) / $.d)}$ Pa`, String.raw`$h = \Delta p/\rho g = ${n3((8000 * $.s) / $.d / 9790)}$ mm`],
    second: ($) => { const R = $.d / 2; const F = 2 * $.s * 2 * PI * R; const p = F / (PI * R * R); return { p, h: (p / 9790) * 1000 }; },
  }),
  q(20, 'suck', 'vapor', 3, {
    title: 'How high can the pump stand?',
    vars: { T: range(10, 90, 10, '°C'), site: choice(['sea', 'at sea level, where the air is at 101 kPa'], ['high', 'in a mountain town, where the air is at 80 kPa']) },
    derive: ($) => ({ pv: n(vapor($.T) / 1000), pa: { sea: 101, high: 80 }[$.site] }),
    text: (T, $) => `A pump draws water at ${T.T} °C from an open tank below it, ${T.site}. At that temperature the vapor pressure is ${$.pv} kPa. Take ρg = 9.7 kN/m³ and ignore friction. What is the greatest height of the pump above the tank? Would a stronger pump help?`,
    parts: [num('h', ($) => ($.pa - $.pv) / 9.7, 'm', { label: 'greatest height', traps: [[($) => $.pa / 9.7, 'The pressure at the top cannot reach zero. The water boils at p_v first.'], [($) => ($.pa + $.pv) / 9.7, 'Subtract the vapor pressure. It works against the lift.']] }), pick('s', 'a stronger pump', [['no', 'no, the water would still boil', 'The air does the lifting. The pump only lowers the pressure above the water, and that cannot go below p_v.'], ['yes', 'yes, it pulls harder', 'A pump cannot pull on water. Once the pressure reaches p_v the water boils and the column breaks.']], () => 'no')],
    hints: ['What pushes the water up is the air on the tank.', 'The lowest pressure at the top is p_v. Balance ρgh against the difference.'],
    steps: ($) => [String.raw`$p_\text{atm} - p_v = ${$.pa} - ${$.pv} = ${n3($.pa - $.pv)}$ kPa`, `$h = ${n3($.pa - $.pv)}/9.7 = ${n3(($.pa - $.pv) / 9.7)}$ m`],
    second: ($) => { let h = 0; for (let p = $.pa, i = 0; i < 10000; i++) { p -= ($.pa - $.pv) / 10000; h += ($.pa - $.pv) / 10000 / 9.7; if (p < $.pv) break; } return { h, s: 'no' }; },
  }),
  q(21, 'squeeze', 'bulk', 2, {
    title: 'Pressure-test a pipe',
    vars: { V: range(10, 60, 10, 'L'), p: range(5, 25, 5, 'MPa') },
    text: (T) => `A steel pipe holds ${T.V} L of water at no gauge pressure. A hand pump raises it to ${T.p} MPa for a test. Water’s bulk modulus is 2.2 GPa. How much extra water, in mL, must the pump push in if the pipe does not stretch? Testers use water and not air. Why?`,
    parts: [num('dV', ($) => ($.V * 1000 * $.p) / 2200, 'mL', { label: 'extra water', traps: [[($) => ($.V * $.p) / 2200, 'That is in litres. Multiply by 1000.'], [($) => ($.V * 1000 * $.p) / 2.2, 'Put the pressure and the modulus in the same unit. 2.2 GPa is 2200 MPa.']] }), pick('why', 'the reason', [['energy', 'squeezed air stores far more energy, so a burst is violent', 'Energy stored is pressure times the change in volume. Water hardly changes, so it stores little.'], ['force', 'air pushes harder on the pipe at the same pressure', 'The same pressure gives the same force on the wall, whatever the fluid.'], ['hot', 'air would melt the pipe', 'Air does warm when squeezed quickly. The danger is the energy it stores.']], () => 'energy')],
    hints: ['Δp = K ΔV/V.', 'Solve for ΔV, and mind MPa and GPa.'],
    steps: ($) => [String.raw`$\Delta V/V = ${$.p}/2200 = ${n3($.p / 2200)}$`, String.raw`$\Delta V = ${n3($.V * 1000)} \times ${n3($.p / 2200)} = ${n3(($.V * 1000 * $.p) / 2200)}$ mL`, 'Air at the same pressure would store hundreds of times more energy. A burst would throw steel.'],
    second: ($) => ({ dV: (($.V * 1e-3 * ($.p * 1e6)) / 2.2e9) * 1e6, why: 'energy' }),
  }),
  q(22, 'cut-the-loss', 'rotating', 1, {
    title: 'Cut the loss in half',
    vars: { change: choice(['film', 'doubles the film thickness'], ['speed', 'halves the speed'], ['radius', 'makes the shaft half as thick'], ['length', 'makes the bearing twice as long']) },
    text: (T) => `An oiled bearing wastes 100 W. A designer ${T.change} and keeps everything else. What does the bearing waste now?`,
    parts: [pick('P', 'the loss', [['w12', '12.5 W', 'The power goes as R³. Half the radius leaves an eighth.'], ['w25', '25 W', 'The power goes as ω²: once in the stress and once in P = Tω.'], ['w50', '50 W', 'The stress is μU/h. Twice the film halves it.'], ['w200', '200 W', 'Twice the length doubles the wetted area and the loss.']], ($) => ({ film: 'w50', speed: 'w25', radius: 'w12', length: 'w200' })[$.change])],
    hints: ['Write the power: P = 2πμω²R³L/h.', 'Find the changed quantity in it, and its exponent.'],
    steps: ($) => [String.raw`$P \propto \omega^2R^3L/h$`, { film: 'h doubles: half the loss.', speed: 'ω halves: a quarter of the loss.', radius: 'R halves: an eighth of the loss.', length: 'L doubles: twice the loss.' }[$.change]],
  }),
];

function hp($, r = $.D / 2) {
  return (2 * PI * 8e-4 * rpm($.N) ** 2 * (r / 12) ** 3 * 0.5) / ($.h / 12) / 550;
}
/** A reading, rounded as a dial would show it. */
function n(x) {
  return Number(x.toPrecision(3));
}

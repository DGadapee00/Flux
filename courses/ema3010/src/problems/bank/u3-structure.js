/**
 * Unit 3 bank, chapters 3.2 (eutectics), 3.3 (iron and carbon) and 3.4 (time and temperature). See u3.js.
 */
import { LINES, along, cooledTo } from '@flux/subjects/matsci/eutectic.js';
import { A1, COLD, changed, endOf, sheared, timeTo, firstTime } from '@flux/subjects/matsci/steel.js';
import { choice, kase, num, problem, range, sym } from '../kit.js';

const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct, multi: false });
const base = (ch, topics, principles, lab) => ({ exam: 'u3', ch, topics, principles, ...(lab ? { lab, src: 'Flux, written for its lab' } : { src: 'Flux' }) });
const EUT = ['3.2', ['eutectic'], ['eutectic']];
const IRON = ['3.3', ['iron-carbon'], ['lever']];
const TTT = ['3.4', ['time-temperature'], ['nose']];
const BETA = -Math.log(0.99);

/** Steel lab: a steady quench at 400 K/s, stopped at T. */
const quenchTo = (s, T) => {
  Object.assign(s, { hold: COLD, cool: (A1 - COLD) / 400, wait: 0 });
  s.u = T <= COLD ? 1 : (Math.log10((A1 - T) / 400) + 1) / (Math.log10(endOf(s)) + 1);
};

export default [
  problem({
    id: 'u3.9.stripes', title: 'How much is stripes', ...base(...EUT, 'eutectic'),
    vars: { w: range(24, 56, 4, '%') },
    text: (T) => `A lead–tin alloy with ${T.w}% tin is cooled slowly to 175 °C. At 183 °C the α holds 19% tin and the liquid 61.9%. What percent of the metal ends as stripes of α and β?`,
    parts: [num('s', ($) => (100 * ($.w - 19)) / 42.9, '%', { label: 'stripes', traps: [[($) => (100 * (61.9 - $.w)) / 42.9, 'Those are the early α grains. The stripes are the liquid that was left at 183 °C.'], [($) => (100 * $.w) / 61.9, 'This forgets that the α grains hold tin too. Take the lever rule between 19% and 61.9%.']] })],
    level: 2,
    hints: ['The stripes come from the liquid left at 183 °C.', 'So find the share of liquid there, with the lever rule from 19% to 61.9%.'],
    steps: ($, sig) => [String.raw`$W = (${$.w} - 19)/(61.9 - 19) = ${sig(($.w - 19) / 42.9)}$, so $${sig((100 * ($.w - 19)) / 42.9)}$ % is stripes.`],
    sim: { scenario: 'lead', setup(s, $) { s.w0 = $.w; s.cool = cooledTo($.w, 175); }, read: (c) => ({ s: 100 * c.stripes }) },
    cases: [kase('the notes’ alloy', { w: 40 }, { s: 48.95 })],
  }),

  problem({
    id: 'u3.10.first', title: 'What freezes first?', kind: 'conceptual', ...base(...EUT, 'eutectic'),
    vars: { w: choice(['30', '30% tin'], ['80', '80% tin'], ['61.9', '61.9% tin']) },
    text: (T) => `The eutectic of lead and tin is at 61.9% tin. An alloy with ${T.w} is cooled slowly from the liquid. What is the first solid to appear?`,
    parts: [pick('a', 'the first solid is', [
      ['alpha', 'grains of lead-rich α', 'Left of the eutectic the alloy meets the α side of the liquid region first.'],
      ['beta', 'grains of tin-rich β', 'Right of the eutectic the alloy meets the β side of the liquid region first.'],
      ['both', 'stripes of α and β together', 'That needs liquid with 61.9% tin at 183 °C. Only the eutectic alloy starts there.'],
    ], ($) => ($.w === '30' ? 'alpha' : $.w === '80' ? 'beta' : 'both'))],
    level: 1,
    hints: ['Go straight down from the alloy’s composition.', 'Which line do you meet first: the left slope, the right slope, or the point between them?'],
    steps: ($) => [$.w === '30' ? '30% is on the lead side, so α grows first.' : $.w === '80' ? '80% is on the tin side, so β grows first.' : '61.9% is the eutectic itself, so both solids appear together at 183 °C.'],
    sim: { scenario: 'lead', setup(s, $) { s.w0 = Number($.w); s.cool = cooledTo(s.w0, 175); }, read: (c) => ({ a: c.first < 1e-9 ? 'both' : c.firstPhase === 1 ? 'alpha' : 'beta' }) },
    cases: [kase('30% tin', { w: '30' }, { a: 'alpha' })],
  }),

  problem({
    id: 'u3.11.alpha', title: 'All the lead-rich metal', ...base(...EUT, 'eutectic'),
    vars: { w: range(24, 56, 4, '%') },
    text: (T) => `A lead–tin alloy with ${T.w}% tin is cooled slowly past 183 °C. At 183 °C the α holds 19% tin, the liquid 61.9% and the β 97%. What percent of the metal is α in total? What percent of the metal is α inside the stripes?`,
    parts: [
      num('a', ($) => (100 * (97 - $.w)) / 78, '%', { label: 'all the α', traps: [[($) => (100 * (61.9 - $.w)) / 42.9, 'That is only the early α. The stripes hold α as well. Use the line from 19% to 97%.'], [($) => (100 * ($.w - 19)) / 78, 'That is the β. The α is the arm on the far side.']] }),
      num('b', ($) => (100 * (97 - $.w)) / 78 - (100 * (61.9 - $.w)) / 42.9, '%', { label: 'α inside the stripes', traps: [[() => 45, 'That is the share of α within the stripes. The question asks for its share of the whole metal.']] }),
    ],
    level: 3,
    hints: ['Below 183 °C there are only α and β. Which tie line joins them?', 'Take the early α away from all the α.'],
    steps: ($, sig) => [String.raw`All the α: $(97 - ${$.w})/78 = ${sig((97 - $.w) / 78)}$.`, String.raw`Early α: $(61.9 - ${$.w})/42.9 = ${sig((61.9 - $.w) / 42.9)}$.`, String.raw`In the stripes: $${sig((100 * (97 - $.w)) / 78 - (100 * (61.9 - $.w)) / 42.9)}$ % of the metal.`],
    // The stripes are the eutectic alloy: 35.1/78 of them is α.
    second: ($) => { const st = ($.w - 19) / 42.9; const b = (st * 35.1) / 78; return { a: 100 * (1 - st + b), b: 100 * b }; },
    sim: { scenario: 'lead', setup(s, $) { s.w0 = $.w; s.cool = cooledTo($.w, 175); }, read: (c) => ({ a: 100 * c.alpha, b: 100 * (c.alpha - c.first) }) },
    cases: [kase('the notes’ alloy', { w: 40 }, { a: 73.08, b: 22.03 })],
  }),

  problem({
    id: 'u3.12.section', title: 'Tin from a section', ...base(...EUT),
    vars: { g: range(10, 90, 5, '%'), side: choice(['a', 'lead-rich'], ['b', 'tin-rich']) },
    text: (T) => `A section of slowly cooled lead–tin shows ${T.side} early grains over ${T.g}% of its mass. The rest is stripes. At 183 °C the α holds 19% tin, the liquid 61.9% and the β 97%. What percent of the alloy is tin?`,
    parts: [num('w', ($) => 61.9 + (($.side === 'a' ? 19 : 97) - 61.9) * ($.g / 100), '%', { label: 'tin', tol: 0.01, traps: [[($) => ($.side === 'a' ? 19 : 97) + (61.9 - ($.side === 'a' ? 19 : 97)) * ($.g / 100), 'You used the grains’ share for the stripes. With no grains at all the alloy must be 61.9% tin.'], [($) => 61.9 * (1 - $.g / 100), 'The early grains hold tin too. Add theirs.']] })],
    valid: ($) => Math.abs($.g - 50) > 4,
    level: 2,
    hints: ['The stripes hold 61.9% tin on average.', 'Add up the tin: stripes’ share × 61.9 plus grains’ share × what the grains hold.'],
    steps: ($, sig) => { const e = $.side === 'a' ? 19 : 97; return [String.raw`$w = ${sig(1 - $.g / 100)}\times 61.9 + ${$.g / 100}\times ${e} = ${sig(61.9 + (e - 61.9) * ($.g / 100))}$ % tin.`]; },
    second: ($) => { const lead = ((100 - $.g) * 38.1 + $.g * ($.side === 'a' ? 81 : 3)) / 100; return { w: 100 - lead }; },
    cases: [kase('51% lead-rich grains is near 40% tin', { g: 55, side: 'a' }, { w: 38.31 })],
  }),

  problem({
    id: 'u3.13.read', title: 'Read the lead–tin diagram', ...base(...EUT, 'eutectic'),
    vars: { T: range(190, 225, 5, '°C'), w: range(24, 28, 4, '%') },
    text: (T) => `The yellow dot on the lab’s diagram is an alloy with ${T.w}% tin at ${T.T} °C. Read the tie line there. What percent tin does the liquid hold? What percent of the metal is liquid?`,
    parts: [
      num('l', ($) => along(LINES.alphaLiquid, Number($.T)), '%', { label: 'tin in the liquid', abs: 2, traps: [[($) => along(LINES.alphaSolid, Number($.T)), 'That is the solid’s end. The liquid is at the other end, on the edge of the red region.'], [($) => $.w, 'That is the whole alloy. Follow the level line to the edge of the liquid region.']] }),
      num('W', ($) => { const [a, b] = [along(LINES.alphaSolid, Number($.T)), along(LINES.alphaLiquid, Number($.T))]; return (100 * ($.w - a)) / (b - a); }, '%', { label: 'liquid', abs: 5, traps: [[($) => { const [a, b] = [along(LINES.alphaSolid, Number($.T)), along(LINES.alphaLiquid, Number($.T))]; return (100 * (b - $.w)) / (b - a); }, 'That is the solid. The liquid’s share is the arm on the solid’s side.']] }),
    ],
    valid: ($) => { const [a, b] = [along(LINES.alphaSolid, Number($.T)), along(LINES.alphaLiquid, Number($.T))]; return Math.abs($.w - (a + b) / 2) > 2.5; },
    level: 2,
    hints: ['Go level from the dot, left to the blue region and right to the red one.', 'Then take the lever rule between the two readings.'],
    steps: ($, sig) => { const [a, b] = [along(LINES.alphaSolid, Number($.T)), along(LINES.alphaLiquid, Number($.T))]; return [`The α holds ${sig(a)}% tin and the liquid ${sig(b)}%.`, String.raw`$W_L = (${$.w} - ${sig(a)})/(${sig(b)} - ${sig(a)}) = ${sig(($.w - a) / (b - a))}$.`]; },
    sim: { scenario: 'lead', setup(s, $) { s.w0 = $.w; s.cool = cooledTo($.w, Number($.T)); }, read: (c) => ({ l: c.wLiquid, W: 100 * c.liquid }) },
    cases: [kase('28% tin at 200 °C', { T: 200, w: 28 }, { l: 55.8, W: 27.42 })],
  }),

  problem({
    id: 'u3.14.wait', title: 'Does the temperature wait?', kind: 'conceptual', ...base(...EUT, 'eutectic'),
    vars: { w: choice(['40', '40% tin'], ['10', '10% tin'], ['75', '75% tin']) },
    text: (T) => `An alloy of lead with ${T.w} loses heat steadily from the liquid down to 150 °C. Solid lead can hold up to 19% tin. Does its temperature stop falling for a while at 183 °C?`,
    parts: [pick('a', 'at 183 °C it', [
      ['waits', 'waits, then falls again', 'Some liquid is left at 183 °C. It freezes there at one temperature and gives out heat as it does.'],
      ['passes', 'passes straight through', 'With less than 19% tin the last liquid freezes above 183 °C, so nothing is left to freeze there.'],
      ['slows', 'falls more slowly, without a stop', 'That is what happens inside a two-phase region above 183 °C. At the eutectic three phases meet, and that fixes the temperature.'],
    ], ($) => ($.w === '10' ? 'passes' : 'waits'))],
    level: 1,
    hints: ['A wait needs liquid that freezes at one temperature.', 'Does this alloy have any liquid left when it reaches 183 °C?'],
    steps: ($) => [$.w === '10' ? '10% is less than 19%, so it is all α before 183 °C. No wait.' : 'It has liquid left at 183 °C, so the temperature waits until that liquid is gone.'],
    sim: { scenario: 'lead', setup(s, $) { s.w0 = Number($.w); s.cool = cooledTo(s.w0, 170); }, read: (c) => ({ a: c.stripes > 0 ? 'waits' : 'passes' }) },
    cases: [kase('40% tin', { w: '40' }, { a: 'waits' })],
  }),

  problem({
    id: 'u3.15.pearlite', title: 'Pearlite in a steel', ...base(...IRON),
    vars: { C: range(0.1, 0.65, 0.05, '%') },
    valid: ($) => Math.abs($.C - 0.4) > 0.02,
    text: (T) => `A steel with ${T.C}% carbon is cooled slowly to a little below 727 °C. Ferrite holds 0.02% carbon and the eutectoid is at 0.76%. What percent of the steel is pearlite, and what percent is ferrite that formed before it?`,
    parts: [
      num('p', ($) => (100 * ($.C - 0.02)) / 0.74, '%', { label: 'pearlite', traps: [[($) => (100 * ($.C - 0.02)) / 6.65, 'That is all the cementite. Pearlite is what the 0.76% austenite became, so the arm ends at 0.76%.'], [($) => (100 * (0.76 - $.C)) / 0.74, 'That is the early ferrite. More carbon gives more pearlite.']] }),
      num('f', ($) => (100 * (0.76 - $.C)) / 0.74, '%', { label: 'early ferrite', traps: [[($) => (100 * (6.67 - $.C)) / 6.65, 'That is all the ferrite, with the ferrite in the pearlite counted too.']] }),
    ],
    level: 2,
    hints: ['The pearlite was austenite with 0.76% carbon at 727 °C.', 'Use the lever rule from 0.02% to 0.76%.'],
    steps: ($, sig) => [String.raw`Pearlite: $(${$.C} - 0.02)/0.74 = ${sig(($.C - 0.02) / 0.74)}$.`, String.raw`Early ferrite: $(0.76 - ${$.C})/0.74 = ${sig((0.76 - $.C) / 0.74)}$.`],
    // Count cementite in the whole steel, then divide by the cementite in pearlite.
    second: ($) => { const p = (($.C - 0.02) / 6.65) / (0.74 / 6.65); return { p: 100 * p, f: 100 * (1 - p) }; },
    cases: [kase('0.20% carbon', { C: 0.2 }, { p: 24.32, f: 75.68 })],
  }),

  problem({
    id: 'u3.16.bolt', title: 'Carbon from a section', ...base(...IRON),
    vars: { p: range(15, 90, 5, '%') },
    derive: ($) => ({ a: 0.02, e: 0.76, q: $.p / 100 }),
    guided: false, // its example would hold the formula it asks for
    text: (T) => String.raw`A slowly cooled steel shows pearlite as a share $q$ of its section and ferrite over the rest. Ferrite holds $a$ percent carbon and the eutectoid is at $e$ percent. Write the steel’s carbon, in percent, as a formula in $q$, $a$ and $e$. Then evaluate it for ${T.p}% pearlite, with $a = 0.02$ and $e = 0.76$.`,
    parts: [
      sym('s', 'a + q*(e - a)', { q: '', a: '', e: '' }, ($) => $.a + $.q * ($.e - $.a), { label: 'carbon, as a formula' }),
      num('C', ($) => 0.02 + (0.74 * $.p) / 100, '%', { label: 'carbon', traps: [[($) => 0.02 + (6.65 * $.p) / 100, 'That treats the pearlite as pure cementite. Pearlite holds 0.76% carbon.'], [($) => 0.76 - (0.74 * $.p) / 100, 'Turned round: all pearlite must give 0.76%.']] }),
    ],
    valid: ($) => Math.abs($.p - 50) > 4,
    level: 3,
    hints: ['Count the carbon: some is in the pearlite and a little is in the ferrite.', String.raw`$q e + (1 - q) a$.`],
    steps: ($, sig) => [String.raw`Carbon: $qe + (1 - q)a = a + q(e - a)$.`, String.raw`$0.02 + ${$.p / 100}\times 0.74 = ${sig(0.02 + (0.74 * $.p) / 100)}$ %.`],
    second: ($) => ({ C: ($.p * 0.76 + (100 - $.p) * 0.02) / 100 }),
    cases: [kase('the notes’ bolt', { p: 30 }, { C: 0.242 })],
  }),

  problem({
    id: 'u3.17.boundary', title: 'What is on the grain boundaries?', kind: 'conceptual', ...base(...IRON),
    vars: { C: choice(['0.35', '0.35%'], ['0.76', '0.76%'], ['1.1', '1.1%']) },
    text: (T) => `A steel with ${T.C} carbon is cooled slowly from austenite. The eutectoid is at 0.76%. Just before 727 °C, what has already formed on the austenite grain boundaries?`,
    parts: [pick('a', 'on the boundaries is', [
      ['ferrite', 'ferrite', 'With less than 0.76% carbon the steel sheds iron first, until the austenite left has 0.76%.'],
      ['cementite', 'cementite', 'With more than 0.76% carbon the steel sheds carbon first, as cementite.'],
      ['none', 'nothing yet', 'Only a steel at the eutectoid stays all austenite down to 727 °C.'],
      ['pearlite', 'pearlite', 'Pearlite forms at 727 °C and below, from austenite with 0.76% carbon.'],
    ], ($) => ($.C === '0.35' ? 'ferrite' : $.C === '1.1' ? 'cementite' : 'none'))],
    level: 1,
    hints: ['The austenite must reach 0.76% carbon by 727 °C.', 'Does this steel need to lose iron or carbon to get there?'],
    steps: ($) => [$.C === '0.35' ? 'It has too little carbon, so it grows ferrite and the austenite left gets richer.' : $.C === '1.1' ? 'It has too much carbon, so it grows cementite and the austenite left gets poorer.' : 'It is at the eutectoid already, so it waits for 727 °C.'],
    second: ($) => { const w = Number($.C); return { a: w < 0.755 ? 'ferrite' : w > 0.765 ? 'cementite' : 'none' }; },
    cases: [kase('1.1% carbon', { C: '1.1' }, { a: 'cementite' })],
  }),

  problem({
    id: 'u3.18.tool', title: 'Cementite in a tool steel', ...base(...IRON),
    vars: { C: range(0.9, 1.4, 0.05, '%') },
    text: (T) => `A tool steel with ${T.C}% carbon is cooled slowly to a little below 727 °C. Take 0.02% carbon for ferrite, 0.76% for the eutectoid and 6.67% for cementite. What percent of the steel is cementite in total? What percent formed on the grain boundaries before the pearlite?`,
    parts: [
      num('c', ($) => (100 * ($.C - 0.02)) / 6.65, '%', { label: 'all the cementite', traps: [[($) => (100 * ($.C - 0.76)) / 5.91, 'That is only the early cementite. The pearlite holds cementite too.'], [($) => (100 * $.C) / 0.76, 'Pearlite cannot be more than the whole steel. Use the line from ferrite to cementite.']] }),
      num('b', ($) => (100 * ($.C - 0.76)) / 5.91, '%', { label: 'early cementite', traps: [[($) => (100 * ($.C - 0.76)) / 6.65, 'Above 727 °C the other phase is austenite with 0.76% carbon, so the line runs from 0.76% to 6.67%.']] }),
    ],
    level: 3,
    hints: ['All the cementite: the line below 727 °C, from ferrite to cementite.', 'Early cementite: the line above 727 °C, from austenite to cementite.'],
    steps: ($, sig) => [String.raw`In total: $(${$.C} - 0.02)/6.65 = ${sig(($.C - 0.02) / 6.65)}$.`, String.raw`Early: $(${$.C} - 0.76)/5.91 = ${sig(($.C - 0.76) / 5.91)}$.`],
    // Early cementite plus the cementite inside the pearlite must be the total. Solve that for the early part.
    second: ($) => { const inP = 0.74 / 6.65; const all = 1 - (6.67 - $.C) / 6.65; const early = (all - inP) / (1 - inP); return { c: 100 * all, b: 100 * early }; },
    cases: [kase('1.1% carbon', { C: 1.1 }, { c: 16.24, b: 5.753 })],
  }),

  problem({
    id: 'u3.21.path', title: 'What does this path make?', kind: 'conceptual', ...base(...TTT, 'steel'),
    vars: { path: choice(['water', 'quenched in water at 400 K/s, straight to 20 °C'], ['warm', 'quenched to 650 °C, held for 5 min, then quenched to 20 °C'], ['cool', 'quenched to 320 °C, held for 10 min, then quenched to 20 °C'], ['slow', 'cooled at 2 K/s to 20 °C']) },
    text: (T) => `A thin piece of steel with 0.76% carbon starts as austenite. It is ${T.path}. The nose of its time–temperature curve is at 550 °C and 1 s, and every wait here is longer than the change needs. What is most of it at the end?`,
    parts: [pick('a', 'mostly', [
      ['pearlite', 'pearlite', 'It changed above 550 °C, where carbon can move far enough to make layers.'],
      ['bainite', 'bainite', 'It changed during a wait below 550 °C, where carbon barely moves.'],
      ['martensite', 'martensite', 'Nothing had time to change before 230 °C, so the austenite sheared.'],
    ], ($) => ({ water: 'martensite', warm: 'pearlite', cool: 'bainite', slow: 'pearlite' })[$.path])],
    level: 1,
    hints: ['Follow the path. Where does the austenite run out?', 'A last quench only matters if austenite is left.'],
    steps: ($) => [{ water: 'It passes 550 °C in under half a second, so it misses the nose and makes martensite.', warm: 'All of it changes at 650 °C, to pearlite. The last quench finds no austenite.', cool: 'It misses the nose, then changes at 320 °C, to bainite.', slow: 'It spends minutes above 550 °C, so it changes to pearlite.' }[$.path]],
    sim: {
      scenario: 'water',
      setup(s, $) { Object.assign(s, { water: { hold: 20, cool: 707 / 400, wait: 0 }, warm: { hold: 650, cool: 77 / 400, wait: 300 }, cool: { hold: 320, cool: 407 / 400, wait: 600 }, slow: { hold: 20, cool: 707 / 2, wait: 0 } }[$.path], { u: 1 }); },
      read: (c) => ({ a: ['pearlite', 'bainite', 'martensite'].reduce((m, k) => (c[k] > c[m] ? k : m)) }),
    },
    cases: [kase('water', { path: 'water' }, { a: 'martensite' })],
  }),

  problem({
    id: 'u3.22.half', title: 'From 1% to half', ...base(...TTT),
    vars: { t1: range(2, 20, 2, 's'), k: range(3, 5, 0.5, '') },
    derive: ($) => ({ t: $.k * $.t1 }),
    text: (T) => String.raw`At one temperature a steel’s changed share is $f = 1 - \exp[-0.01005\,(t/t_1)^3]$. The first 1% takes $t_1$ = ${T.t1} s. What percent has changed after ${T.k} times as long? How long does half take?`,
    parts: [
      num('f', ($) => 100 * changed($.k), '%', { label: 'changed', traps: [[($) => $.k, 'The change speeds up as grains grow. It goes as the cube of the time at first.'], [($) => 100 - 100 * changed($.k), 'That is what is left unchanged.']] }),
      num('t', ($) => $.t1 * (Math.LN2 / BETA) ** (1 / 3), 's', { label: 'time to half', traps: [[($) => 50 * $.t1, 'The change is not steady. Solve the formula for t.'], [($) => ($.t1 * Math.LN2) / BETA, 'Take the cube root as the last step.']] }),
    ],
    level: 3,
    hints: ['For the share, put t/t₁ into the formula and cube it.', 'For half, take logs: 0.01005 (t/t₁)³ = ln 2.'],
    steps: ($, sig) => [String.raw`$f = 1 - \exp(-0.01005\times ${sig($.k ** 3)}) = ${sig(changed($.k))}$.`, String.raw`$(t/t_1)^3 = \ln 2/0.01005 = 69.0$, so $t = 4.10\times ${$.t1} = ${sig($.t1 * (Math.LN2 / BETA) ** (1 / 3))}$ s.`],
    // The unchanged share is 0.99 raised to k³. The library times a real temperature and scales it.
    second: ($) => ({ f: 100 * (1 - 0.99 ** ($.k ** 3)), t: ($.t1 * timeTo(600, 0.5)) / firstTime(600) }),
    cases: [kase('3 times 2 s', { t1: 2, k: 3 }, { f: 23.77, t: 8.202 })],
  }),

  problem({
    id: 'u3.23.martensite', title: 'How far the quench went', ...base(...TTT, 'steel'),
    vars: { T: choice(['180', '180 °C'], ['150', '150 °C'], ['100', '100 °C'], ['60', '60 °C'], ['20', '20 °C']) },
    text: (T) => String.raw`A steel is quenched past its nose with nothing changed. Its martensite starts at 230 °C, and the share formed by a temperature $T$ in °C is $1 - e^{-0.011(230 - T)}$. What percent is martensite when it reaches ${T.T}? What percent is still austenite?`,
    parts: [
      num('m', ($) => 100 * sheared(Number($.T)), '%', { label: 'martensite', tol: 0.03, traps: [[($) => 100 - 100 * sheared(Number($.T)), 'That is the austenite still left.'], [($) => 1.1 * (230 - Number($.T)), 'That is the exponent as a percent. Put it into 1 − e^(−…).']] }),
      num('a', ($) => 100 - 100 * sheared(Number($.T)), '%', { label: 'austenite', tol: 0.03, traps: [[($) => 100 * sheared(Number($.T)), 'That is the martensite.']] }),
    ],
    level: 2,
    hints: ['Find 230 − T first.', 'What is not martensite is still austenite.'],
    steps: ($, sig) => [String.raw`$0.011\,(230 - ${$.T}) = ${sig(0.011 * (230 - Number($.T)))}$, so the share is $${sig(sheared(Number($.T)))}$.`, String.raw`The rest, $${sig(100 - 100 * sheared(Number($.T)))}$ %, is austenite.`],
    sim: { scenario: 'water', setup(s, $) { quenchTo(s, Number($.T)); }, read: (c) => ({ m: 100 * c.martensite, a: 100 * c.austenite }) },
    cases: [kase('room temperature', { T: '20' }, { m: 90.07, a: 9.926 })],
  }),

  problem({
    id: 'u3.24.early', title: 'Quenched too early', ...base(...TTT),
    vars: { p: range(20, 80, 5, '%') },
    text: (T) => `A steel is held at 650 °C until ${T.p}% of it is pearlite. Then it is quenched to 20 °C, where 90% of the austenite that was left becomes martensite. Pearlite made at 650 °C is 24 HRC. The quenched part, martensite with its leftover austenite, is 65 HRC. What percent of the steel is martensite? How hard is it on average, by share?`,
    parts: [
      num('m', ($) => 0.9 * (100 - $.p), '%', { label: 'martensite', traps: [[($) => 100 - $.p, 'Only 90% of the leftover austenite changes.'], [() => 90, '90% of what was left, not of the whole steel. The pearlite has already changed.']] }),
      num('H', ($) => (24 * $.p + 65 * (100 - $.p)) / 100, 'HRC', { label: 'hardness', traps: [[($) => (65 * $.p + 24 * (100 - $.p)) / 100, 'The two shares are swapped. The pearlite is the soft part.'], [($) => (65 * (100 - $.p)) / 100, 'Add the pearlite’s own hardness, by its share.']] }),
    ],
    valid: ($) => Math.abs($.p - 50) > 4,
    level: 2,
    hints: ['Pearlite does not change again. How much austenite reaches the quench?', 'Average the two hardnesses, each times its share.'],
    steps: ($, sig) => [String.raw`Austenite at the quench: $${100 - $.p}$ %. Martensite: $0.9\times ${100 - $.p} = ${sig(0.9 * (100 - $.p))}$ %.`, String.raw`$H = ${$.p / 100}\times 24 + ${sig((100 - $.p) / 100)}\times 65 = ${sig((24 * $.p + 65 * (100 - $.p)) / 100)}$ HRC.`],
    second: ($) => { const left = 1 - $.p / 100; return { m: 100 * (left - 0.1 * left), H: 24 + 41 * left }; },
    cases: [kase('30% pearlite', { p: 30 }, { m: 63, H: 52.7 })],
  }),

  problem({
    id: 'u3.25.nose', title: 'Why the curve bends back', kind: 'conceptual', ...base(...TTT, 'steel'),
    vars: { T: choice(['700', '700 °C'], ['300', '300 °C']) },
    text: (T) => `Austenite with 0.76% carbon changes fastest near 550 °C. At ${T.T} it takes over thirty times as long to start. Why is it slow there?`,
    parts: [pick('a', 'because', [
      ['drive', 'there is little to gain by changing yet', 'Close to 727 °C austenite and pearlite have nearly the same energy, so new grains hardly start.'],
      ['move', 'carbon can hardly move', 'Far below the nose the drive is large, but diffusion is slow, and it sets the pace.'],
      ['heat', 'the steel cannot lose its heat fast enough', 'The piece is thin and is already at one temperature. The wait is in the change itself.'],
    ], ($) => ($.T === '700' ? 'drive' : 'move'))],
    level: 1,
    hints: ['Two things set the pace: how much there is to gain, and how fast atoms move.', 'Which of the two is weak at this temperature?'],
    steps: ($) => [$.T === '700' ? 'Atoms move fast at 700 °C. The drive is what is missing, only 27 °C below 727 °C.' : 'At 300 °C the drive is large. Movement is what is missing.'],
    // Halve the distance to 727 °C, or cool by the same amount, and see which one changes the wait.
    sim: { scenario: 'pearlite', setup(s, $) { Object.assign(s, { hold: Number($.T), cool: 0.5, wait: 5, u: 1 }); }, read: (c, s) => ({ a: firstTime(s.hold - 10) < firstTime(s.hold) ? 'drive' : 'move' }) },
    cases: [kase('700 °C', { T: '700' }, { a: 'drive' })],
  }),

  problem({
    id: 'u3.26.miss', title: 'Fast enough to miss the nose', ...base(...TTT),
    vars: { Tn: range(500, 560, 10, '°C'), tn: range(1, 9, 1, 's') },
    text: (T) => `An alloy steel’s nose is at ${T.Tn} °C and ${T.tn} s, with time counted from 727 °C. It is cooled at a steady rate. What rate in K/s passes exactly through the nose? At that rate, how long after 727 °C does it reach 230 °C, where martensite starts?`,
    parts: [
      num('r', ($) => (727 - $.Tn) / $.tn, 'K/s', { label: 'rate', traps: [[($) => $.Tn / $.tn, 'The steel falls from 727 °C to the nose, not from the nose to zero.'], [($) => (727 - 230) / $.tn, 'It has to reach the nose in that time, not 230 °C.']] }),
      num('t', ($) => ((727 - 230) * $.tn) / (727 - $.Tn), 's', { label: 'time to 230 °C', traps: [[($) => (($.Tn - 230) * $.tn) / (727 - $.Tn), 'That is counted from the nose. The question counts from 727 °C.']] }),
    ],
    level: 1,
    hints: ['Rate is the drop over the time.', 'The drop to 230 °C is 497 K.'],
    steps: ($, sig) => [String.raw`$r = (727 - ${$.Tn})/${$.tn} = ${sig((727 - $.Tn) / $.tn)}$ K/s.`, String.raw`$t = 497/${sig((727 - $.Tn) / $.tn)} = ${sig((497 * $.tn) / (727 - $.Tn))}$ s.`],
    // One straight line: similar triangles, then the drop over the time.
    second: ($) => { const t = $.tn * (497 / (727 - $.Tn)); return { t, r: 497 / t }; },
    cases: [kase('500 °C at 5 s', { Tn: 500, tn: 5 }, { r: 45.4, t: 10.95 })],
  }),
];

/** Unit 1 bank: the wave function. `second` finds each number another way. */
import { HBAR_SI, ME_SI, MP_SI, Q_SI, KE, simpson, bisect } from '@flux/subjects/physics/qm-core.js';
import { SHAPES, chance, chanceBySum, gaussian, spectrumBySum, spreading, spreadingByGrid } from '@flux/subjects/physics/qm-wave.js';
import { GIVE } from '../constants.js';
import { byHand, choice, inUnit, n3, num, pick, range, ticks } from '../kit.js';

const base = inUnit('u1');
const { PI, sqrt, log, exp } = Math;
const MASS = { e: ME_SI, p: MP_SI };

export default [
  base('5', '1.1', 'born', {
    title: 'Make the total chance one',
    vars: { L: range(0.2, 3, 0.1, 'nm'), shape: choice(['flat', 'the same value A everywhere in the region'], ['sine', 'A sin(πx/L), half a wave that is zero at both ends']) },
    text: (T) => `An electron is somewhere between x = 0 and x = L, with L = ${T.L} nm. Inside, ψ is ${T.shape}. Outside it is zero. Find A, and say what unit it has.`,
    parts: [
      num('A', ($) => sqrt(($.shape === 'flat' ? 1 : 2) / $.L), '1/√nm', { label: 'A', traps: [[($) => ($.shape === 'flat' ? 1 : 2) / $.L, 'That is A². Take the square root.'], [($) => sqrt(($.shape === 'flat' ? 2 : 1) / $.L), 'The average of sin² over half a wave is 1/2. The average of a constant is the constant.']] }),
      pick('u', 'why that unit?', [
        ['area', '|ψ|² times a length must be a plain number, so |ψ|² is a chance per nanometre', 'Yes. So ψ goes as one over the square root of a length.'],
        ['amp', 'ψ is a displacement, and A is its height', 'Nothing is displaced. ψ is not a shape in space that you could measure with a ruler.'],
        ['none', 'It should have no unit, since a probability has none', 'The probability is |ψ|² times a width. |ψ|² alone must carry one over length.'],
      ], 'area'),
    ],
    hints: ['Write the total chance: A² times the integral of the shape squared, set to 1.', 'For the constant the integral is L. For sin² over half a wave it is L/2.'],
    steps: ($) => [$.shape === 'flat' ? String.raw`$\int_0^L A^2\,dx = A^2L = 1$` : String.raw`$\int_0^L A^2\sin^2(\pi x/L)\,dx = A^2L/2 = 1$`, String.raw`$A = \sqrt{${$.shape === 'flat' ? 1 : 2}/${$.L}} = ${n3(sqrt(($.shape === 'flat' ? 1 : 2) / $.L))}$ per square root of a nanometre.`],
    second: ($) => ({ A: 1 / sqrt(simpson((x) => ($.shape === 'flat' ? 1 : Math.sin((PI * x) / $.L) ** 2), 0, $.L, 400)) }),
    cases: byHand({ L: 0.5, shape: 'sine' }, { A: 2, u: 'area' }),
  }),
  base('6', '1.1', 'born', {
    title: 'Could this be a wave function?', kind: 'conceptual', level: 2,
    vars: { f: choice(['edge', 'zero for x below 0, and then e^(−x/d) from x = 0 on, with a jump at 0'], ['grow', 'e^(+x/d) for every x, growing to the right'], ['bell', 'e^(−x²/d²) for every x'], ['plane', 'e^(ikx) for every x']) },
    text: (T) => `A friend proposes this ψ for a free electron, up to a constant in front: ${T.f}. The length d is 0.3 nm. Is it allowed?`,
    parts: [pick('a', 'the verdict', [
      ['yes', 'Allowed: it has no jump, and its total area under |ψ|² is finite', 'That is the bell. A constant in front can then make the area 1.'],
      ['jump', 'Not allowed: a jump has an infinite slope, which costs infinite kinetic energy', 'That is the cut-off tail. The area is fine, but the kinetic energy goes as the slope squared.'],
      ['blow', 'Not allowed: |ψ|² grows without limit, so nothing can make the area 1', 'That is the growing exponential. It would say the electron is infinitely far to the right.'],
      ['flat', 'Not allowed alone: |ψ|² never dies away. You must build a packet from many of them', 'That is the pure wave. It is a useful piece, but no electron is equally likely to be anywhere at all.'],
    ], ($) => ({ edge: 'jump', grow: 'blow', bell: 'yes', plane: 'flat' })[$.f])],
    hints: ['Square it and picture the area under it, all the way out on both sides.', 'Then look for a jump. What does d/dx do to one?'],
    steps: ($) => [{ edge: 'The area is finite, but ψ jumps. A real wave function is continuous.', grow: 'The area to the right has no limit.', bell: 'It is smooth, and its area is finite. This is the Gaussian of the lab.', plane: 'The size is 1 everywhere, so the area over the whole line is infinite.' }[$.f]],
  }),
  base('7', '1.1', 'born', {
    title: 'The chance in a window', lab: 'chance', level: 2,
    vars: { shape: choice(['one', '√2 sin(πx)'], ['two', '√2 sin(2πx)']), a: range(0.05, 0.6, 0.05, 'nm'), w: range(0.05, 0.3, 0.05) },
    text: (T, $) => `An electron lives between x = 0 and 1 nm. Its wave function there is ψ = ${T.shape}, with x in nm. What is the chance of finding it between ${T.a} nm and ${Number(($.a + $.w).toFixed(2))} nm? Then say how many of 500 runs should find it there.`,
    parts: [
      num('P', ($) => chance({ shape: $.shape, a: $.a, b: $.a + $.w }).P, '', { label: 'the chance', traps: [[($) => $.w, 'That would be right if the chance were spread evenly. Here it follows sin².'], [($) => SHAPES[$.shape].psi($.a + $.w / 2) ** 2, 'That is the height of |ψ|² in the middle. Multiply by a width.']] }),
      num('N', ($) => 500 * chance({ shape: $.shape, a: $.a, b: $.a + $.w }).P, 'runs', { label: 'runs out of 500', traps: [[($) => 500 * $.w, 'That spreads the runs evenly over the region.'], [($) => chance({ shape: $.shape, a: $.a, b: $.a + $.w }).P, 'That is the chance for one run.']] }),
    ],
    hints: ['Integrate 2 sin² over the window. Use sin²u = (1 − cos 2u)/2.', 'For n humps, the integral from 0 to x is x − sin(2πnx)/(2πn).'],
    steps: ($) => { const n = $.shape === 'one' ? 1 : 2; const S = SHAPES[$.shape]; const b = $.a + $.w; return [String.raw`The chance to the left of $x$ is $x - \frac{\sin(${2 * n}\pi x)}{${2 * n}\pi}$.`, String.raw`At ${n3(b)} nm it is $${n3(S.upTo(b))}$. At ${n3($.a)} nm it is $${n3(S.upTo($.a))}$.`, String.raw`$P = ${n3(S.upTo(b) - S.upTo($.a))}$. Of 500 runs, about ${Math.round(500 * (S.upTo(b) - S.upTo($.a)))}.`]; },
    sim: { scenario: 'one', setup(s, $) { Object.assign(s, { shape: $.shape, a: $.a, b: $.a + $.w, N: 500 }); }, read: (c) => ({ P: c.P }) },
    second: ($) => { const P = chanceBySum({ shape: $.shape, a: $.a, b: $.a + $.w }); return { P, N: 500 * P }; },
    cases: byHand({ shape: 'one', a: 0.25, w: 0.25 }, { P: 0.409, N: 204.5 }),
  }),
  base('concept', '1.1', 'born', {
    title: 'What a phase does', kind: 'conceptual', lab: 'packet',
    vars: { q: choice(['k', 'only its mean wave number changes, by a factor e^(iqx)'], ['all', 'the whole wave function is multiplied by −1'], ['width', 'it is squeezed to half its width']) },
    text: (T) => `A Gaussian packet is changed: ${T.q}. What happens to the chances of finding the electron here or there?`,
    parts: [pick('choice', 'choose the true statement', [
      ['0', 'Nothing changes, in position or in anything else', 'Right for a factor −1 on the whole of ψ. Every measurement gives the same chances as before.'],
      ['1', 'The position density stays as it was, but the momenta shift', 'Right for a factor e^(iqx). Its size is 1, so |ψ|² is the same, and every momentum rises by ħq.'],
      ['2', 'The density grows taller and narrower, and the momenta spread out', 'Right for a squeeze. The area stays 1.'],
    ], ($) => ({ k: '1', all: '0', width: '2' })[$.q])],
    hints: ['Square the size of the new ψ. Did it change?', 'If |ψ|² is the same, ask next whether the slope of ψ is the same.'],
    steps: ($) => [{ k: 'The factor e^(iqx) has size 1 at each point. But it winds with x, so it adds ħq to the momentum.', all: 'The size of −ψ is the size of ψ everywhere, and so is the size of its slope. The two describe one state.', width: 'The same area under a narrower curve needs a taller one. Narrower in x is wider in k.' }[$.q]],
  }),
  base('8', '1.2', 'average', {
    title: 'An average from a table of chances',
    vars: { a: range(1, 3, 0.5, 'nm'), p: range(10, 60, 5, '%'), ask: choice(['three', 'three'], ['far', 'three']) },
    text: (T, $) => `A molecule on a surface can sit in ${T.ask} places, at x = 0, ${T.a} nm and ${$.ask === 'far' ? 4 * $.a : 2 * $.a} nm. The chance of the first is ${T.p}%, of the second 30%, and of the third the rest. Find the average position and the spread Δx.`,
    derive: ($) => { const b = ($.ask === 'far' ? 4 : 2) * $.a; const q = 0.7 - $.p / 100; const m = 0.3 * $.a + q * b; return { b, q, m, sq: 0.3 * $.a ** 2 + q * b * b }; },
    parts: [
      num('m', ($) => $.m, 'nm', { label: 'average', traps: [[($) => ($.a + $.b) / 3, 'That counts the three places equally. Weigh each by its chance.'], [($) => $.m * 100, 'Use the chances as decimals, not percentages.']] }),
      num('s', ($) => sqrt($.sq - $.m ** 2), 'nm', { label: 'spread', traps: [[($) => $.sq - $.m ** 2, 'That is the spread squared. Take the root.'], [($) => sqrt($.sq), 'Subtract the square of the average before you take the root.']] }),
    ],
    hints: ['Average: add position times chance.', 'Do the same with x². Then Δx = √(⟨x²⟩ − ⟨x⟩²).'],
    steps: ($) => [String.raw`$\langle x\rangle = 0.3\times${$.a} + ${n3($.q)}\times${$.b} = ${n3($.m)}$ nm`, String.raw`$\langle x^2\rangle = 0.3\times${$.a}^2 + ${n3($.q)}\times${$.b}^2 = ${n3($.sq)}$ nm²`, String.raw`$\Delta x = \sqrt{${n3($.sq)} - ${n3($.m ** 2)}} = ${n3(sqrt($.sq - $.m ** 2))}$ nm`],
    // The spread from pairs: half the average squared distance between two independent runs.
    second: ($) => { const list = [[0, $.p / 100], [$.a, 0.3], [$.b, $.q]]; let [m, v] = [0, 0]; for (const [x, p] of list) { m += x * p; for (const [y, r] of list) v += (p * r * (x - y) ** 2) / 2; } return { m, s: sqrt(v) }; },
    variety: 'the places are evenly or unevenly spaced',
    cases: byHand({ a: 1, p: 20, ask: 'three' }, { m: 1.3, s: 0.781 }),
  }),
  base('9', '1.2', 'average', {
    title: 'The average place', kind: 'conceptual', lab: 'chance',
    vars: { q: choice(['where', 'The average of many position measurements is 0.5 nm. What does that say about one run?'], ['move', 'You watch it for a second run of the experiment, prepared the same way. What do you expect?'], ['after', 'One electron has been found at 0.25 nm. You look at the same electron again at once. Where is it?']) },
    text: (T) => `An electron between 0 and 1 nm has the two-hump state: |ψ|² is zero at 0.5 nm and peaks at 0.25 and 0.75 nm. ${T.q}`,
    parts: [pick('a', 'the best answer', [
      ['not', 'Little. Near 0.5 nm is where a single run hardly ever finds it', 'The average belongs to the list of results. It need not be one of them.'],
      ['any', 'Another result, near one hump or the other, whatever the first one was', 'Each run starts from the same state. The results scatter with the density |ψ|².'],
      ['same', 'At 0.25 nm again. The first look changed the state', 'A measurement leaves the electron in a state that fits the result. A prompt second look agrees with it.'],
    ], ($) => ({ where: 'not', move: 'any', after: 'same' })[$.q])],
    hints: ['Is this one electron looked at twice, or two electrons prepared alike?', 'An average is made from many numbers. None of them has to equal it.'],
    steps: ($) => [{ where: 'The density is zero at the average. Half the runs give something near 0.25 nm and half near 0.75 nm.', move: 'A new run is a fresh sample from the same density.', after: 'After the first look ψ is a narrow spike at 0.25 nm. It has had no time to spread.' }[$.q]],
  }),
  base('10', '1.2', 'average', {
    title: 'How far do the tails reach?', level: 3,
    vars: { d: range(0.05, 0.6, 0.05, 'nm'), f: range(50, 95, 5, '%'), who: choice(['trap', 'An electron is held by a tiny attractive defect in a crystal'], ['ion', 'An extra electron clings to a thin layer']) },
    text: (T) => `${T.who}. Its wave function is ψ = A e^(−|x|/d) with d = ${T.d} nm. Find A. Then find the distance R for which the chance of finding it within R of the center, on either side, is ${T.f}%.`,
    parts: [
      num('A', ($) => 1 / sqrt($.d), '1/√nm', { label: 'A', traps: [[($) => sqrt(2 / $.d), 'You integrated one side only. The other tail holds the same area.'], [($) => 1 / $.d, 'That is A².']] }),
      num('R', ($) => (-$.d / 2) * log(1 - $.f / 100), 'nm', { label: 'R', traps: [[($) => -$.d * log(1 - $.f / 100), 'ψ falls as e^(−x/d). The density is its square, so it falls twice as fast.'], [($) => (-$.d / 2) * log($.f / 100), 'You solved for the chance outside. Put 1 − P in the logarithm.']] }),
    ],
    hints: ['Square ψ first: |ψ|² = A² e^(−2|x|/d). Each side integrates to A²d/2.', 'The chance of being farther out than R is e^(−2R/d).', 'Set that to one minus the given chance, and take the logarithm.'],
    steps: ($) => [String.raw`$2A^2\int_0^\infty e^{-2x/d}dx = A^2 d = 1$, so $A = 1/\sqrt{${$.d}} = ${n3(1 / sqrt($.d))}$`, String.raw`Outside $R$: $e^{-2R/d} = ${n3(1 - $.f / 100)}$`, String.raw`$R = -\frac{${$.d}}{2}\ln ${n3(1 - $.f / 100)} = ${n3((-$.d / 2) * log(1 - $.f / 100))}$ nm`],
    second: ($) => { const A = 1 / sqrt(2 * simpson((x) => exp((-2 * x) / $.d), 0, 20 * $.d, 4000)); return { A, R: bisect((R) => 2 * A * A * simpson((x) => exp((-2 * x) / $.d), 0, R, 400) - $.f / 100, 1e-9, 20 * $.d, 60) }; },
    cases: byHand({ d: 0.2, f: 90, who: 'trap' }, { A: 2.236, R: 0.2303 }),
  }),
  base('3.meanmomentum', '1.3', 'momentum', {
    title: 'Mean momentum of a packet', lab: 'packet',
    vars: { k: range(1, 15, 0.5, 'nm⁻¹'), sigma: range(0.2, 2, 0.1, 'nm'), who: choice(['e', 'An electron'], ['p', 'A proton']) },
    text: (T) => `${T.who} is in a Gaussian packet with mean wave number ${T.k} nm⁻¹ and spread Δx = ${T.sigma} nm. Find its mean momentum, and the speed at which the packet moves. ${GIVE.hbar}, ${GIVE.me} and ${GIVE.mp}.`,
    parts: [
      num('value', ($) => HBAR_SI * $.k * 1e9, 'kg·m/s', { label: 'mean momentum', traps: [[($) => HBAR_SI * $.k, 'Turn nm⁻¹ into m⁻¹: 1 nm⁻¹ is 10⁹ m⁻¹.'], [($) => HBAR_SI * 2 * PI * $.k * 1e9, 'p = ħk. With h in place of ħ you would need 1/λ in place of k.']] }),
      num('v', ($) => (HBAR_SI * $.k * 1e9) / MASS[$.who] / 1000, 'km/s', { label: 'speed', traps: [[($) => (HBAR_SI * $.k * 1e9) / MASS[$.who] / 2000, 'Half of that is the speed of the ripples. The packet moves at ħk/m.'], [($) => (HBAR_SI * $.k * 1e9) / MASS[$.who === 'e' ? 'p' : 'e'] / 1000, 'That is for the other particle. Check the mass.']] }),
    ],
    hints: ['Each wave e^(ikx) carries momentum ħk.', 'The width does not enter the mean. Divide the momentum by the mass for the speed.'],
    steps: ($) => { const p = HBAR_SI * $.k * 1e9; return [String.raw`$\langle p\rangle = \hbar k_0 = 1.0546\times10^{-34}\times${n3($.k * 1e9)} = ${n3(p)}$ kg·m/s`, String.raw`$v = p/m = ${n3(p / MASS[$.who])}$ m/s, or ${n3(p / MASS[$.who] / 1000)} km/s. The spread ${$.sigma} nm was not needed.`]; },
    second: ($) => { const k = spectrumBySum({ sigma: $.sigma, k: $.k }).mean; return { value: HBAR_SI * k * 1e9, v: spreading({ k, sigma: $.sigma, mass: MASS[$.who] / ME_SI }).v * 1000 }; },
    sim: { scenario: 'base', setup(s, $) { Object.assign(s, { k: $.k, sigma: $.sigma }); }, read: (c) => ({ value: c.meanMomentum }) },
    cases: byHand({ k: 5, sigma: 0.5, who: 'e' }, { value: 5.27e-25, v: 579 }),
  }),
  base('11', '1.3', 'momentum', {
    title: 'States with one sharp value', kind: 'conceptual', level: 2,
    vars: { q: choice(['p', 'the momentum, p̂ = −iħ d/dx'], ['K', 'the kinetic energy, p̂²/2m']) },
    text: (T) => `A state has a sharp value of a quantity when the operator gives back the same function times a number. Tick every function below that has a sharp value of ${T.q}.`,
    parts: [ticks('a', 'sharp value', [
      ['plus', 'e^(ikx)', 'The derivative gives ik times the same function. The momentum is ħk, and the kinetic energy is ħ²k²/2m.'],
      ['cos', 'cos kx', 'One derivative turns it into a sine, which is a different function. Two derivatives bring it back as −k² cos kx. So it has a sharp kinetic energy but not a sharp momentum.'],
      ['bell', 'e^(−x²/4σ²)', 'Its derivative is the bell times x. That is not the bell times a number, once or twice.'],
      ['line', 'e^(ikx) + e^(2ikx)', 'Each piece comes back with its own number, so the sum does not come back as itself.'],
    ], ($) => ($.q === 'p' ? ['plus'] : ['plus', 'cos']))],
    hints: ['Take one derivative of each for the momentum, and two for the kinetic energy.', 'Ask whether you got the same function back, times a constant.'],
    steps: ($) => [$.q === 'p' ? 'Only e^(ikx) passes. The cosine holds +ħk and −ħk in equal parts, so a momentum measurement gives one or the other.' : 'Both e^(ikx) and cos kx pass, with ħ²k²/2m. Momenta +ħk and −ħk have the same kinetic energy.'],
  }),
  base('12', '1.3', 'momentum', {
    title: 'Which way is it going?', kind: 'conceptual',
    vars: { f: choice(['real', 'ψ is real at every x, like the half wave in a box'], ['plane', 'ψ is a real bell times e^(ikx) with k above zero'], ['minus', 'ψ is a real bell times e^(−ikx) with k above zero']) },
    text: (T) => `Here is all you know at one moment: ${T.f}. What is the mean momentum?`,
    parts: [pick('a', 'the mean momentum', [
      ['zero', 'Zero. The slope of a real ψ gives as much to the left as to the right', 'For a real ψ the average of −iħψ dψ/dx would be imaginary. An average momentum is real, so it must be zero.'],
      ['right', 'To the right, ħk', 'The phase winds forward as x grows. Each ripple is a step of momentum ħk to the right.'],
      ['left', 'To the left, ħk in size', 'The phase winds the other way, so p̂ gives −ħk.'],
    ], ($) => ({ real: 'zero', plane: 'right', minus: 'left' })[$.f])],
    hints: ['Momentum lives in the phase of ψ, not in its size.', 'Apply −iħ d/dx to the factor e^(±ikx).'],
    steps: ($) => [{ real: 'A real ψ can always be split into equal amounts of +k and −k. The mean is zero. The spread is not.', plane: 'The bell alone has mean zero. The factor e^(ikx) adds ħk.', minus: 'The factor e^(−ikx) adds −ħk.' }[$.f]],
  }),
  base('13', '1.3', 'momentum', {
    title: 'The order matters', kind: 'conceptual', level: 3,
    vars: { q: choice(['xp', 'x̂p̂ − p̂x̂'], ['xp2', 'x̂p̂² − p̂²x̂'], ['x2p', 'x̂²p̂ − p̂x̂²'], ['pK', 'p̂(p̂²/2m) − (p̂²/2m)p̂']) },
    text: (T) => `Let the operators act on any ψ, rightmost first. What is ${T.q}?`,
    parts: [pick('a', 'it equals', [
      ['i', 'iħ', 'Try it on ψ: −iħxψ′ + iħ(xψ)′ = iħψ. That is the basic commutator.'],
      ['2p', '2iħ p̂', 'Each of the two p̂ factors has to pass x̂, and each pass costs iħ.'],
      ['2x', '2iħ x̂', 'Each of the two x̂ factors has to pass p̂, and each pass costs iħ.'],
      ['0', '0', 'An operator commutes with any power of itself. So a free particle can have a sharp momentum and a sharp energy at once.'],
    ], ($) => ({ xp: 'i', xp2: '2p', x2p: '2x', pK: '0' })[$.q])],
    hints: ['Put a ψ on the right and use the product rule. The terms that hold the same derivative cancel.', 'You know one swap: x̂p̂ = p̂x̂ + iħ. Use it as often as you need.'],
    steps: ($) => [{ xp: 'x(−iħψ′) − (−iħ)(ψ + xψ′) = iħψ.', xp2: 'x̂p̂p̂ = (p̂x̂ + iħ)p̂ = p̂(p̂x̂ + iħ) + iħp̂ = p̂²x̂ + 2iħp̂.', x2p: 'x̂x̂p̂ = x̂(p̂x̂ + iħ) = (p̂x̂ + iħ)x̂ + iħx̂ = p̂x̂² + 2iħx̂.', pK: 'Both orders are p̂³/2m.' }[$.q]],
  }),
  base('14', '1.3', 'momentum', {
    title: 'From slope to momentum', level: 3,
    vars: { L: range(0.1, 2, 0.1, 'nm'), n: choice(['1', 'sin(πx/L), one hump'], ['2', 'sin(2πx/L), two humps'], ['3', 'sin(3πx/L), three humps']) },
    text: (T) => `An electron between x = 0 and x = ${T.L} nm has ψ proportional to ${T.n}, where L is that length. Its mean momentum is zero. Find its spread in momentum Δp, and the average kinetic energy in eV. ${GIVE.hbar}, ${GIVE.me}, and ${GIVE.ev}.`,
    derive: ($) => { const p = (HBAR_SI * PI * Number($.n)) / ($.L * 1e-9); return { p, K: p * p / (2 * ME_SI) / Q_SI }; },
    parts: [
      num('dp', ($) => $.p, 'kg·m/s', { label: 'Δp', traps: [[($) => HBAR_SI / (2 * $.L * 1e-9), 'That is the least a packet of width L could have. Here you know ψ, so take its derivatives.'], [($) => $.p * 2, 'Each hump is half a wavelength, so k = nπ/L, not 2πn/L.']] }),
      num('K', ($) => $.K, 'eV', { label: 'average kinetic energy', traps: [[($) => $.K * Q_SI, 'That is in joules. Divide by 1.602 × 10⁻¹⁹.'], [($) => $.K * 2, 'Kinetic energy is p²/2m. The 2 is missing.']] }),
    ],
    hints: ['⟨p²⟩ comes from two derivatives: p̂²ψ = −ħ²ψ″.', 'Two derivatives of sin kx give −k² sin kx. So p² has the single value ħ²k².', 'The mean of p is zero, so Δp = √⟨p²⟩ = ħk.'],
    steps: ($) => [String.raw`$k = ${$.n === '1' ? '' : $.n}\pi/L = ${n3((PI * $.n) / $.L)}$ nm⁻¹, and $\hat p^2\psi = \hbar^2k^2\psi$`, String.raw`$\Delta p = \hbar k = ${n3($.p)}$ kg·m/s`, String.raw`$K = \frac{(${n3($.p)})^2}{2\times9.109\times10^{-31}} = ${n3($.K * Q_SI)}$ J $= ${n3($.K)}$ eV`],
    // The average of (slope of ψ)², by adding up, with no second derivative.
    second: ($) => { const n = Number($.n); const f = simpson((x) => (2 / $.L) * ((n * PI) / $.L) ** 2 * Math.cos((n * PI * x) / $.L) ** 2, 0, $.L, 600); return { dp: HBAR_SI * sqrt(f) * 1e9, K: KE * f }; },
    cases: byHand({ L: 1, n: '1' }, { dp: 3.313e-25, K: 0.376 }),
  }),
  base('1.dk', '1.4', 'uncertainty', {
    title: 'The spread in wave number', lab: 'packet',
    vars: { sigma: range(0.1, 2, 0.05), k: range(0, 15, 1, 'nm⁻¹'), ask: choice(['dx', 'Its spread in position is'], ['twice', 'Two thirds of the runs find it inside a strip as wide as']) },
    text: (T, $) => `An electron is in a Gaussian packet with mean wave number ${T.k} nm⁻¹. ${$.ask === 'dx' ? `${T.ask} Δx = ${T.sigma} nm.` : `${T.ask} 2Δx = ${n3(2 * $.sigma)} nm.`} What is its spread in wave number, Δk?`,
    parts: [num('value', ($) => 1 / (2 * $.sigma), 'nm⁻¹', { label: 'Δk', traps: [[($) => 1 / $.sigma, 'For a Gaussian the product Δx Δk is 1/2, not 1.'], [($) => 1 / (4 * $.sigma), 'You were given, or used, twice Δx. Check which width the 2 belongs to.'], [($) => $.sigma / 2, 'A wider packet has a smaller Δk. Divide by Δx.']] })],
    hints: ['For a Gaussian, Δx Δk = 1/2.', 'The mean wave number shifts the curve. It does not widen it.'],
    steps: ($) => [String.raw`$\Delta k = \frac{1}{2\Delta x} = \frac{1}{2\times${$.sigma}} = ${n3(1 / (2 * $.sigma))}$ nm⁻¹`],
    second: ($) => ({ value: spectrumBySum({ sigma: $.sigma, k: $.k }).spread }),
    sim: { scenario: 'base', setup(s, $) { Object.assign(s, { k: $.k, sigma: $.sigma }); }, read: (c) => ({ value: c.dk }) },
    cases: byHand({ sigma: 0.4, k: 5, ask: 'dx' }, { value: 1.25 }),
  }),
  base('2.dp', '1.4', 'uncertainty', {
    title: 'The spread in momentum', lab: 'packet',
    vars: { sigma: range(0.1, 2, 0.05, 'nm'), k: range(0, 15, 1, 'nm⁻¹'), who: choice(['e', 'An electron'], ['p', 'A proton']) },
    text: (T) => `${T.who} is in a Gaussian packet with mean wave number ${T.k} nm⁻¹ and spread Δx = ${T.sigma} nm. Find its spread in momentum Δp, and its spread in speed. ${GIVE.hbar}, ${GIVE.me} and ${GIVE.mp}.`,
    parts: [
      num('value', ($) => HBAR_SI / (2 * $.sigma * 1e-9), 'kg·m/s', { label: 'Δp', traps: [[($) => HBAR_SI / ($.sigma * 1e-9), 'The limit is ħ/2, not ħ.'], [($) => (HBAR_SI * PI) / ($.sigma * 1e-9), 'Use ħ, not h. They differ by 2π.']] }),
      num('dv', ($) => HBAR_SI / (2 * $.sigma * 1e-9) / MASS[$.who] / 1000, 'km/s', { label: 'spread in speed', traps: [[($) => HBAR_SI / (2 * $.sigma * 1e-9) / MASS[$.who === 'e' ? 'p' : 'e'] / 1000, 'That uses the other particle’s mass.'], [($) => HBAR_SI / (2 * $.sigma * 1e-9) / MASS[$.who], 'That is in m/s.']] }),
    ],
    hints: ['A Gaussian has the least product: Δx Δp = ħ/2.', 'Turn nm into m. Then divide Δp by the mass.'],
    steps: ($) => { const p = HBAR_SI / (2 * $.sigma * 1e-9); return [String.raw`$\Delta p = \frac{1.0546\times10^{-34}}{2\times${n3($.sigma * 1e-9)}} = ${n3(p)}$ kg·m/s`, String.raw`$\Delta v = \Delta p/m = ${n3(p / MASS[$.who])}$ m/s, or ${n3(p / MASS[$.who] / 1000)} km/s`]; },
    second: ($) => { const s = spectrumBySum({ sigma: $.sigma, k: $.k }).spread * 1e9 * HBAR_SI; return { value: s, dv: spreading({ sigma: $.sigma, mass: MASS[$.who] / ME_SI }).dv * 1000 }; },
    sim: { scenario: 'base', setup(s, $) { Object.assign(s, { k: $.k, sigma: $.sigma }); }, read: (c) => ({ value: c.dp }) },
    cases: byHand({ sigma: 0.5, k: 5, who: 'e' }, { value: 1.055e-25, dv: 115.8 }),
  }),
  base('15', '1.4', 'uncertainty', {
    title: 'The price of a small room', level: 2,
    vars: { where: choice(['atom', 'an electron held in an atom, with Δx about 0.05 nm'], ['nucleus', 'a proton held in a nucleus, with Δx about 2 × 10⁻⁶ nm'], ['dot', 'an electron held in a 5 nm quantum dot, with Δx about 1 nm']) },
    text: (T) => `Take ${T.where}. Its mean momentum is zero. What is the least average kinetic energy it can have, in eV? Think in one dimension. ${GIVE.hbar}, ${GIVE.me}, ${GIVE.mp}, and ${GIVE.ev}.`,
    derive: ($) => { const [x, m] = { atom: [0.05e-9, ME_SI], nucleus: [2e-15, MP_SI], dot: [1e-9, ME_SI] }[$.where]; return { x, m, K: (HBAR_SI / (2 * x)) ** 2 / (2 * m) / Q_SI }; },
    parts: [
      num('K', ($) => $.K, 'eV', { label: 'least kinetic energy', traps: [[($) => $.K * 4, 'Δp is at least ħ/2Δx. You used ħ/Δx.'], [($) => $.K * Q_SI, 'That is in joules. Divide by 1.602 × 10⁻¹⁹.'], [($) => $.K * 2, 'Kinetic energy is p²/2m. The 2 is missing.']] }),
      pick('a', 'If Δx is halved, this energy', [
        ['4', 'grows fourfold', 'Δp doubles, and the energy goes as its square.'],
        ['2', 'doubles', 'The momentum doubles. The energy goes as its square.'],
        ['same', 'stays the same, since the mass is the same', 'The energy comes from Δp, and Δp depends on the room it has.'],
      ], '4'),
    ],
    hints: ['With zero mean, the average of p² is (Δp)².', 'The least Δp is ħ/(2Δx). Then K = (Δp)²/2m.'],
    steps: ($) => [String.raw`$\Delta p \ge \frac{1.0546\times10^{-34}}{2\times${n3($.x)}} = ${n3(HBAR_SI / 2 / $.x)}$ kg·m/s`, String.raw`$K \ge \frac{(${n3(HBAR_SI / 2 / $.x)})^2}{2\times${n3($.m)}} = ${n3($.K * Q_SI)}$ J $= ${n3($.K)}$ eV`, { atom: 'A few eV: the scale of chemistry.', nucleus: 'Over a million eV: the scale of nuclear physics. Size alone sets these scales.', dot: 'A hundredth of an eV. The dot adds more, because its walls shape ψ.' }[$.where]],
    // The mean energy of the least packet, in eV and nm.
    second: ($) => ({ K: (gaussian({ sigma: $.x * 1e9, k: 0 }).energy * ME_SI) / $.m }),
    cases: byHand({ where: 'atom' }, { K: 3.81, a: '4' }),
  }),
  base('16', '1.4', 'uncertainty', {
    title: 'What the principle says', kind: 'conceptual', level: 2,
    vars: { q: choice(['tool', '“A better microscope would beat the uncertainty principle.”'], ['both', '“Every state has Δx Δp equal to ħ/2.”'], ['zero', '“Cool the electron until it lies still at one point.”']) },
    text: (T) => `A student says: ${T.q} What is the best reply?`,
    parts: [pick('a', 'the reply', [
      ['state', 'Δx and Δp belong to the state. Prepare it once, and perfect tools would still find the scatter', 'The limit comes from ψ being a wave. It is not a fault of the tools.'],
      ['least', 'That is the least value. The half wave in a box gives 0.57ħ, and most states give more', 'Only a Gaussian reaches the limit.'],
      ['rest', 'At one point Δx is zero, so Δp would have no bound. The more you pin it, the harder it kicks', 'This is why atoms have a size. Pinning the electron nearer the nucleus costs kinetic energy.'],
    ], ($) => ({ tool: 'state', both: 'least', zero: 'rest' })[$.q])],
    hints: ['Decide first whether the claim is about the tool, the size of the product, or a state with Δx = 0.', 'Δx and Δp describe many runs on electrons prepared alike. Half of the runs measure x, and half measure p.'],
    steps: ($) => [{ tool: 'The spread is there in the list of perfect results.', both: 'The sign is ≥. The lab’s packet is the special case.', zero: 'A spike at one point holds every wave number in equal amounts.' }[$.q]],
  }),
  base('17', '1.5', 'packet', {
    title: 'How long does it stay small?', lab: 'spread', level: 2,
    vars: { sigma: range(0.3, 1.5, 0.1, 'nm'), t: range(5, 30, 1, 'fs'), k: range(1, 6, 1, 'nm⁻¹'), ask: choice(['free', 'set free'], ['gun', 'shot out of a sharp tip']) },
    text: (T) => `An electron packet of spread ${T.sigma} nm is ${T.ask} with mean wave number ${T.k} nm⁻¹. Find its spreading time τ, and its spread after ${T.t} fs. For an electron, $\\hbar/m = 0.1158$ nm²/fs.`,
    derive: ($) => spreading({ sigma: $.sigma, k: $.k, t: $.t }),
    parts: [
      num('tau', ($) => $.tau, 'fs', { label: 'τ', traps: [[($) => $.tau / 2, 'τ = 2mσ²/ħ. The 2 is missing.'], [($) => $.tau / $.sigma, 'τ goes as the spread squared.']] }),
      num('w', ($) => $.width, 'nm', { label: 'spread after that time', traps: [[($) => $.sigma * (1 + $.t / $.tau), 'The two widths add as squares: σ√(1 + (t/τ)²).'], [($) => ($.sigma * $.t) / $.tau, 'That is the part from the spread of speeds alone. Combine it with the starting width.']] }),
    ],
    hints: ['τ = 2mσ²/ħ = 2σ²/(ħ/m).', 'Then Δx = σ√(1 + (t/τ)²). The mean wave number does not matter.'],
    steps: ($) => [String.raw`$\tau = \frac{2\times${$.sigma}^2}{0.1158} = ${n3($.tau)}$ fs`, String.raw`$t/\tau = ${n3($.t / $.tau)}$`, String.raw`$\Delta x = ${$.sigma}\sqrt{1+${n3($.t / $.tau)}^2} = ${n3($.width)}$ nm`],
    second: ($) => { const g = spreadingByGrid({ sigma: $.sigma, k: 0, mass: 1, t: $.t }, { n: 2200, steps: 500 }); return { w: g.spread, tau: $.t / sqrt((g.spread / $.sigma) ** 2 - 1) }; },
    close: 6e-3,
    sim: { scenario: 'base', setup(s, $) { Object.assign(s, { sigma: $.sigma, k: $.k, t: $.t }); }, read: (c) => ({ tau: c.tau, w: c.width }) },
    cases: byHand({ sigma: 0.5, t: 10, k: 4, ask: 'free' }, { tau: 4.32, w: 1.26 }),
  }),
  base('18', '1.5', 'packet', {
    title: 'Two speeds',
    vars: { lam: range(0.5, 4, 0.1, 'nm'), q: choice(['group', 'a detector far away would time'], ['phase', 'one crest of ψ runs along with, under the envelope']) },
    text: (T) => `An electron packet has a mean wavelength of ${T.lam} nm. Find its mean wave number. Then find the speed that ${T.q}. For an electron, $\\hbar/m = 0.1158$ nm²/fs.`,
    derive: ($) => { const k = (2 * PI) / $.lam; const c = spreading({ k }); return { k, v: $.q === 'group' ? c.v : c.phase, o: $.q === 'group' ? c.phase : c.v }; },
    parts: [
      num('k', ($) => $.k, 'nm⁻¹', { label: 'wave number', traps: [[($) => 1 / $.lam, 'k = 2π/λ.'], [($) => 2 * PI * $.lam, 'A shorter wave has a larger k. Divide by λ.']] }),
      num('v', ($) => $.v, 'nm/fs', { label: 'speed', traps: [[($) => $.o, 'That is the other speed. The packet moves at ħk/m, and its crests at half of that.'], [($) => $.v / (2 * PI), 'Use the wave number 2π/λ in ħk/m.']] }),
    ],
    hints: ['k = 2π/λ.', 'ω = ħk²/2m. Crests move at ω/k. The packet moves at dω/dk.'],
    steps: ($) => [String.raw`$k = 2\pi/${$.lam} = ${n3($.k)}$ nm⁻¹`, $.q === 'group' ? String.raw`$v = d\omega/dk = \hbar k/m = 0.1158\times${n3($.k)} = ${n3($.v)}$ nm/fs` : String.raw`$v = \omega/k = \hbar k/2m = ${n3($.v)}$ nm/fs, half the speed of the packet.`],
    // From ω(k) itself: ω/k, and its slope by a small step.
    second: ($) => { const w = (k) => ((HBAR_SI * k * k * 1e18) / (2 * ME_SI)) * 1e-15; const k = (2 * PI) / $.lam; return { k, v: $.q === 'group' ? (w(k * 1.001) - w(k * 0.999)) / (0.002 * k) : w(k) / k }; },
    cases: byHand({ lam: 1, q: 'group' }, { k: 6.283, v: 0.7276 }),
  }),
  base('19', '1.5', 'packet', {
    title: 'Which one is widest in the end?', kind: 'conceptual', lab: 'spread',
    vars: { q: choice(['size', 'Two electrons start with Δx of 0.2 nm and 2 nm'], ['mass', 'An electron and a proton both start with Δx of 0.2 nm'], ['speed', 'Two electrons start with Δx of 0.2 nm, and one has five times the mean momentum']) },
    text: (T) => `${T.q}. They fly freely for a long time. Which packet ends up wider?`,
    parts: [pick('a', 'the wider one', [
      ['small', 'The one that started smaller. Its momenta were spread more', 'After a long time the width is the spread of speeds times the time.'],
      ['light', 'The lighter one. The same Δp is a larger spread of speeds', 'Δv = Δp/m, and the proton is 1836 times heavier.'],
      ['tie', 'Neither. They grow alike', 'The mean momentum moves the packet. It does not stretch it.'],
    ], ($) => ({ size: 'small', mass: 'light', speed: 'tie' })[$.q])],
    hints: ['After a long time Δx is about Δv × t.', 'Δv = Δp/m, and Δp = ħ/(2σ). What changed here: σ, m or neither?'],
    steps: ($) => [{ size: 'The 0.2 nm packet has ten times the spread in speed. It starts behind and overtakes the other.', mass: 'They have the same Δp. The electron’s spread of speeds is 1836 times the proton’s.', speed: 'Both have the same Δp, so the same Δv. One has gone farther.' }[$.q]],
  }),
  base('20', '1.5', 'packet', {
    title: 'Aim for the smallest spot', level: 3,
    vars: { D: range(50, 400, 10, 'nm'), v: range(1, 10, 1, 'nm/fs'), who: choice(['e', 'Electrons'], ['mu', 'Muons, which are 207 times heavier than electrons']) },
    text: (T) => `${T.who} are sent ${T.D} nm to a screen at ${T.v} nm/fs. You may choose the spread σ of each packet at the start. Too narrow a start spreads a lot on the way. Which σ gives the smallest spread at the screen, and how wide is it there? For an electron, $\\hbar/m = 0.1158$ nm²/fs.`,
    derive: ($) => { const mass = $.who === 'e' ? 1 : 207; const t = $.D / $.v; const s = sqrt((2 * KE) / (HBAR_SI / Q_SI * 1e15) / mass * t / 2); return { mass, t, s }; },
    parts: [
      num('s', ($) => $.s, 'nm', { label: 'best starting spread', traps: [[($) => $.s * sqrt(2), 'That is the spread at the screen.'], [($) => $.s ** 2, 'Take the square root at the end.']] }),
      num('w', ($) => $.s * sqrt(2), 'nm', { label: 'spread at the screen', traps: [[($) => $.s, 'The packet also spreads on the way. At the best start t = τ.'], [($) => $.s * 2, 'The widths add as squares, which gives √2.']] }),
    ],
    hints: ['The flight takes t = D/v. At the screen Δx² = σ² + (ħt/2mσ)².', 'Write u = σ² and find where u + B/u is least.', 'It is least when the two terms are equal. That gives σ² = ħt/2m.'],
    steps: ($) => [String.raw`$t = ${$.D}/${$.v} = ${n3($.t)}$ fs`, String.raw`$\Delta x^2 = \sigma^2 + \left(\frac{\hbar t}{2m\sigma}\right)^2$ is least when the two terms are equal, so $\sigma^2 = \hbar t/2m$.`, String.raw`$\sigma = \sqrt{\frac{0.1158\times${n3($.t)}}{2${$.mass > 1 ? String.raw`\times207` : ''}}} = ${n3($.s)}$ nm`, String.raw`At the screen: $\sqrt2\,\sigma = ${n3($.s * sqrt(2))}$ nm`],
    // Try starting widths and keep the best.
    second: ($) => { const f = (s) => spreading({ sigma: s, mass: $.mass, t: $.t }).width; let [lo, hi] = [0.01, 20]; for (let i = 0; i < 200; i++) { const [a, b] = [lo + (hi - lo) / 3, hi - (hi - lo) / 3]; if (f(a) < f(b)) hi = b; else lo = a; } return { s: lo, w: f(lo) }; },
    cases: byHand({ D: 100, v: 2, who: 'e' }, { s: 1.701, w: 2.406 }),
  }),
];

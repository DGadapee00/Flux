/** Unit 1 bank: space and time. `second` finds each number another way. */
import { gammaOf, lightClock, transform, trip } from '@flux/subjects/physics/modern-relativity.js';
import { bank, choice, n3, pick, range, val } from './kit.js';

const { list, q } = bank('u1');
export const U1 = list;
const { sqrt, abs } = Math;
const c = 299792458;
/** γ from its series, 1 + β²/2 + 3β⁴/8 + …, which never divides by a small root. */
const series = (b) => { let [s, t] = [1, 1]; for (let n = 1; n < 20000; n++) { t *= ((2 * n - 1) / (2 * n)) * b * b; s += t; if (t < 1e-16) break; } return s; };
const gammaStep = (b) => String.raw`$\gamma = 1/\sqrt{1-${n3(b)}^2} = ${n3(gammaOf(b))}$`;
const beta = (lo, hi, step = 0.01) => range(lo, hi, step);

q('1.gamma', '1.1', 'dilation', 1, {
  title: 'The stretch factor', lab: 'relativity', varies: 'what moves',
  vars: { who: choice(['probe', 'A probe leaves the Solar System'], ['ion', 'An ion circles in a storage ring'], ['jet', 'A blob of gas leaves a quasar']), b: beta(0.2, 0.9) },
  text: (T) => `${T.who} at ${T.b}c. What is its Lorentz factor γ?`,
  parts: [val('value', 'γ', '', ($) => gammaOf($.b), [[($) => 1 / (1 - $.b ** 2), 'Take the square root of 1 − β² first.'], [($) => 1 / sqrt(1 - $.b), 'Square β under the root.'], [($) => 1 / gammaOf($.b), 'That is √(1 − β²). γ is one over it, and it is never below 1.']], { tol: 0.01 })],
  hints: ['β is v/c. Here it is given.', 'Square β, take it from 1, take the root, then turn it over.'],
  steps: ($) => [String.raw`$1-\beta^2 = 1-${n3($.b ** 2)} = ${n3(1 - $.b ** 2)}$`, gammaStep($.b)],
  second: ($) => ({ value: series($.b) }),
  sim: { scenario: 'base', setup(s, $) { s.beta = $.b; }, read: (x) => ({ value: x.gamma }) },
  cases: [['a probe at 0.6c', { who: 'probe', b: 0.6 }, { value: 1.25 }]],
});
q('2.time', '1.1', 'dilation', 1, {
  title: 'A beacon that flashes slowly', lab: 'relativity', varies: 'what ticks',
  vars: { what: choice(['lamp', 'a lamp that flashes'], ['radio', 'a radio that beeps'], ['heart', 'a monitor that marks a heartbeat']), b: beta(0.4, 0.94), tau: range(0.5, 5, 0.1, 'µs') },
  text: (T) => `A ship passes at ${T.b}c. On board is ${T.what.replace('a monitor that marks a heartbeat', 'an instrument that clicks')}. By a clock on the ship, the time between two signals is ${T.tau} µs. How long is it between them by clocks at rest here?`,
  parts: [val('value', 'time between signals here', 'µs', ($) => gammaOf($.b) * $.tau, [[($) => $.tau / gammaOf($.b), 'You divided by γ. The ship’s clock was at both signals, so it shows the shorter time.'], [($) => $.tau * gammaOf($.b) ** 2, 'Take the root in γ.']])],
  hints: ['Which clock was present at both signals? That one measures the proper time.', 'The time here is γ times the proper time.'],
  steps: ($) => [gammaStep($.b), String.raw`$\Delta t = \gamma\,\Delta\tau = ${n3(gammaOf($.b))}\times${$.tau} = ${n3(gammaOf($.b) * $.tau)}$ µs`, 'We also move past the ship’s lamp at a great speed, so by our clocks the two flashes happen at two different places.'],
  // The slanted path of light in a clock that ticks once a signal.
  second: ($) => { const h = $.tau / 2; let t = h; for (let i = 0; i < 4000; i++) t = sqrt(h * h + ($.b * t) ** 2); return { value: 2 * t }; },
  sim: { scenario: 'base', setup(s, $) { s.beta = $.b; s.tau = $.tau; }, read: (x) => ({ value: x.time }) },
  cases: [['a lamp at 0.8c', { what: 'lamp', b: 0.8, tau: 3 }, { value: 5 }]],
});
q('concept', '1.1', 'dilation', 1, {
  title: 'Whose clock shows proper time?', kind: 'conceptual', varies: 'the pair of events',
  vars: { ev: choice(['muon', 'A muon is made high in the air, and it decays near the ground'], ['run', 'A runner leaves the start line and crosses the finish line'], ['ship', 'A ship leaves Earth and arrives at a star']) },
  text: (T) => `${T.ev}. Which clock shows the proper time between those two events?`,
  parts: [pick('choice', 'the clock', [
    ['0', 'One that travels along, present at both events', 'Proper time is read on a single clock that is there for both events. Every other observer needs two clocks and gets a longer time.'],
    ['1', 'One that stays on the ground', 'The two events happen at different places on the ground. So you would need a clock at each place.'],
    ['2', 'Whichever one shows the longest time', 'Proper time is the shortest time anyone measures between the two events.'],
    ['3', 'Any good clock. They all agree', 'They agree only if they move together.'],
  ], '0')],
  hints: ['“Proper” here means “its own”. It does not mean “correct”.', 'Ask which single clock could have touched both events.'],
  steps: () => ['Find the frame in which the two events happen at one place. A clock at rest there reads the proper time. Here, that is the one that makes the trip.'],
  cases: [['the muon', { ev: 'muon' }, { choice: '0' }]],
});
q('5', '1.1', 'dilation', 3, {
  title: 'How far does it get?', varies: 'the particle',
  vars: { who: choice(['muon', 'muon'], ['pion', 'charged pion']), b: beta(0.9, 0.99, 0.005) },
  derive: ($) => ({ life: $.who === 'muon' ? 2.197 : 0.026 }),
  text: (T, $) => `A ${T.who} at rest lives ${$.life} µs on average. This one is made in a collision and flies off at ${T.b}c. Find its average life by our clocks. Then find how far it travels in that time, and how far it would have gone if time were the same for everyone. Light goes 299.8 m in 1 µs.`,
  parts: [
    val('t', 'life by our clocks', 'µs', ($) => gammaOf($.b) * $.life, [[($) => $.life / gammaOf($.b), 'Moving clocks run slow for us, so its life here is longer.']]),
    val('d', 'distance it travels', 'm', ($) => gammaOf($.b) * $.life * $.b * 299.792458, [[($) => $.life * 299.792458, 'That is light speed times its own lifetime. Use our time and its speed.']]),
    val('old', 'distance without relativity', 'm', ($) => $.life * $.b * 299.792458, [[($) => gammaOf($.b) * $.life * $.b * 299.792458, 'Leave γ out of this one.']]),
  ],
  hints: ['Its own lifetime is the proper time.', 'Distance in our frame is speed times time in our frame. Do not mix frames.'],
  steps: ($) => { const g = gammaOf($.b); return [gammaStep($.b), String.raw`$\Delta t = ${n3(g)}\times${$.life} = ${n3(g * $.life)}$ µs`, String.raw`$d = ${$.b}\times299.8\times${n3(g * $.life)} = ${n3(g * $.life * $.b * 299.792458)}$ m`, String.raw`Without γ it is $${n3($.life * $.b * 299.792458)}$ m. Detectors far from the collision see these particles, so γ is real.`]; },
  // From its own side the distance is shorter by γ, and it crosses that in one lifetime.
  second: ($) => { const own = $.b * c * $.life * 1e-6; return { t: (own * series($.b)) / ($.b * c) * 1e6, d: own * series($.b), old: own }; },
  cases: [['a muon at 0.98c', { who: 'muon', b: 0.98 }, { t: 11.04, d: 3244, old: 645.5 }]],
});
q('6', '1.1', 'postulate', 1, {
  title: 'Life on the fast ship', kind: 'conceptual', varies: 'what the crew checks',
  vars: { what: choice(['pulse', 'her own pulse against the clock on the wall'], ['ruler', 'the length of her bunk with a metre stick'], ['light', 'the speed of light across her cabin']) },
  text: (T) => `A ship coasts past Earth at 0.99c. On board, an astronaut checks ${T.what}. What does she find?`,
  parts: [pick('a', 'she finds', [
    ['same', 'The same as she would at home', 'In her own frame she is at rest. The laws of physics are the same there. That is the first postulate.'],
    ['odd', 'A strange value, because she moves so fast', 'Fast compared with what? She is at rest in her cabin, and so are her clock and ruler.'],
    ['small', 'A change too small to notice', 'There is no change at all to notice. The effects are between frames, never inside one.'],
  ], 'same')],
  hints: ['How fast is the cabin moving, as seen from the cabin?', 'If she could find a difference, she could tell who is “really” moving.'],
  steps: () => ['Nothing inside a coasting ship tells you its speed. Time dilation is what one frame says about clocks in another. She would say the clocks on Earth run slow.'],
  cases: [['her pulse', { what: 'pulse' }, { a: 'same' }]],
});
q('7', '1.1', 'dilation', 2, {
  title: 'How fast to slow it down?', varies: 'the clock',
  vars: { who: choice(['ship', 'a ship’s clock'], ['part', 'an unstable particle']), k: choice([1.5, '1.5 times'], [2, 'twice'], [3, '3 times'], [5, '5 times'], [10, '10 times']) },
  text: (T, $) => ($.who === 'ship' ? `How fast must a ship go for its clock to tick at one part in ${$.k} of our rate? Give the speed as a share of c.` : `A beam of unstable particles lives ${T.k} as long as the same particles at rest. What is the beam’s speed, as a share of c?`),
  parts: [val('v', 'speed', 'c', ($) => sqrt(1 - 1 / $.k ** 2), [[($) => 1 - 1 / $.k ** 2, 'That is β². Take the root.'], [($) => 1 - 1 / $.k, 'Both γ and β come in as squares: β² = 1 − 1/γ².'], [($) => sqrt(1 - 1 / $.k), 'Square γ as well.']], { tol: 0.005 })],
  hints: ['The stretch in time is γ. So γ is given.', 'Solve γ = 1/√(1 − β²) for β.'],
  steps: ($) => [String.raw`$1-\beta^2 = 1/\gamma^2 = 1/${$.k}^2 = ${n3(1 / $.k ** 2)}$`, String.raw`$\beta = \sqrt{1-${n3(1 / $.k ** 2)}} = ${sqrt(1 - 1 / $.k ** 2).toFixed(4)}$`],
  second: ($) => { let [lo, hi] = [0, 1]; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (gammaOf(m) > $.k) hi = m; else lo = m; } return { v: lo }; },
  cases: [['a beam that lives twice as long', { who: 'part', k: 2 }, { v: 0.86603 }]],
});
q('8', '1.1', 'dilation', 2, {
  title: 'An atomic clock on an airliner', varies: 'the vehicle',
  vars: { veh: choice(['jet', 'An airliner', 250], ['iss', 'The Space Station', 7660]), h: range(5, 24, 1, 'hours') },
  derive: ($) => ({ v: $.veh === 'jet' ? 250 : 7660 }),
  text: (T, $) => `${T.veh} moves at ${$.v.toLocaleString('en-US')} m/s with an atomic clock aboard. Count only the effect of speed. After ${T.h} hours, how many nanoseconds has that clock lost to one at rest? At small speeds γ − 1 is close to v²/2c², and c is 2.998 × $10^{8}$ m/s.`,
  parts: [val('dt', 'time lost', 'ns', ($) => ($.v / c) ** 2 / 2 * $.h * 3600 * 1e9, [[($) => ($.v / c) ** 2 * $.h * 3600 * 1e9, 'The half is missing. It comes from expanding the root.'], [($) => ($.v / c) ** 2 / 2 * $.h * 1e9, 'Turn the hours into seconds.'], [($) => ($.v / c) / 2 * $.h * 3600 * 1e9, 'Square v/c.']])],
  hints: ['A calculator loses γ − 1 here, because γ is 1.000000000…. Use v²/2c².', 'Time lost is (γ − 1) times the flight time.'],
  steps: ($) => [String.raw`$\gamma-1 \approx \frac{v^2}{2c^2} = \frac{${$.v}^2}{2(2.998\times10^8)^2} = ${n3(($.v / c) ** 2 / 2)}$`, String.raw`$${$.h}\times3600\ \text{s}\times${n3(($.v / c) ** 2 / 2)} = ${n3(($.v / c) ** 2 / 2 * $.h * 3600)}$ s, or ${n3(($.v / c) ** 2 / 2 * $.h * 3.6e12)} ns`, 'Height matters too: clocks higher up run fast. That is gravity, and it is general relativity.'],
  // Exactly, as a difference of roots that does not cancel: γ − 1 = β²γ²/(γ + 1).
  second: ($) => { const b = $.v / c; const g = gammaOf(b); return { dt: (b * b * g * g / (g + 1)) * $.h * 3.6e12 }; },
  cases: [['ten hours on an airliner', { veh: 'jet', h: 10 }, { dt: 12.52 }]],
});
q('3.contracted', '1.2', 'contraction', 1, {
  title: 'How long as it goes by?', lab: 'relativity', varies: 'what passes',
  vars: { what: choice(['sat', 'A satellite'], ['rod', 'A fuel rod on a test rig'], ['can', 'A probe']), b: beta(0.3, 0.94), L: range(0.5, 3, 0.1, 'm') },
  text: (T) => `${T.what} is ${T.L} m long when you measure it at rest. It passes you lengthwise at ${T.b}c. You note where both its ends are at one instant. What length do you get?`,
  parts: [val('value', 'length as it passes', 'm', ($) => $.L / gammaOf($.b), [[($) => $.L * gammaOf($.b), 'You multiplied by γ. A moving length is shorter, never longer.'], [($) => $.L * (1 - $.b ** 2), 'Take the root of 1 − β².']])],
  hints: ['Rest length is the longest length anyone measures.', 'Divide by γ.'],
  steps: ($) => [gammaStep($.b), String.raw`$L = L_0/\gamma = ${$.L}/${n3(gammaOf($.b))} = ${n3($.L / gammaOf($.b))}$ m`],
  // Time it takes to pass one point: proper for you, and L₀/v for the thing itself.
  second: ($) => ({ value: $.b * (($.L / $.b) * sqrt(1 - $.b ** 2)) }),
  sim: { scenario: 'base', setup(s, $) { s.beta = $.b; s.length = $.L; }, read: (x) => ({ value: x.contracted }) },
  cases: [['a 3 m satellite at 0.6c', { what: 'sat', b: 0.6, L: 3 }, { value: 2.4 }]],
});
q('9', '1.2', 'contraction', 1, {
  title: 'Which way does it shrink?', kind: 'conceptual', varies: 'the dimension',
  vars: { dim: choice(['long', 'length, along its motion'], ['high', 'height'], ['wide', 'width']) },
  text: (T) => `A train passes the platform at half the speed of light. You compare its ${T.dim}, with the value its crew measures. What do you find?`,
  parts: [pick('a', 'your value is', [
    ['less', 'Smaller', 'Only lengths along the motion shrink.'],
    ['same', 'The same', 'Lengths across the motion do not change. If they did, a train could both fit and not fit through one tunnel arch.'],
    ['more', 'Larger', 'No length is ever larger than it is at rest.'],
  ], ($) => ($.dim === 'long' ? 'less' : 'same'))],
  hints: ['Is this dimension along the motion or across it?', 'Picture a hoop as high as the train. Both sides must agree about whether the train touches it.'],
  steps: ($) => [$.dim === 'long' ? 'This one is along the motion, so it is divided by γ. At 0.5c, γ is 1.155.' : 'This one is across the motion. A mark painted on a wall at the train’s roof line settles it: both sides see the same scratch. So heights and widths agree.'],
  cases: [['the length', { dim: 'long' }, { a: 'less' }], ['the height', { dim: 'high' }, { a: 'same' }]],
});
q('10', '1.2', 'contraction', 2, {
  title: 'The sky, as the muon sees it', varies: 'the place',
  vars: { where: choice(['air', 'the top of the thick air', 15], ['mount', 'a cloud layer', 6], ['roof', 'a balloon', 30]), b: choice([0.99, '0.99'], [0.995, '0.995'], [0.999, '0.999']) },
  derive: ($) => ({ H: { air: 15, mount: 6, roof: 30 }[$.where] }),
  text: (T, $) => `A muon is made at ${T.where}, ${$.H} km above the ground, and heads straight down at ${T.b}c. How thick is the layer of air below it, as the muon measures it? How long does it wait, by its own clock, for the ground to arrive? Light goes 299.8 m in 1 µs.`,
  parts: [
    val('L', 'thickness for the muon', 'km', ($) => $.H / gammaOf($.b), [[($) => $.H * gammaOf($.b), 'For the muon the air is moving, so the air is thinner.'], [($) => $.H, 'That is our distance. For the muon it is shorter.']]),
    val('t', 'its own waiting time', 'µs', ($) => ($.H * 1000) / gammaOf($.b) / ($.b * 299.792458), [[($) => ($.H * 1000) / ($.b * 299.792458), 'That is the time by our clocks.']]),
  ],
  hints: ['In the muon’s frame it stands still, and the air rushes up at it.', 'Use its own distance with its own time.'],
  steps: ($) => { const g = gammaOf($.b); return [gammaStep($.b), String.raw`$L = ${$.H}/${n3(g)} = ${n3($.H / g)}$ km`, String.raw`$t = \frac{${n3(($.H * 1000) / g)}}{${$.b}\times299.8} = ${n3(($.H * 1000) / g / ($.b * 299.792458))}$ µs`, 'A muon lives 2.2 µs on average. We say its clock is slow. It says the air is thin. Both count the same muons at the ground.']; },
  second: ($) => { const ours = ($.H * 1000) / ($.b * 299.792458); const own = sqrt(ours ** 2 - (($.H * 1000) / 299.792458) ** 2); return { t: own, L: (own * $.b * 299.792458) / 1000 }; },
  cases: [['15 km at 0.995c', { where: 'air', b: 0.995 }, { L: 1.498, t: 5.022 }]],
});
q('11', '1.2', 'contraction', 3, {
  title: 'Get the train in the tunnel', varies: 'the train',
  vars: { kind: choice(['express', 'express'], ['freight', 'freight train']), L: range(300, 600, 20, 'm'), f: choice([0.5, 0.5], [0.6, 0.6], [0.75, 0.75], [0.8, 0.8], [0.9, 0.9]) },
  derive: ($) => ({ T: $.L * $.f }),
  text: (T, $) => `An ${T.kind} is ${T.L} m long at rest. A tunnel is ${Number($.T.toPrecision(6))} m long at rest. At what share of light speed does the whole train fit inside for an instant, as seen from the hillside? At that speed, how long is the tunnel for the people on the train?`.replace('An freight', 'A freight'),
  parts: [
    val('v', 'speed', 'c', ($) => sqrt(1 - $.f ** 2), [[($) => 1 - $.f, 'The root matters: 1 − β² = (tunnel/train)².'], [($) => 1 - $.f ** 2, 'That is β². Take the root.']], { tol: 0.01 }),
    val('t', 'tunnel, from the train', 'm', ($) => $.T * $.f, [[($) => $.T / $.f, 'For the passengers the tunnel moves, so it is shorter.'], [($) => $.T, 'That is its rest length. For the passengers it moves.']]),
  ],
  hints: ['The moving train must be as long as the tunnel at rest: L₀/γ = tunnel.', 'The same γ works on the tunnel for the passengers.'],
  steps: ($) => [String.raw`$1/\gamma = ${n3($.T)}/${$.L} = ${$.f}$, so $\beta = \sqrt{1-${$.f}^2} = ${n3(sqrt(1 - $.f ** 2))}$`, String.raw`For the passengers the tunnel is $${n3($.T)}\times${$.f} = ${n3($.T * $.f)}$ m, far shorter than their train.`, 'Both are right. “Fits” means both ends are inside at the same time, and the two sides do not agree about “same time”.'],
  second: ($) => { let [lo, hi] = [0, 1]; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if ($.L * sqrt(1 - m * m) < $.T) hi = m; else lo = m; } return { v: lo, t: $.T * sqrt(1 - lo * lo) }; },
  cases: [['a 500 m express and a 300 m tunnel', { kind: 'express', L: 500, f: 0.6 }, { v: 0.8, t: 180 }]],
});
q('12', '1.3', 'simultaneity', 1, {
  title: 'Two bolts of lightning', kind: 'conceptual', varies: 'the direction',
  vars: { way: choice(['front', 'toward the bolt at the east end'], ['back', 'toward the bolt at the west end']) },
  text: (T) => `Two bolts strike the east and west ends of a platform at the same time, for people on the platform. A train runs along it, ${T.way}. For a passenger, which bolt struck first?`,
  parts: [pick('a', 'for the passenger', [
    ['east', 'The east one', 'The passenger meets the light from the bolt ahead sooner. Light has the same speed both ways for them too. So the bolt ahead must have struck first.'],
    ['west', 'The west one', 'The bolt the passenger moves toward comes first.'],
    ['same', 'They struck together', 'Two distant events that are together in one frame are not together in a frame that moves along the line between them.'],
  ], ($) => ($.way === 'front' ? 'east' : 'west'))],
  hints: ['Put the passenger at the middle when the bolts strike. Which flash reaches them first?', 'Both flashes come from equal distances at the same speed, as the passenger sees it. So the one that arrives first left first.'],
  steps: ($) => [`The passenger moves toward the ${$.way === 'front' ? 'east' : 'west'} flash and away from the other. So that flash arrives first.`, 'In the passenger’s frame both flashes travel at c over equal distances. The early arrival means an early strike. This is no trick of seeing. They have allowed for the travel time.'],
  cases: [['eastbound', { way: 'front' }, { a: 'east' }]],
});
q('13', '1.3', 'simultaneity', 2, {
  title: 'Signals that were set together', varies: 'the heading',
  vars: { way: choice(['to', 'from signal A toward signal B'], ['from', 'from signal B toward signal A']), b: choice([0.3, '0.3'], [0.4, '0.4'], [0.5, '0.5'], [0.6, '0.6'], [0.8, '0.8']), L: range(300, 3000, 300, 'm') },
  text: (T) => `Two signals A and B stand ${T.L} m apart beside a track. They turn green at the same time in the ground frame. A train runs at ${T.b}c ${T.way}. In the train’s frame, how far apart in time are the two changes? Which comes first? c is 2.998 × $10^{8}$ m/s.`,
  parts: [
    val('dt', 'time between them', 'µs', ($) => (gammaOf($.b) * $.b * $.L) / 299.792458, [[($) => ($.b * $.L) / 299.792458, 'The factor γ is missing.'], [($) => $.L / 299.792458, 'That is the time light needs between them. Multiply it by γβ.']]),
    pick('first', 'first to change', [['A', 'Signal A', 'The one the train heads toward changes first.'], ['B', 'Signal B', 'The one the train heads toward changes first.']], ($) => ($.way === 'to' ? 'B' : 'A')),
  ],
  hints: ['Use t′ = γ(t − vx/c²) for each signal, with t = 0 for both.', 'The difference is γvL/c². The minus sign tells you which is earlier.'],
  steps: ($) => [gammaStep($.b), String.raw`$|\Delta t'| = \frac{\gamma\beta L}{c} = \frac{${n3(gammaOf($.b))}\times${$.b}\times${$.L}}{2.998\times10^{8}} = ${n3((gammaOf($.b) * $.b * $.L) / 299792458)}$ s`, `The train heads toward ${$.way === 'to' ? 'B' : 'A'}, so that one changes first.`],
  second: ($) => { const u = $.L / 299.792458; return { dt: abs(transform({ beta: $.b, x: u, t: 0 }).t2) }; },
  cases: [['600 m at 0.6c', { way: 'to', b: 0.6, L: 600 }, { dt: 1.501, first: 'B' }]],
});
q('14', '1.3', 'lorentz', 2, {
  title: 'One event, two addresses', lab: 'spacetime', varies: 'the event',
  vars: { ev: choice(['flare', 'A flare goes off'], ['dock', 'Two probes dock'], ['rock', 'A rock hits a dish']), b: beta(0.3, 0.8, 0.05), x: range(1, 4, 0.5, 'light-seconds'), t: range(1, 4, 0.5, 's') },
  text: (T) => `${T.ev} ${T.x} light-seconds from a station, ${T.t} s after a ship passes the station at ${T.b}c. Both set their clocks to zero as the ship passed, and the ship heads toward the event. Where and when does it happen for the ship?`,
  parts: [
    val('x2', 'x′', 'light-seconds', ($) => transform({ beta: $.b, x: $.x, t: $.t }).x2, [[($) => $.x - $.b * $.t, 'Multiply by γ.'], [($) => gammaOf($.b) * ($.x + $.b * $.t), 'The ship moves toward the event, so its own distance to it is smaller: x − vt.']], { abs: 0.005 }),
    val('t2', 't′', 's', ($) => transform({ beta: $.b, x: $.x, t: $.t }).t2, [[($) => gammaOf($.b) * $.t, 'That is time dilation alone. The event is not at the ship, so the term vx/c² matters.'], [($) => $.t - $.b * $.x, 'Multiply by γ.']], { abs: 0.005 }),
  ],
  hints: ['Light-seconds and seconds make c equal to 1, so the formulas lose their c’s.', 'x′ = γ(x − βt) and t′ = γ(t − βx).'],
  steps: ($) => { const r = transform({ beta: $.b, x: $.x, t: $.t }); return [gammaStep($.b), String.raw`$x' = ${n3(r.gamma)}(${$.x}-${$.b}\times${$.t}) = ${n3(r.x2)}$ light-seconds`, String.raw`$t' = ${n3(r.gamma)}(${$.t}-${$.b}\times${$.x}) = ${n3(r.t2)}$ s`, String.raw`Check with the interval: $t^2-x^2 = ${n3($.t ** 2 - $.x ** 2)}$ and $t'^2-x'^2 = ${n3(r.t2 ** 2 - r.x2 ** 2)}$.`]; },
  valid: ($) => { const r = transform({ beta: $.b, x: $.x, t: $.t }); return abs(r.x2) > 0.2 && abs(r.t2) > 0.2; },
  // Add and subtract: t ± x scale by the Doppler factor and its inverse.
  second: ($) => { const k = sqrt((1 + $.b) / (1 - $.b)); const u = ($.t + $.x) / k; const w = ($.t - $.x) * k; return { x2: (u - w) / 2, t2: (u + w) / 2 }; },
  sim: { scenario: 'apart', setup(s, $) { Object.assign(s, { beta: $.b, x: $.x, t: $.t }); }, read: (r) => ({ x2: r.x2, t2: r.t2 }) },
  cases: [['3 light-seconds and 1 s at 0.6c', { ev: 'flare', b: 0.6, x: 3, t: 1 }, { x2: 3, t2: -1 }]],
});
q('15', '1.3', 'simultaneity', 3, {
  title: 'The ladder and the barn', varies: 'the object carried',
  vars: { what: choice(['ladder', 'ladder'], ['pole', 'vaulting pole']), b: choice([0.6, '0.6'], [0.8, '0.8']), B: range(6, 12, 1, 'm') },
  derive: ($) => ({ L: $.B * gammaOf($.b) }),
  text: (T, $) => `A barn is ${T.B} m long with a door at each end. A runner carries a ${T.what} that is ${Number($.L.toPrecision(5))} m long at rest, at ${T.b}c. For the farmer, how long is it? The farmer shuts both doors for an instant at the same time, with it inside. For the runner, how long is the barn, and how many nanoseconds apart do the two doors shut? Light goes 0.2998 m in 1 ns.`,
  parts: [
    val('l', 'its length for the farmer', 'm', ($) => $.L / gammaOf($.b), [[($) => $.L * gammaOf($.b), 'It moves past the farmer, so it is shorter.']]),
    val('barn', 'the barn for the runner', 'm', ($) => $.B / gammaOf($.b), [[($) => $.B, 'The barn moves past the runner, so it is shorter than this.']]),
    val('dt', 'between the doors', 'ns', ($) => (gammaOf($.b) * $.b * $.B) / 0.299792458, [[($) => ($.b * $.B) / 0.299792458, 'The factor γ is missing from γvL/c².'], [($) => $.B / 0.299792458, 'That is the time light needs to cross the barn.']]),
  ],
  hints: ['Each side sees the other one’s lengths divided by γ.', 'The doors shut together for the farmer, so for the runner they are γvL/c² apart.'],
  steps: ($) => { const g = gammaOf($.b); return [gammaStep($.b), String.raw`For the farmer: $${n3($.L)}/${n3(g)} = ${n3($.L / g)}$ m. It just fits.`, String.raw`For the runner the barn is $${$.B}/${n3(g)} = ${n3($.B / g)}$ m.`, String.raw`$\Delta t' = \frac{${n3(g)}\times${$.b}\times${$.B}}{0.2998} = ${n3((g * $.b * $.B) / 0.299792458)}$ ns. The far door shuts and opens first. Then the near end comes in and the near door shuts. At no moment for the runner are both doors shut.`]; },
  // The runner's times are differences of two transformed events.
  second: ($) => { const r = transform({ beta: $.b, x: $.B / 0.299792458, t: 0 }); return { l: $.L * sqrt(1 - $.b ** 2), barn: $.B * sqrt(1 - $.b ** 2), dt: -r.t2 }; },
  cases: [['a 9 m barn at 0.8c', { what: 'ladder', b: 0.8, B: 9 }, { l: 9, barn: 5.4, dt: 40.03 }]],
});
q('16', '1.4', 'interval', 2, {
  title: 'Could A have caused B?', kind: 'conceptual', varies: 'the kind of interval',
  vars: { kind: choice(['in', '3 light-seconds away and 5 s later'], ['out', '5 light-seconds away and 3 s later'], ['edge', '4 light-seconds away and 4 s later']) },
  text: (T) => `Event B happens ${T.kind} than event A, in our frame. What can you say about the two?`.replace('later than event A', 'after event A'),
  parts: [pick('a', 'A and B', [
    ['in', 'A could cause B with something slower than light, and every observer puts A first', 'Here ct is larger than x. The interval is positive, so a clock could be at both.'],
    ['out', 'A cannot cause B, and some observers see B first', 'Here x is larger than ct. Not even light joins them, so the order depends on the observer.'],
    ['edge', 'Only a flash of light could join them', 'Here x equals ct exactly. The interval is zero for everyone.'],
  ], ($) => $.kind)],
  hints: ['How far does light go in the time between them?', 'Compare that with the distance between them.'],
  steps: ($) => { const [x, t] = { in: [3, 5], out: [5, 3], edge: [4, 4] }[$.kind]; return [`Light covers ${t} light-seconds in ${t} s. The events are ${x} apart.`, String.raw`$s^2 = t^2-x^2 = ${t * t}-${x * x} = ${t * t - x * x}$, and every observer gets that same number.`]; },
  cases: [['5 s and 3 light-seconds', { kind: 'in' }, { a: 'in' }], ['3 s and 5 light-seconds', { kind: 'out' }, { a: 'out' }]],
});
q('17', '1.4', 'interval', 2, {
  title: 'A clock that is at both', varies: 'the errand',
  vars: { what: choice(['courier', 'A courier leaves a station and reaches an outpost'], ['probe', 'A probe leaves one beacon and passes the next']), x: choice([3, 3], [4, 4], [5, 5], [8, 8], [12, 12]), y: choice([4, 4], [3, 3], [12, 12], [6, 6], [5, 5]) },
  valid: ($) => [[3, 4], [4, 3], [5, 12], [8, 6], [12, 5]].some(([a, b]) => a === $.x && b === $.y),
  derive: ($) => ({ t: sqrt($.x ** 2 + $.y ** 2) }),
  text: (T, $) => `${T.what} ${T.x} light-minutes away, ${Number($.t.toPrecision(6))} minutes later by our clocks. How many minutes pass on its own clock? What share of light speed is its speed?`,
  parts: [
    val('tau', 'time on its clock', 'min', ($) => sqrt($.t ** 2 - $.x ** 2), [[($) => $.t - $.x, 'Square first, then subtract, then take the root.'], [($) => sqrt($.t ** 2 + $.x ** 2), 'The sign between the squares is a minus. That is what makes time different from space.']]),
    val('v', 'speed', 'c', ($) => $.x / $.t, [[($) => $.t / $.x, 'Distance over time, not time over distance.']]),
  ],
  hints: ['Its clock is at both events, so it reads the interval: τ² = t² − (x/c)².', 'With light-minutes and minutes, c is 1.'],
  steps: ($) => [String.raw`$\tau = \sqrt{${n3($.t)}^2-${$.x}^2} = ${n3($.y)}$ minutes`, String.raw`$\beta = ${$.x}/${n3($.t)} = ${n3($.x / $.t)}$`, String.raw`Check: $\gamma = ${n3($.t / $.y)}$, and $${n3($.t)}/${n3($.t / $.y)} = ${n3($.y)}$ minutes.`],
  second: ($) => ({ tau: $.t / gammaOf($.x / $.t), v: Math.sin(Math.atan2($.x, $.y)) }),
  cases: [['3 light-minutes in 5 minutes', { what: 'courier', x: 3, y: 4 }, { tau: 4, v: 0.6 }]],
});
q('18', '1.4', 'twins', 2, {
  title: 'Out and back', lab: 'twins', varies: 'the destination',
  vars: { star: choice(['prox', 'Proxima Centauri', 4.2], ['siri', 'Sirius', 8.6], ['tau', 'Tau Ceti', 11.9]), b: beta(0.5, 0.95, 0.05) },
  derive: ($) => ({ D: { prox: 4.2, siri: 8.6, tau: 11.9 }[$.star] }),
  text: (T, $) => `A crew flies to ${T.star}, ${$.D} light-years away, turns at once and comes home. The speed is ${T.b}c both ways. How many years pass on Earth? How many pass on the ship?`,
  parts: [
    val('home', 'years on Earth', 'years', ($) => (2 * $.D) / $.b, [[($) => $.D / $.b, 'That is one way.'], [($) => 2 * $.D * $.b, 'Divide the distance by the speed.']]),
    val('away', 'years on the ship', 'years', ($) => trip({ beta: $.b, dist: $.D }).away, [[($) => ((2 * $.D) / $.b) * gammaOf($.b), 'The moving clock shows less. Divide by γ.'], [($) => trip({ beta: $.b, dist: $.D }).away / 2, 'That is one way.']]),
  ],
  hints: ['At speed β a light-year takes 1/β years.', 'The ship’s clock is the single clock at both departure and return.'],
  steps: ($) => { const r = trip({ beta: $.b, dist: $.D }); return [String.raw`$T = 2\times${$.D}/${$.b} = ${n3(r.home)}$ years on Earth`, gammaStep($.b), String.raw`$${n3(r.home)}/${n3(r.gamma)} = ${n3(r.away)}$ years on the ship. The crew is ${n3(r.younger)} years younger than friends who stayed.`]; },
  sim: { scenario: 'near', setup(s, $) { s.beta = $.b; s.dist = $.D; }, read: (r) => ({ home: r.home, away: r.away }) },
  // The crew sees the star's distance shrink, and covers that.
  second: ($) => { const L = $.D * sqrt(1 - $.b ** 2); return { home: $.D / $.b + $.D / $.b, away: (2 * L) / $.b }; },
  cases: [['Sirius at 0.8c', { star: 'siri', b: 0.8 }, { home: 21.5, away: 12.9 }]],
});
q('19', '1.4', 'twins', 2, {
  title: 'Why not the other way round?', kind: 'conceptual', varies: 'who argues',
  vars: { who: choice(['ship', 'The travelling twin says: “You moved away from me and came back. So you should be the younger one.”'], ['both', 'A friend says: “Motion is relative, so neither twin can be younger.”']) },
  text: (T) => `${T.who} What is wrong with this?`,
  parts: [pick('a', 'the mistake', [
    ['turn', 'The two paths are not alike. Only one twin changes frames at the turn', 'The twin at home coasts the whole time. The traveller uses one frame out and another back. Their accelerometer shows it.'],
    ['speed', 'Nothing. Each twin finds the other one younger when they meet', 'When they stand side by side there is one fact about who has more grey hair.'],
    ['engine', 'The engines’ thrust slows the traveller’s clock during the turn', 'The turn can be as short as you like. The gap depends on the long coasting parts.'],
    ['light', 'They forgot how long light takes to travel', 'Both can allow for that, and the gap is still there.'],
  ], 'turn')],
  hints: ['Which twin feels a push halfway through?', 'On the diagram, one path is straight and the other has a corner.'],
  steps: () => ['“Motion is relative” holds between frames that coast. The traveller is in two such frames, one after the other.', 'Add up the clock readings along each path: the straight one has the most time.'],
  cases: [['the traveller’s argument', { who: 'ship' }, { a: 'turn' }]],
});
q('20', '1.4', 'twins', 3, {
  title: 'Reach a star in one lifetime', varies: 'the target',
  vars: { star: choice(['arc', 'Arcturus', 37], ['ald', 'Aldebaran', 65], ['reg', 'Regulus', 79]), n: range(5, 40, 5, 'years') },
  derive: ($) => ({ D: { arc: 37, ald: 65, reg: 79 }[$.star] }),
  text: (T, $) => `${T.star} is about ${$.D} light-years away. A crew wants to get there, one way, in ${T.n} years of their own time. What speed do they need, as a share of c? How many years pass on Earth?`,
  parts: [
    val('v', 'speed', 'c', ($) => $.D / sqrt($.D ** 2 + $.n ** 2), [[($) => $.D / ($.D + $.n), 'Use squares: t² = τ² + (D/c)².'], [($) => sqrt(1 - ($.n / $.D) ** 2), 'You used D for the Earth time. Earth time is a little more than D years, because the ship is slower than light.']], { tol: 0.002 }),
    val('T', 'years on Earth', 'years', ($) => sqrt($.D ** 2 + $.n ** 2), [[($) => $.D, 'That is the time light takes.'], [($) => $.n, 'That is the ship’s time.']]),
  ],
  hints: ['The interval between leaving and arriving is the crew’s own time: n² = T² − D².', 'So T = √(D² + n²), and then the speed is D/T.'],
  steps: ($) => { const T = sqrt($.D ** 2 + $.n ** 2); return [String.raw`$T = \sqrt{${$.D}^2+${$.n}^2} = ${n3(T)}$ years on Earth`, String.raw`$\beta = ${$.D}/${n3(T)} = ${($.D / T).toFixed(4)}$`, String.raw`Check: $\gamma = ${n3(T / $.n)}$, and $${n3(T)}/${n3(T / $.n)} = ${$.n}$ years.`]; },
  second: ($) => { let [lo, hi] = [0.01, 1 - 1e-12]; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if ($.D / m / gammaOf(m) > $.n) lo = m; else hi = m; } return { v: lo, T: $.D / lo }; },
  cases: [['Arcturus in 20 years', { star: 'arc', n: 20 }, { v: 0.8797, T: 42.06 }]],
});
/** Kept for the check that the lab and the bank use one model. */
export const MODELS = { lightClock };
